
import { useEffect, useState } from 'react'
import {
  ChevronLeft, ChevronRight, Plus, CalendarDays,
  Clock, Trash2, X, Sparkles, Pencil
} from 'lucide-react'
import { getAll, insertOne, updateOne, deleteOne } from './database'

type CalendarEvent = {
  id: number
  title: string
  description: string
  date: string
  time: string
}

type Reminder = {
  id: number
  title: string
  date: string
  time: string
  completed: boolean
}

const EVENTS_KEY = 'chamego-calendar-events'

function localDate(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatDate(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
}

export default function Calendar() {
  const today = new Date()

  const [currentMonth, setCurrentMonth] = useState(
    new Date(today.getFullYear(), today.getMonth(), 1)
  )
  const [selectedDate, setSelectedDate] = useState(localDate(today))
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [reminders, setReminders] = useState<Reminder[]>([])
  const [loading, setLoading] = useState(true)

  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [time, setTime] = useState('09:00')

  useEffect(() => {
    loadCalendar()
  }, [])

  async function loadCalendar() {
    setLoading(true)

    try {
      const [remoteEvents, remoteReminders] = await Promise.all([
        getAll<CalendarEvent>('calendar_events'),
        getAll<Reminder>('reminders'),
      ])

      let loadedEvents = remoteEvents

      if (remoteEvents.length === 0) {
        const saved = localStorage.getItem(EVENTS_KEY)
        const localEvents: CalendarEvent[] = saved ? JSON.parse(saved) : []

        if (localEvents.length > 0) {
          const migrated = await Promise.all(
            localEvents.map(({ id, ...event }) =>
              insertOne('calendar_events', event)
            )
          )
          loadedEvents = migrated as CalendarEvent[]
        }
      }

      setEvents(loadedEvents)
      setReminders(
        remoteReminders.map(item => ({
          ...item,
          time: item.time?.slice(0, 5) || '09:00',
        }))
      )
    } catch (error) {
      console.error('Erro ao carregar calendário:', error)
      alert('Não foi possível carregar o calendário.')
    } finally {
      setLoading(false)
    }
  }

  const year = currentMonth.getFullYear()
  const month = currentMonth.getMonth()
  const firstDay = new Date(year, month, 1)
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const startingDay = (firstDay.getDay() + 6) % 7

  const calendarDays = [
    ...Array(startingDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ]

  const monthName = currentMonth.toLocaleDateString('pt-BR', {
    month: 'long',
    year: 'numeric',
  })

  const selectedEvents = events
    .filter(event => event.date === selectedDate)
    .sort((a, b) => a.time.localeCompare(b.time))

  const selectedReminders = reminders
    .filter(reminder => reminder.date === selectedDate)
    .sort((a, b) => a.time.localeCompare(b.time))

  function changeMonth(direction: number) {
    setCurrentMonth(new Date(year, month + direction, 1))
  }

  function hasEvent(date: string) {
    return events.some(event => event.date === date)
  }

  function hasReminder(date: string) {
    return reminders.some(reminder => reminder.date === date)
  }

  function openNewEvent() {
    setTitle('')
    setDescription('')
    setTime('09:00')
    setEditingId(null)
    setShowForm(true)
  }

  function openEditEvent(event: CalendarEvent) {
    setTitle(event.title)
    setDescription(event.description)
    setTime(event.time?.slice(0, 5) || '09:00')
    setEditingId(event.id)
    setShowForm(true)
  }

  async function saveEvent() {
    if (!title.trim()) return

    const eventData = {
      title: title.trim(),
      description: description.trim(),
      date: selectedDate,
      time,
    }

    try {
      if (editingId !== null) {
        const updated = await updateOne(
          'calendar_events',
          editingId,
          eventData
        )

        setEvents(current =>
          current.map(event =>
            event.id === editingId
              ? {
                  ...(updated as CalendarEvent),
                  time: (updated as CalendarEvent).time?.slice(0, 5) || time,
                }
              : event
          )
        )
      } else {
        const created = await insertOne('calendar_events', eventData)
        setEvents(current => [
          ...current,
          {
            ...(created as CalendarEvent),
            time: (created as CalendarEvent).time?.slice(0, 5) || time,
          },
        ])
      }

      setShowForm(false)
      setEditingId(null)
      setTitle('')
      setDescription('')
      setTime('09:00')
    } catch (error) {
      console.error('Erro ao salvar evento:', error)
      alert('Não foi possível salvar o evento.')
    }
  }

  async function deleteEvent(id: number) {
    if (!window.confirm('Deseja excluir este evento?')) return

    try {
      await deleteOne('calendar_events', id)
      setEvents(current => current.filter(event => event.id !== id))
    } catch (error) {
      console.error('Erro ao excluir evento:', error)
      alert('Não foi possível excluir o evento.')
    }
  }

  return (
    <div className="calendar-page">
      <div className="calendar-heading">
        <div>
          <span className="eyebrow">
            <Sparkles size={14} /> SEUS DIAS, DO SEU JEITO
          </span>
          <h2>Meu calendário <span>♡</span></h2>
          <p>Um espacinho para organizar seus momentos e compromissos.</p>
        </div>
      </div>

      <div className="calendar-layout">
        <section className="calendar-main">
          <div className="calendar-month-header">
            <div>
              <span className="eyebrow">VISÃO MENSAL</span>
              <h3>{monthName}</h3>
            </div>

            <div className="calendar-navigation">
              <button type="button" onClick={() => changeMonth(-1)} aria-label="Mês anterior">
                <ChevronLeft size={20} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setCurrentMonth(new Date(today.getFullYear(), today.getMonth(), 1))
                  setSelectedDate(localDate(today))
                }}
              >
                Hoje
              </button>
              <button type="button" onClick={() => changeMonth(1)} aria-label="Próximo mês">
                <ChevronRight size={20} />
              </button>
            </div>
          </div>

          {loading ? (
            <p>Carregando calendário...</p>
          ) : (
            <div className="calendar-grid">
              {['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map(day => (
                <div className="calendar-weekday" key={day}>{day}</div>
              ))}

              {calendarDays.map((day, index) => {
                if (!day) {
                  return <div className="calendar-empty-day" key={`empty-${index}`} />
                }

                const date = localDate(new Date(year, month, day))
                const isToday = date === localDate(today)
                const isSelected = date === selectedDate
                const eventExists = hasEvent(date)
                const reminderExists = hasReminder(date)

                return (
                  <button
                    type="button"
                    key={date}
                    className={[
                      'calendar-day',
                      isToday ? 'calendar-today' : '',
                      isSelected ? 'calendar-selected' : '',
                      eventExists || reminderExists ? 'calendar-has-items' : '',
                    ].filter(Boolean).join(' ')}
                    onClick={() => setSelectedDate(date)}
                  >
                    <span>{day}</span>
                    {(eventExists || reminderExists) && (
                      <span className="calendar-dots">
                        {eventExists && <i className="calendar-event-dot" />}
                        {reminderExists && <i className="calendar-reminder-dot" />}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          )}

          <div className="calendar-legend">
            <span><i className="calendar-event-dot" /> Eventos</span>
            <span><i className="calendar-reminder-dot" /> Lembretes</span>
          </div>
        </section>

        <aside className="calendar-sidebar">
          <div className="calendar-selected-header">
            <span className="eyebrow">SEU DIA</span>
            <h3>{formatDate(selectedDate)}</h3>
            <button
              type="button"
              className="calendar-add-button"
              onClick={openNewEvent}
            >
              <Plus size={17} /> Adicionar evento
            </button>
          </div>

          <div className="calendar-agenda">
            <h4>Compromissos e lembretes</h4>

            {selectedEvents.length === 0 && selectedReminders.length === 0 ? (
              <div className="calendar-no-events">
                <CalendarDays size={30} />
                <p>Nenhum compromisso neste dia.</p>
                <span>Que tal planejar alguma coisa?</span>
              </div>
            ) : (
              <>
                {selectedEvents.map(event => (
                  <article className="calendar-agenda-item calendar-event-item" key={event.id}>
                    <div className="calendar-agenda-icon">
                      <CalendarDays size={17} />
                    </div>

                    <div className="calendar-agenda-content">
                      <strong>{event.title}</strong>
                      {event.description && <p>{event.description}</p>}
                      <span><Clock size={13} /> {event.time}</span>
                      <small>Evento</small>
                    </div>

                    <div className="calendar-event-actions">
                      <button
                        type="button"
                        onClick={() => openEditEvent(event)}
                        aria-label="Editar evento"
                        title="Editar evento"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteEvent(event.id)}
                        aria-label="Excluir evento"
                        title="Excluir evento"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </article>
                ))}

                {selectedReminders.map(reminder => (
                  <article className="calendar-agenda-item calendar-reminder-item" key={reminder.id}>
                    <div className="calendar-agenda-icon">
                      <Clock size={17} />
                    </div>
                    <div className="calendar-agenda-content">
                      <strong>{reminder.title}</strong>
                      <span><Clock size={13} /> {reminder.time}</span>
                      <small>{reminder.completed ? 'Lembrete concluído' : 'Lembrete'}</small>
                    </div>
                  </article>
                ))}
              </>
            )}
          </div>
        </aside>
      </div>

      <div className="calendar-footer-note">
        <Sparkles size={17} />
        Cada dia é uma nova oportunidade de viver algo bonito. ♡
      </div>

      {showForm && (
        <div className="reminder-modal-overlay" onClick={() => setShowForm(false)}>
          <div className="reminder-modal" onClick={e => e.stopPropagation()}>
            <div className="reminder-modal-header">
              <div>
                <span className="eyebrow">UM NOVO MOMENTO</span>
                <h3>{editingId !== null ? 'Editar evento ♡' : 'Novo evento ♡'}</h3>
              </div>
              <button type="button" onClick={() => setShowForm(false)} aria-label="Fechar">
                <X size={20} />
              </button>
            </div>

            <p className="calendar-form-date">
              <CalendarDays size={15} /> {formatDate(selectedDate)}
            </p>

            <label htmlFor="calendar-event-title">Nome do evento</label>
            <input
              id="calendar-event-title"
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="Ex.: Consulta, passeio, aniversário..."
              autoFocus
            />

            <label htmlFor="calendar-event-description">Descrição (opcional)</label>
            <textarea
              id="calendar-event-description"
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Adicione algum detalhe..."
              rows={3}
            />

            <label htmlFor="calendar-event-time">Horário</label>
            <input
              id="calendar-event-time"
              type="time"
              value={time}
              onChange={e => setTime(e.target.value)}
            />

            <div className="reminder-modal-footer">
              <button type="button" className="reminder-cancel" onClick={() => setShowForm(false)}>
                Cancelar
              </button>
              <button
                type="button"
                className="reminder-save"
                onClick={saveEvent}
                disabled={!title.trim()}
              >
                {editingId !== null ? <Pencil size={16} /> : <Plus size={16} />}
                {editingId !== null ? 'Salvar alterações' : 'Salvar evento'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
