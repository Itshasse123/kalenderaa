import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'

function Login({ onRegister }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] =
    useState(false)
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  const [darkMode, setDarkMode] = useState(
    () =>
      localStorage.getItem('schema-theme') ===
      'dark'
  )

  useEffect(() => {
    document.documentElement.dataset.theme =
      darkMode ? 'dark' : 'light'
  }, [darkMode])

  const colors = darkMode
    ? {
        background: '#0d1420',
        surface: '#141e2f',
        border: '#2b3950',
        borderStrong: '#3b4b63',
        text: '#f4f7fb',
        muted: '#9aa8bb',
        input: '#111a29',
      }
    : {
        background: '#f5f6f8',
        surface: '#ffffff',
        border: '#ddd',
        borderStrong: '#ccc',
        text: '#222',
        muted: '#667085',
        input: '#ffffff',
      }

  const handleLogin = async (e) => {
    e.preventDefault()

    setLoading(true)
    setMessage('')

    const {
      error,
    } =
      await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })

    if (error) {
      setMessage(
        'Fel e-post eller lösenord.'
      )
    }

    setLoading(false)
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        background: colors.background,
        color: colors.text,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '390px',
        }}
      >
        <div
          style={{
            background: colors.surface,
            border: `1px solid ${colors.border}`,
            borderRadius: '12px',
            padding: '30px',
            boxShadow: darkMode
              ? '0 20px 50px rgba(0,0,0,.25)'
              : '0 15px 40px rgba(20,30,50,.08)',
          }}
        >
          <div
            style={{
              textAlign: 'center',
              marginBottom: '25px',
            }}
          >
            <div
              style={{
                width: '44px',
                height: '44px',
                margin: '0 auto 12px',
                borderRadius: '10px',
                background: '#293a54',
                color: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '12px',
                fontWeight: '900',
              }}
            >
              MS
            </div>

            <h1
              style={{
                margin: 0,
                fontSize: '26px',
                color: colors.text,
              }}
            >
              Logga in
            </h1>

            <p
              style={{
                margin: '7px 0 0',
                color: colors.muted,
                fontSize: '13px',
              }}
            >
              Logga in för att öppna ditt schema.
            </p>
          </div>

          <form
            onSubmit={handleLogin}
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <label
              style={{
                fontSize: '13px',
                fontWeight: '700',
                color: colors.text,
              }}
            >
              E-post

              <input
                type="email"
                placeholder="din@email.se"
                value={email}
                onChange={(e) =>
                  setEmail(e.target.value)
                }
                required
                autoComplete="email"
                style={{
                  width: '100%',
                  height: '44px',
                  marginTop: '6px',
                  boxSizing: 'border-box',
                  padding: '0 12px',
                  border: `1px solid ${colors.borderStrong}`,
                  borderRadius: '7px',
                  background: colors.input,
                  color: colors.text,
                  outline: 'none',
                  fontSize: '15px',
                }}
              />
            </label>

            <label
              style={{
                fontSize: '13px',
                fontWeight: '700',
                color: colors.text,
              }}
            >
              Lösenord

              <div
                style={{
                  position: 'relative',
                  marginTop: '6px',
                }}
              >
                <input
                  type={
                    showPassword
                      ? 'text'
                      : 'password'
                  }
                  placeholder="Ditt lösenord"
                  value={password}
                  onChange={(e) =>
                    setPassword(e.target.value)
                  }
                  required
                  autoComplete="current-password"
                  style={{
                    width: '100%',
                    height: '44px',
                    boxSizing: 'border-box',
                    padding:
                      '0 45px 0 12px',
                    border: `1px solid ${colors.borderStrong}`,
                    borderRadius: '7px',
                    background: colors.input,
                    color: colors.text,
                    outline: 'none',
                    fontSize: '15px',
                  }}
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowPassword(
                      (value) => !value
                    )
                  }
                  aria-label={
                    showPassword
                      ? 'Dölj lösenord'
                      : 'Visa lösenord'
                  }
                  style={{
                    position: 'absolute',
                    right: '5px',
                    top: '50%',
                    transform:
                      'translateY(-50%)',
                    width: '34px',
                    height: '34px',
                    border: 'none',
                    borderRadius: '6px',
                    background:
                      'transparent',
                    color: colors.text,
                    cursor: 'pointer',
                    fontSize: '17px',
                  }}
                >
                  {showPassword
                    ? '🙈'
                    : '👁️'}
                </button>
              </div>
            </label>

            <button
              type="submit"
              disabled={loading}
              style={{
                marginTop: '5px',
                height: '44px',
                borderRadius: '7px',
                border:
                  '1px solid #293a54',
                background: '#293a54',
                color: '#fff',
                cursor: loading
                  ? 'default'
                  : 'pointer',
                fontSize: '15px',
                fontWeight: '800',
                opacity: loading
                  ? 0.7
                  : 1,
              }}
            >
              {loading
                ? 'Loggar in...'
                : 'Logga in'}
            </button>
          </form>

          {message && (
            <div
              style={{
                marginTop: '14px',
                padding: '10px 12px',
                borderRadius: '7px',
                background: darkMode
                  ? '#2c1d22'
                  : '#fff3f3',
                border: darkMode
                  ? '1px solid #653d44'
                  : '1px solid #e1b7ba',
                color: darkMode
                  ? '#ff9b98'
                  : '#b42318',
                fontSize: '13px',
                textAlign: 'center',
              }}
            >
              {message}
            </div>
          )}

          <div
            style={{
              height: '1px',
              background: colors.border,
              margin: '22px 0',
            }}
          />

          <div
            style={{
              textAlign: 'center',
              color: colors.muted,
              fontSize: '13px',
            }}
          >
            Har du inget konto?
          </div>

          <button
            type="button"
            onClick={onRegister}
            style={{
              width: '100%',
              height: '42px',
              marginTop: '8px',
              borderRadius: '7px',
              border: `1px solid ${colors.borderStrong}`,
              background: colors.surface,
              color: colors.text,
              cursor: 'pointer',
              fontWeight: '700',
            }}
          >
            Skapa konto
          </button>
        </div>

        <button
          type="button"
          onClick={() =>
            setDarkMode(
              (value) => !value
            )
          }
          style={{
            display: 'block',
            width: '42px',
            height: '42px',
            margin: '14px auto 0',
            borderRadius: '8px',
            border: `1px solid ${colors.borderStrong}`,
            background: colors.surface,
            color: colors.text,
            cursor: 'pointer',
            fontSize: '18px',
          }}
        >
          {darkMode
            ? '☀️'
            : '🌙'}
        </button>
      </div>
    </div>
  )
}

export default Login