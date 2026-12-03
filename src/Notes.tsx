
import { useEffect, useState } from 'react'
import {
  Plus, Search, Heart, Trash2, Pencil,
  X, Save, NotebookPen, Star, FileText
} from 'lucide-react'
import { supabase } from './supabase'

type Note = {
  id: number
  title: string
  content: string
  category: string
  favorite: boolean
  updatedAt: string
}

const STORAGE_KEY = 'chamego-notes'

const categories = ['Pessoal', 'Estudos', 'Ideias', 'Lembretes', 'Outros']

const initialNotes: Note[] = [
  {
    id: 1,
    title: 'Pequenas coisas que me fazem feliz',
    content: 'Um dia tranquilo, uma música boa, momentos especiais e pessoas que amo. ♡',
    category: 'Pessoal',
    favorite: true,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 2,
    title: 'Ideias para o futuro',
    content: 'Anotar aqui todos os sonhos, planos e coisas que quero realizar.',
    category: 'Ideias',
    favorite: false,
    updatedAt: new Date().toISOString(),
  },
]

export default function Notes() {
  const [notes, setNotes] = useState<Note[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('Todas')
  const [showFavorites, setShowFavorites] = useState(false)
  const [editingNote, setEditingNote] = useState<Note | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [category, setCategory] = useState('Pessoal')

  useEffect(() => {
    async function loadNotes() {
      setLoading(true)
      setErrorMessage('')

      try {
        const { data: userData, error: userError } =
          await supabase.auth.getUser()

        if (userError || !userData.user) {
          throw new Error('Não foi possível identificar sua conta.')
        }

        const userId = userData.user.id

        const { data: remoteNotes, error: fetchError } = await supabase
          .from('notes')
          .select('*')
          .eq('user_id', userId)
          .order('updated_at', { ascending: false })

        if (fetchError) throw fetchError

        if (remoteNotes && remoteNotes.length > 0) {
          setNotes(remoteNotes.map(note => ({
            id: note.id,
            title: note.title,
            content: note.content,
            category: note.category,
            favorite: note.favorite,
            updatedAt: note.updated_at,
          })))
        } else {
          // Migra os dados antigos sem apagar o localStorage.
          let oldNotes: Note[] = initialNotes

          try {
            const saved = localStorage.getItem(STORAGE_KEY)

            if (saved !== null) {
              const parsed = JSON.parse(saved)
              if (Array.isArray(parsed)) oldNotes = parsed
            }
          } catch {
            oldNotes = initialNotes
          }

          if (oldNotes.length > 0) {
            const migrationData = oldNotes.map(note => ({
              title: note.title,
              content: note.content,
              category: note.category,
              favorite: note.favorite,
              updated_at: note.updatedAt || new Date().toISOString(),
              user_id: userId,
            }))

            const { data: migratedNotes, error: migrationError } =
              await supabase
                .from('notes')
                .insert(migrationData)
                .select()

            if (migrationError) throw migrationError

            setNotes((migratedNotes || []).map(note => ({
              id: note.id,
              title: note.title,
              content: note.content,
              category: note.category,
              favorite: note.favorite,
              updatedAt: note.updated_at,
            })))
          } else {
            setNotes([])
          }
        }
      } catch (error) {
        console.error('Erro ao carregar anotações:', error)
        setErrorMessage(
          error instanceof Error
            ? error.message
            : 'Não foi possível carregar suas anotações.'
        )
      } finally {
        setLoading(false)
      }
    }

    loadNotes()
  }, [])

  const filteredNotes = notes
    .filter(note => {
      const matchesSearch =
        note.title.toLowerCase().includes(search.toLowerCase()) ||
        note.content.toLowerCase().includes(search.toLowerCase())

      const matchesCategory =
        categoryFilter === 'Todas' || note.category === categoryFilter

      const matchesFavorite = !showFavorites || note.favorite

      return matchesSearch && matchesCategory && matchesFavorite
    })
    .sort((a, b) => {
      if (a.favorite !== b.favorite) {
        return Number(b.favorite) - Number(a.favorite)
      }

      return new Date(b.updatedAt).getTime() -
        new Date(a.updatedAt).getTime()
    })

  function openNewNote() {
    setTitle('')
    setContent('')
    setCategory('Pessoal')
    setEditingNote(null)
    setErrorMessage('')
    setIsCreating(true)
  }

  function openEditNote(note: Note) {
    setTitle(note.title)
    setContent(note.content)
    setCategory(note.category)
    setEditingNote(note)
    setErrorMessage('')
    setIsCreating(true)
  }

  function closeEditor() {
    setIsCreating(false)
    setEditingNote(null)
  }

  async function saveNote() {
    if (!title.trim() && !content.trim()) return
    if (saving) return

    setSaving(true)
    setErrorMessage('')

    try {
      const { data: userData, error: userError } =
        await supabase.auth.getUser()

      if (userError || !userData.user) {
        throw new Error('Sua sessão expirou. Entre novamente.')
      }

      const updatedAt = new Date().toISOString()

      const noteData = {
        title: title.trim() || 'Sem título',
        content,
        category,
        updated_at: updatedAt,
      }

      if (editingNote) {
        const { data, error } = await supabase
          .from('notes')
          .update(noteData)
          .eq('id', editingNote.id)
          .eq('user_id', userData.user.id)
          .select()
          .single()

        if (error) throw error

        setNotes(current =>
          current.map(note =>
            note.id === editingNote.id
              ? {
                  id: data.id,
                  title: data.title,
                  content: data.content,
                  category: data.category,
                  favorite: data.favorite,
                  updatedAt: data.updated_at,
                }
              : note
          )
        )
      } else {
        const { data, error } = await supabase
          .from('notes')
          .insert({
            ...noteData,
            favorite: false,
            user_id: userData.user.id,
          })
          .select()
          .single()

        if (error) throw error

        setNotes(current => [
          {
            id: data.id,
            title: data.title,
            content: data.content,
            category: data.category,
            favorite: data.favorite,
            updatedAt: data.updated_at,
          },
          ...current,
        ])
      }

      closeEditor()
    } catch (error) {
      console.error('Erro ao salvar anotação:', error)
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Não foi possível salvar a anotação.'
      )
    } finally {
      setSaving(false)
    }
  }

  async function deleteNote(id: number) {
    if (!window.confirm('Deseja mesmo excluir esta anotação?')) return

    setErrorMessage('')

    try {
      const { data: userData, error: userError } =
        await supabase.auth.getUser()

      if (userError || !userData.user) {
        throw new Error('Sua sessão expirou. Entre novamente.')
      }

      const { error } = await supabase
        .from('notes')
        .delete()
        .eq('id', id)
        .eq('user_id', userData.user.id)

      if (error) throw error

      setNotes(current => current.filter(note => note.id !== id))
    } catch (error) {
      console.error('Erro ao excluir anotação:', error)
      setErrorMessage('Não foi possível excluir a anotação.')
    }
  }

  async function toggleFavorite(id: number) {
    const note = notes.find(item => item.id === id)
    if (!note) return

    setErrorMessage('')

    try {
      const { data: userData, error: userError } =
        await supabase.auth.getUser()

      if (userError || !userData.user) {
        throw new Error('Sua sessão expirou. Entre novamente.')
      }

      const { error } = await supabase
        .from('notes')
        .update({ favorite: !note.favorite })
        .eq('id', id)
        .eq('user_id', userData.user.id)

      if (error) throw error

      setNotes(current =>
        current.map(item =>
          item.id === id
            ? { ...item, favorite: !item.favorite }
            : item
        )
      )
    } catch (error) {
      console.error('Erro ao atualizar favorita:', error)
      setErrorMessage('Não foi possível atualizar a anotação.')
    }
  }

  function formatDate(date: string) {
    return new Date(date).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: 'short',
    })
  }

  if (loading) {
    return (
      <div className="notes-page">
        <p>Carregando suas anotações... ♡</p>
      </div>
    )
  }

  return (
    <div className="notes-page">
      <div className="notes-heading">
        <div>
          <span className="eyebrow">
            <NotebookPen size={14} /> SEU MUNDO DE IDEIAS
          </span>
          <h2>Minhas anotações <span>♡</span></h2>
          <p>Um lugarzinho para guardar seus pensamentos e ideias.</p>
        </div>

        <button className="notes-create-button" onClick={openNewNote}>
          <Plus size={18} /> Nova anotação
        </button>
      </div>

      {errorMessage && (
        <p role="alert" style={{
          padding: '12px',
          margin: '12px 0',
          borderRadius: '10px',
          background: '#fff0f3',
          color: '#b94d70',
          fontSize: '13px',
        }}>
          {errorMessage}
        </p>
      )}

      <div className="notes-toolbar">
        <div className="notes-search">
          <Search size={17} />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Procurar uma anotação..."
          />
          {search && (
            <button onClick={() => setSearch('')} aria-label="Limpar pesquisa">
              <X size={15} />
            </button>
          )}
        </div>

        <button
          className={`notes-filter-button ${showFavorites ? 'selected' : ''}`}
          onClick={() => setShowFavorites(!showFavorites)}
        >
          <Star size={15} /> Favoritas
        </button>
      </div>

      <div className="notes-categories">
        {['Todas', ...categories].map(item => (
          <button
            key={item}
            className={categoryFilter === item ? 'selected' : ''}
            onClick={() => setCategoryFilter(item)}
          >
            {item}
          </button>
        ))}
      </div>

      <div className="notes-count">
        <span>
          {filteredNotes.length}{' '}
          {filteredNotes.length === 1
            ? 'anotação encontrada'
            : 'anotações encontradas'}
        </span>
        <span>organizadas com carinho ✿</span>
      </div>

      {filteredNotes.length > 0 ? (
        <div className="notes-grid">
          {filteredNotes.map(note => (
            <article className="note-card" key={note.id}>
              <div className="note-card-top">
                <span className={`note-category category-${note.category.toLowerCase()}`}>
                  {note.category}
                </span>

                <button
                  className={`note-favorite ${note.favorite ? 'favorited' : ''}`}
                  onClick={() => toggleFavorite(note.id)}
                  aria-label="Favoritar anotação"
                >
                  <Heart size={18} fill={note.favorite ? 'currentColor' : 'none'} />
                </button>
              </div>

              <h3>{note.title}</h3>
              <p className="note-content">{note.content || 'Sem conteúdo...'}</p>

              <div className="note-card-footer">
                <span>{formatDate(note.updatedAt)}</span>
                <div>
                  <button onClick={() => openEditNote(note)} aria-label="Editar anotação">
                    <Pencil size={15} />
                  </button>
                  <button onClick={() => deleteNote(note.id)} aria-label="Excluir anotação">
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="notes-empty">
          <div><FileText size={30} /></div>
          <h3>Nenhuma anotação por aqui...</h3>
          <p>Que tal guardar seu primeiro pensamento?</p>
          <button onClick={openNewNote}>
            <Plus size={16} /> Criar anotação
          </button>
        </div>
      )}

      {isCreating && (
        <div className="note-modal-overlay" onClick={closeEditor}>
          <div className="note-modal" onClick={e => e.stopPropagation()}>
            <div className="note-modal-header">
              <div>
                <span className="eyebrow">SEU CANTINHO DE IDEIAS</span>
                <h3>{editingNote ? 'Editar anotação' : 'Nova anotação'} ♡</h3>
              </div>
              <button onClick={closeEditor} aria-label="Fechar">
                <X size={20} />
              </button>
            </div>

            <label htmlFor="note-title">Título</label>
            <input
              id="note-title"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="Dê um título especial..."
              autoFocus
            />

            <label htmlFor="note-category">Categoria</label>
            <select
              id="note-category"
              value={category}
              onChange={e => setCategory(e.target.value)}
            >
              {categories.map(item => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>

            <label htmlFor="note-content">Seu pensamento</label>
            <textarea
              id="note-content"
              value={content}
              onChange={e => setContent(e.target.value)}
              placeholder="Escreva tudo o que quiser por aqui... ♡"
              rows={7}
            />

            <div className="note-modal-footer">
              <button className="note-cancel" onClick={closeEditor}>
                Cancelar
              </button>
              <button
                className="note-save"
                onClick={saveNote}
                disabled={saving}
              >
                <Save size={16} />
                {saving ? 'Salvando...' : 'Salvar anotação'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
