
import { useEffect, useState } from 'react'
import {
  Plus, Check, Trash2, Sun, Moon, Heart,
  Sparkles, Droplets, BookOpen, Dumbbell, X
} from 'lucide-react'

import { getAll, insertOne, deleteOne } from './database'

type Habit = {
  id: number
  name: string
  icon: string
  color: string
}

type ProgressRow = {
  id: number
  habit_id: number
  date: string
}

type DailyProgress = Record<string, number[]>

const HABITS_KEY = 'chamego-routine-habits'
const PROGRESS_KEY = 'chamego-routine-progress'

const initialHabits: Habit[] = [
  { id: 1, name: 'Beber água', icon: 'water', color: 'blue' },
  { id: 2, name: 'Cuidar de mim', icon: 'heart', color: 'pink' },
  { id: 3, name: 'Ler um pouquinho', icon: 'book', color: 'purple' },
  { id: 4, name: 'Movimentar o corpo', icon: 'fitness', color: 'green' },
]

function getToday() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function readStorage<T,>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(key)
    return saved ? JSON.parse(saved) : fallback
  } catch {
    return fallback
  }
}

function HabitIcon({ icon }: { icon: string }) {
  const props = { size: 21 }

  switch (icon) {
    case 'water': return <Droplets {...props} />
    case 'book': return <BookOpen {...props} />
    case 'fitness': return <Dumbbell {...props} />
    default: return <Heart {...props} />
  }
}

export default function Routine() {
  const [habits, setHabits] = useState<Habit[]>([])
  const [progress, setProgress] = useState<DailyProgress>({})
  const [loading, setLoading] = useState(true)
  const [newHabit, setNewHabit] = useState('')
  const [showForm, setShowForm] = useState(false)

  const today = getToday()
  const completed = progress[today] || []
  const total = habits.length
  const percentage = total === 0 ? 0 : Math.round((completed.length / total) * 100)

  useEffect(() => {
    loadRoutine()
  }, [])

  async function loadRoutine() {
    setLoading(true)

    try {
      const [remoteHabits, remoteProgress] = await Promise.all([
        getAll<Habit>('habits'),
        getAll<ProgressRow>('habit_progress'),
      ])

      let loadedHabits = remoteHabits

      if (remoteHabits.length === 0) {
        const saved = localStorage.getItem(HABITS_KEY)
        const localHabits: Habit[] = saved ? JSON.parse(saved) : initialHabits

        const migrated = await Promise.all(
          localHabits.map(({ id, ...habit }) =>
            insertOne('habits', habit)
          )
        )

        loadedHabits = migrated as Habit[]
      }

      const progressMap: DailyProgress = {}

      remoteProgress.forEach(item => {
        if (!progressMap[item.date]) progressMap[item.date] = []
        progressMap[item.date].push(item.habit_id)
      })

      if (remoteProgress.length === 0) {
        const savedProgress = readStorage<DailyProgress>(PROGRESS_KEY, {})
        const migratedProgress: ProgressRow[] = []

        for (const [date, ids] of Object.entries(savedProgress)) {
          for (const oldId of ids) {
            const habit = loadedHabits.find(
              item => item.id === oldId ||
                (item.name === initialHabits.find(h => h.id === oldId)?.name)
            )

            if (!habit) continue

            const inserted = await insertOne('habit_progress', {
              habit_id: habit.id,
              date,
            })

            migratedProgress.push(inserted as ProgressRow)
          }
        }

        migratedProgress.forEach(item => {
          if (!progressMap[item.date]) progressMap[item.date] = []
          progressMap[item.date].push(item.habit_id)
        })
      }

      setHabits(loadedHabits)
      setProgress(progressMap)
    } catch (error) {
      console.error('Erro ao carregar rotina:', error)
      alert('Não foi possível carregar sua rotina.')
    } finally {
      setLoading(false)
    }
  }

  async function toggleHabit(id: number) {
    const todayProgress = progress[today] || []
    const alreadyCompleted = todayProgress.includes(id)

    try {
      if (alreadyCompleted) {
        const { data, error } = await (
          await import('./supabase')
        ).supabase
          .from('habit_progress')
          .delete()
          .eq('habit_id', id)
          .eq('date', today)
          .select()

        if (error) throw error
        if (!data || data.length === 0) {
          throw new Error('Não foi possível remover o progresso.')
        }
      } else {
        await insertOne('habit_progress', {
          habit_id: id,
          date: today,
        })
      }

      setProgress(current => ({
        ...current,
        [today]: alreadyCompleted
          ? todayProgress.filter(item => item !== id)
          : [...todayProgress, id],
      }))
    } catch (error) {
      console.error('Erro ao atualizar hábito:', error)
      alert('Não foi possível atualizar este hábito.')
    }
  }

  async function addHabit() {
    if (!newHabit.trim()) return

    try {
      const created = await insertOne('habits', {
        name: newHabit.trim(),
        icon: 'heart',
        color: 'pink',
      })

      setHabits(current => [...current, created as Habit])
      setNewHabit('')
      setShowForm(false)
    } catch (error) {
      console.error('Erro ao adicionar hábito:', error)
      alert('Não foi possível adicionar o hábito.')
    }
  }

  async function deleteHabit(id: number) {
    if (!window.confirm('Deseja excluir este hábito?')) return

    try {
      const { supabase } = await import('./supabase')

      const { error: progressError } = await supabase
        .from('habit_progress')
        .delete()
        .eq('habit_id', id)

      if (progressError) throw progressError

      await deleteOne('habits', id)

      setHabits(current => current.filter(habit => habit.id !== id))

      setProgress(current => {
        const updated = { ...current }

        Object.keys(updated).forEach(date => {
          updated[date] = updated[date].filter(item => item !== id)
        })

        return updated
      })
    } catch (error) {
      console.error('Erro ao excluir hábito:', error)
      alert('Não foi possível excluir o hábito.')
    }
  }

  const greeting = new Date().getHours() < 12
    ? 'Bom dia'
    : new Date().getHours() < 18
      ? 'Boa tarde'
      : 'Boa noite'

  return (
    <div className="routine-page">
      <header className="routine-heading">
        <div>
          <span className="routine-eyebrow">
            <Sparkles size={14} /> PEQUENOS PASSOS, GRANDES CONQUISTAS
          </span>
          <h2>Minha rotina <span>♡</span></h2>
          <p>{greeting}!, que tal cuidar um pouquinho de você hoje?</p>
        </div>
        <div className="routine-heading-decoration">✿</div>
      </header>

      <section className="routine-welcome">
        <div className="routine-welcome-icon"><Sun size={27} /></div>
        <div>
          <span>UM DIA DE CADA VEZ</span>
          <h3>Você está indo muito bem!</h3>
          <p>Não precisa ser perfeito. Só precisa ser seu.</p>
        </div>
        <div className="routine-welcome-heart">♡</div>
      </section>

      <section className="routine-progress-card">
        <div className="routine-progress-top">
          <div>
            <span className="routine-eyebrow">SEU PROGRESSO DE HOJE</span>
            <h3>{percentage}% <small>concluído</small></h3>
          </div>
          <div className="routine-progress-count">
            {completed.length} de {total}
          </div>
        </div>

        <div className="routine-progress-track">
          <div className="routine-progress-fill" style={{ width: `${percentage}%` }} />
        </div>

        <p>
          {total === 0
            ? 'Adicione seu primeiro hábito para começar!'
            : percentage === 100
              ? 'Você conseguiu! Que orgulho de você! ✨'
              : 'Cada pequeno hábito é uma forma de carinho com você.'}
        </p>
      </section>

      <section className="routine-habits-section">
        <div className="routine-section-heading">
          <div>
            <span className="routine-eyebrow">SEU CANTINHO DE CUIDADO</span>
            <h3>Hábitos do dia <span>✿</span></h3>
          </div>

          <button
            type="button"
            className="routine-add-button"
            onClick={() => setShowForm(!showForm)}
          >
            {showForm ? <X size={17} /> : <Plus size={17} />}
            {showForm ? 'Fechar' : 'Novo hábito'}
          </button>
        </div>

        {showForm && (
          <form
            className="routine-new-form"
            onSubmit={event => {
              event.preventDefault()
              addHabit()
            }}
          >
            <input
              value={newHabit}
              onChange={event => setNewHabit(event.target.value)}
              placeholder="Ex.: Fazer skincare..."
              maxLength={50}
              autoFocus
            />
            <button type="submit" disabled={!newHabit.trim()}>
              <Plus size={17} /> Adicionar
            </button>
          </form>
        )}

        {loading ? (
          <div className="routine-empty">
            <Heart size={30} />
            <p>Carregando sua rotina...</p>
          </div>
        ) : habits.length === 0 ? (
          <div className="routine-empty">
            <Heart size={30} />
            <h4>Seu espaço está esperando por você!</h4>
            <p>Adicione hábitos que fazem bem para sua rotina.</p>
          </div>
        ) : (
          <div className="routine-habits-grid">
            {habits.map(habit => {
              const isCompleted = completed.includes(habit.id)

              return (
                <article
                  className={`routine-habit-card routine-${habit.color} ${isCompleted ? 'routine-habit-done' : ''}`}
                  key={habit.id}
                >
                  <div className="routine-habit-icon">
                    <HabitIcon icon={habit.icon} />
                  </div>

                  <div className="routine-habit-info">
                    <strong>{habit.name}</strong>
                    <span>
                      {isCompleted ? 'Você conseguiu! ♡' : 'Um passo de cada vez'}
                    </span>
                  </div>

                  <button
                    type="button"
                    className="routine-check-button"
                    onClick={() => toggleHabit(habit.id)}
                    aria-label={isCompleted ? 'Desmarcar hábito' : 'Concluir hábito'}
                  >
                    {isCompleted ? <Check size={19} /> : null}
                  </button>

                  <button
                    type="button"
                    className="routine-delete-button"
                    onClick={() => deleteHabit(habit.id)}
                    aria-label="Excluir hábito"
                  >
                    <Trash2 size={15} />
                  </button>
                </article>
              )
            })}
          </div>
        )}
      </section>

      <footer className="routine-footer">
        <Moon size={18} />
        <span>Descanse quando precisar. Você também merece cuidado. ♡</span>
      </footer>
    </div>
  )
}
