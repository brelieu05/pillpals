/**
 * Service for communicating with ESP32 device
 * Uses Vite proxy to avoid CORS issues
 */

import axios from 'axios'

const ESP32_BASE_URL = '/api/esp32'

// Create axios instance with default config
const esp32Client = axios.create({
  baseURL: ESP32_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000, // 10 second timeout
})

/**
 * Makes a GET request to the ESP32 device
 * @param {string} endpoint - The endpoint path (e.g., '/data', '/status')
 * @returns {Promise<any>} The response data from the ESP32
 */
export const getFromESP32 = async (endpoint = '/') => {
  try {
    // Remove leading slash if present to avoid double slashes
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint.slice(1) : endpoint
    const response = await esp32Client.get(cleanEndpoint)
    return response.data
  } catch (error) {
    console.error('Error fetching from ESP32:', error)
    if (error.response) {
      // Server responded with error status
      throw new Error(`HTTP error! status: ${error.response.status}, message: ${error.response.statusText}`)
    } else if (error.request) {
      // Request made but no response received
      throw new Error('No response from ESP32 device')
    } else {
      // Error setting up request
      throw error
    }
  }
}

/**
 * Makes a POST request to the ESP32 device
 * @param {string} endpoint - The endpoint path
 * @param {object} data - The data to send
 * @returns {Promise<any>} The response data from the ESP32
 */
export const postToESP32 = async (endpoint = '', data = {}) => {
  try {
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint.slice(1) : endpoint
    const response = await esp32Client.post(cleanEndpoint, data)
    return response.data
  } catch (error) {
    console.error('Error posting to ESP32:', error)
    if (error.response) {
      // Server responded with error status
      throw new Error(`HTTP error! status: ${error.response.status}, message: ${error.response.statusText}`)
    } else if (error.request) {
      // Request made but no response received
      throw new Error('No response from ESP32 device')
    } else {
      // Error setting up request
      throw error
    }
  }
}

