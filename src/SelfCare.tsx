
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import {
  Heart, Sparkles, Droplets, Sun, Moon, Flower2,
  Smile, Cloud, Meh, Check, Plus, Trash2
} from 'lucide-react'

import { supabase } from './supabase'

const STORAGE_KEY = 'chamego-selfcare'

const initialTasks = [
  { id: 1, title: 'Lavar o rosto', category: 'Pele', done: false },
  { id: 2, title: 'Passar hidratante', category: 'Pele', done: false },
  { id: 3, title: 'Beber bastante água', category: 'Corpo', done: false },
  { id: 4, title: 'Ter um momento de descanso', category: 'Mente', done: false },
]

const moods = [
  { id: 'feliz', label: 'Feliz', icon: Smile },
  { id: 'tranquila', label: 'Tranquila', icon: Sun },
  { id: 'normal', label: 'Normal', icon: Meh },
  { id: 'cansada', label: 'Cansada', icon: Cloud },
  { id: 'triste', label: 'Tristinha', icon: Moon },
]

type Task = {
  id: number
  title: string
  category: string
  done: boolean
}

type DayData = {
  mood: string
  note: string
  tasks: Task[]
}

type SelfCareData = Record<string, DayData>

type DatabaseDay = {
  date: string
  mood: string
  note: string
  tasks: Task[]
}

function getToday() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function createDay(): DayData {
  return {
    mood: '',
    note: '',
    tasks: initialTasks.map(task => ({ ...task })),
  }
}

function readStorage(): SelfCareData {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved ? JSON.parse(saved) : {}
  } catch {
    return {}
  }
}

export default function SelfCare() {
  const [data, setData] = useState<SelfCareData>({})
  const [newTask, setNewTask] = useState('')
  const [showTaskForm, setShowTaskForm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const today = getToday()
  const currentDay = data[today] || createDay()

  const completedCount = currentDay.tasks.filter(task => task.done).length
  const totalCount = currentDay.tasks.length
  const percentage = totalCount === 0
    ? 0
    : Math.round((completedCount / totalCount) * 100)

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    setLoading(true)

    try {
      const { data: rows, error } = await supabase
        .from('self_care_days')
        .select('date, mood, note, tasks')
        .order('date', { ascending: false })

      if (error) throw error

      const loaded: SelfCareData = {}

      ;(rows as DatabaseDay[]).forEach(row => {
        loaded[row.date] = {
          mood: row.mood || '',
          note: row.note || '',
          tasks: row.tasks || [],
        }
      })

      if (rows.length === 0) {
        const localData = readStorage()

        for (const [date, day] of Object.entries(localData)) {
          const { error: insertError } = await supabase
            .from('self_care_days')
            .insert({
              date,
              mood: day.mood,
              note: day.note,
              tasks: day.tasks,
            })

          if (insertError) throw insertError
          loaded[date] = day
        }
      }

      setData(loaded)
    } catch (error) {
      console.error('Erro ao carregar autocuidado:', error)
      alert('Não foi possível carregar seus dados de autocuidado.')
    } finally {
      setLoading(false)
    }
  }

  async function saveDay(day: DayData) {
    setSaving(true)

    try {
      const { data: userData, error: userError } =
        await supabase.auth.getUser()

      if (userError) throw userError
      if (!userData.user) throw new Error('Usuário não autenticado.')

      const { error } = await supabase
        .from('self_care_days')
        .upsert({
          user_id: userData.user.id,
          date: today,
          mood: day.mood,
          note: day.note,
          tasks: day.tasks,
        }, {
          onConflict: 'user_id,date',
        })

      if (error) throw error
    } catch (error) {
      console.error('Erro ao salvar autocuidado:', error)
      alert('Não foi possível salvar suas alterações.')
    } finally {
      setSaving(false)
    }
  }

  function updateToday(updates: Partial<DayData>) {
    const updatedDay = {
      ...currentDay,
      ...updates,
    }

    setData(current => ({
      ...current,
      [today]: updatedDay,
    }))

    saveDay(updatedDay)
  }

  function toggleTask(id: number) {
    updateToday({
      tasks: currentDay.tasks.map(task =>
        task.id === id ? { ...task, done: !task.done } : task
      ),
    })
  }

  function addTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!newTask.trim()) return

    updateToday({
      tasks: [
        ...currentDay.tasks,
        {
          id: Date.now(),
          title: newTask.trim(),
          category: 'Meu cuidado',
          done: false,
        },
      ],
    })

    setNewTask('')
    setShowTaskForm(false)
  }

  function deleteTask(id: number) {
    updateToday({
      tasks: currentDay.tasks.filter(task => task.id !== id),
    })
  }

  if (loading) {
    return (
      <main className="selfcare-page">
        <div className="selfcare-empty">
          <Heart size={25} />
          <p>Carregando seu cantinho de autocuidado...</p>
        </div>
      </main>
    )
  }

  return (
    <main className="selfcare-page">

      <header className="selfcare-heading">
        <div>
          <span className="selfcare-eyebrow">
            <Sparkles size={14} /> UM TEMPO SÓ SEU
          </span>
          <h2>Meu autocuidado <span>♡</span></h2>
          <p>Você também merece receber todo o carinho que oferece.</p>
        </div>
        <div className="selfcare-heading-decoration">
          <Flower2 size={35} />
        </div>
      </header>

      <section className="selfcare-hero">
        <div className="selfcare-hero-content">
          <span>UM LEMBRETE IMPORTANTE</span>
          <h3>Não se esqueça de você, tá?</h3>
          <p>
            Respeite seu tempo, celebre suas pequenas conquistas
            e cuide de si com carinho.
          </p>
        </div>
        <div className="selfcare-hero-heart">
          <Heart size={45} />
        </div>
        <span className="selfcare-hero-decoration">✿</span>
      </section>

      <section className="selfcare-mood-card">
        <div className="selfcare-section-title">
          <div>
            <span className="selfcare-eyebrow">SEU SENTIMENTO</span>
            <h3>Como você está hoje?</h3>
          </div>
          <Heart size={21} />
        </div>

        <div className="selfcare-moods">
          {moods.map(mood => {
            const MoodIcon = mood.icon
            const selected = currentDay.mood === mood.id

            return (
              <button
                type="button"
                key={mood.id}
                className={`selfcare-mood ${selected ? 'selected' : ''}`}
                onClick={() => updateToday({ mood: mood.id })}
              >
                <MoodIcon size={24} />
                <span>{mood.label}</span>
              </button>
            )
          })}
        </div>

        {currentDay.mood && (
          <p className="selfcare-mood-feedback">
            Seu sentimento merece espaço. Obrigada por reconhecer como está se sentindo. ♡
          </p>
        )}
      </section>

      <section className="selfcare-routine-card">
        <div className="selfcare-section-title">
          <div>
            <span className="selfcare-eyebrow">PEQUENOS CUIDADOS</span>
            <h3>Meu checklist de hoje</h3>
          </div>
          <span className="selfcare-counter">
            {completedCount}/{totalCount}
          </span>
        </div>

        <div className="selfcare-progress">
          <div style={{ width: `${percentage}%` }} />
        </div>

        <p className="selfcare-progress-text">
          {percentage === 100 && totalCount > 0
            ? 'Tudo feito! Você merece esse carinho. ✨'
            : `${percentage}% dos seus cuidados concluídos hoje.`}
        </p>

        <div className="selfcare-tasks">
          {currentDay.tasks.map(task => (
            <div
              className={`selfcare-task ${task.done ? 'done' : ''}`}
              key={task.id}
            >
              <button
                type="button"
                className="selfcare-task-check"
                onClick={() => toggleTask(task.id)}
                aria-label="Marcar cuidado como concluído"
              >
                {task.done && <Check size={16} />}
              </button>

              <div className="selfcare-task-info">
                <strong>{task.title}</strong>
                <span>{task.category}</span>
              </div>

              <button
                type="button"
                className="selfcare-task-delete"
                onClick={() => deleteTask(task.id)}
                aria-label="Excluir cuidado"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>

        {showTaskForm ? (
          <form className="selfcare-add-form" onSubmit={addTask}>
            <input
              value={newTask}
              onChange={event => setNewTask(event.target.value)}
              placeholder="Qual cuidado deseja adicionar?"
              maxLength={60}
              autoFocus
            />
            <button type="submit" disabled={!newTask.trim()}>
              <Plus size={17} /> Adicionar
            </button>
          </form>
        ) : (
          <button
            type="button"
            className="selfcare-add-button"
            onClick={() => setShowTaskForm(true)}
          >
            <Plus size={17} /> Adicionar um cuidado
          </button>
        )}
      </section>

      <section className="selfcare-note-card">
        <div className="selfcare-section-title">
          <div>
            <span className="selfcare-eyebrow">UM ESPAÇO PARA VOCÊ</span>
            <h3>Como foi seu dia?</h3>
          </div>
          <Flower2 size={23} />
        </div>

        <p>
          Escreva o que está sentindo, algo bom que aconteceu
          ou simplesmente coloque seus pensamentos no papel.
        </p>

        <textarea
          value={currentDay.note}
          onChange={event => updateToday({ note: event.target.value })}
          placeholder="Hoje eu estou me sentindo..."
          rows={5}
          maxLength={2000}
        />

        <div className="selfcare-note-footer">
          <span>Seus pensamentos são só seus. ♡</span>
          <span>{currentDay.note.length}/2000</span>
        </div>
      </section>

      <footer className="selfcare-footer">
        <Droplets size={17} />
        <span>Floresça no seu próprio tempo. Você é especial! ♡</span>
      </footer>

      {saving && (
        <span className="selfcare-saving">Salvando...</span>
      )}

    </main>
  )
}
