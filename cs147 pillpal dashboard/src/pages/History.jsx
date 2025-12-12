import React, { useState, useEffect } from 'react'
import {
  Box,
  Container,
  VStack,
  Text,
  Heading,
  HStack,
} from '@chakra-ui/react'
import axios from 'axios'

const PASTEL_GREEN = '#B8E6B8'
const API_BASE_URL = '/api/backend'

function History() {
  const [history, setHistory] = useState([])
  const [streak, setStreak] = useState(0)
  const [loading, setLoading] = useState(true)

  // Fetch history from backend
  const fetchHistory = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/history`)
      // Convert backend format {Time, Date} to timestamp strings
      const timestamps = response.data.map((entry) => {
        // Combine Time (YYYY-MM-DD) and Date (HH:MM:SS) to create a timestamp
        // Backend stores in PST, so we create a date string and parse it
        const dateTimeString = `${entry.Time}T${entry.Date}`
        // Create a date object - JavaScript will interpret this as local time
        // We need to treat it as PST, so we'll create it as UTC and adjust
        const [year, month, day] = entry.Time.split('-').map(Number)
        const [hour, minute, second] = entry.Date.split(':').map(Number)
        // Create date in PST (UTC-8) - add 8 hours to get UTC equivalent
        const pstDate = new Date(year, month - 1, day, hour, minute, second || 0)
        // PST is UTC-8, so subtract 8 hours to get the actual UTC time
        const utcDate = new Date(pstDate.getTime())
        return utcDate.toISOString()
      })
      setHistory(timestamps)
      setStreak(calculateStreak(timestamps))
    } catch (error) {
      console.error('Error fetching history:', error)
      setHistory([])
      setStreak(0)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    // Initial fetch
    fetchHistory()

    // Set up polling to check for new history entries every 3 seconds
    // This will automatically update when an external server posts new data
    const intervalId = setInterval(() => {
      fetchHistory()
    }, 3000) // Poll every 3 seconds

    // Also refetch when window gains focus (user switches back to tab)
    const handleFocus = () => {
      fetchHistory()
    }
    window.addEventListener('focus', handleFocus)

    // Refetch when page becomes visible (user switches back to tab)
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        fetchHistory()
      }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)

    // Cleanup on unmount
    return () => {
      clearInterval(intervalId)
      window.removeEventListener('focus', handleFocus)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [])

  const calculateStreak = (timestamps) => {
    if (timestamps.length === 0) return 0

    // Sort timestamps by date (newest first)
    const sorted = [...timestamps].sort((a, b) => new Date(b) - new Date(a))
    
    let currentStreak = 0
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    // Check if there's a timestamp today
    const todayTimestamp = sorted.find((ts) => {
      const tsDate = new Date(ts)
      tsDate.setHours(0, 0, 0, 0)
      return tsDate.getTime() === today.getTime()
    })

    if (!todayTimestamp) {
      // If no timestamp today, check if there's one yesterday
      const yesterday = new Date(today)
      yesterday.setDate(yesterday.getDate() - 1)
      
      const yesterdayTimestamp = sorted.find((ts) => {
        const tsDate = new Date(ts)
        tsDate.setHours(0, 0, 0, 0)
        return tsDate.getTime() === yesterday.getTime()
      })

      if (!yesterdayTimestamp) {
        return 0
      }
      // Start counting from yesterday
      currentStreak = 1
      today.setDate(today.getDate() - 1)
    } else {
      currentStreak = 1
    }

    // Count consecutive days
    let checkDate = new Date(today)
    checkDate.setDate(checkDate.getDate() - 1)

    for (let i = 0; i < sorted.length; i++) {
      const tsDate = new Date(sorted[i])
      tsDate.setHours(0, 0, 0, 0)

      if (tsDate.getTime() === checkDate.getTime()) {
        currentStreak++
        checkDate.setDate(checkDate.getDate() - 1)
      } else if (tsDate.getTime() < checkDate.getTime()) {
        break
      }
    }

    return currentStreak
  }

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp)
    const now = new Date()
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)
    const timestampDate = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate()
    )

    let dateStr
    if (timestampDate.getTime() === today.getTime()) {
      dateStr = 'Today'
    } else if (timestampDate.getTime() === yesterday.getTime()) {
      dateStr = 'Yesterday'
    } else {
      dateStr = date.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    }

    const timeStr = date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    })

    return { dateStr, timeStr, fullDate: date }
  }

  // Sort history by date (newest first)
  const sortedHistory = [...history].sort((a, b) => new Date(b) - new Date(a))

  return (
    <Box
      minH="100vh"
      bgGradient="linear(to-br, #E8F5E8, #F0F9F0)"
      pb={8}
    >
      <Container maxW="container.md" pt={8}>
        <VStack spacing={6} align="stretch">
          {/* Streak Counter */}
          <HStack spacing={3} align="center">
            <Text fontSize="3xl">🔥</Text>
            <Text fontSize="2xl" fontWeight="bold" color="gray.700">
              {streak} day{streak !== 1 ? 's' : ''} streak
            </Text>
          </HStack>

          <Heading size="xl" color="gray.700" mb={2}>
            History
          </Heading>

          {/* History List */}
          <VStack
            spacing={4}
            align="stretch"
            maxH="calc(100vh - 250px)"
            overflowY="auto"
            pr={2}
            sx={{
              '&::-webkit-scrollbar': {
                width: '8px',
              },
              '&::-webkit-scrollbar-track': {
                background: 'transparent',
              },
              '&::-webkit-scrollbar-thumb': {
                background: PASTEL_GREEN,
                borderRadius: '4px',
              },
              '&::-webkit-scrollbar-thumb:hover': {
                background: '#A8D5A8',
              },
            }}
          >
            {loading ? (
              <Box
                bg="white"
                borderRadius="xl"
                p={8}
                textAlign="center"
                boxShadow="md"
              >
                <Text color="gray.500" fontSize="lg">
                  Loading history...
                </Text>
              </Box>
            ) : sortedHistory.length === 0 ? (
              <Box
                bg="white"
                borderRadius="xl"
                p={8}
                textAlign="center"
                boxShadow="md"
              >
                <Text color="gray.500" fontSize="lg">
                  No history yet. Set your first alarm to get started!
                </Text>
              </Box>
            ) : (
              sortedHistory.map((timestamp, index) => {
                const { dateStr, timeStr, fullDate } = formatTimestamp(timestamp)
                return (
                  <Box
                    key={index}
                    bg="white"
                    borderRadius="xl"
                    p={6}
                    boxShadow="md"
                    _hover={{
                      boxShadow: 'lg',
                      transform: 'translateY(-2px)',
                    }}
                    transition="all 0.2s"
                  >
                    <VStack align="start" spacing={2}>
                      <Text
                        fontSize="lg"
                        fontWeight="semibold"
                        color="gray.700"
                      >
                        {dateStr}
                      </Text>
                      <Text fontSize="md" color="gray.600">
                        {timeStr}
                      </Text>
                      <Text fontSize="xs" color="gray.400">
                        {fullDate.toLocaleString('en-US', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                          hour: 'numeric',
                          minute: '2-digit',
                          second: '2-digit',
                        })}
                      </Text>
                    </VStack>
                  </Box>
                )
              })
            )}
          </VStack>
        </VStack>
      </Container>
    </Box>
  )
}

export default History

