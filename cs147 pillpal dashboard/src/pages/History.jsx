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

  const fetchHistory = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/history`)
      const timestamps = response.data.map((entry) => {
        const dateTimeString = `${entry.Time}T${entry.Date}`
        const [year, month, day] = entry.Time.split('-').map(Number)
        const [hour, minute, second] = entry.Date.split(':').map(Number)
        const pstDate = new Date(year, month - 1, day, hour, minute, second || 0)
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
    fetchHistory()

    const intervalId = setInterval(() => {
      fetchHistory()
    }, 3000)

    const handleFocus = () => {
      fetchHistory()
    }
    window.addEventListener('focus', handleFocus)

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        fetchHistory()
      }
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      clearInterval(intervalId)
      window.removeEventListener('focus', handleFocus)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [])

  const calculateStreak = (timestamps) => {
    if (timestamps.length === 0) return 0

    const sorted = [...timestamps].sort((a, b) => new Date(b) - new Date(a))
    
    let currentStreak = 0
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const todayTimestamp = sorted.find((ts) => {
      const tsDate = new Date(ts)
      tsDate.setHours(0, 0, 0, 0)
      return tsDate.getTime() === today.getTime()
    })

    if (!todayTimestamp) {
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
      currentStreak = 1
      today.setDate(today.getDate() - 1)
    } else {
      currentStreak = 1
    }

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

  const sortedHistory = [...history].sort((a, b) => new Date(b) - new Date(a))

  return (
    <Box
      minH="100vh"
      bgGradient="linear(to-br, #E8F5E8, #F0F9F0)"
      pb={8}
    >
      <Container maxW="container.md" pt={8}>
        <VStack spacing={6} align="stretch">
          <HStack spacing={3} align="center">
            <Text fontSize="3xl">🔥</Text>
            <Text fontSize="2xl" fontWeight="bold" color="gray.700">
              {streak} day{streak !== 1 ? 's' : ''} streak
            </Text>
          </HStack>

          <Heading size="xl" color="gray.700" mb={2}>
            History
          </Heading>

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

