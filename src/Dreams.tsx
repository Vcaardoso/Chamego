
import { useEffect, useState } from 'react'
import {
  Plus, Sparkles, Heart, Plane, GraduationCap,
  Star, House, Briefcase, Check, Trash2, X,
  Trophy, CalendarDays, Pencil, Save
} from 'lucide-react'
import { getAll, insertOne, updateOne, deleteOne } from './database'

type Dream = {
  id: number
  title: string
  description: string
  category: string
  date: string
  completed: boolean
}

const categories = [
  { name: 'Viagens', icon: Plane },
  { name: 'Carreira', icon: Briefcase },
  { name: 'Estudos', icon: GraduationCap },
  { name: 'Vida pessoal', icon: Heart },
  { name: 'Experiências', icon: Star },
  { name: 'Meu cantinho', icon: House },
]

export default function Dreams() {
  const [dreams, setDreams] = useState<Dream[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('Vida pessoal')
  const [date, setDate] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    loadDreams()
  }, [])

  async function loadDreams() {
    try {
      setLoading(true)

      let data = await getAll<Dream>('dreams')

      const migrationKey = 'chamego-dreams-migrated'

      if (data.length === 0 && !localStorage.getItem(migrationKey)) {
        const localDreams: Dream[] = JSON.parse(
          localStorage.getItem('chamego-dreams') || '[]'
        )

        for (const dream of localDreams) {
          await insertOne('dreams', {
            title: dream.title,
            description: dream.description,
            category: dream.category,
            date: dream.date || null,
            completed: dream.completed,
          })
        }

        localStorage.setItem(migrationKey, 'true')
        data = await getAll<Dream>('dreams')
      }

      setDreams(data.sort((a, b) => b.id - a.id))
    } catch (error) {
      console.error('Erro ao carregar sonhos:', error)
      setErrorMessage('Não foi possível carregar seus sonhos.')
    } finally {
      setLoading(false)
    }
  }

  function resetForm() {
    setTitle('')
    setDescription('')
    setCategory('Vida pessoal')
    setDate('')
    setEditingId(null)
    setShowForm(false)
    setErrorMessage('')
  }

  function startEditing(dream: Dream) {
    setTitle(dream.title)
    setDescription(dream.description)
    setCategory(dream.category)
    setDate(dream.date || '')
    setEditingId(dream.id)
    setShowForm(true)
    setErrorMessage('')
  }

  async function saveDream() {
    if (!title.trim()) return

    try {
      setErrorMessage('')

      const values = {
        title: title.trim(),
        description: description.trim(),
        category,
        date: date || null,
      }

      if (editingId !== null) {
        await updateOne('dreams', editingId, values)

        setDreams(current =>
          current.map(dream =>
            dream.id === editingId
              ? { ...dream, ...values, date: date || '', completed: dream.completed }
              : dream
          )
        )
      } else {
        const newDream = await insertOne('dreams', {
          ...values,
          completed: false,
        }) as Dream

        setDreams(current => [newDream, ...current])
      }

      resetForm()
    } catch (error) {
      console.error('Erro ao salvar sonho:', error)
      setErrorMessage('Não foi possível salvar. Tente novamente.')
    }
  }

  async function toggleDream(id: number) {
    const dream = dreams.find(item => item.id === id)
    if (!dream) return

    try {
      await updateOne('dreams', id, {
        completed: !dream.completed,
      })

      setDreams(current =>
        current.map(item =>
          item.id === id
            ? { ...item, completed: !item.completed }
            : item
        )
      )
    } catch (error) {
      console.error('Erro ao atualizar sonho:', error)
      setErrorMessage('Não foi possível atualizar o sonho.')
    }
  }

  async function removeDream(id: number) {
    if (!window.confirm('Deseja realmente excluir este sonho?')) return

    try {
      await deleteOne('dreams', id)
      setDreams(current => current.filter(dream => dream.id !== id))
    } catch (error) {
      console.error('Erro ao excluir sonho:', error)
      setErrorMessage('Não foi possível excluir o sonho.')
    }
  }

  const completed = dreams.filter(dream => dream.completed).length
  const pending = dreams.length - completed

  return (
    <main className="dreams-page">
      <header className="dreams-header">
        <div>
          <span className="dreams-eyebrow">
            <Sparkles size={14} /> UM PEDACINHO DO FUTURO
          </span>
          <h2>Meus sonhos <span>♡</span></h2>
          <p>Todos os sonhos começam com a vontade de realizar.</p>
        </div>

        <div className="dreams-header-icon">
          <Star size={30} />
        </div>
      </header>

      <section className="dreams-welcome">
        <div className="dreams-welcome-decoration">✦</div>
        <span>SE PERMITA SONHAR</span>
        <h3>O futuro também é feito<br />das coisas que você deseja.</h3>
        <p>Guarde aqui tudo aquilo que faz seu coração brilhar.</p>
        <Heart size={25} className="dreams-welcome-heart" />
      </section>

      <section className="dreams-stats">
        <div className="dreams-stat">
          <span className="dreams-stat-icon"><Star size={18} /></span>
          <div>
            <strong>{dreams.length}</strong>
            <span>Sonhos guardados</span>
          </div>
        </div>

        <div className="dreams-stat">
          <span className="dreams-stat-icon"><Sparkles size={18} /></span>
          <div>
            <strong>{pending}</strong>
            <span>Para realizar</span>
          </div>
        </div>

        <div className="dreams-stat">
          <span className="dreams-stat-icon"><Trophy size={18} /></span>
          <div>
            <strong>{completed}</strong>
            <span>Realizados</span>
          </div>
        </div>
      </section>

      <section className="dreams-content">
        <div className="dreams-section-heading">
          <div>
            <span className="dreams-eyebrow">SUA LISTA ESPECIAL</span>
            <h3>O que você deseja viver?</h3>
          </div>

          <button
            className="dreams-add-button"
            onClick={() => {
              if (showForm) {
                resetForm()
              } else {
                resetForm()
                setShowForm(true)
              }
            }}
          >
            {showForm ? <X size={17} /> : <Plus size={17} />}
            {showForm ? 'Fechar' : 'Novo sonho'}
          </button>
        </div>

        {showForm && (
          <div className="dreams-form">
            <h4>{editingId !== null ? 'Editar sonho ✨' : 'Um novo sonho ✨'}</h4>

            <label htmlFor="dream-title">Qual é o seu sonho?</label>
            <input
              id="dream-title"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="Ex.: Conhecer Paris..."
            />

            <label htmlFor="dream-description">Conte um pouquinho mais</label>
            <textarea
              id="dream-description"
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Por que isso é importante para você?"
              rows={3}
            />

            <label htmlFor="dream-category">Categoria</label>
            <select
              id="dream-category"
              value={category}
              onChange={e => setCategory(e.target.value)}
            >
              {categories.map(item => (
                <option key={item.name} value={item.name}>
                  {item.name}
                </option>
              ))}
            </select>

            <label htmlFor="dream-date">Quando gostaria de realizar?</label>
            <input
              id="dream-date"
              type="date"
              value={date}
              onChange={e => setDate(e.target.value)}
            />

            {errorMessage && (
              <p style={{ color: '#d94870' }}>{errorMessage}</p>
            )}

            <button
              className="dreams-save-button"
              onClick={saveDream}
              disabled={!title.trim()}
            >
              {editingId !== null ? <Save size={16} /> : <Heart size={16} />}
              {editingId !== null ? 'Salvar alterações' : 'Guardar meu sonho'}
            </button>
          </div>
        )}

        {errorMessage && !showForm && (
          <p style={{ color: '#d94870' }}>{errorMessage}</p>
        )}

        {loading ? (
          <p>Carregando seus sonhos...</p>
        ) : dreams.length === 0 ? (
          <div className="dreams-empty">
            <div className="dreams-empty-icon">
              <Sparkles size={30} />
            </div>
            <h4>Aqui começa uma coleção de sonhos!</h4>
            <p>Adicione o primeiro e comece a imaginar tudo que ainda está por vir.</p>
          </div>
        ) : (
          <div className="dreams-grid">
            {dreams.map(dream => {
              const CategoryIcon =
                categories.find(item => item.name === dream.category)?.icon || Star

              return (
                <article
                  className={`dreams-card ${dream.completed ? 'is-completed' : ''}`}
                  key={dream.id}
                >
                  <div className="dreams-card-top">
                    <span className="dreams-category">
                      <CategoryIcon size={14} />
                      {dream.category}
                    </span>

                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        className="dreams-delete"
                        onClick={() => startEditing(dream)}
                        aria-label="Editar sonho"
                      >
                        <Pencil size={16} />
                      </button>

                      <button
                        className="dreams-delete"
                        onClick={() => removeDream(dream.id)}
                        aria-label="Excluir sonho"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>

                  <h4>{dream.title}</h4>
                  {dream.description && <p>{dream.description}</p>}

                  {dream.date && (
                    <span className="dreams-date">
                      <CalendarDays size={14} />
                      {new Date(`${dream.date}T12:00:00`).toLocaleDateString('pt-BR')}
                    </span>
                  )}

                  <button
                    className="dreams-complete-button"
                    onClick={() => toggleDream(dream.id)}
                  >
                    {dream.completed ? <Check size={16} /> : <Star size={16} />}
                    {dream.completed ? 'Sonho realizado!' : 'Marcar como realizado'}
                  </button>
                </article>
              )
            })}
          </div>
        )}
      </section>

      <footer className="dreams-footer">
        <Heart size={16} fill="currentColor" />
        <span>Não tenha pressa. Cada sonho tem seu próprio tempo. ♡</span>
      </footer>
    </main>
  )
}
