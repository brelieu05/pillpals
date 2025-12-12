import React, { useState, useEffect } from 'react'
import {
  Box,
  Container,
  Heading,
  VStack,
  HStack,
  Button,
  Text,
  useToast,
  Input,
  FormControl,
  FormLabel,
} from '@chakra-ui/react'
import axios from 'axios'
import Logo from '../components/Logo'
import { getFromESP32 } from '../services/esp32Service'

const API_BASE_URL = '/api/backend'

const DAYS_OF_WEEK = [
  { label: 'Sun', value: 'Sunday' },
  { label: 'Mon', value: 'Monday' },
  { label: 'Tue', value: 'Tuesday' },
  { label: 'Wed', value: 'Wednesday' },
  { label: 'Thu', value: 'Thursday' },
  { label: 'Fri', value: 'Friday' },
  { label: 'Sat', value: 'Saturday' },
]

const PASTEL_GREEN = '#B8E6B8'

function SetAlarm() {
  const [selectedDays, setSelectedDays] = useState([])
  const [timeInput, setTimeInput] = useState('')
  const [times, setTimes] = useState([])
  const [showTimePicker, setShowTimePicker] = useState(false)
  const [esp32Data, setEsp32Data] = useState(null)
  const [loading, setLoading] = useState(false)
  const [loadingAlarm, setLoadingAlarm] = useState(true)
  const toast = useToast()

  // Load saved alarm settings on component mount
  useEffect(() => {
    const fetchAlarm = async () => {
      try {
        setLoadingAlarm(true)
        const response = await axios.get(`${API_BASE_URL}/alarm`)
        if (response.data) {
          if (response.data.days && response.data.days.length > 0) {
            setSelectedDays(response.data.days)
          }
          if (response.data.times && response.data.times.length > 0) {
            setTimes(response.data.times)
            setShowTimePicker(true)
          }
        }
      } catch (error) {
        console.error('Error fetching alarm:', error)
        // Silently fail - user can set a new alarm
      } finally {
        setLoadingAlarm(false)
      }
    }

    fetchAlarm()
  }, [])

  // // Example: Fetch data from ESP32 on component mount
  // useEffect(() => {
  //   fetchESP32Data()
  // }, [])

  // const fetchESP32Data = async () => {
  //   setLoading(true)
  //   try {
  //     // Make GET request to ESP32 (empty string means root endpoint)
  //     const data = await getFromESP32('')
  //     setEsp32Data(data)
  //     toast({
  //       title: 'Data fetched successfully',
  //       description: 'Received data from ESP32',
  //       status: 'success',
  //       duration: 2000,
  //       isClosable: true,
  //     })
  //   } catch (error) {
  //     toast({
  //       title: 'Error fetching data',
  //       description: error.message || 'Failed to connect to ESP32',
  //       status: 'error',
  //       duration: 3000,
  //       isClosable: true,
  //     })
  //   } finally {
  //     setLoading(false)
  //   }
  // }

  const toggleDay = (day) => {
    setSelectedDays((prev) =>
      prev.includes(day)
        ? prev.filter((d) => d !== day)
        : [...prev, day]
    )
  }

  const handleDaySelectionComplete = () => {
    if (selectedDays.length === 0) {
      toast({
        title: 'Please select at least one day',
        status: 'warning',
        duration: 2000,
        isClosable: true,
      })
      return
    }
    setShowTimePicker(true)
  }

  const addTime = () => {
    if (!timeInput) {
      toast({
        title: 'Please select a time',
        status: 'warning',
        duration: 2000,
        isClosable: true,
      })
      return
    }

    if (times.includes(timeInput)) {
      toast({
        title: 'Time already added',
        status: 'info',
        duration: 2000,
        isClosable: true,
      })
      return
    }

    setTimes((prev) => [...prev, timeInput].sort())
    setTimeInput('')
  }

  const removeTime = (timeToRemove) => {
    setTimes((prev) => prev.filter((t) => t !== timeToRemove))
  }

  const handleSetAlarm = async () => {
    if (selectedDays.length === 0) {
      toast({
        title: 'Please select at least one day',
        status: 'warning',
        duration: 2000,
        isClosable: true,
      })
      return
    }

    if (times.length === 0) {
      toast({
        title: 'Please add at least one time',
        status: 'warning',
        duration: 2000,
        isClosable: true,
      })
      return
    }

    const dayLabels = selectedDays
      .map((day) => DAYS_OF_WEEK.find((d) => d.value === day)?.label)
      .join(', ')

    try {
      // Save alarm to backend
      console.log({
        days: selectedDays,
        times: times
      })
      await axios.post(`${API_BASE_URL}/alarm`, {
        days: selectedDays,
        times: times
      })

      toast({
        title: 'Alarm Set!',
        description: `Alarm set for ${dayLabels} at ${times.join(', ')}`,
        status: 'success',
        duration: 4000,
        isClosable: true,
      })
    } catch (error) {
      console.error('Error saving alarm:', error)
      toast({
        title: 'Error',
        description: 'Failed to save alarm. Please try again.',
        status: 'error',
        duration: 3000,
        isClosable: true,
      })
      return
    }

    // Reset form
    setSelectedDays([])
    setTimes([])
    setTimeInput('')
    setShowTimePicker(false)
  }

  const handleReset = () => {
    setSelectedDays([])
    setTimes([])
    setTimeInput('')
    setShowTimePicker(false)
  }

  return (
    <Box
      minH="100vh"
      bgGradient="linear(to-br, #E8F5E8, #F0F9F0)"
      display="flex"
      alignItems="center"
      justifyContent="center"
      py={12}
    >
      <Container maxW="container.md">
        <VStack spacing={8} align="stretch">
          <VStack textAlign="center" mb={4}>
            <HStack>
            
            <Box pb={4}>
              <Logo size={100} />
            </Box>
                <Heading
                  size="2xl"
                  color="gray.700"
                  mb={2}
                  fontWeight="semibold"
                  >
                  PillPal Alarm
                </Heading>
                <Box pb={4}>
              <Logo size={100} />
            </Box>
              </HStack>
            <Text color="gray.600" fontSize="lg">
              Set your medication reminder
            </Text>
            {/* <HStack spacing={4} mt={4}>
              <Button
                onClick={fetchESP32Data}
                isLoading={loading}
                size="sm"
                colorScheme="blue"
                variant="outline"
              >
                Fetch ESP32 Data
              </Button>
              {esp32Data && (
                <Text fontSize="sm" color="gray.500">
                  Last fetched: {JSON.stringify(esp32Data).substring(0, 50)}...
                </Text>
              )}
            </HStack> */}
          </VStack>

          {!showTimePicker ? (
            <>
              <Box>
                <Text
                  fontSize="xl"
                  fontWeight="medium"
                  color="gray.700"
                  mb={6}
                  textAlign="center"
                >
                  Select days for your alarm
                </Text>
                <HStack
                  spacing={4}
                  justify="center"
                  flexWrap="wrap"
                  gap={4}
                >
                  {DAYS_OF_WEEK.map((day) => {
                    const isSelected = selectedDays.includes(day.value)
                    return (
                      <Button
                        key={day.value}
                        onClick={() => toggleDay(day.value)}
                        w="80px"
                        h="80px"
                        borderRadius="full"
                        bg={isSelected ? PASTEL_GREEN : 'white'}
                        color={isSelected ? 'gray.800' : 'gray.600'}
                        borderWidth="3px"
                        borderColor={isSelected ? '#9FD99F' : 'gray.200'}
                        fontSize="lg"
                        fontWeight="semibold"
                        _hover={{
                          transform: 'scale(1.1)',
                          borderColor: PASTEL_GREEN,
                        }}
                        transition="all 0.2s"
                        boxShadow="md"
                      >
                        {day.label}
                      </Button>
                    )
                  })}
                </HStack>
              </Box>

              <Box textAlign="center" mt={8}>
                <Button
                  onClick={handleDaySelectionComplete}
                  size="lg"
                  borderRadius="full"
                  px={8}
                  py={6}
                  fontSize="lg"
                  fontWeight="semibold"
                  bg={PASTEL_GREEN}
                  color="gray.800"
                  _hover={{
                    transform: 'scale(1.05)',
                    boxShadow: 'xl',
                    bg: '#A8D5A8',
                  }}
                  transition="all 0.2s"
                  boxShadow="lg"
                >
                  Continue to Time Selection
                </Button>
              </Box>
            </>
          ) : (
            <>
              <Box>
                <Text
                  fontSize="xl"
                  fontWeight="medium"
                  color="gray.700"
                  mb={6}
                  textAlign="center"
                >
                  Selected Days
                </Text>
                <HStack
                  spacing={3}
                  justify="center"
                  flexWrap="wrap"
                  gap={3}
                  mb={8}
                >
                  {selectedDays.map((day) => {
                    const dayInfo = DAYS_OF_WEEK.find((d) => d.value === day)
                    return (
                      <Box
                        key={day}
                        w="60px"
                        h="60px"
                        borderRadius="full"
                        bg={PASTEL_GREEN}
                        display="flex"
                        alignItems="center"
                        justifyContent="center"
                        borderWidth="2px"
                        borderColor="#9FD99F"
                        fontSize="sm"
                        fontWeight="semibold"
                        color="gray.800"
                        boxShadow="sm"
                      >
                        {dayInfo.label}
                      </Box>
                    )
                  })}
                </HStack>
              </Box>

              <Box
                bg="white"
                borderRadius="2xl"
                p={8}
                boxShadow="xl"
                maxW="400px"
                mx="auto"
              >
                <FormControl>
                  <FormLabel
                    fontSize="lg"
                    fontWeight="semibold"
                    color="gray.700"
                    textAlign="center"
                    mb={4}
                  >
                    Add Times
                  </FormLabel>
                  <Input
                    type="time"
                    value={timeInput}
                    onChange={(e) => setTimeInput(e.target.value)}
                    size="lg"
                    borderRadius="full"
                    borderWidth="2px"
                    borderColor="gray.200"
                    _focus={{
                      borderColor: PASTEL_GREEN,
                      boxShadow: '0 0 0 1px #B8E6B8',
                    }}
                    fontSize="xl"
                    textAlign="center"
                    fontWeight="semibold"
                  />
                  <Button
                    mt={4}
                    width="full"
                    colorScheme="green"
                    borderRadius="full"
                    onClick={addTime}
                  >
                    Add Time
                  </Button>
                </FormControl>

                {times.length > 0 && (
                  <VStack align="stretch" spacing={3} mt={6}>
                    <Text fontWeight="semibold" color="gray.700">
                      Times Added
                    </Text>
                    <Box>
                      <HStack spacing={3} flexWrap="wrap">
                        {times.map((t) => (
                          <HStack
                            key={t}
                            spacing={2}
                            px={3}
                            py={2}
                            bg="#F5FBF5"
                            borderRadius="full"
                            border="1px solid #DCECDC"
                            mb={2}
                          >
                            <Text fontWeight="semibold" color="gray.700">
                              {t}
                            </Text>
                            <Button
                              size="xs"
                              variant="ghost"
                              colorScheme="red"
                              onClick={() => removeTime(t)}
                            >
                              ✕
                            </Button>
                          </HStack>
                        ))}
                      </HStack>
                    </Box>
                  </VStack>
                )}
              </Box>

              <VStack spacing={4} mt={6}>
                <Button
                  onClick={handleSetAlarm}
                  size="lg"
                  colorScheme="green"
                  borderRadius="full"
                  px={10}
                  py={6}
                  fontSize="lg"
                  fontWeight="semibold"
                  bg={PASTEL_GREEN}
                  transition="all 0.2s"
                  boxShadow="lg"
                  w="full"
                  maxW="300px"
                  color="gray.800"
                >
                  Set Alarm
                </Button>
                <Button
                  onClick={handleReset}
                  size="md"
                  variant="ghost"
                  borderRadius="full"
                  color="gray.600"
                  _hover={{
                    bg: 'gray.100',
                  }}
                >
                  Start Over
                </Button>
              </VStack>
            </>
          )}
        </VStack>
      </Container>
    </Box>
  )
}

export default SetAlarm

