#include <Arduino.h>
#include <Wire.h>
#include <stdio.h>
#include <string.h>
#include <WiFi.h>
#include <HTTPClient.h>
#include <time.h>
#include <Adafruit_CAP1188.h>

const int BUTTON_PIN = 23;
const int BUZZER_PIN = 19;
const int LED_PIN = 23;

#define NOTE_C4  262
#define NOTE_D4  294
#define NOTE_E4  330
#define NOTE_F4  349
#define NOTE_G4  392
#define NOTE_A4  440
#define NOTE_B4  494
#define NOTE_C5  523
#define NOTE_D5  587
#define NOTE_E5  659

Adafruit_CAP1188 cap = Adafruit_CAP1188();

const char* ssid = "Brendan";
const char* password = "brendanlieu";

const char* ntpServer = "pool.ntp.org";
const long gmtOffset_sec = -8 * 3600;
const int daylightOffset_sec = 3600;

const char* serverUrl = "http://54.92.222.11:8080/history";
const char* alarmUrl = "http://54.92.222.11:8080/alarm";

int ALARM_HOUR = 12;
int ALARM_MINUTE = 56;
bool activeDays[7] = { true, true, true, true, true, true, true };
const int MAX_ALARMS = 10;
int alarmHours[MAX_ALARMS] = {0};
int alarmMinutes[MAX_ALARMS] = {0};
bool alarmTriggeredToday[MAX_ALARMS] = {false};
int alarmCount = 1;

unsigned long lastAlarmCheck = 0;
const unsigned long ALARM_CHECK_INTERVAL = 5000;

bool lastTouchState = false;
bool currentTouchState = false;

bool alarmActive = false;
bool alarmDisabled = false;
int lastTriggeredMinute = -1;
int lastTriggeredDay = -1;
int lastCheckDay = -1;
unsigned long lastTimePrint = 0;
unsigned long lastLedBlink = 0;
bool ledState = false;
bool timeInitialized = false;

int currentNoteIndex = 0;
unsigned long lastNoteTime = 0;
bool melodyPlaying = false;

void setupPins() {
  pinMode(BUZZER_PIN, OUTPUT);
  pinMode(LED_PIN, OUTPUT);
  noTone(BUZZER_PIN);
  digitalWrite(LED_PIN, LOW);
  
  Wire.begin();
  
  if (!cap.begin()) {
    Serial.println("CAP1188 not found!");
    while (1);
  }
  Serial.println("CAP1188 initialized!");
}

bool connectWiFi() {
  Serial.print("Connecting to WiFi: ");
  Serial.println(ssid);
  WiFi.begin(ssid, password);
  
  int wifiAttempts = 0;
  while (WiFi.status() != WL_CONNECTED && wifiAttempts < 20) {
    delay(500);
    Serial.print(".");
    wifiAttempts++;
  }
  
  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\nWiFi connected!");
    Serial.print("IP address: ");
    Serial.println(WiFi.localIP());
    return true;
  } else {
    Serial.println("\nWiFi connection failed! Using boot time instead.");
    return false;
  }
}

bool syncTime() {
  configTime(gmtOffset_sec, daylightOffset_sec, ntpServer);
  
  struct tm timeinfo;
  int timeAttempts = 0;
  while (!getLocalTime(&timeinfo) && timeAttempts < 10) {
    Serial.println("Waiting for time sync...");
    delay(1000);
    timeAttempts++;
  }
  
  if (getLocalTime(&timeinfo)) {
    timeInitialized = true;
    Serial.println("Time synchronized!");
    Serial.print("Current PST time: ");
    Serial.println(&timeinfo, "%A, %B %d %Y %H:%M:%S");
    return true;
  } else {
    Serial.println("Failed to get time");
    return false;
  }
}

void getCurrentTime(int& hour, int& minute, int& second) {
  struct tm timeinfo;
  
  if (timeInitialized && getLocalTime(&timeinfo)) {
    hour = timeinfo.tm_hour;
    minute = timeinfo.tm_min;
    second = timeinfo.tm_sec;
  } else {
    unsigned long totalSeconds = millis() / 1000;
    hour = (totalSeconds / 3600) % 24;
    minute = (totalSeconds / 60) % 60;
    second = totalSeconds % 60;
  }
}

int getCurrentDayOfWeek() {
  struct tm timeinfo;
  if (timeInitialized && getLocalTime(&timeinfo)) {
    return timeinfo.tm_wday;
  }
  return -1;
}

void printTime(int hour, int minute, int second) {
  Serial.print("Current PST time: ");
  if (hour < 10) Serial.print("0");
  Serial.print(hour);
  Serial.print(":");
  if (minute < 10) Serial.print("0");
  Serial.print(minute);
  Serial.print(":");
  if (second < 10) Serial.print("0");
  Serial.print(second);
  Serial.print(" (Alarm set for: ");
  if (ALARM_HOUR < 10) Serial.print("0");
  Serial.print(ALARM_HOUR);
  Serial.print(":");
  if (ALARM_MINUTE < 10) Serial.print("0");
  Serial.print(ALARM_MINUTE);
  Serial.println(")");
}

void resetTriggeredForNewDay(int currentDay) {
  if (currentDay == -1 || currentDay == lastCheckDay) {
    return;
  }
  for (int i = 0; i < MAX_ALARMS; i++) {
    alarmTriggeredToday[i] = false;
  }
  lastTriggeredMinute = -1;
  lastTriggeredDay = -1;
  lastCheckDay = currentDay;
}

int dayStringToIndex(String day) {
  day.toLowerCase();
  if (day == "sunday") return 0;
  if (day == "monday") return 1;
  if (day == "tuesday") return 2;
  if (day == "wednesday") return 3;
  if (day == "thursday") return 4;
  if (day == "friday") return 5;
  if (day == "saturday") return 6;
  return -1;
}

void updateActiveDaysFromResponse(const String& response) {
  int daysIndex = response.indexOf("\"days\"");
  if (daysIndex == -1) {
    Serial.println("No days field in response, keeping existing schedule");
    return;
  }

  int bracketStart = response.indexOf("[", daysIndex);
  int bracketEnd = response.indexOf("]", bracketStart);
  if (bracketStart == -1 || bracketEnd == -1 || bracketEnd <= bracketStart) {
    Serial.println("Failed to parse days array, keeping existing schedule");
    return;
  }

  bool newActiveDays[7] = { false, false, false, false, false, false, false };
  int searchPos = bracketStart;
  while (true) {
    int quoteStart = response.indexOf("\"", searchPos);
    if (quoteStart == -1 || quoteStart > bracketEnd) break;
    int quoteEnd = response.indexOf("\"", quoteStart + 1);
    if (quoteEnd == -1 || quoteEnd > bracketEnd) break;

    String dayStr = response.substring(quoteStart + 1, quoteEnd);
    dayStr.trim();
    int dayIndex = dayStringToIndex(dayStr);
    if (dayIndex != -1) {
      newActiveDays[dayIndex] = true;
    } else {
      Serial.print("Unknown day string in response: ");
      Serial.println(dayStr);
    }
    searchPos = quoteEnd + 1;
  }

  memcpy(activeDays, newActiveDays, sizeof(activeDays));
  Serial.print("Active days updated to: ");
  const char* names[] = {"Sun","Mon","Tue","Wed","Thu","Fri","Sat"};
  for (int i = 0; i < 7; i++) {
    if (activeDays[i]) {
      Serial.print(names[i]);
      Serial.print(" ");
    }
  }
  Serial.println();
}

bool parseTimeString(const String& timeStr, int& outHour, int& outMinute) {
  int colonPos = timeStr.indexOf(":");
  if (colonPos == -1 || colonPos == 0 || colonPos >= timeStr.length() - 1) {
    return false;
  }
  String hourStr = timeStr.substring(0, colonPos);
  String minuteStr = timeStr.substring(colonPos + 1);
  hourStr.trim();
  minuteStr.trim();
  int h = hourStr.toInt();
  int m = minuteStr.toInt();
  if (h < 0 || h > 23 || m < 0 || m > 59) {
    return false;
  }
  outHour = h;
  outMinute = m;
  return true;
}

bool updateTimesFromResponse(const String& response) {
  int oldCount = alarmCount;
  int oldHours[MAX_ALARMS];
  int oldMinutes[MAX_ALARMS];
  for (int i = 0; i < MAX_ALARMS; i++) {
    oldHours[i] = alarmHours[i];
    oldMinutes[i] = alarmMinutes[i];
  }

  int timesIndex = response.indexOf("\"times\"");
  if (timesIndex == -1) {
    return false;
  }

  int bracketStart = response.indexOf("[", timesIndex);
  int bracketEnd = response.indexOf("]", bracketStart);
  if (bracketStart == -1 || bracketEnd == -1 || bracketEnd <= bracketStart) {
    Serial.println("Failed to parse times array, keeping existing schedule");
    return false;
  }

  int newCount = 0;
  int searchPos = bracketStart;
  while (true && newCount < MAX_ALARMS) {
    int quoteStart = response.indexOf("\"", searchPos);
    if (quoteStart == -1 || quoteStart > bracketEnd) break;
    int quoteEnd = response.indexOf("\"", quoteStart + 1);
    if (quoteEnd == -1 || quoteEnd > bracketEnd) break;

    String timeStr = response.substring(quoteStart + 1, quoteEnd);
    timeStr.trim();
    int h, m;
    if (parseTimeString(timeStr, h, m)) {
      alarmHours[newCount] = h;
      alarmMinutes[newCount] = m;
      newCount++;
    } else {
      Serial.print("Invalid time string in response: ");
      Serial.println(timeStr);
    }
    searchPos = quoteEnd + 1;
  }

  if (newCount > 0) {
    alarmCount = newCount;
    bool changed = (alarmCount != oldCount);
    for (int i = 0; i < alarmCount && !changed; i++) {
      if (alarmHours[i] != oldHours[i] || alarmMinutes[i] != oldMinutes[i]) {
        changed = true;
      }
    }

    if (changed) {
      for (int i = 0; i < MAX_ALARMS; i++) {
        alarmTriggeredToday[i] = false;
      }
      alarmDisabled = false;
    }

    ALARM_HOUR = alarmHours[0];
    ALARM_MINUTE = alarmMinutes[0];
    Serial.print("Alarm times updated (count=");
    Serial.print(alarmCount);
    Serial.print("): ");
    for (int i = 0; i < alarmCount; i++) {
      if (i > 0) Serial.print(", ");
      if (alarmHours[i] < 10) Serial.print("0");
      Serial.print(alarmHours[i]);
      Serial.print(":");
      if (alarmMinutes[i] < 10) Serial.print("0");
      Serial.print(alarmMinutes[i]);
    }
    Serial.println();
    alarmDisabled = false;
  } else {
    Serial.println("No valid times found in array, keeping existing schedule");
    return false;
  }
  
  return true;
}

void playMusicalTone() {
  static int melody[] = {
    NOTE_C4, NOTE_E4, NOTE_G4, NOTE_C5, NOTE_G4, NOTE_E4, NOTE_C4
  };
  static int noteDurations[] = {
    4, 4, 4, 4, 4, 4, 4
  };
  static int numNotes = sizeof(melody) / sizeof(melody[0]);
  
  if (!melodyPlaying) {
    melodyPlaying = true;
    currentNoteIndex = 0;
    lastNoteTime = millis();
    int noteDuration = 1000 / noteDurations[0];
    tone(BUZZER_PIN, melody[0], noteDuration);
    return;
  }
  
  unsigned long currentTime = millis();
  int noteDuration = 1000 / noteDurations[currentNoteIndex];
  int totalNoteTime = noteDuration * 1.3;
  
  if (currentTime - lastNoteTime >= totalNoteTime) {
    currentNoteIndex++;
    
    if (currentNoteIndex >= numNotes) {
      currentNoteIndex = 0;
    }
    
    lastNoteTime = currentTime;
    noteDuration = 1000 / noteDurations[currentNoteIndex];
    tone(BUZZER_PIN, melody[currentNoteIndex], noteDuration);
  }
}

void triggerAlarm(int hour, int minute) {
  alarmActive = true;
  lastTriggeredMinute = minute;
  lastTriggeredDay = getCurrentDayOfWeek();
  melodyPlaying = false;
  Serial.print("Alarm triggered at ");
  Serial.print(hour);
  Serial.print(":");
  if (minute < 10) Serial.print("0");
  Serial.println(minute);
}

void checkAlarmFromServer() {
  if (WiFi.status() != WL_CONNECTED) {
    return;
  }
  
  HTTPClient http;
  http.begin(alarmUrl);
  http.setTimeout(2000);
  
  Serial.print("Checking alarm time from: ");
  Serial.println(alarmUrl);
  
  int httpResponseCode = http.GET();
  Serial.print("HTTP Response code: ");
  Serial.println(httpResponseCode);
  
  if (httpResponseCode == HTTP_CODE_OK || httpResponseCode > 0) {
    String response = http.getString();
    response.trim();
    Serial.print("Alarm endpoint response: ");
    Serial.println(response);
    
    updateActiveDaysFromResponse(response);
    
    bool timesUpdated = updateTimesFromResponse(response);
    
    int timeIndex = timesUpdated ? -1 : response.indexOf("\"time\"");
    
    if (timeIndex != -1) {
      int colonIndex = response.indexOf(":", timeIndex);
      
      if (colonIndex != -1) {
        int quoteStart = colonIndex + 1;
        while (quoteStart < response.length() && 
               (response.charAt(quoteStart) == ' ' || response.charAt(quoteStart) == '\t')) {
          quoteStart++;
        }
        
        if (quoteStart < response.length() && response.charAt(quoteStart) == '"') {
          int quoteEnd = response.indexOf("\"", quoteStart + 1);
          
          if (quoteEnd != -1) {
            String timeStr = response.substring(quoteStart + 1, quoteEnd);
            timeStr.trim();
            
            int colonPos = timeStr.indexOf(":");
            if (colonPos != -1 && colonPos > 0 && colonPos < timeStr.length() - 1) {
              String hourStr = timeStr.substring(0, colonPos);
              String minuteStr = timeStr.substring(colonPos + 1);
              
              hourStr.trim();
              minuteStr.trim();
              
              int newHour = hourStr.toInt();
              int newMinute = minuteStr.toInt();
              
              if (newHour >= 0 && newHour < 24 && newMinute >= 0 && newMinute < 60) {
                bool changed = (alarmCount != 1 || alarmHours[0] != newHour || alarmMinutes[0] != newMinute);
                ALARM_HOUR = newHour;
                ALARM_MINUTE = newMinute;
                alarmHours[0] = newHour;
                alarmMinutes[0] = newMinute;
                alarmCount = 1;
                if (changed) {
                  for (int i = 0; i < MAX_ALARMS; i++) {
                    alarmTriggeredToday[i] = false;
                  }
                  alarmDisabled = false;
                }
                Serial.print("Alarm time updated to: ");
                if (ALARM_HOUR < 10) Serial.print("0");
                Serial.print(ALARM_HOUR);
                Serial.print(":");
                if (ALARM_MINUTE < 10) Serial.print("0");
                Serial.println(ALARM_MINUTE);
              } else {
                Serial.print("Invalid alarm time values: hour=");
                Serial.print(newHour);
                Serial.print(", minute=");
                Serial.println(newMinute);
              }
            } else {
              Serial.print("Failed to parse time format (expected HH:MM). timeStr='");
              Serial.print(timeStr);
              Serial.print("', colonPos=");
              Serial.println(colonPos);
            }
          } else {
            Serial.println("Failed to find closing quote for time value");
          }
        } else {
          Serial.print("Failed to find opening quote for time value. Char at ");
          Serial.print(quoteStart);
          Serial.print(" is '");
          if (quoteStart < response.length()) {
            Serial.print(response.charAt(quoteStart));
          }
          Serial.println("'");
        }
      } else {
        Serial.println("Failed to find colon after time field");
      }
    } else if (!timesUpdated) {
      Serial.println("Failed to find \"time\" field in response");
    }
  } else {
    Serial.print("Error fetching alarm time, code: ");
    Serial.println(httpResponseCode);
  }
  
  http.end();
}

void sendHistoryPost() {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("WiFi not connected, skipping POST request");
    return;
  }
  
  HTTPClient http;
  http.begin(serverUrl);
  http.addHeader("Content-Type", "application/json");
  
  int hour, minute, second;
  getCurrentTime(hour, minute, second);
  
  String jsonPayload = "{";
  jsonPayload += "\"hour\":" + String(hour) + ",";
  jsonPayload += "\"minute\":" + String(minute) + ",";
  jsonPayload += "\"second\":" + String(second) + ",";
  jsonPayload += "\"action\":\"alarm_stopped\"";
  jsonPayload += "}";
  
  Serial.print("Sending POST request to: ");
  Serial.println(serverUrl);
  Serial.print("Payload: ");
  Serial.println(jsonPayload);
  
  int httpResponseCode = http.POST(jsonPayload);
  
  if (httpResponseCode > 0) {
    Serial.print("HTTP Response code: ");
    Serial.println(httpResponseCode);
    String response = http.getString();
    Serial.println("Response: " + response);
  } else {
    Serial.print("Error code: ");
    Serial.println(httpResponseCode);
  }
  
  http.end();
}

void stopAlarm() {
  digitalWrite(LED_PIN, LOW);
  noTone(BUZZER_PIN);
  alarmActive = false;
  alarmDisabled = true;
  ledState = false;
  melodyPlaying = false;
  currentNoteIndex = 0;
  
  sendHistoryPost();
}

void blinkLED() {
  if (alarmActive) {
    unsigned long currentTime = millis();
    if (currentTime - lastLedBlink >= 500) {
      ledState = !ledState;
      digitalWrite(LED_PIN, ledState ? HIGH : LOW);
      lastLedBlink = currentTime;
    }
  }
}

void handleTouch() {
  uint8_t touched = cap.touched();
  currentTouchState = (touched != 0);
  
  if (currentTouchState && !lastTouchState) {
    delay(50);
    touched = cap.touched();
    if (touched != 0) {
      if (alarmActive) {
        Serial.println("Touch detected - alarm stopped!");
        stopAlarm();
      } else {
        Serial.println("Touch detected - alarm disabled!");
        alarmDisabled = true;
      }
    }
  }
  
  lastTouchState = currentTouchState;
}

void setAlarmOneMinuteAhead() {
  int currentHour, currentMinute, currentSecond;
  getCurrentTime(currentHour, currentMinute, currentSecond);
  
  ALARM_MINUTE = currentMinute + 1;
  ALARM_HOUR = currentHour;
  alarmHours[0] = ALARM_HOUR;
  alarmMinutes[0] = ALARM_MINUTE;
  alarmCount = 1;
  for (int i = 0; i < MAX_ALARMS; i++) {
    alarmTriggeredToday[i] = false;
  }
  
  if (ALARM_MINUTE >= 60) {
    ALARM_MINUTE = 0;
    ALARM_HOUR = (ALARM_HOUR + 1) % 24;
    alarmHours[0] = ALARM_HOUR;
    alarmMinutes[0] = ALARM_MINUTE;
  }
  
  Serial.print("Alarm set for: ");
  if (ALARM_HOUR < 10) Serial.print("0");
  Serial.print(ALARM_HOUR);
  Serial.print(":");
  if (ALARM_MINUTE < 10) Serial.print("0");
  Serial.println(ALARM_MINUTE);
}

void checkAlarm(int hour, int minute, int dayOfWeek) {
  if (dayOfWeek == -1) {
    return;
  }

  if (!activeDays[dayOfWeek]) {
    return;
  }

  for (int i = 0; i < alarmCount; i++) {
    if (!alarmActive && !alarmDisabled &&
        hour == alarmHours[i] &&
        minute == alarmMinutes[i] &&
        !alarmTriggeredToday[i]) {
      triggerAlarm(hour, minute);
      alarmTriggeredToday[i] = true;
    }
  }
}

void setup() {
  Serial.begin(9600);
  delay(1000);
  
  setupPins();
  
  if (connectWiFi()) {
    syncTime();
  }
  
  delay(2000);
  setAlarmOneMinuteAhead();
}

void loop() {
  unsigned long currentTimeMs = millis();
  int currentHour, currentMinute, currentSecond;
  int currentDay;
  
  getCurrentTime(currentHour, currentMinute, currentSecond);
  currentDay = getCurrentDayOfWeek();
  resetTriggeredForNewDay(currentDay);
  
  if (currentTimeMs - lastTimePrint >= 1000) {
    printTime(currentHour, currentMinute, currentSecond);
    lastTimePrint = currentTimeMs;
  }
  
  handleTouch();
  checkAlarm(currentHour, currentMinute, currentDay);
  blinkLED();
  
  if (alarmActive) {
    playMusicalTone();
  }
  
  if (currentTimeMs - lastAlarmCheck >= ALARM_CHECK_INTERVAL) {
    checkAlarmFromServer();
    lastAlarmCheck = currentTimeMs;
  }
  
  delay(10);
}
