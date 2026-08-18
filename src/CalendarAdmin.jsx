import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'

function CalendarAdmin({ onBack }) {
  const [members, setMembers] = useState([])
  const [calendars, setCalendars] = useState([])
  const [selectedCalendarId, setSelectedCalendarId] =
    useState(null)

  const [showCreateCalendar, setShowCreateCalendar] =
    useState(false)

  const [newCalendarName, setNewCalendarName] =
    useState('')

  const [email, setEmail] = useState('')
  const [role, setRole] = useState('elev')

  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [creatingCalendar, setCreatingCalendar] =
    useState(false)

  const [darkMode, setDarkMode] = useState(
    () =>
      localStorage.getItem('schema-theme') === 'dark'
  )

  useEffect(() => {
    document.documentElement.dataset.theme =
      darkMode ? 'dark' : 'light'

    localStorage.setItem(
      'schema-theme',
      darkMode ? 'dark' : 'light'
    )
  }, [darkMode])

  const colors = darkMode
    ? {
        background: '#0d1420',
        surface: '#141e2f',
        surfaceSoft: '#1b2639',
        border: '#2b3950',
        borderLight: '#3b4b63',
        text: '#f4f7fb',
        muted: '#9aa8bb',
        input: '#141e2f',
        button: '#1b2639',
      }
    : {
        background: '#f5f6f8',
        surface: '#ffffff',
        surfaceSoft: '#fafbfc',
        border: '#ddd',
        borderLight: '#ccc',
        text: '#222',
        muted: '#666',
        input: '#ffffff',
        button: '#f8fafc',
      }

  const roleLabel = (value) => {
    switch (value) {
      case 'kalenderansvarig':
        return 'Kalenderansvarig'

      case 'klassansvarig':
        return 'Klassansvarig'

      case 'lärare':
        return 'Lärare'

      default:
        return 'Elev'
    }
  }

  const loadCalendars = async () => {
    const { data, error } =
      await supabase.rpc(
        'app_get_my_calendars'
      )

    if (error) {
      console.error(
        'Kunde inte hämta kalendrar:',
        error
      )
      setMessage(error.message)
      return
    }

    const loadedCalendars = data || []

    setCalendars(
      loadedCalendars
    )

    if (
      loadedCalendars.length > 0 &&
      !selectedCalendarId
    ) {
      setSelectedCalendarId(
        loadedCalendars[0].calendar_id
      )
    }
  }

  const loadMembers = async () => {
    if (!selectedCalendarId) {
      setMembers([])
      return
    }

    const { data, error } =
      await supabase.rpc(
        'get_calendar_members_for_calendar',
        {
          target_calendar_id:
            selectedCalendarId,
        }
      )

    if (error) {
      console.error(
        'Kunde inte hämta medlemmar:',
        error
      )
      setMessage(error.message)
      return
    }

    setMembers(
      data || []
    )
  }

  useEffect(() => {
    loadCalendars()
  }, [])

  useEffect(() => {
    loadMembers()
  }, [selectedCalendarId])

  const selectedCalendar =
    calendars.find(
      (calendar) =>
        calendar.calendar_id ===
        selectedCalendarId
    )

  const isPersonalCalendar =
    selectedCalendar?.calendar_name
      ?.trim()
      .toLowerCase() ===
    'min kalender'

  const handleCreateCalendar =
    async () => {
      const name =
        newCalendarName.trim()

      if (!name) {
        setMessage(
          'Skriv ett namn på kalendern.'
        )
        return
      }

      if (
        name.toLowerCase() ===
        'min kalender'
      ) {
        setMessage(
          'Namnet "Min kalender" är reserverat för personliga kalendrar.'
        )
        return
      }

      setCreatingCalendar(true)
      setMessage('')

      const {
        data,
        error,
      } =
        await supabase.rpc(
          'app_create_calendar',
          {
            target_name:
              name,
          }
        )

      if (error) {
        setMessage(
          error.message
        )
        setCreatingCalendar(false)
        return
      }

      setNewCalendarName('')
      setShowCreateCalendar(false)

      const {
        data: updatedCalendars,
        error:
          calendarError,
      } =
        await supabase.rpc(
          'app_get_my_calendars'
        )

      if (calendarError) {
        setMessage(
          calendarError.message
        )
        setCreatingCalendar(false)
        return
      }

      setCalendars(
        updatedCalendars || []
      )

      if (data) {
        setSelectedCalendarId(
          data
        )
      }

      setMessage(
        `Kalendern "${name}" har skapats.`
      )

      setCreatingCalendar(false)
    }

  const handleAddMember =
    async (e) => {
      e.preventDefault()

      if (isPersonalCalendar) {
        setMessage(
          'Min kalender är personlig och kan inte ha medlemmar.'
        )
        return
      }

      if (!selectedCalendarId) {
        setMessage(
          'Välj en kalender först.'
        )
        return
      }

      if (!email.trim()) {
        setMessage(
          'Skriv en e-postadress.'
        )
        return
      }

      setLoading(true)
      setMessage('')

      const {
        error,
      } =
        await supabase.rpc(
          'app_add_member_to_calendar',
          {
            target_calendar_id:
              selectedCalendarId,
            target_email:
              email.trim(),
            target_role:
              role,
          }
        )

      if (error) {
        setMessage(
          error.message
        )
      } else {
        setMessage(
          `${roleLabel(role)} har lagts till i kalendern.`
        )

        setEmail('')
        setRole('elev')

        await loadMembers()
      }

      setLoading(false)
    }

  const handleRoleChange =
    async (
      userId,
      newRole
    ) => {
      if (isPersonalCalendar) {
        return
      }

      setMessage('')

      const {
        error,
      } =
        await supabase.rpc(
          'update_calendar_member_role',
          {
            target_user_id:
              userId,
            target_role:
              newRole,
          }
        )

      if (error) {
        setMessage(
          error.message
        )
        return
      }

      setMessage(
        `Rollen har ändrats till ${roleLabel(newRole)}.`
      )

      await loadMembers()
    }

  const handleRemove =
    async (userId) => {
      if (isPersonalCalendar) {
        return
      }

      const confirmed =
        window.confirm(
          'Vill du ta bort personen från kalendern?'
        )

      if (!confirmed) {
        return
      }

      setMessage('')

      const {
        error,
      } =
        await supabase.rpc(
          'remove_calendar_member',
          {
            target_user_id:
              userId,
          }
        )

      if (error) {
        setMessage(
          error.message
        )
        return
      }

      setMessage(
        'Personen har tagits bort från kalendern.'
      )

      await loadMembers()
    }

  return (
    <div
      style={{
        minHeight: '100vh',
        background:
          colors.background,
        color:
          colors.text,
      }}
    >
      <header
        style={{
          minHeight: '70px',
          background:
            colors.surface,
          borderBottom:
            `1px solid ${colors.border}`,
          display:
            'flex',
          alignItems:
            'center',
          justifyContent:
            'space-between',
          padding:
            '0 30px',
          boxSizing:
            'border-box',
          gap:
            '15px',
        }}
      >
        <div>
          <h1
            style={{
              margin: 0,
              color:
                colors.text,
              fontSize:
                '22px',
            }}
          >
            Administrera kalender
          </h1>

          <div
            style={{
              marginTop:
                '3px',
              color:
                colors.muted,
              fontSize:
                '13px',
            }}
          >
            Hantera gemensamma klasskalendrar
          </div>
        </div>

        <div
          style={{
            display:
              'flex',
            gap:
              '9px',
            alignItems:
              'center',
          }}
        >
          <button
            type="button"
            onClick={() =>
              setDarkMode(
                (value) =>
                  !value
              )
            }
            style={{
              width:
                '42px',
              height:
                '42px',
              borderRadius:
                '9px',
              border:
                `1px solid ${colors.borderLight}`,
              background:
                colors.surfaceSoft,
              color:
                colors.text,
              cursor:
                'pointer',
              fontSize:
                '20px',
            }}
          >
            {darkMode
              ? '☀️'
              : '🌙'}
          </button>

          <button
            type="button"
            onClick={
              onBack
            }
            style={{
              height:
                '42px',
              padding:
                '0 16px',
              borderRadius:
                '8px',
              border:
                `1px solid ${colors.borderLight}`,
              background:
                colors.surface,
              color:
                colors.text,
              cursor:
                'pointer',
              fontWeight:
                '700',
            }}
          >
            ← Tillbaka
          </button>
        </div>
      </header>

      <main
        style={{
          width:
            '100%',
          maxWidth:
            '1100px',
          margin:
            '0 auto',
          padding:
            '30px',
          boxSizing:
            'border-box',
        }}
      >
        {/* KALENDRAR */}
        <section
          style={{
            background:
              colors.surface,
            border:
              `1px solid ${colors.border}`,
            borderRadius:
              '12px',
            padding:
              '20px',
            marginBottom:
              '18px',
          }}
        >
          <div
            style={{
              display:
                'flex',
              alignItems:
                'center',
              justifyContent:
                'space-between',
              gap:
                '15px',
              flexWrap:
                'wrap',
            }}
          >
            <div>
              <div
                style={{
                  fontSize:
                    '11px',
                  fontWeight:
                    '900',
                  letterSpacing:
                    '0.1em',
                  color:
                    colors.muted,
                  marginBottom:
                    '7px',
                }}
              >
                KALENDER
              </div>

              <select
                value={
                  selectedCalendarId ||
                  ''
                }
                onChange={(e) =>
                  setSelectedCalendarId(
                    e.target
                      .value
                  )
                }
                style={{
                  minWidth:
                    '260px',
                  height:
                    '44px',
                  padding:
                    '0 12px',
                  border:
                    `1px solid ${colors.borderLight}`,
                  borderRadius:
                    '8px',
                  background:
                    colors.input,
                  color:
                    colors.text,
                  outline:
                    'none',
                }}
              >
                {calendars.map(
                  (
                    calendar
                  ) => (
                    <option
                      key={
                        calendar.calendar_id
                      }
                      value={
                        calendar.calendar_id
                      }
                    >
                      {
                        calendar.calendar_name
                      }
                    </option>
                  )
                )}
              </select>
            </div>

            <button
              type="button"
              onClick={() =>
                setShowCreateCalendar(
                  (value) =>
                    !value
                )
              }
              style={{
                height:
                  '42px',
                padding:
                  '0 16px',
                borderRadius:
                  '9px',
                border:
                  `1px solid ${colors.borderLight}`,
                background:
                  colors.surfaceSoft,
                color:
                  colors.text,
                cursor:
                  'pointer',
                fontWeight:
                  '700',
              }}
            >
              ＋ Skapa ny kalender
            </button>
          </div>

          {isPersonalCalendar && (
            <div
              style={{
                marginTop:
                  '15px',
                padding:
                  '12px 14px',
                borderRadius:
                  '8px',
                background:
                  colors.surfaceSoft,
                color:
                  colors.muted,
                fontSize:
                  '13px',
              }}
            >
              🔒{' '}
              <strong
                style={{
                  color:
                    colors.text,
                }}
              >
                Min kalender
              </strong>{' '}
              är personlig och kan inte delas.
            </div>
          )}

          {showCreateCalendar && (
            <div
              style={{
                marginTop:
                  '16px',
                padding:
                  '16px',
                border:
                  `1px solid ${colors.border}`,
                borderRadius:
                  '10px',
                background:
                  colors.surfaceSoft,
              }}
            >
              <strong>
                Skapa ny gemensam kalender
              </strong>

              <div
                style={{
                  marginTop:
                    '5px',
                  marginBottom:
                    '12px',
                  color:
                    colors.muted,
                  fontSize:
                    '13px',
                }}
              >
                T.ex. 9A, 9B eller 8C.
              </div>

              <div
                style={{
                  display:
                    'flex',
                  gap:
                    '8px',
                  flexWrap:
                    'wrap',
                }}
              >
                <input
                  type="text"
                  value={
                    newCalendarName
                  }
                  onChange={(e) =>
                    setNewCalendarName(
                      e.target
                        .value
                    )
                  }
                  placeholder="Kalendernamn"
                  style={{
                    flex:
                      '1 1 250px',
                    height:
                      '44px',
                    padding:
                      '0 12px',
                    border:
                      `1px solid ${colors.borderLight}`,
                    borderRadius:
                      '8px',
                    background:
                      colors.input,
                    color:
                      colors.text,
                  }}
                />

                <button
                  type="button"
                  onClick={
                    handleCreateCalendar
                  }
                  disabled={
                    creatingCalendar
                  }
                  style={{
                    height:
                      '44px',
                    padding:
                      '0 18px',
                    border:
                      'none',
                    borderRadius:
                      '8px',
                    background:
                      '#293a54',
                    color:
                      '#fff',
                    cursor:
                      'pointer',
                    fontWeight:
                      '700',
                  }}
                >
                  {creatingCalendar
                    ? 'Skapar...'
                    : 'Skapa'}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setShowCreateCalendar(
                      false
                    )
                  }
                  style={{
                    height:
                      '44px',
                    padding:
                      '0 15px',
                    borderRadius:
                      '8px',
                    border:
                      `1px solid ${colors.borderLight}`,
                    background:
                      colors.surface,
                    color:
                      colors.text,
                    cursor:
                      'pointer',
                    fontWeight:
                      '700',
                  }}
                >
                  Avbryt
                </button>
              </div>
            </div>
          )}
        </section>

        {/* MEDLEMMAR */}
        {!isPersonalCalendar && (
          <>
            <section
              style={{
                background:
                  colors.surface,
                border:
                  `1px solid ${colors.border}`,
                borderRadius:
                  '12px',
                padding:
                  '20px',
                marginBottom:
                  '18px',
              }}
            >
              <h2
                style={{
                  margin:
                    '0 0 5px',
                  fontSize:
                    '20px',
                }}
              >
                Lägg till medlem
              </h2>

              <p
                style={{
                  margin:
                    '0 0 16px',
                  color:
                    colors.muted,
                  fontSize:
                    '13px',
                }}
              >
                Välj vilken roll personen ska ha i kalendern.
              </p>

              <form
                onSubmit={
                  handleAddMember
                }
                style={{
                  display:
                    'grid',
                  gridTemplateColumns:
                    'minmax(0, 1fr) 200px auto',
                  gap:
                    '10px',
                }}
              >
                <input
                  type="email"
                  placeholder="E-postadress"
                  value={
                    email
                  }
                  onChange={(e) =>
                    setEmail(
                      e.target
                        .value
                    )
                  }
                  required
                  style={{
                    height:
                      '44px',
                    padding:
                      '0 12px',
                    border:
                      `1px solid ${colors.borderLight}`,
                    borderRadius:
                      '8px',
                    background:
                      colors.input,
                    color:
                      colors.text,
                    outline:
                      'none',
                  }}
                />

                <select
                  value={
                    role
                  }
                  onChange={(e) =>
                    setRole(
                      e.target
                        .value
                    )
                  }
                  style={{
                    height:
                      '44px',
                    padding:
                      '0 10px',
                    border:
                      `1px solid ${colors.borderLight}`,
                    borderRadius:
                      '8px',
                    background:
                      colors.input,
                    color:
                      colors.text,
                    outline:
                      'none',
                  }}
                >
                  <option value="elev">
                    Elev
                  </option>

                  <option value="lärare">
                    Lärare
                  </option>

                  <option value="klassansvarig">
                    Klassansvarig
                  </option>
                </select>

                <button
                  type="submit"
                  disabled={
                    loading
                  }
                  style={{
                    height:
                      '44px',
                    padding:
                      '0 18px',
                    border:
                      'none',
                    borderRadius:
                      '8px',
                    background:
                      '#293a54',
                    color:
                      '#fff',
                    cursor:
                      'pointer',
                    fontWeight:
                      '800',
                    opacity:
                      loading
                        ? 0.7
                        : 1,
                  }}
                >
                  {loading
                    ? 'Lägger till...'
                    : 'Lägg till'}
                </button>
              </form>
            </section>

            <section
              style={{
                background:
                  colors.surface,
                border:
                  `1px solid ${colors.border}`,
                borderRadius:
                  '12px',
                overflow:
                  'hidden',
              }}
            >
              <div
                style={{
                  padding:
                    '20px 22px',
                  borderBottom:
                    `1px solid ${colors.border}`,
                }}
              >
                <h2
                  style={{
                    margin:
                      0,
                    fontSize:
                      '20px',
                  }}
                >
                  Medlemmar
                </h2>
              </div>

              {members.length === 0 ? (
                <div
                  style={{
                    padding:
                      '30px 22px',
                    color:
                      colors.muted,
                    fontSize:
                      '14px',
                  }}
                >
                  Inga medlemmar hittades.
                </div>
              ) : (
                members.map(
                  (
                    member
                  ) => (
                    <div
                      key={
                        member.user_id
                      }
                      style={{
                        display:
                          'grid',
                        gridTemplateColumns:
                          'minmax(0, 1fr) 200px 90px',
                        gap:
                          '15px',
                        alignItems:
                          'center',
                        padding:
                          '15px 22px',
                        borderBottom:
                          `1px solid ${colors.border}`,
                      }}
                    >
                      <div
                        style={{
                          minWidth:
                            0,
                        }}
                      >
                        <strong
                          style={{
                            display:
                              'block',
                            color:
                              colors.text,
                          }}
                        >
                          {member.name ||
                            member.email ||
                            'Användare'}
                        </strong>

                        {member.email && (
                          <span
                            style={{
                              display:
                                'block',
                              marginTop:
                                '3px',
                              color:
                                colors.muted,
                              fontSize:
                                '12px',
                              overflowWrap:
                                'anywhere',
                            }}
                          >
                            {
                              member.email
                            }
                          </span>
                        )}
                      </div>

                      {member.role ===
                      'kalenderansvarig' ? (
                        <div
                          style={{
                            height:
                              '38px',
                            display:
                              'flex',
                            alignItems:
                              'center',
                            padding:
                              '0 10px',
                            borderRadius:
                              '8px',
                            background:
                              colors.surfaceSoft,
                            color:
                              colors.muted,
                            fontSize:
                              '12px',
                            fontWeight:
                              '700',
                          }}
                        >
                          Kalenderansvarig
                        </div>
                      ) : (
                        <select
                          value={
                            member.role ||
                            'elev'
                          }
                          onChange={(
                            e
                          ) =>
                            handleRoleChange(
                              member.user_id,
                              e.target
                                .value
                            )
                          }
                          style={{
                            height:
                              '38px',
                            padding:
                              '0 9px',
                            border:
                              `1px solid ${colors.borderLight}`,
                            borderRadius:
                              '8px',
                            background:
                              colors.input,
                            color:
                              colors.text,
                            outline:
                              'none',
                          }}
                        >
                          <option value="elev">
                            Elev
                          </option>

                          <option value="lärare">
                            Lärare
                          </option>

                          <option value="klassansvarig">
                            Klassansvarig
                          </option>
                        </select>
                      )}

                      {member.role ===
                      'kalenderansvarig' ? (
                        <span />
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            handleRemove(
                              member.user_id
                            )
                          }
                          style={{
                            height:
                              '38px',
                            border:
                              `1px solid ${colors.borderLight}`,
                            borderRadius:
                              '8px',
                            background:
                              colors.surface,
                            color:
                              colors.text,
                            cursor:
                              'pointer',
                            fontWeight:
                              '700',
                          }}
                        >
                          Ta bort
                        </button>
                      )}
                    </div>
                  )
                )
              )}
            </section>
          </>
        )}

        {message && (
          <div
            style={{
              marginTop:
                '15px',
              padding:
                '12px 14px',
              borderRadius:
                '8px',
              background:
                colors.surface,
              border:
                `1px solid ${colors.border}`,
              color:
                colors.text,
              fontSize:
                '13px',
            }}
          >
            {message}
          </div>
        )}
      </main>
    </div>
  )
}

export default CalendarAdmin