import { useEffect, useRef, useState } from 'react'
import { supabase } from './supabaseClient'
import CalendarAdmin from './CalendarAdmin.jsx'

function Home() {
  const [events, setEvents] = useState([])
  const [role, setRole] = useState('elev')

  // NYTT: ID för den inloggade användaren
  const [currentUserId, setCurrentUserId] = useState(null)

  const [calendarId, setCalendarId] = useState(null)
  const [calendarName, setCalendarName] =
    useState('Min kalender')

  const [calendars, setCalendars] = useState([])

  const [showForm, setShowForm] = useState(false)
  const [showAdmin, setShowAdmin] = useState(false)
  const [showNotes, setShowNotes] = useState(false)

  const [title, setTitle] = useState('')
  const [date, setDate] = useState('')
  const [startTime, setStartTime] = useState('')
  const [endTime, setEndTime] = useState('')
  const [visibility, setVisibility] =
    useState('personal')

  const [
    selectedActivityCalendarId,
    setSelectedActivityCalendarId,
  ] = useState(null)

  const [saving, setSaving] = useState(false)

  const [weekOffset, setWeekOffset] = useState(0)

  const [darkMode, setDarkMode] = useState(
    () =>
      localStorage.getItem('schema-theme') === 'dark'
  )

  const [notes, setNotes] = useState([])
  const [showNoteForm, setShowNoteForm] =
    useState(false)

  const [selectedNote, setSelectedNote] =
    useState(null)

  const [noteTitle, setNoteTitle] = useState('')
  const [noteContent, setNoteContent] =
    useState('')

  const [savingNote, setSavingNote] =
    useState(false)

  const [confirmDialog, setConfirmDialog] =
    useState(null)

  const [deleting, setDeleting] =
    useState(false)

  const dateInputRef = useRef(null)

  const today = new Date()

  const days = [
    'Måndag',
    'Tisdag',
    'Onsdag',
    'Torsdag',
    'Fredag',
    'Lördag',
    'Söndag',
  ]

  const isCalendarManager =
    role === 'kalenderansvarig'

  const isClassManager =
    role === 'klassansvarig'

  const isTeacher =
    role === 'lärare'

  const canCreateCalendarActivity =
    isTeacher ||
    isClassManager ||
    isCalendarManager

  useEffect(() => {
    document.documentElement.dataset.theme =
      darkMode ? 'dark' : 'light'

    localStorage.setItem(
      'schema-theme',
      darkMode ? 'dark' : 'light'
    )
  }, [darkMode])

  const getMonday = (dateObject) => {
    const date = new Date(dateObject)
    const day = date.getDay()
    const difference = day === 0 ? -6 : 1 - day

    date.setDate(
      date.getDate() + difference
    )

    date.setHours(0, 0, 0, 0)

    return date
  }

  const currentMonday =
    getMonday(today)

  const selectedMonday =
    new Date(currentMonday)

  selectedMonday.setDate(
    selectedMonday.getDate() +
      weekOffset * 7
  )

  const weekDays = days.map(
    (name, index) => {
      const date = new Date(
        selectedMonday
      )

      date.setDate(
        selectedMonday.getDate() +
          index
      )

      return {
        name,
        date,
      }
    }
  )

  const formatDate = (dateObject) =>
    dateObject.toLocaleDateString(
      'sv-SE',
      {
        day: 'numeric',
        month: 'short',
      }
    )

  const getISOWeek = (dateObject) => {
    const date = new Date(
      Date.UTC(
        dateObject.getFullYear(),
        dateObject.getMonth(),
        dateObject.getDate()
      )
    )

    const dayNumber =
      date.getUTCDay() || 7

    date.setUTCDate(
      date.getUTCDate() +
        4 -
        dayNumber
    )

    const yearStart =
      new Date(
        Date.UTC(
          date.getUTCFullYear(),
          0,
          1
        )
      )

    return Math.ceil(
      (
        (date - yearStart) /
          86400000 +
        1
      ) / 7
    )
  }

  const weekNumber =
    getISOWeek(
      selectedMonday
    )

  const weekEnd =
    new Date(selectedMonday)

  weekEnd.setDate(
    selectedMonday.getDate() +
      6
  )

  const isSameDate = (
    date1,
    date2
  ) =>
    date1.getFullYear() ===
      date2.getFullYear() &&
    date1.getMonth() ===
      date2.getMonth() &&
    date1.getDate() ===
      date2.getDate()

  const inputStyle = {
    width: '100%',
    height: '44px',
    boxSizing: 'border-box',
    padding: '10px 12px',
    fontSize: '16px',
    color: darkMode
      ? '#f4f7fb'
      : '#222',
    backgroundColor:
      darkMode
        ? '#141e2f'
        : 'white',
    border: darkMode
      ? '1px solid #35445b'
      : '1px solid #ccc',
    borderRadius: '7px',
    outline: 'none',
  }

  const timeInputStyle = {
    ...inputStyle,
    fontVariantNumeric: 'tabular-nums',
    letterSpacing: '0.03em',
  }

  const isValid24HourTime = (value) => {
    return /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(
      value
    )
  }

  const formatTimeInput = (value) => {
    let cleaned = value.replace(/[^\d:]/g, '')

    if (
      cleaned.length === 2 &&
      !cleaned.includes(':')
    ) {
      cleaned = `${cleaned}:`
    }

    if (cleaned.length > 5) {
      cleaned = cleaned.slice(0, 5)
    }

    return cleaned
  }

  /*
   * Alla gemensamma klasskalendrar som
   * användaren har tillgång till.
   */
  const sharedCalendars =
    calendars.filter(
      (calendar) =>
        calendar.calendar_name
          ?.trim()
          .toLowerCase() !==
        'min kalender'
    )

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
      return
    }

    const loadedCalendars = data || []

    setCalendars(
      loadedCalendars
    )

    if (
      !calendarId &&
      loadedCalendars.length > 0
    ) {
      setCalendarId(
        loadedCalendars[0].calendar_id
      )

      setCalendarName(
        loadedCalendars[0].calendar_name ||
          'Min kalender'
      )
    }

    if (
      loadedCalendars.length > 0
    ) {
      const firstSharedCalendar =
        loadedCalendars.find(
          (calendar) =>
            calendar.calendar_name
              ?.trim()
              .toLowerCase() !==
            'min kalender'
        )

      if (firstSharedCalendar) {
        setSelectedActivityCalendarId(
          firstSharedCalendar.calendar_id
        )
      }
    }
  }

  useEffect(() => {
    const loadUser = async () => {
      const {
        data: { user },
      } =
        await supabase.auth.getUser()

      if (!user) return

      // NYTT:
      // Spara ID:t för den inloggade användaren.
      setCurrentUserId(user.id)

      const {
        data: profile,
      } =
        await supabase
          .from('app_profiles')
          .select('role')
          .eq(
            'user_id',
            user.id
          )
          .single()

      if (profile) {
        setRole(profile.role)
      }

      await loadCalendars()
    }

    loadUser()
  }, [])

  useEffect(() => {
    if (!calendarId) {
      setEvents([])
      return
    }

    const loadEvents = async () => {
      const {
        data,
        error,
      } =
        await supabase
          .from(
            'app_activities'
          )
          .select(
            'id, title, activity_date, start_time, end_time, created_by, calendar_id, visibility'
          )
          .eq(
            'calendar_id',
            calendarId
          )
          .order(
            'activity_date',
            {
              ascending: true,
            }
          )
          .order(
            'start_time',
            {
              ascending: true,
            }
          )

      if (error) {
        console.error(
          'Kunde inte hämta aktiviteter:',
          error
        )
        return
      }

      setEvents(
        data || []
      )
    }

    loadEvents()
  }, [calendarId])

  const loadNotes = async () => {
    const {
      data: { user },
    } =
      await supabase.auth.getUser()

    if (!user) {
      setNotes([])
      return
    }

    const {
      data,
      error,
    } =
      await supabase
        .from('app_notes')
        .select(
          'id, title, content, created_by, created_at, updated_at'
        )
        .eq(
          'created_by',
          user.id
        )
        .order(
          'updated_at',
          {
            ascending: false,
          }
        )

    if (error) {
      console.error(
        'Kunde inte hämta anteckningar:',
        error
      )
      return
    }

    setNotes(
      data || []
    )
  }

  useEffect(() => {
    if (showNotes) {
      loadNotes()
    }
  }, [showNotes])

  const openNewActivity = () => {
    const current = new Date()

    const year =
      current.getFullYear()

    const month =
      String(
        current.getMonth() + 1
      ).padStart(2, '0')

    const day =
      String(
        current.getDate()
      ).padStart(2, '0')

    setDate(
      `${year}-${month}-${day}`
    )

    setTitle('')
    setStartTime('')
    setEndTime('')

    /*
     * Lärare, klassansvarig och
     * kalenderansvarig publicerar i
     * en klass som väljs i formuläret.
     */
    if (
      canCreateCalendarActivity &&
      sharedCalendars.length > 0
    ) {
      setSelectedActivityCalendarId(
        sharedCalendars[0]
          .calendar_id
      )
      setVisibility('calendar')
    } else {
      setSelectedActivityCalendarId(
        calendarId
      )
      setVisibility('personal')
    }

    setShowForm(true)
  }

  const isEventCompleted = (event) => {
    if (
      !event.activity_date ||
      !event.end_time
    ) {
      return false
    }

    const parts =
      event.activity_date.split('-')

    if (parts.length !== 3) {
      return false
    }

    const endParts =
      event.end_time
        .slice(0, 5)
        .split(':')

    if (endParts.length !== 2) {
      return false
    }

    const eventEnd =
      new Date(
        Number(parts[0]),
        Number(parts[1]) - 1,
        Number(parts[2]),
        Number(endParts[0]),
        Number(endParts[1]),
        0,
        0
      )

    return new Date() > eventEnd
  }

  const openDeleteEventDialog = (
    event
  ) => {
    setConfirmDialog({
      type: 'event',
      id: event.id,
      title: 'Ta bort aktivitet',
      message:
        'Är du säker på att du vill ta bort den här aktiviteten?',
      itemName: event.title,
    })
  }

  const openDeleteNoteDialog = (
    note
  ) => {
    setConfirmDialog({
      type: 'note',
      id: note.id,
      title: 'Ta bort anteckning',
      message:
        'Är du säker på att du vill ta bort den här anteckningen?',
      itemName: note.title,
    })
  }

  const closeConfirmDialog = () => {
    if (deleting) return
    setConfirmDialog(null)
  }

  const confirmDelete = async () => {
    if (!confirmDialog) return

    setDeleting(true)

    if (
      confirmDialog.type ===
      'event'
    ) {
      const {
        error,
      } =
        await supabase
          .from(
            'app_activities'
          )
          .delete()
          .eq(
            'id',
            confirmDialog.id
          )

      if (error) {
        alert(error.message)
        setDeleting(false)
        return
      }

      setEvents(
        (current) =>
          current.filter(
            (event) =>
              event.id !==
              confirmDialog.id
          )
      )
    }

    if (
      confirmDialog.type ===
      'note'
    ) {
      const {
        error,
      } =
        await supabase
          .from(
            'app_notes'
          )
          .delete()
          .eq(
            'id',
            confirmDialog.id
          )

      if (error) {
        alert(error.message)
        setDeleting(false)
        return
      }

      setNotes(
        (current) =>
          current.filter(
            (note) =>
              note.id !==
              confirmDialog.id
          )
      )

      setSelectedNote(null)
    }

    setConfirmDialog(null)
    setDeleting(false)
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
  }

  const handleAddEvent =
    async (e) => {
      e.preventDefault()

      if (
        !title.trim() ||
        !date ||
        !startTime ||
        !endTime
      ) {
        return
      }

      if (
        !isValid24HourTime(
          startTime
        ) ||
        !isValid24HourTime(
          endTime
        )
      ) {
        alert(
          'Skriv tider i 24-timmarsformat, till exempel 08:30 eller 14:45.'
        )
        return
      }

      if (
        endTime <= startTime
      ) {
        alert(
          'Sluttiden måste vara efter starttiden.'
        )
        return
      }

      let targetCalendarId =
        calendarId

      /*
       * Alla tre roller med lärar-behörighet
       * får välja klasskalender.
       */
      if (
        canCreateCalendarActivity
      ) {
        targetCalendarId =
          selectedActivityCalendarId
      }

      if (!targetCalendarId) {
        alert(
          'Välj vilken klass aktiviteten ska publiceras i.'
        )
        return
      }

      /*
       * Om användaren får publicera ska
       * målkalendern vara en gemensam kalender.
       */
      if (
        canCreateCalendarActivity
      ) {
        const selectedSharedCalendar =
          sharedCalendars.some(
            (calendar) =>
              calendar.calendar_id ===
              targetCalendarId
          )

        if (!selectedSharedCalendar) {
          alert(
            'Du måste välja en gemensam klasskalender.'
          )
          return
        }
      }

      setSaving(true)

      const {
        data: {
          user,
        },
      } =
        await supabase.auth.getUser()

      if (!user) {
        setSaving(false)
        return
      }

      const selectedVisibility =
        canCreateCalendarActivity
          ? visibility
          : 'personal'

      const {
        data,
        error,
      } =
        await supabase
          .from(
            'app_activities'
          )
          .insert({
            title:
              title.trim(),
            activity_date:
              date,
            start_time:
              startTime,
            end_time:
              endTime,
            created_by:
              user.id,
            calendar_id:
              targetCalendarId,
            visibility:
              selectedVisibility,
          })
          .select()
          .single()

      if (error) {
        alert(
          error.message
        )
        setSaving(false)
        return
      }

      if (
        targetCalendarId ===
        calendarId
      ) {
        setEvents(
          (current) => [
            ...current,
            data,
          ]
        )
      }

      setTitle('')
      setDate('')
      setStartTime('')
      setEndTime('')
      setVisibility(
        'personal'
      )
      setSelectedActivityCalendarId(
        null
      )
      setShowForm(false)
      setSaving(false)
    }

  const handleSaveNote =
    async (e) => {
      e.preventDefault()

      if (
        !noteTitle.trim() ||
        !noteContent.trim()
      ) {
        return
      }

      setSavingNote(true)

      const {
        data: {
          user,
        },
      } =
        await supabase.auth.getUser()

      if (!user) {
        setSavingNote(false)
        return
      }

      const {
        data,
        error,
      } =
        await supabase
          .from(
            'app_notes'
          )
          .insert({
            calendar_id:
              calendarId ||
              null,
            title:
              noteTitle.trim(),
            content:
              noteContent.trim(),
            created_by:
              user.id,
          })
          .select()
          .single()

      if (error) {
        alert(
          error.message
        )
        setSavingNote(false)
        return
      }

      setNotes(
        (current) => [
          data,
          ...current,
        ]
      )

      setNoteTitle('')
      setNoteContent('')
      setShowNoteForm(false)
      setSavingNote(false)
    }

  const formatNoteDate =
    (value) => {
      if (!value) return ''

      return new Date(
        value
      ).toLocaleDateString(
        'sv-SE',
        {
          day: 'numeric',
          month: 'long',
          year: 'numeric',
        }
      )
    }

  if (
    showAdmin &&
    isCalendarManager
  ) {
    return (
      <CalendarAdmin
        onBack={() =>
          setShowAdmin(false)
        }
      />
    )
  }

  const confirmOverlay =
    confirmDialog && (
      <div
        onMouseDown={(e) => {
          if (
            e.target ===
            e.currentTarget
          ) {
            closeConfirmDialog()
          }
        }}
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 3000,
          background:
            'rgba(0, 0, 0, 0.55)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px',
        }}
      >
        <div
          style={{
            width:
              'min(420px, 100%)',
            background:
              darkMode
                ? '#141e2f'
                : '#ffffff',
            color:
              darkMode
                ? '#f4f7fb'
                : '#222',
            border:
              darkMode
                ? '1px solid #34445c'
                : '1px solid #d8dde5',
            borderRadius:
              '12px',
            padding:
              '24px',
            boxShadow:
              darkMode
                ? '0 25px 70px rgba(0,0,0,.45)'
                : '0 25px 70px rgba(20,30,50,.18)',
          }}
        >
          <div
            style={{
              width:
                '42px',
              height:
                '42px',
              borderRadius:
                '9px',
              display:
                'flex',
              alignItems:
                'center',
              justifyContent:
                'center',
              background:
                darkMode
                  ? '#2c1d22'
                  : '#fff3f3',
              color:
                darkMode
                  ? '#ff9b98'
                  : '#b42318',
              fontSize:
                '19px',
              marginBottom:
                '14px',
              fontWeight:
                '900',
            }}
          >
            !
          </div>

          <h3
            style={{
              margin:
                '0 0 7px',
              fontSize:
                '20px',
            }}
          >
            {confirmDialog.title}
          </h3>

          <p
            style={{
              margin:
                0,
              color:
                darkMode
                  ? '#b6c1d0'
                  : '#667085',
              fontSize:
                '14px',
              lineHeight:
                '1.5',
            }}
          >
            {confirmDialog.message}
          </p>

          {confirmDialog.itemName && (
            <div
              style={{
                marginTop:
                  '14px',
                padding:
                  '11px 12px',
                borderRadius:
                  '8px',
                background:
                  darkMode
                    ? '#1b2639'
                    : '#f7f8fa',
                border:
                  darkMode
                    ? '1px solid #2b3950'
                    : '1px solid #e4e7ec',
                fontWeight:
                  '700',
                fontSize:
                  '13px',
                overflowWrap:
                  'anywhere',
                wordBreak:
                  'break-word',
              }}
            >
              {confirmDialog.itemName}
            </div>
          )}

          <div
            style={{
              display:
                'flex',
              justifyContent:
                'flex-end',
              gap:
                '8px',
              marginTop:
                '22px',
            }}
          >
            <button
              type="button"
              onClick={
                closeConfirmDialog
              }
              disabled={
                deleting
              }
              style={{
                height:
                  '40px',
                padding:
                  '0 15px',
                borderRadius:
                  '8px',
                border:
                  darkMode
                    ? '1px solid #3b4b63'
                    : '1px solid #cfd4dc',
                background:
                  darkMode
                    ? '#1b2639'
                    : '#ffffff',
                color:
                  darkMode
                    ? '#f4f7fb'
                    : '#222',
                cursor:
                  'pointer',
                fontWeight:
                  '700',
              }}
            >
              Avbryt
            </button>

            <button
              type="button"
              onClick={
                confirmDelete
              }
              disabled={
                deleting
              }
              style={{
                height:
                  '40px',
                padding:
                  '0 16px',
                borderRadius:
                  '8px',
                border:
                  darkMode
                    ? '1px solid #653d44'
                    : '1px solid #d99ca1',
                background:
                  darkMode
                    ? '#2c1d22'
                    : '#fff3f3',
                color:
                  darkMode
                    ? '#ff9b98'
                    : '#b42318',
                cursor:
                  'pointer',
                fontWeight:
                  '800',
              }}
            >
              {deleting
                ? 'Tar bort...'
                : 'Ja, ta bort'}
            </button>
          </div>
        </div>
      </div>
    )

  /* =====================================================
     ANTECKNINGAR
     ===================================================== */

  if (showNotes) {
    return (
      <div
        style={{
          minHeight:
            '100vh',
          background:
            darkMode
              ? '#0d1420'
              : '#f5f6f8',
          color:
            darkMode
              ? '#f4f7fb'
              : '#222',
        }}
      >
        <header
          style={{
            minHeight:
              '70px',
            background:
              darkMode
                ? '#141e2f'
                : 'white',
            borderBottom:
              darkMode
                ? '1px solid #2b3950'
                : '1px solid #ddd',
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
          }}
        >
          <div>
            <h1
              style={{
                margin:
                  0,
                color:
                  darkMode
                    ? '#fff'
                    : '#000',
              }}
            >
              Anteckningar
            </h1>

            <div
              style={{
                color:
                  darkMode
                    ? '#9aa8bb'
                    : '#666',
                fontSize:
                  '13px',
                marginTop:
                  '3px',
              }}
            >
              Mina personliga anteckningar
            </div>
          </div>

          <div
            style={{
              display:
                'flex',
              gap:
                '8px',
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
                  '8px',
                border:
                  darkMode
                    ? '1px solid #3b4b63'
                    : '1px solid #ccc',
                background:
                  darkMode
                    ? '#1b2639'
                    : 'white',
                cursor:
                  'pointer',
                fontSize:
                  '19px',
              }}
            >
              {darkMode
                ? '☀️'
                : '🌙'}
            </button>

            <button
              type="button"
              onClick={() =>
                setShowNotes(
                  false
                )
              }
              style={{
                height:
                  '42px',
                padding:
                  '0 15px',
                borderRadius:
                  '8px',
                border:
                  darkMode
                    ? '1px solid #3b4b63'
                    : '1px solid #ccc',
                background:
                  darkMode
                    ? '#1b2639'
                    : 'white',
                color:
                  darkMode
                    ? '#f4f7fb'
                    : '#222',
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
              '1050px',
            margin:
              '0 auto',
            padding:
              '30px',
            boxSizing:
              'border-box',
          }}
        >
          {!selectedNote && (
            <>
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
                  marginBottom:
                    '20px',
                }}
              >
                <div>
                  <h2
                    style={{
                      margin:
                        0,
                    }}
                  >
                    Mina anteckningar
                  </h2>

                  <p
                    style={{
                      margin:
                        '5px 0 0',
                      color:
                        darkMode
                          ? '#9aa8bb'
                          : '#666',
                      fontSize:
                        '13px',
                    }}
                  >
                    Bara du kan se dessa anteckningar.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setShowNoteForm(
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
                      '8px',
                    border:
                      '1px solid #293a54',
                    background:
                      '#293a54',
                    color:
                      'white',
                    cursor:
                      'pointer',
                    fontWeight:
                      '700',
                  }}
                >
                  {showNoteForm
                    ? 'Stäng'
                    : '＋ Ny anteckning'}
                </button>
              </div>

              {showNoteForm && (
                <form
                  onSubmit={
                    handleSaveNote
                  }
                  style={{
                    background:
                      darkMode
                        ? '#141e2f'
                        : 'white',
                    border:
                      darkMode
                        ? '1px solid #2b3950'
                        : '1px solid #ddd',
                    borderRadius:
                      '10px',
                    padding:
                      '22px',
                    marginBottom:
                      '18px',
                  }}
                >
                  <label>
                    Rubrik

                    <input
                      type="text"
                      value={
                        noteTitle
                      }
                      onChange={(
                        e
                      ) =>
                        setNoteTitle(
                          e.target
                            .value
                        )
                      }
                      required
                      style={{
                        ...inputStyle,
                        marginTop:
                          '6px',
                      }}
                    />
                  </label>

                  <label
                    style={{
                      display:
                        'block',
                      marginTop:
                        '12px',
                    }}
                  >
                    Anteckning

                    <textarea
                      value={
                        noteContent
                      }
                      onChange={(
                        e
                      ) =>
                        setNoteContent(
                          e.target
                            .value
                        )
                      }
                      rows={
                        7
                      }
                      required
                      style={{
                        width:
                          '100%',
                        marginTop:
                          '6px',
                        padding:
                          '12px',
                        boxSizing:
                          'border-box',
                        border:
                          darkMode
                            ? '1px solid #35445b'
                            : '1px solid #ccc',
                        borderRadius:
                          '7px',
                        background:
                          darkMode
                            ? '#141e2f'
                            : 'white',
                        color:
                          darkMode
                            ? '#f4f7fb'
                            : '#222',
                        resize:
                          'vertical',
                        overflowWrap:
                          'anywhere',
                        wordBreak:
                          'break-word',
                      }}
                    />
                  </label>

                  <div
                    style={{
                      display:
                        'flex',
                      justifyContent:
                        'flex-end',
                      gap:
                        '8px',
                      marginTop:
                        '14px',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setShowNoteForm(
                          false
                        )
                      }
                      style={{
                        height:
                          '40px',
                        padding:
                          '0 15px',
                        borderRadius:
                          '8px',
                        border:
                          darkMode
                            ? '1px solid #3b4b63'
                            : '1px solid #ccc',
                        background:
                          darkMode
                            ? '#1b2639'
                            : 'white',
                        color:
                          darkMode
                            ? '#f4f7fb'
                            : '#222',
                        cursor:
                          'pointer',
                      }}
                    >
                      Avbryt
                    </button>

                    <button
                      type="submit"
                      disabled={
                        savingNote
                      }
                      style={{
                        height:
                          '40px',
                        padding:
                          '0 16px',
                        borderRadius:
                          '8px',
                        border:
                          '1px solid #293a54',
                        background:
                          '#293a54',
                        color:
                          'white',
                        cursor:
                          'pointer',
                      }}
                    >
                      {savingNote
                        ? 'Sparar...'
                        : 'Spara'}
                    </button>
                  </div>
                </form>
              )}

              {notes.length === 0 ? (
                <div
                  style={{
                    background:
                      darkMode
                        ? '#141e2f'
                        : 'white',
                    border:
                      darkMode
                        ? '1px solid #2b3950'
                        : '1px solid #ddd',
                    borderRadius:
                      '10px',
                    padding:
                      '45px 20px',
                    textAlign:
                      'center',
                  }}
                >
                  📝
                  <div
                    style={{
                      marginTop:
                        '10px',
                      color:
                        darkMode
                          ? '#9aa8bb'
                          : '#666',
                    }}
                  >
                    Inga anteckningar ännu.
                  </div>
                </div>
              ) : (
                <div
                  style={{
                    display:
                      'grid',
                    gridTemplateColumns:
                      'repeat(2, minmax(0, 1fr))',
                    gap:
                      '12px',
                  }}
                >
                  {notes.map(
                    (note) => (
                      <button
                        key={
                          note.id
                        }
                        type="button"
                        onClick={() =>
                          setSelectedNote(
                            note
                          )
                        }
                        style={{
                          minHeight:
                            '130px',
                          width:
                            '100%',
                          padding:
                            '18px',
                          textAlign:
                            'left',
                          background:
                            darkMode
                              ? '#141e2f'
                              : 'white',
                          border:
                            darkMode
                              ? '1px solid #2b3950'
                              : '1px solid #ddd',
                          borderRadius:
                            '10px',
                          color:
                            darkMode
                              ? '#f4f7fb'
                              : '#222',
                          cursor:
                            'pointer',
                          display:
                            'flex',
                          flexDirection:
                            'column',
                          justifyContent:
                            'space-between',
                        }}
                      >
                        <div>
                          <div
                            style={{
                              color:
                                darkMode
                                  ? '#9aa8bb'
                                  : '#777',
                              fontSize:
                                '10px',
                              fontWeight:
                                '800',
                              marginBottom:
                                '8px',
                            }}
                          >
                            ANTECKNING
                          </div>

                          <h3
                            style={{
                              margin:
                                0,
                              fontSize:
                                '18px',
                              overflowWrap:
                                'anywhere',
                              wordBreak:
                                'break-word',
                            }}
                          >
                            {
                              note.title
                            }
                          </h3>
                        </div>

                        <div
                          style={{
                            marginTop:
                              '15px',
                            color:
                              darkMode
                                ? '#9aa8bb'
                                : '#777',
                            fontSize:
                              '11px',
                            display:
                              'flex',
                            justifyContent:
                              'space-between',
                          }}
                        >
                          <span>
                            {formatNoteDate(
                              note.updated_at ||
                                note.created_at
                            )}
                          </span>

                          <span>
                            →
                          </span>
                        </div>
                      </button>
                    )
                  )}
                </div>
              )}
            </>
          )}

          {selectedNote && (
            <div>
              <div
                style={{
                  display:
                    'flex',
                  justifyContent:
                    'space-between',
                  gap:
                    '10px',
                  marginBottom:
                    '18px',
                  flexWrap:
                    'wrap',
                }}
              >
                <button
                  type="button"
                  onClick={() =>
                    setSelectedNote(
                      null
                    )
                  }
                  style={{
                    height:
                      '40px',
                    padding:
                      '0 15px',
                    borderRadius:
                      '8px',
                    border:
                      darkMode
                        ? '1px solid #3b4b63'
                        : '1px solid #ccc',
                    background:
                      darkMode
                        ? '#1b2639'
                        : 'white',
                    color:
                      darkMode
                        ? '#f4f7fb'
                        : '#222',
                    cursor:
                      'pointer',
                    fontWeight:
                      '700',
                  }}
                >
                  ← Alla anteckningar
                </button>

                <button
                  type="button"
                  onClick={() =>
                    openDeleteNoteDialog(
                      selectedNote
                    )
                  }
                  style={{
                    height:
                      '40px',
                    padding:
                      '0 15px',
                    borderRadius:
                      '8px',
                    border:
                      darkMode
                        ? '1px solid #653d44'
                        : '1px solid #e1b7ba',
                    background:
                      darkMode
                        ? '#2c1d22'
                        : '#fff7f7',
                    color:
                      darkMode
                        ? '#ff9b98'
                        : '#b42318',
                    cursor:
                      'pointer',
                    fontWeight:
                      '700',
                  }}
                >
                  🗑 Ta bort
                </button>
              </div>

              <article
                style={{
                  width:
                    '100%',
                  background:
                    darkMode
                      ? '#141e2f'
                      : 'white',
                  border:
                    darkMode
                      ? '1px solid #2b3950'
                      : '1px solid #ddd',
                  borderRadius:
                    '10px',
                  padding:
                    '25px',
                  boxSizing:
                    'border-box',
                  overflow:
                    'hidden',
                }}
              >
                <div
                  style={{
                    color:
                      darkMode
                        ? '#9aa8bb'
                        : '#777',
                    fontSize:
                      '10px',
                    fontWeight:
                      '800',
                    marginBottom:
                      '7px',
                  }}
                >
                  MIN ANTECKNING
                </div>

                <h2
                  style={{
                    margin:
                      0,
                    fontSize:
                      '28px',
                    lineHeight:
                      '1.3',
                    overflowWrap:
                      'anywhere',
                    wordBreak:
                      'break-word',
                  }}
                >
                  {
                    selectedNote.title
                  }
                </h2>

                <div
                  style={{
                    marginTop:
                      '7px',
                    color:
                      darkMode
                        ? '#9aa8bb'
                        : '#777',
                    fontSize:
                      '12px',
                  }}
                >
                  Skapad{' '}
                  {formatNoteDate(
                    selectedNote.created_at
                  )}
                </div>

                <div
                  style={{
                    height:
                      '1px',
                    background:
                      darkMode
                        ? '#2b3950'
                        : '#e1e5eb',
                    margin:
                      '20px 0',
                  }}
                />

                <div
                  style={{
                    lineHeight:
                      '1.75',
                    whiteSpace:
                      'pre-wrap',
                    overflowWrap:
                      'anywhere',
                    wordBreak:
                      'break-word',
                  }}
                >
                  {
                    selectedNote.content
                  }
                </div>
              </article>
            </div>
          )}
        </main>

        {confirmOverlay}
      </div>
    )
  }

  /* =====================================================
     SCHEMASIDA
     ===================================================== */

  return (
    <div
      style={{
        minHeight:
          '100vh',
        background:
          darkMode
            ? '#0d1420'
            : '#f5f6f8',
        color:
          darkMode
            ? '#f4f7fb'
            : '#222',
      }}
    >
      <header
        style={{
          minHeight:
            '70px',
          background:
            darkMode
              ? '#141e2f'
              : 'white',
          borderBottom:
            darkMode
              ? '1px solid #2b3950'
              : '1px solid #ddd',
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
        }}
      >
        <div>
          <h1
            style={{
              margin:
                0,
              color:
                darkMode
                  ? '#fff'
                  : '#000',
            }}
          >
            Mitt schema
          </h1>

          <div
            style={{
              marginTop:
                '3px',
              color:
                darkMode
                  ? '#9aa8bb'
                  : '#666',
              fontSize:
                '12px',
            }}
          >
            {role === 'kalenderansvarig'
              ? 'Kalenderansvarig'
              : role === 'klassansvarig'
                ? 'Klassansvarig'
                : role === 'lärare'
                  ? 'Lärare'
                  : 'Elev'}
          </div>
        </div>

        <div
          style={{
            display:
              'flex',
            alignItems:
              'center',
            gap:
              '10px',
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
                darkMode
                  ? '1px solid #3b4b63'
                  : '1px solid #ccc',
              background:
                darkMode
                  ? '#1b2639'
                  : 'white',
              color:
                darkMode
                  ? '#fff'
                  : '#222',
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

          {isCalendarManager && (
            <button
              type="button"
              onClick={() =>
                setShowAdmin(
                  true
                )
              }
              style={{
                padding:
                  '10px 18px',
                borderRadius:
                  '6px',
                border:
                  darkMode
                    ? '1px solid #3b4b63'
                    : '1px solid #ccc',
                background:
                  darkMode
                    ? '#1b2639'
                    : 'white',
                color:
                  darkMode
                    ? '#f4f7fb'
                    : '#222',
                cursor:
                  'pointer',
                fontWeight:
                  '700',
              }}
            >
              Administrera kalender
            </button>
          )}

          <button
            type="button"
            onClick={
              handleLogout
            }
            style={{
              padding:
                '10px 18px',
              borderRadius:
                '6px',
              border:
                darkMode
                  ? '1px solid #3b4b63'
                  : '1px solid #ccc',
              background:
                darkMode
                  ? '#1b2639'
                  : 'white',
              color:
                darkMode
                  ? '#f4f7fb'
                  : '#222',
              cursor:
                'pointer',
              fontWeight:
                '700',
            }}
          >
            Logga ut
          </button>
        </div>
      </header>

      <main
        style={{
          width:
            '100%',
          padding:
            '30px',
          boxSizing:
            'border-box',
        }}
      >
        <div
          style={{
            display:
              'flex',
            justifyContent:
              'space-between',
            alignItems:
              'center',
            gap:
              '20px',
            marginBottom:
              '25px',
          }}
        >
          <div>
            <h2
              style={{
                margin:
                  0,
              }}
            >
              Veckans schema
            </h2>

            <div
              style={{
                marginTop:
                  '6px',
                color:
                  darkMode
                    ? '#9aa8bb'
                    : '#666',
                fontSize:
                  '14px',
              }}
            >
              {calendarName}
            </div>
          </div>

          <div
            style={{
              display:
                'flex',
              flexDirection:
                'column',
              alignItems:
                'flex-end',
              gap:
                '8px',
            }}
          >
            <button
              type="button"
              onClick={
                openNewActivity
              }
              style={{
                padding:
                  '12px 20px',
                borderRadius:
                  '6px',
                border:
                  'none',
                background:
                  '#222',
                color:
                  'white',
                cursor:
                  'pointer',
                fontWeight:
                  '700',
              }}
            >
              + Lägg till
            </button>

            <button
              type="button"
              onClick={() =>
                setShowNotes(
                  true
                )
              }
              style={{
                padding:
                  '9px 16px',
                borderRadius:
                  '6px',
                border:
                  darkMode
                    ? '1px solid #3b4b63'
                    : '1px solid #ccc',
                background:
                  darkMode
                    ? '#1b2639'
                    : 'white',
                color:
                  darkMode
                    ? '#f4f7fb'
                    : '#222',
                cursor:
                  'pointer',
                fontSize:
                  '13px',
                fontWeight:
                  '700',
              }}
            >
              📝 Gå till anteckningar
            </button>
          </div>
        </div>

        {/* VECKONAVIGERING */}
        <div
          style={{
            display:
              'flex',
            justifyContent:
              'center',
            alignItems:
              'center',
            gap:
              '15px',
            marginBottom:
              '20px',
            flexWrap:
              'wrap',
          }}
        >
          <button
            type="button"
            onClick={() =>
              setWeekOffset(
                (value) =>
                  value - 1
              )
            }
            style={{
              padding:
                '10px 16px',
              border:
                darkMode
                  ? '1px solid #3b4b63'
                  : '1px solid #ccc',
              borderRadius:
                '6px',
              background:
                darkMode
                  ? '#141e2f'
                  : 'white',
              color:
                darkMode
                  ? '#f4f7fb'
                  : '#222',
              cursor:
                'pointer',
              fontSize:
                '18px',
            }}
          >
            ←
          </button>

          <button
            type="button"
            onClick={() =>
              setWeekOffset(0)
            }
            style={{
              padding:
                '10px 18px',
              border:
                darkMode
                  ? '1px solid #3b4b63'
                  : '1px solid #ccc',
              borderRadius:
                '6px',
              background:
                darkMode
                  ? '#141e2f'
                  : 'white',
              color:
                darkMode
                  ? '#f4f7fb'
                  : '#222',
              cursor:
                'pointer',
              fontWeight:
                '700',
            }}
          >
            Idag
          </button>

          <div
            style={{
              minWidth:
                '250px',
              textAlign:
                'center',
            }}
          >
            <strong>
              Vecka {weekNumber}
            </strong>

            <div
              style={{
                marginTop:
                  '3px',
                fontSize:
                  '14px',
                color:
                  darkMode
                    ? '#9aa8bb'
                    : '#666',
              }}
            >
              {formatDate(
                selectedMonday
              )}{' '}
              –{' '}
              {formatDate(
                weekEnd
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              setWeekOffset(
                (value) =>
                  value + 1
              )
            }
            style={{
              padding:
                '10px 16px',
              border:
                darkMode
                  ? '1px solid #3b4b63'
                  : '1px solid #ccc',
              borderRadius:
                '6px',
              background:
                darkMode
                  ? '#141e2f'
                  : 'white',
              color:
                darkMode
                  ? '#f4f7fb'
                  : '#222',
              cursor:
                'pointer',
              fontSize:
                '18px',
            }}
          >
            →
          </button>
        </div>

        {/* KALENDER */}
        <div
          style={{
            width:
              '100%',
            background:
              darkMode
                ? '#141e2f'
                : 'white',
            borderRadius:
              '10px',
            overflow:
              'hidden',
            border:
              darkMode
                ? '1px solid #2b3950'
                : '1px solid #ddd',
          }}
        >
          <div
            style={{
              display:
                'grid',
              gridTemplateColumns:
                'repeat(7, 1fr)',
            }}
          >
            {weekDays.map(
              (day) => {
                const isToday =
                  isSameDate(
                    day.date,
                    today
                  )

                return (
                  <div
                    key={
                      day.name
                    }
                    style={{
                      padding:
                        '15px 10px',
                      textAlign:
                        'center',
                      fontWeight:
                        isToday
                          ? '800'
                          : '600',
                      background:
                        isToday
                          ? darkMode
                            ? '#172b46'
                            : '#e9eefc'
                          : darkMode
                            ? '#141e2f'
                            : 'white',
                      borderRight:
                        darkMode
                          ? '1px solid #2b3950'
                          : '1px solid #ddd',
                      borderBottom:
                        darkMode
                          ? '1px solid #2b3950'
                          : '1px solid #ddd',
                    }}
                  >
                    <div>
                      {day.name}
                    </div>

                    <div
                      style={{
                        fontSize:
                          '13px',
                        marginTop:
                          '4px',
                        color:
                          darkMode
                            ? '#9aa8bb'
                            : '#666',
                      }}
                    >
                      {formatDate(
                        day.date
                      )}
                    </div>

                    {isToday && (
                      <div
                        style={{
                          fontSize:
                            '11px',
                          marginTop:
                            '3px',
                          fontWeight:
                            '800',
                        }}
                      >
                        IDAG
                      </div>
                    )}
                  </div>
                )
              }
            )}
          </div>

          <div
            style={{
              display:
                'grid',
              gridTemplateColumns:
                'repeat(7, 1fr)',
              minHeight:
                '500px',
            }}
          >
            {weekDays.map(
              (day) => (
                <div
                  key={
                    day.name
                  }
                  style={{
                    minHeight:
                      '500px',
                    padding:
                      '10px',
                    background:
                      isSameDate(
                        day.date,
                        today
                      )
                        ? darkMode
                          ? '#172238'
                          : '#fafbff'
                        : darkMode
                          ? '#141e2f'
                          : 'white',
                    borderRight:
                      darkMode
                        ? '1px solid #2b3950'
                        : '1px solid #ddd',
                  }}
                >
                  {events
                    .filter(
                      (
                        event
                      ) => {
                        const parts =
                          event.activity_date.split(
                            '-'
                          )

                        if (
                          parts.length !==
                          3
                        ) {
                          return false
                        }

                        const eventDate =
                          new Date(
                            Number(
                              parts[0]
                            ),
                            Number(
                              parts[1]
                            ) -
                              1,
                            Number(
                              parts[2]
                            )
                          )

                        return isSameDate(
                          eventDate,
                          day.date
                        )
                      }
                    )
                    .map(
                      (
                        event
                      ) => {
                        const completed =
                          isEventCompleted(
                            event
                          )

                        /*
                         * NYTT:
                         *
                         * Kalenderansvarig och klassansvarig
                         * kan ta bort aktiviteter.
                         *
                         * En elev kan dessutom ta bort
                         * sin egen aktivitet.
                         */
                        const canDeleteEvent =
                          isCalendarManager ||
                          isClassManager ||
                          event.created_by ===
                            currentUserId

                        return (
                          <div
                            key={
                              event.id
                            }
                            style={{
                              background:
                                event.visibility ===
                                'calendar'
                                  ? darkMode
                                    ? '#1b3152'
                                    : '#e9eefc'
                                  : darkMode
                                    ? '#183526'
                                    : '#eef5e9',
                              color:
                                darkMode
                                  ? '#f4f7fb'
                                  : '#222',
                              borderRadius:
                                '6px',
                              padding:
                                '10px',
                              marginBottom:
                                '8px',
                            }}
                          >
                            <strong
                              style={{
                                display:
                                  'block',
                                overflowWrap:
                                  'anywhere',
                                wordBreak:
                                  'break-word',
                              }}
                            >
                              {
                                event.title
                              }
                            </strong>

                            <div
                              style={{
                                fontSize:
                                  '13px',
                                color:
                                  darkMode
                                    ? '#b2bdcc'
                                    : '#444',
                                marginTop:
                                  '5px',
                              }}
                            >
                              {event.start_time?.slice(
                                0,
                                5
                              )}{' '}
                              –{' '}
                              {event.end_time?.slice(
                                0,
                                5
                              )}
                            </div>

                            <div
                              style={{
                                fontSize:
                                  '11px',
                                color:
                                  darkMode
                                    ? '#9aa8bb'
                                    : '#666',
                                marginTop:
                                  '5px',
                              }}
                            >
                              {event.visibility ===
                              'calendar'
                                ? 'Gemensam'
                                : 'Min aktivitet'}
                            </div>

                            {completed && (
                              <div
                                style={{
                                  marginTop:
                                    '6px',
                                  fontSize:
                                    '11px',
                                  fontWeight:
                                    '800',
                                  color:
                                    darkMode
                                      ? '#7fc58e'
                                      : '#3d7b4c',
                                }}
                              >
                                ✓ Avklarat
                              </div>
                            )}

                            {canDeleteEvent && (
                              <button
                                type="button"
                                onClick={() =>
                                  openDeleteEventDialog(
                                    event
                                  )
                                }
                                style={{
                                  marginTop:
                                    '8px',
                                  height:
                                    '30px',
                                  padding:
                                    '0 9px',
                                  borderRadius:
                                    '6px',
                                  border:
                                    darkMode
                                      ? '1px solid #653d44'
                                      : '1px solid #e1b7ba',
                                  background:
                                    darkMode
                                      ? '#2c1d22'
                                      : '#fff7f7',
                                  color:
                                    darkMode
                                      ? '#ff9b98'
                                      : '#b42318',
                                  cursor:
                                    'pointer',
                                  fontSize:
                                    '11px',
                                  fontWeight:
                                    '700',
                                }}
                              >
                                🗑 Ta bort
                              </button>
                            )}
                          </div>
                        )
                      }
                    )}
                </div>
              )
            )}
          </div>
        </div>
      </main>

      {/* LÄGG TILL AKTIVITET */}
      {showForm && (
        <div
          style={{
            position:
              'fixed',
            inset:
              0,
            background:
              'rgba(0,0,0,.55)',
            display:
              'flex',
            alignItems:
              'center',
            justifyContent:
              'center',
            zIndex:
              1000,
            padding:
              '20px',
          }}
        >
          <div
            style={{
              width:
                '400px',
              maxWidth:
                '100%',
              maxHeight:
                '90vh',
              overflowY:
                'auto',
              background:
                darkMode
                  ? '#141e2f'
                  : 'white',
              color:
                darkMode
                  ? '#f4f7fb'
                  : '#222',
              borderRadius:
                '12px',
              padding:
                '25px',
              border:
                darkMode
                  ? '1px solid #2b3950'
                  : '1px solid #ddd',
              boxShadow:
                darkMode
                  ? '0 25px 70px rgba(0,0,0,.4)'
                  : '0 25px 70px rgba(20,30,50,.16)',
              boxSizing:
                'border-box',
            }}
          >
            <div
              style={{
                display:
                  'flex',
                justifyContent:
                  'space-between',
                alignItems:
                  'center',
                marginBottom:
                  '20px',
              }}
            >
              <div>
                <h2
                  style={{
                    margin:
                      0,
                  }}
                >
                  Lägg till aktivitet
                </h2>

                <div
                  style={{
                    marginTop:
                      '4px',
                    color:
                      darkMode
                        ? '#9aa8bb'
                        : '#666',
                    fontSize:
                      '12px',
                  }}
                >
                  {isCalendarManager
                    ? 'Kalenderansvarig'
                    : isClassManager
                      ? 'Klassansvarig'
                      : isTeacher
                        ? 'Lärare'
                        : 'Elev'}
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  setShowForm(
                    false
                  )
                }
                style={{
                  width:
                    '36px',
                  height:
                    '36px',
                  borderRadius:
                    '8px',
                  border:
                    darkMode
                      ? '1px solid #3b4b63'
                      : '1px solid #ccc',
                  background:
                    darkMode
                      ? '#1b2639'
                      : 'white',
                  color:
                    darkMode
                      ? '#f4f7fb'
                      : '#222',
                  cursor:
                    'pointer',
                  fontSize:
                    '20px',
                  lineHeight:
                    1,
                }}
              >
                ×
              </button>
            </div>

            <form
              onSubmit={
                handleAddEvent
              }
              style={{
                display:
                  'flex',
                flexDirection:
                  'column',
                gap:
                  '14px',
              }}
            >
              {/* AKTIVITET */}
              <label
                style={{
                  fontWeight:
                    '700',
                  fontSize:
                    '13px',
                }}
              >
                Aktivitet

                <input
                  type="text"
                  placeholder="T.ex. Matteprov"
                  value={
                    title
                  }
                  onChange={(
                    e
                  ) =>
                    setTitle(
                      e.target
                        .value
                    )
                  }
                  required
                  style={{
                    ...inputStyle,
                    marginTop:
                      '6px',
                  }}
                />
              </label>

              {/* KLASS */}
              {canCreateCalendarActivity ? (
                <label
                  style={{
                    fontWeight:
                      '700',
                    fontSize:
                      '13px',
                  }}
                >
                  Publicera i klass

                  <select
                    value={
                      selectedActivityCalendarId ||
                      ''
                    }
                    onChange={(
                      e
                    ) =>
                      setSelectedActivityCalendarId(
                        e.target
                          .value
                      )
                    }
                    required
                    style={{
                      ...inputStyle,
                      marginTop:
                        '6px',
                    }}
                  >
                    <option value="">
                      Välj klass
                    </option>

                    {sharedCalendars.map(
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

                  {sharedCalendars.length ===
                    0 && (
                    <span
                      style={{
                        display:
                          'block',
                        marginTop:
                          '6px',
                        color:
                          darkMode
                            ? '#ff9b98'
                            : '#b42318',
                        fontSize:
                          '12px',
                      }}
                    >
                      Du är inte medlem i någon gemensam klasskalender ännu.
                    </span>
                  )}
                </label>
              ) : (
                <div
                  style={{
                    padding:
                      '11px 12px',
                    borderRadius:
                      '7px',
                    background:
                      darkMode
                        ? '#1b2639'
                        : '#f5f5f5',
                    color:
                      darkMode
                        ? '#b2bdcc'
                        : '#555',
                    fontSize:
                      '13px',
                  }}
                >
                  🔒 Som elev blir aktiviteten privat och syns bara för dig.
                </div>
              )}

              {/* DATUM */}
              <label
                style={{
                  fontWeight:
                    '700',
                  fontSize:
                    '13px',
                }}
              >
                Datum

                <input
                  ref={
                    dateInputRef
                  }
                  type="date"
                  value={
                    date
                  }
                  onChange={(
                    e
                  ) =>
                    setDate(
                      e.target
                        .value
                    )
                  }
                  required
                  style={{
                    ...inputStyle,
                    marginTop:
                      '6px',
                  }}
                />
              </label>

              {/* TID */}
              <div>
                <div
                  style={{
                    fontWeight:
                      '700',
                    fontSize:
                      '13px',
                    marginBottom:
                      '6px',
                  }}
                >
                  Tid
                </div>

                <div
                  style={{
                    display:
                      'grid',
                    gridTemplateColumns:
                      '1fr 1fr',
                    gap:
                      '10px',
                  }}
                >
                  <label
                    style={{
                      fontSize:
                        '12px',
                      color:
                        darkMode
                          ? '#b9c3d1'
                          : '#666',
                    }}
                  >
                    Start

                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      placeholder="08:30"
                      maxLength={5}
                      value={
                        startTime
                      }
                      onChange={(
                        e
                      ) =>
                        setStartTime(
                          formatTimeInput(
                            e.target
                              .value
                          )
                        )
                      }
                      required
                      style={{
                        ...timeInputStyle,
                        marginTop:
                          '5px',
                      }}
                    />
                  </label>

                  <label
                    style={{
                      fontSize:
                        '12px',
                      color:
                        darkMode
                          ? '#b9c3d1'
                          : '#666',
                    }}
                  >
                    Slut

                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="off"
                      placeholder="10:00"
                      maxLength={5}
                      value={
                        endTime
                      }
                      onChange={(
                        e
                      ) =>
                        setEndTime(
                          formatTimeInput(
                            e.target
                              .value
                          )
                        )
                      }
                      required
                      style={{
                        ...timeInputStyle,
                        marginTop:
                          '5px',
                      }}
                    />
                  </label>
                </div>

                <div
                  style={{
                    marginTop:
                      '7px',
                    color:
                      darkMode
                        ? '#8492a6'
                        : '#7a8491',
                    fontSize:
                      '11px',
                  }}
                >
                  Endast 24-timmarsformat: HH:MM
                </div>
              </div>

              {/* SYNLIGHET */}
              {canCreateCalendarActivity ? (
                <label
                  style={{
                    fontWeight:
                      '700',
                    fontSize:
                      '13px',
                  }}
                >
                  Synlighet

                  <select
                    value={
                      visibility
                    }
                    onChange={(
                      e
                    ) =>
                      setVisibility(
                        e.target
                          .value
                      )
                    }
                    style={{
                      ...inputStyle,
                      marginTop:
                        '6px',
                    }}
                  >
                    <option value="calendar">
                      Hela klassen
                    </option>

                    <option value="personal">
                      Bara jag
                    </option>
                  </select>
                </label>
              ) : null}

              <button
                type="submit"
                disabled={
                  saving ||
                  (
                    canCreateCalendarActivity &&
                    sharedCalendars.length ===
                      0
                  )
                }
                style={{
                  height:
                    '44px',
                  border:
                    'none',
                  borderRadius:
                    '8px',
                  background:
                    '#293a54',
                  color:
                    'white',
                  cursor:
                    'pointer',
                  fontWeight:
                    '800',
                  opacity:
                    saving ||
                    (
                      canCreateCalendarActivity &&
                      sharedCalendars.length ===
                        0
                    )
                      ? 0.55
                      : 1,
                }}
              >
                {saving
                  ? 'Sparar...'
                  : 'Spara aktivitet'}
              </button>

              <button
                type="button"
                onClick={() =>
                  setShowForm(
                    false
                  )
                }
                disabled={
                  saving
                }
                style={{
                  height:
                    '42px',
                  borderRadius:
                    '8px',
                  border:
                    darkMode
                      ? '1px solid #3b4b63'
                      : '1px solid #ccc',
                  background:
                    darkMode
                      ? '#1b2639'
                      : 'white',
                  color:
                    darkMode
                      ? '#f4f7fb'
                      : '#222',
                  cursor:
                    'pointer',
                  fontWeight:
                    '700',
                }}
              >
                Avbryt
              </button>
            </form>
          </div>
        </div>
      )}

      {confirmOverlay}
    </div>
  )
}

export default Home