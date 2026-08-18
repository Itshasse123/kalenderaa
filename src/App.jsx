import { useEffect, useState } from 'react'
import './App.css'

import Login from './Login.jsx'
import RegisterTemp from './RegisterTemp.jsx'
import Home from './Home.jsx'

import { supabase } from './supabaseClient'

function App() {
  const [session, setSession] = useState(null)
  const [showRegister, setShowRegister] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const getSession = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession()

      setSession(session)
      setLoading(false)
    }

    getSession()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        setSession(newSession)
      }
    )

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  if (loading) {
    const darkMode =
      localStorage.getItem('schema-theme') === 'dark'

    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: darkMode
            ? '#0d1420'
            : '#f5f6f8',
          color: darkMode
            ? '#f4f7fb'
            : '#222',
          fontFamily:
            'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        }}
      >
        Laddar...
      </div>
    )
  }

  if (session) {
    return <Home />
  }

  if (showRegister) {
    return (
      <RegisterTemp
        onBackToLogin={() =>
          setShowRegister(false)
        }
      />
    )
  }

  return (
    <Login
      onRegister={() =>
        setShowRegister(true)
      }
    />
  )
}

export default App