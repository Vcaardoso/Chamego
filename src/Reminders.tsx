
import { useEffect, useState } from 'react'
import {
  Plus, Bell, Clock, CalendarDays, CheckCircle2,
  Circle, Trash2, X, Save, AlarmClock, Sparkles, Pencil
} from 'lucide-react'

import {
  getAll,
  insertOne,
  updateOne,
  deleteOne
} from './database'

type Reminder = {
  id: number
  title: string
  description: string
  date: string
  time: string
  priority: 'Baixa' | 'Média' | 'Alta'
  completed: boolean
}

type Filter = 'Todos' | 'Pendentes' | 'Concluídos'

const storageKey = 'chamego-reminders'

function getToday() {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function formatDate(date: string) {
  if (!date) return ''

  return new Date(`${date}T12:00:00`).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
}

function isOverdue(reminder: Reminder) {
  if (reminder.completed) return false

  return new Date(
    `${reminder.date}T${reminder.time}:00`
  ).getTime() < Date.now()
}

export default function Reminders() {
  const [reminders, setReminders] = useState<Reminder[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<Filter>('Todos')
  const [isCreating, setIsCreating] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [date, setDate] = useState(getToday())
  const [time, setTime] = useState('09:00')
  const [priority, setPriority] = useState<Reminder['priority']>('Média')

  useEffect(() => {
    loadReminders()
  }, [])

  async function loadReminders() {
    setLoading(true)

    try {
      const remoteReminders = await getAll<Reminder>('reminders')

      if (remoteReminders.length > 0) {
        setReminders(
          remoteReminders.map(item => ({
            ...item,
            time: item.time?.slice(0, 5) || '09:00',
          }))
        )
      } else {
        const saved = localStorage.getItem(storageKey)
        const localReminders: Reminder[] = saved ? JSON.parse(saved) : []

        if (localReminders.length > 0) {
          const migrated = await Promise.all(
            localReminders.map(({ id, ...item }) =>
              insertOne('reminders', item)
            )
          )

          setReminders(
            (migrated as Reminder[]).map(item => ({
              ...item,
              time: item.time?.slice(0, 5) || '09:00',
            }))
          )
        } else {
          setReminders([])
        }
      }
    } catch (error) {
      console.error('Erro ao carregar lembretes:', error)
      alert('Não foi possível carregar os lembretes. Verifique sua conexão.')
    } finally {
      setLoading(false)
    }
  }

  const pendingCount = reminders.filter(item => !item.completed).length
  const completedCount = reminders.filter(item => item.completed).length
  const overdueCount = reminders.filter(isOverdue).length

  const filteredReminders = reminders
    .filter(item => {
      if (filter === 'Pendentes') return !item.completed
      if (filter === 'Concluídos') return item.completed
      return true
    })
    .sort((a, b) => {
      const dateA = new Date(`${a.date}T${a.time}:00`).getTime()
      const dateB = new Date(`${b.date}T${b.time}:00`).getTime()

      return dateA - dateB
    })

  function resetForm() {
    setTitle('')
    setDescription('')
    setDate(getToday())
    setTime('09:00')
    setPriority('Média')
    setEditingId(null)
    setIsCreating(false)
  }

  function openEdit(reminder: Reminder) {
    setTitle(reminder.title)
    setDescription(reminder.description)
    setDate(reminder.date)
    setTime(reminder.time)
    setPriority(reminder.priority)
    setEditingId(reminder.id)
    setIsCreating(true)
  }

  async function saveReminder() {
    if (!title.trim() || !date || !time) return

    const reminderData = {
      title: title.trim(),
      description: description.trim(),
      date,
      time,
      priority,
      completed: editingId
        ? reminders.find(item => item.id === editingId)?.completed ?? false
        : false,
    }

    try {
      if (editingId !== null) {
        const updated = await updateOne(
          'reminders',
          editingId,
          reminderData
        )

        setReminders(current =>
          current.map(item =>
            item.id === editingId
              ? {
                  ...(updated as Reminder),
                  time: (updated as Reminder).time?.slice(0, 5) || time,
                }
              : item
          )
        )
      } else {
        const created = await insertOne('reminders', reminderData)

        setReminders(current => [
          ...current,
          {
            ...(created as Reminder),
            time: (created as Reminder).time?.slice(0, 5) || time,
          },
        ])
      }

      resetForm()
    } catch (error) {
      console.error('Erro ao salvar lembrete:', error)
      alert('Não foi possível salvar o lembrete. Tente novamente.')
    }
  }

  async function toggleCompleted(id: number) {
    const reminder = reminders.find(item => item.id === id)
    if (!reminder) return

    try {
      await updateOne('reminders', id, {
        completed: !reminder.completed,
      })

      setReminders(current =>
        current.map(item =>
          item.id === id
            ? { ...item, completed: !item.completed }
            : item
        )
      )
    } catch (error) {
      console.error('Erro ao atualizar lembrete:', error)
      alert('Não foi possível atualizar o lembrete.')
    }
  }

  async function postponeReminder(id: number) {
    const reminder = reminders.find(item => item.id === id)
    if (!reminder) return

    const nextDate = new Date(`${reminder.date}T12:00:00`)
    nextDate.setDate(nextDate.getDate() + 1)

    const year = nextDate.getFullYear()
    const month = String(nextDate.getMonth() + 1).padStart(2, '0')
    const day = String(nextDate.getDate()).padStart(2, '0')
    const newDate = `${year}-${month}-${day}`

    try {
      await updateOne('reminders', id, { date: newDate })

      setReminders(current =>
        current.map(item =>
          item.id === id
            ? { ...item, date: newDate }
            : item
        )
      )
    } catch (error) {
      console.error('Erro ao adiar lembrete:', error)
      alert('Não foi possível adiar o lembrete.')
    }
  }

  async function deleteReminder(id: number) {
    if (!window.confirm('Deseja excluir este lembrete?')) return

    try {
      await deleteOne('reminders', id)

      setReminders(current =>
        current.filter(item => item.id !== id)
      )
    } catch (error) {
      console.error('Erro ao excluir lembrete:', error)
      alert('Não foi possível excluir o lembrete.')
    }
  }

  return (
    <div className="reminders-page">

      <div className="reminders-heading">
        <div>
          <span className="eyebrow">
            <Bell size={14} /> NÃO ESQUEÇA DO QUE IMPORTA
          </span>

          <h2>Meus lembretes <span>♡</span></h2>

          <p>
            Organize seus compromissos e cuide de cada detalhe do seu dia.
          </p>
        </div>

        <button
          className="reminders-create-button"
          onClick={() => setIsCreating(true)}
        >
          <Plus size={18} /> Novo lembrete
        </button>
      </div>

      <div className="reminders-stats">
        <div className="reminder-stat stat-pink">
          <span>PENDENTES</span>
          <strong>{pendingCount}</strong>
          <Circle size={19} />
        </div>

        <div className="reminder-stat stat-purple">
          <span>CONCLUÍDOS</span>
          <strong>{completedCount}</strong>
          <CheckCircle2 size={19} />
        </div>

        <div className="reminder-stat stat-green">
          <span>ATRASADOS</span>
          <strong>{overdueCount}</strong>
          <AlarmClock size={19} />
        </div>
      </div>

      <div className="reminders-list-panel">

        <div className="reminders-list-heading">
          <div>
            <span className="eyebrow">SUA ORGANIZAÇÃO</span>
            <h3>Todos os lembretes <span>✿</span></h3>
          </div>

          <div className="reminders-filters">
            {(['Todos', 'Pendentes', 'Concluídos'] as Filter[]).map(item => (
              <button
                key={item}
                className={filter === item ? 'selected' : ''}
                onClick={() => setFilter(item)}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="reminders-empty">
            <div><Bell size={30} /></div>
            <h3>Carregando lembretes...</h3>
          </div>
        ) : filteredReminders.length > 0 ? (
          <div className="reminders-list">

            {filteredReminders.map(reminder => {
              const overdue = isOverdue(reminder)

              return (
                <article
                  className={`reminder-card ${
                    reminder.completed ? 'reminder-completed' : ''
                  } ${overdue ? 'reminder-overdue' : ''}`}
                  key={reminder.id}
                >
                  <button
                    type="button"
                    className="reminder-check"
                    onClick={() => toggleCompleted(reminder.id)}
                    aria-label="Alterar conclusão"
                  >
                    {reminder.completed
                      ? <CheckCircle2 size={22} />
                      : <Circle size={22} />
                    }
                  </button>

                  <div className="reminder-card-content">

                    <div className="reminder-card-top">
                      <span className={`reminder-priority priority-${reminder.priority.toLowerCase()}`}>
                        {reminder.priority} prioridade
                      </span>

                      {overdue && (
                        <span className="reminder-overdue-label">
                          Atrasado
                        </span>
                      )}

                      {reminder.completed && (
                        <span className="reminder-done-label">
                          Concluído
                        </span>
                      )}
                    </div>

                    <h4>{reminder.title}</h4>

                    {reminder.description && (
                      <p>{reminder.description}</p>
                    )}

                    <div className="reminder-card-details">
                      <span>
                        <CalendarDays size={14} />
                        {formatDate(reminder.date)}
                      </span>

                      <span>
                        <Clock size={14} />
                        {reminder.time}
                      </span>
                    </div>
                  </div>

                  <div className="reminder-card-actions">
                    <button
                      type="button"
                      onClick={() => openEdit(reminder)}
                      title="Editar lembrete"
                      aria-label="Editar lembrete"
                    >
                      <Pencil size={17} />
                    </button>

                    {!reminder.completed && (
                      <button
                        type="button"
                        onClick={() => postponeReminder(reminder.id)}
                        title="Adiar para amanhã"
                        aria-label="Adiar para amanhã"
                      >
                        <AlarmClock size={17} />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => deleteReminder(reminder.id)}
                      title="Excluir lembrete"
                      aria-label="Excluir lembrete"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </article>
              )
            })}

          </div>
        ) : (
          <div className="reminders-empty">
            <div><Bell size={30} /></div>

            <h3>Nenhum lembrete por aqui!</h3>

            <p>Que tal organizar seu próximo compromisso?</p>

            <button onClick={() => setIsCreating(true)}>
              <Plus size={16} /> Criar lembrete
            </button>
          </div>
        )}

      </div>

      <div className="reminders-footer-note">
        <Sparkles size={17} />
        Um dia de cada vez. Você não precisa fazer tudo de uma vez! ♡
      </div>

      {isCreating && (
        <div
          className="reminder-modal-overlay"
          onClick={resetForm}
        >
          <div
            className="reminder-modal"
            onClick={e => e.stopPropagation()}
          >

            <div className="reminder-modal-header">
              <div>
                <span className="eyebrow">ORGANIZE SEU DIA</span>
                <h3>{editingId !== null ? 'Editar lembrete ♡' : 'Novo lembrete ♡'}</h3>
              </div>

              <button
                type="button"
                onClick={resetForm}
                aria-label="Fechar"
              >
                <X size={20} />
              </button>
            </div>

            <label htmlFor="reminder-title">
              O que você precisa lembrar?
            </label>

            <input
              id="reminder-title"
              name="reminder-title"
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="Ex.: Fazer trabalho da faculdade..."
              autoFocus
            />

            <label htmlFor="reminder-description">
              Descrição (opcional)
            </label>

            <textarea
              id="reminder-description"
              name="reminder-description"
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Adicione algum detalhe..."
              rows={3}
            />

            <div className="reminder-form-row">

              <div>
                <label htmlFor="reminder-date">Data</label>

                <input
                  id="reminder-date"
                  name="reminder-date"
                  type="date"
                  min={getToday()}
                  value={date}
                  onChange={e => setDate(e.target.value)}
                />
              </div>

              <div>
                <label htmlFor="reminder-time">Horário</label>

                <input
                  id="reminder-time"
                  name="reminder-time"
                  type="time"
                  value={time}
                  onChange={e => setTime(e.target.value)}
                />
              </div>

            </div>

            <label htmlFor="reminder-priority">Prioridade</label>

            <select
              id="reminder-priority"
              name="reminder-priority"
              value={priority}
              onChange={e =>
                setPriority(e.target.value as Reminder['priority'])
              }
            >
              <option value="Baixa">Baixa</option>
              <option value="Média">Média</option>
              <option value="Alta">Alta</option>
            </select>

            <div className="reminder-modal-footer">
              <button
                type="button"
                className="reminder-cancel"
                onClick={resetForm}
              >
                Cancelar
              </button>

              <button
                type="button"
                className="reminder-save"
                onClick={saveReminder}
                disabled={!title.trim() || !date || !time}
              >
                <Save size={16} />
                {editingId !== null ? 'Salvar alterações' : 'Salvar lembrete'}
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  )
}
