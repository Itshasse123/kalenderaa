import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'

function NotesPanel({ calendarId }) {
  const [notes, setNotes] = useState([])
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [selectedNote, setSelectedNote] = useState(null)
  const [saving, setSaving] = useState(false)

  const [darkMode, setDarkMode] = useState(
    () =>
      localStorage.getItem('schema-theme') === 'dark'
  )

  useEffect(() => {
    const checkTheme = () => {
      setDarkMode(
        localStorage.getItem('schema-theme') === 'dark'
      )
    }

    checkTheme()

    const interval = setInterval(checkTheme, 300)

    return () => clearInterval(interval)
  }, [])

  const colors = darkMode
    ? {
        surface: '#141e2f',
        surfaceSoft: '#1b2639',
        border: '#2b3950',
        borderStrong: '#3b4b63',
        text: '#f4f7fb',
        muted: '#9aa8bb',
      }
    : {
        surface: '#ffffff',
        surfaceSoft: '#f8fafc',
        border: '#e1e5eb',
        borderStrong: '#c9d0da',
        text: '#222222',
        muted: '#667085',
      }

  const primaryButton = {
    height: '40px',
    padding: '0 16px',
    borderRadius: '8px',
    border: '1px solid #293a54',
    background: '#293a54',
    color: '#ffffff',
    cursor: 'pointer',
    fontWeight: '700',
    fontSize: '13px',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    transition:
      'background 0.15s ease, transform 0.15s ease',
  }

  const secondaryButton = {
    height: '40px',
    padding: '0 15px',
    borderRadius: '8px',
    border: `1px solid ${colors.borderStrong}`,
    background: colors.surface,
    color: colors.text,
    cursor: 'pointer',
    fontWeight: '700',
    fontSize: '13px',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    transition:
      'background 0.15s ease, transform 0.15s ease',
  }

  const dangerButton = {
    height: '40px',
    padding: '0 15px',
    borderRadius: '8px',
    border: `1px solid ${
      darkMode ? '#613b42' : '#e3b4b8'
    }`,
    background: darkMode
      ? '#2b1c21'
      : '#fff7f7',
    color: darkMode
      ? '#ff9b98'
      : '#b42318',
    cursor: 'pointer',
    fontWeight: '700',
    fontSize: '13px',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
  }

  const loadNotes = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      setNotes([])
      return
    }

    const { data, error } = await supabase
      .from('app_notes')
      .select(
        'id, title, content, created_by, created_at, updated_at'
      )
      .eq('created_by', user.id)
      .order('updated_at', {
        ascending: false,
      })

    if (error) {
      console.error(
        'Kunde inte hämta anteckningar:',
        error
      )
      return
    }

    setNotes(data || [])
  }

  useEffect(() => {
    loadNotes()
  }, [calendarId])

  const handleSave = async (e) => {
    e.preventDefault()

    if (!title.trim() || !content.trim()) {
      return
    }

    setSaving(true)

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      setSaving(false)
      return
    }

    const { error } = await supabase
      .from('app_notes')
      .insert({
        calendar_id: calendarId || null,
        title: title.trim(),
        content: content.trim(),
        created_by: user.id,
      })

    if (error) {
      alert(error.message)
      setSaving(false)
      return
    }

    setTitle('')
    setContent('')
    setShowForm(false)

    await loadNotes()

    setSaving(false)
  }

  const handleDelete = async (noteId) => {
    const confirmed = window.confirm(
      'Vill du ta bort den här anteckningen?'
    )

    if (!confirmed) {
      return
    }

    const { error } = await supabase
      .from('app_notes')
      .delete()
      .eq('id', noteId)

    if (error) {
      alert(error.message)
      return
    }

    setSelectedNote(null)
    await loadNotes()
  }

  const formatNoteDate = (date) => {
    if (!date) return ''

    return new Date(date).toLocaleDateString(
      'sv-SE',
      {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }
    )
  }

  /* ===============================
     DETALJVY
     =============================== */

  if (selectedNote) {
    return (
      <section
        style={{
          width: '100%',
          color: colors.text,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            marginBottom: '18px',
          }}
        >
          <button
            type="button"
            onClick={() => setSelectedNote(null)}
            style={secondaryButton}
            onMouseEnter={(e) => {
              e.currentTarget.style.background =
                colors.surfaceSoft
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background =
                colors.surface
            }}
          >
            ← Tillbaka
          </button>

          <button
            type="button"
            onClick={() =>
              handleDelete(selectedNote.id)
            }
            style={dangerButton}
          >
            🗑 Ta bort
          </button>
        </div>

        <article
          style={{
            background: colors.surface,
            border: `1px solid ${colors.border}`,
            borderRadius: '12px',
            padding: '24px',
          }}
        >
          <div
            style={{
              color: colors.muted,
              fontSize: '10px',
              fontWeight: '800',
              letterSpacing: '0.12em',
              marginBottom: '7px',
            }}
          >
            MIN ANTECKNING
          </div>

          <h2
            style={{
              margin: 0,
              color: colors.text,
              fontSize: '26px',
            }}
          >
            {selectedNote.title}
          </h2>

          <div
            style={{
              marginTop: '7px',
              color: colors.muted,
              fontSize: '12px',
            }}
          >
            Skapad{' '}
            {formatNoteDate(
              selectedNote.created_at
            )}
          </div>

          <div
            style={{
              height: '1px',
              background: colors.border,
              margin: '20px 0',
            }}
          />

          <div
            style={{
              color: colors.text,
              lineHeight: '1.7',
              whiteSpace: 'pre-wrap',
            }}
          >
            {selectedNote.content}
          </div>
        </article>
      </section>
    )
  }

  /* ===============================
     LISTVY
     =============================== */

  return (
    <section
      style={{
        width: '100%',
        color: colors.text,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '15px',
          marginBottom: '18px',
        }}
      >
        <div>
          <h2
            style={{
              margin: 0,
              color: colors.text,
              fontSize: '24px',
            }}
          >
            Mina anteckningar
          </h2>

          <p
            style={{
              margin: '5px 0 0',
              color: colors.muted,
              fontSize: '13px',
            }}
          >
            Dina anteckningar är privata och syns bara för dig.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            setShowForm((value) => !value)
          }
          style={primaryButton}
          onMouseEnter={(e) => {
            e.currentTarget.style.background =
              '#39506f'
            e.currentTarget.style.transform =
              'translateY(-1px)'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background =
              '#293a54'
            e.currentTarget.style.transform =
              'translateY(0)'
          }}
        >
          {showForm
            ? 'Stäng'
            : '＋ Ny anteckning'}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSave}
          style={{
            background: colors.surface,
            border:
              `1px solid ${colors.border}`,
            borderRadius: '12px',
            padding: '20px',
            marginBottom: '18px',
          }}
        >
          <label
            style={{
              display: 'block',
              color: colors.text,
              fontWeight: '700',
              fontSize: '13px',
              marginBottom: '12px',
            }}
          >
            Rubrik

            <input
              type="text"
              value={title}
              onChange={(e) =>
                setTitle(e.target.value)
              }
              placeholder="T.ex. Prov på fredag"
              required
              style={{
                width: '100%',
                height: '44px',
                marginTop: '6px',
                padding: '0 12px',
                boxSizing: 'border-box',
                border:
                  `1px solid ${colors.borderStrong}`,
                borderRadius: '8px',
                background: colors.surface,
                color: colors.text,
                outline: 'none',
              }}
            />
          </label>

          <label
            style={{
              display: 'block',
              color: colors.text,
              fontWeight: '700',
              fontSize: '13px',
            }}
          >
            Anteckning

            <textarea
              value={content}
              onChange={(e) =>
                setContent(e.target.value)
              }
              placeholder="Skriv din anteckning här..."
              rows={7}
              required
              style={{
                width: '100%',
                marginTop: '6px',
                padding: '12px',
                boxSizing: 'border-box',
                border:
                  `1px solid ${colors.borderStrong}`,
                borderRadius: '8px',
                background: colors.surface,
                color: colors.text,
                outline: 'none',
                resize: 'vertical',
              }}
            />
          </label>

          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '8px',
              marginTop: '14px',
            }}
          >
            <button
              type="button"
              onClick={() => {
                setShowForm(false)
                setTitle('')
                setContent('')
              }}
              style={secondaryButton}
            >
              Avbryt
            </button>

            <button
              type="submit"
              disabled={saving}
              style={{
                ...primaryButton,
                opacity: saving ? 0.65 : 1,
                cursor: saving
                  ? 'default'
                  : 'pointer',
              }}
            >
              {saving
                ? 'Sparar...'
                : 'Spara anteckning'}
            </button>
          </div>
        </form>
      )}

      {notes.length === 0 && (
        <div
          style={{
            background: colors.surface,
            border:
              `1px solid ${colors.border}`,
            borderRadius: '12px',
            padding: '45px 20px',
            textAlign: 'center',
            color: colors.muted,
          }}
        >
          <div
            style={{
              fontSize: '34px',
              marginBottom: '8px',
            }}
          >
            📝
          </div>

          <strong
            style={{
              display: 'block',
              color: colors.text,
              marginBottom: '4px',
            }}
          >
            Inga anteckningar ännu
          </strong>

          <span
            style={{
              fontSize: '13px',
            }}
          >
            Skapa din första anteckning.
          </span>
        </div>
      )}

      {notes.length > 0 && (
        <div
          style={{
            display: 'grid',
            gap: '10px',
          }}
        >
          {notes.map((note) => (
            <button
              key={note.id}
              type="button"
              onClick={() =>
                setSelectedNote(note)
              }
              style={{
                width: '100%',
                minHeight: '90px',
                padding: '16px 18px',
                textAlign: 'left',
                background: colors.surface,
                border:
                  `1px solid ${colors.border}`,
                borderRadius: '10px',
                color: colors.text,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '15px',
                transition:
                  'background 0.15s ease, border-color 0.15s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background =
                  colors.surfaceSoft
                e.currentTarget.style.borderColor =
                  colors.borderStrong
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background =
                  colors.surface
                e.currentTarget.style.borderColor =
                  colors.border
              }}
            >
              <div
                style={{
                  minWidth: 0,
                }}
              >
                <div
                  style={{
                    color: colors.muted,
                    fontSize: '10px',
                    fontWeight: '800',
                    letterSpacing: '0.1em',
                    marginBottom: '5px',
                  }}
                >
                  ANTECKNING
                </div>

                <h3
                  style={{
                    margin: 0,
                    color: colors.text,
                    fontSize: '17px',
                  }}
                >
                  {note.title}
                </h3>

                <div
                  style={{
                    marginTop: '5px',
                    color: colors.muted,
                    fontSize: '11px',
                  }}
                >
                  {formatNoteDate(
                    note.updated_at ||
                      note.created_at
                  )}
                </div>
              </div>

              <div
                style={{
                  flexShrink: 0,
                  width: '34px',
                  height: '34px',
                  borderRadius: '8px',
                  border:
                    `1px solid ${colors.borderLight}`,
                  background: colors.surfaceSoft,
                  color: colors.text,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '18px',
                }}
              >
                →
              </div>
            </button>
          ))}
        </div>
      )}
    </section>
  )
}

export default NotesPanel