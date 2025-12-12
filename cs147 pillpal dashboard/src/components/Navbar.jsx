import React from 'react'
import { Box, HStack, Button, Text } from '@chakra-ui/react'
import { Link, useLocation } from 'react-router-dom'
import Logo from './Logo'

const PASTEL_GREEN = '#B8E6B8'

function Navbar() {
  const location = useLocation()

  return (
    <Box
      bg="white"
      boxShadow="sm"
      position="sticky"
      top={0}
      zIndex={1000}
      borderBottomWidth="1px"
      borderBottomColor="gray.200"
    >
      <HStack
        spacing={4}
        justify="space-between"
        align="center"
        px={6}
        py={4}
        maxW="container.xl"
        mx="auto"
      >
        <HStack spacing={3} align="center">
          <Text fontSize="xl" fontWeight="bold" color="gray.700">
            PillPal
          </Text>
        </HStack>
        <HStack spacing={2}>
          <Button
            as={Link}
            to="/"
            variant="ghost"
            borderRadius="full"
            color={location.pathname === '/' ? 'gray.800' : 'gray.600'}
            bg={location.pathname === '/' ? PASTEL_GREEN : 'transparent'}
            _hover={{
              bg: location.pathname === '/' ? '#A8D5A8' : 'gray.100',
            }}
            transition="all 0.2s"
          >
            Set Alarm
          </Button>
          <Button
            as={Link}
            to="/history"
            variant="ghost"
            borderRadius="full"
            color={location.pathname === '/history' ? 'gray.800' : 'gray.600'}
            bg={location.pathname === '/history' ? PASTEL_GREEN : 'transparent'}
            _hover={{
              bg: location.pathname === '/history' ? '#A8D5A8' : 'gray.100',
            }}
            transition="all 0.2s"
          >
            History
          </Button>
        </HStack>
      </HStack>
    </Box>
  )
}

export default Navbar

