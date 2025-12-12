import axios from 'axios'

const ESP32_BASE_URL = '/api/esp32'

const esp32Client = axios.create({
  baseURL: ESP32_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
})

export const getFromESP32 = async (endpoint = '/') => {
  try {
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint.slice(1) : endpoint
    const response = await esp32Client.get(cleanEndpoint)
    return response.data
  } catch (error) {
    console.error('Error fetching from ESP32:', error)
    if (error.response) {
      throw new Error(`HTTP error! status: ${error.response.status}, message: ${error.response.statusText}`)
    } else if (error.request) {
      throw new Error('No response from ESP32 device')
    } else {
      throw error
    }
  }
}

export const postToESP32 = async (endpoint = '', data = {}) => {
  try {
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint.slice(1) : endpoint
    const response = await esp32Client.post(cleanEndpoint, data)
    return response.data
  } catch (error) {
    console.error('Error posting to ESP32:', error)
    if (error.response) {
      throw new Error(`HTTP error! status: ${error.response.status}, message: ${error.response.statusText}`)
    } else if (error.request) {
      throw new Error('No response from ESP32 device')
    } else {
      throw error
    }
  }
}

