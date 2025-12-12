import React from 'react'
import { Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import SetAlarm from './pages/SetAlarm'
import History from './pages/History'

function App() {
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<SetAlarm />} />
        <Route path="/history" element={<History />} />
      </Routes>
    </>
  )
}

export default App
