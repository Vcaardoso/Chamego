
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import {
  BookHeart, Plus, Search, Heart, Trash2, Pencil,
  X, Save, Smile, Sun, Cloud, Moon, Meh, Sparkles
} from 'lucide-react'

import { getAll, insertOne, updateOne, deleteOne } from './database'

type Entry = {
  id: number
  title: string
  content: string
  mood: string
  date: string
  created_at: string
  user_id?: string
}

const STORAGE_KEY = 'chamego-diary'

const moods = [
  { id: 'feliz', label: 'Feliz', icon: Smile },
  { id: 'tranquila', label: 'Tranquila', icon: Sun },
  { id: 'normal', label: 'Normal', icon: Meh },
  { id: 'cansada', label: 'Cansada', icon: Cloud },
  { id: 'triste', label: 'Tristinha', icon: Moon },
]

function today() {
  const date = new Date()
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatDate(dateString: string) {
  const [year, month, day] = dateString.split('-')
  return `${day}/${month}/${year}`
}

function loadEntries(): Entry[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved ? JSON.parse(saved) : []
  } catch {
    return []
  }
}

export default function Diary() {
  const [entries, setEntries] = useState<Entry[]>([])
  const [search, setSearch] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(true)

  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [mood, setMood] = useState('feliz')
  const [date, setDate] = useState(today())

  useEffect(() => {
    loadDiary()
  }, [])

  async function loadDiary() {
    setLoading(true)

    try {
      let remoteEntries = await getAll<Entry>('diary_entries')

      if (remoteEntries.length === 0) {
        const localEntries = loadEntries()

        if (localEntries.length > 0) {
          const migrated = await Promise.all(
            localEntries.map(entry =>
              insertOne('diary_entries', {
                title: entry.title,
                content: entry.content,
                mood: entry.mood,
                date: entry.date,
                created_at: new Date(
                  entry.created_at || Date.now()
                ).toISOString(),
              })
            )
          )

          remoteEntries = migrated as Entry[]
        }
      }

      setEntries(remoteEntries)
    } catch (error) {
      console.error('Erro ao carregar diário:', error)
      alert('Não foi possível carregar seu diário.')
    } finally {
      setLoading(false)
    }
  }

  const filteredEntries = entries
    .filter(entry => {
      const text = `${entry.title} ${entry.content}`.toLowerCase()
      return text.includes(search.toLowerCase())
    })
    .sort((a, b) =>
      new Date(b.created_at).getTime() -
      new Date(a.created_at).getTime()
    )

  function openNewEntry() {
    setEditingId(null)
    setTitle('')
    setContent('')
    setMood('feliz')
    setDate(today())
    setShowForm(true)
  }

  function openEditEntry(entry: Entry) {
    setEditingId(entry.id)
    setTitle(entry.title)
    setContent(entry.content)
    setMood(entry.mood)
    setDate(entry.date)
    setShowForm(true)
  }

  async function saveEntry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!title.trim() || !content.trim() || !date) return

    try {
      if (editingId !== null) {
        const updated = await updateOne('diary_entries', editingId, {
          title: title.trim(),
          content: content.trim(),
          mood,
          date,
        })

        setEntries(current =>
          current.map(entry =>
            entry.id === editingId
              ? updated as Entry
              : entry
          )
        )
      } else {
        const created = await insertOne('diary_entries', {
          title: title.trim(),
          content: content.trim(),
          mood,
          date,
          created_at: new Date().toISOString(),
        })

        setEntries(current => [...current, created as Entry])
      }

      setShowForm(false)
      setEditingId(null)
    } catch (error) {
      console.error('Erro ao salvar entrada:', error)
      alert('Não foi possível salvar sua entrada.')
    }
  }

  async function deleteEntry(id: number) {
    if (!window.confirm('Deseja realmente excluir esta lembrança?')) return

    try {
      await deleteOne('diary_entries', id)
      setEntries(current => current.filter(entry => entry.id !== id))
    } catch (error) {
      console.error('Erro ao excluir entrada:', error)
      alert('Não foi possível excluir esta entrada.')
    }
  }

  function cancelForm() {
    setShowForm(false)
    setEditingId(null)
  }

  function getMoodLabel(id: string) {
    return moods.find(item => item.id === id)?.label || 'Meu dia'
  }

  return (
    <main className="diary-page">

      <header className="diary-heading">
        <div>
          <span className="diary-eyebrow">
            <Sparkles size={14} /> UM CANTINHO SÓ SEU
          </span>
          <h2>Meu diário <span>♡</span></h2>
          <p>Guarde aqui seus pensamentos, sentimentos e momentos.</p>
        </div>

        <div className="diary-heading-icon">
          <BookHeart size={32} />
        </div>
      </header>

      <section className="diary-banner">
        <div>
          <span>QUERIDA EU...</span>
          <h3>Este espaço é seu.</h3>
          <p>
            Não precisa escrever bonito, nem ter todas as respostas.
            Apenas seja você mesma.
          </p>
        </div>
        <div className="diary-banner-heart">
          <Heart size={42} />
        </div>
      </section>

      <div className="diary-toolbar">
        <div className="diary-search">
          <Search size={17} />
          <input
            type="text"
            placeholder="Pesquisar no meu diário..."
            value={search}
            onChange={event => setSearch(event.target.value)}
          />
          {search && (
            <button type="button" onClick={() => setSearch('')}>
              <X size={15} />
            </button>
          )}
        </div>

        <button
          type="button"
          className="diary-new-button"
          onClick={openNewEntry}
        >
          <Plus size={17} />
          Nova entrada
        </button>
      </div>

      {showForm && (
        <section className="diary-form-card">
          <div className="diary-form-heading">
            <div>
              <span className="diary-eyebrow">
                {editingId !== null ? 'EDITANDO MEMÓRIA' : 'NOVO CAPÍTULO'}
              </span>
              <h3>{editingId !== null ? 'Editar entrada' : 'Escreva seu dia'}</h3>
            </div>

            <button
              type="button"
              className="diary-close-button"
              onClick={cancelForm}
              aria-label="Fechar formulário"
            >
              <X size={19} />
            </button>
          </div>

          <form onSubmit={saveEntry}>
            <label htmlFor="diary-title">Título</label>
            <input
              id="diary-title"
              value={title}
              onChange={event => setTitle(event.target.value)}
              placeholder="Dê um nome para esse dia..."
              maxLength={80}
              required
            />

            <label htmlFor="diary-date">Data</label>
            <input
              id="diary-date"
              type="date"
              value={date}
              onChange={event => setDate(event.target.value)}
              required
            />

            <label>Como você estava se sentindo?</label>
            <div className="diary-moods">
              {moods.map(item => {
                const MoodIcon = item.icon
                return (
                  <button
                    type="button"
                    key={item.id}
                    className={mood === item.id ? 'selected' : ''}
                    onClick={() => setMood(item.id)}
                  >
                    <MoodIcon size={19} />
                    <span>{item.label}</span>
                  </button>
                )
              })}
            </div>

            <label htmlFor="diary-content">Seu texto</label>
            <textarea
              id="diary-content"
              value={content}
              onChange={event => setContent(event.target.value)}
              placeholder="Querida eu, hoje aconteceu..."
              rows={7}
              required
            />

            <div className="diary-form-footer">
              <span>Escreva sem medo de ser você. ♡</span>
              <button type="submit" className="diary-save-button">
                <Save size={16} />
                Salvar entrada
              </button>
            </div>
          </form>
        </section>
      )}

      <div className="diary-list-heading">
        <div>
          <span className="diary-eyebrow">SUAS HISTÓRIAS</span>
          <h3>Minhas lembranças</h3>
        </div>
        <span className="diary-entry-count">
          {entries.length} {entries.length === 1 ? 'entrada' : 'entradas'}
        </span>
      </div>

      {loading ? (
        <section className="diary-empty">
          <BookHeart size={30} />
          <p>Carregando suas lembranças...</p>
        </section>
      ) : filteredEntries.length === 0 ? (
        <section className="diary-empty">
          <div className="diary-empty-icon">
            <BookHeart size={33} />
          </div>
          <h3>
            {search
              ? 'Nenhuma entrada encontrada'
              : 'Seu diário está esperando por você'}
          </h3>
          <p>
            {search
              ? 'Tente pesquisar por outra palavra.'
              : 'Comece escrevendo sobre seu dia. Cada pequena história merece ser guardada.'}
          </p>
          {!search && (
            <button type="button" onClick={openNewEntry}>
              <Plus size={16} /> Escrever primeira entrada
            </button>
          )}
        </section>
      ) : (
        <div className="diary-entries">
          {filteredEntries.map(entry => (
            <article className="diary-entry" key={entry.id}>
              <div className="diary-entry-top">
                <span className="diary-entry-date">
                  {formatDate(entry.date)}
                </span>
                <span className="diary-entry-mood">
                  <Heart size={12} /> {getMoodLabel(entry.mood)}
                </span>
              </div>

              <h3>{entry.title}</h3>

              <p className="diary-entry-content">
                {entry.content}
              </p>

              <div className="diary-entry-actions">
                <button
                  type="button"
                  onClick={() => openEditEntry(entry)}
                >
                  <Pencil size={14} /> Editar
                </button>
                <button
                  type="button"
                  className="diary-delete-button"
                  onClick={() => deleteEntry(entry.id)}
                >
                  <Trash2 size={14} /> Excluir
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <footer className="diary-footer">
        <Heart size={16} />
        <span>Um dia, você vai reler tudo isso e sorrir. ♡</span>
      </footer>

    </main>
  )
}
