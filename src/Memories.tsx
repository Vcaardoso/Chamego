
import { useEffect, useRef, useState } from 'react'
import {
  Plus, Heart, Camera, ImagePlus, Trash2, X,
  CalendarDays, Sparkles, Images, Upload, Pencil, Save
} from 'lucide-react'
import { getAll, insertOne, updateOne, deleteOne } from './database'
import { supabase } from './supabase'

type Memory = {
  id: number
  title: string
  description: string
  date: string
  category: string
  image_path: string | null
  image?: string
}

const memoryCategories = [
  'Momentos especiais',
  'Viagens',
  'Família',
  'Amigos',
  'Conquistas',
  'Outros',
]

const BUCKET = 'chamego-private'

export default function Memories() {
  const [memories, setMemories] = useState<Memory[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [date, setDate] = useState('')
  const [category, setCategory] = useState('Momentos especiais')
  const [image, setImage] = useState('')
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [oldImagePath, setOldImagePath] = useState<string | null>(null)
  const [selectedImage, setSelectedImage] = useState('')

  const [errorMessage, setErrorMessage] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    loadMemories()
  }, [])

  async function getImageUrl(path: string | null) {
    if (!path) return ''

    const { data, error } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(path, 604800)

    if (error) {
      console.error('Erro ao gerar URL da imagem:', error)
      return ''
    }

    return data.signedUrl
  }

  async function uploadImage(file: File) {
    const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg'

    const { data: userData, error: userError } =
      await supabase.auth.getUser()

    if (userError || !userData.user) {
      throw new Error('Usuário não autenticado.')
    }

    const path = `${userData.user.id}/memories/${crypto.randomUUID()}.${extension}`

    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(path, file, {
        contentType: file.type,
        upsert: false,
      })

    if (error) throw error

    return path
  }

  async function removeStorageImage(path: string | null) {
    if (!path) return

    const { error } = await supabase.storage
      .from(BUCKET)
      .remove([path])

    if (error) {
      console.error('Erro ao remover imagem:', error)
    }
  }

  async function loadMemories() {
    try {
      setLoading(true)
      setErrorMessage('')

      let data = await getAll<Memory>('memories')

      const migrationKey = 'chamego-memories-migrated'

      if (
        data.length === 0 &&
        !localStorage.getItem(migrationKey)
      ) {
        const localMemories: Memory[] = JSON.parse(
          localStorage.getItem('chamego-memories') || '[]'
        )

        for (const memory of localMemories) {
          let imagePath: string | null = null

          if (memory.image?.startsWith('data:image/')) {
            const response = await fetch(memory.image)
            const blob = await response.blob()

            const file = new File(
              [blob],
              `memoria-${memory.id}.jpg`,
              { type: blob.type || 'image/jpeg' }
            )

            imagePath = await uploadImage(file)
          }

          await insertOne('memories', {
            title: memory.title,
            description: memory.description,
            date: memory.date || null,
            category: memory.category,
            image_path: imagePath,
          })
        }

        localStorage.setItem(migrationKey, 'true')
        data = await getAll<Memory>('memories')
      }

      const memoriesWithImages = await Promise.all(
        data.map(async memory => ({
          ...memory,
          image: await getImageUrl(memory.image_path),
        }))
      )

      setMemories(
        memoriesWithImages.sort(
          (a, b) => b.id - a.id
        )
      )
    } catch (error) {
      console.error('Erro ao carregar lembranças:', error)
      setErrorMessage(
        'Não foi possível carregar suas lembranças.'
      )
    } finally {
      setLoading(false)
    }
  }

  function handleImage(file?: File) {
    if (!file) return

    if (!file.type.startsWith('image/')) {
      alert('Escolha um arquivo de imagem.')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('A imagem deve ter no máximo 5 MB.')
      return
    }

    const reader = new FileReader()

    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImage(reader.result)
        setImageFile(file)
      }
    }

    reader.readAsDataURL(file)
  }

  function resetForm() {
    setTitle('')
    setDescription('')
    setDate('')
    setCategory('Momentos especiais')
    setImage('')
    setImageFile(null)
    setOldImagePath(null)
    setEditingId(null)
    setShowForm(false)
    setErrorMessage('')

    if (fileInput.current) {
      fileInput.current.value = ''
    }
  }

  function startEditing(memory: Memory) {
    setTitle(memory.title)
    setDescription(memory.description)
    setDate(memory.date || '')
    setCategory(memory.category)
    setImage(memory.image || '')
    setImageFile(null)
    setOldImagePath(memory.image_path)
    setEditingId(memory.id)
    setShowForm(true)
    setErrorMessage('')

    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function saveMemory() {
    if (!title.trim()) return

    try {
      setSaving(true)
      setErrorMessage('')

      let imagePath = oldImagePath

      if (imageFile) {
        imagePath = await uploadImage(imageFile)
      }

      const values = {
        title: title.trim(),
        description: description.trim(),
        date: date || null,
        category,
        image_path: imagePath,
      }

      if (editingId !== null) {
        await updateOne('memories', editingId, values)

        if (imageFile && oldImagePath) {
          await removeStorageImage(oldImagePath)
        }
      } else {
        await insertOne('memories', values)
      }

      resetForm()
      await loadMemories()
    } catch (error) {
      console.error('Erro ao salvar lembrança:', error)
      setErrorMessage(
        'Não foi possível salvar. Verifique sua conexão e tente novamente.'
      )
    } finally {
      setSaving(false)
    }
  }

  async function deleteMemory(id: number) {
    if (!window.confirm('Deseja excluir esta lembrança?')) return

    try {
      const memory = memories.find(item => item.id === id)

      await deleteOne('memories', id)

      if (memory?.image_path) {
        await removeStorageImage(memory.image_path)
      }

      setMemories(current =>
        current.filter(item => item.id !== id)
      )

      setSelectedImage('')
    } catch (error) {
      console.error('Erro ao excluir lembrança:', error)
      setErrorMessage('Não foi possível excluir esta lembrança.')
    }
  }

  const formatDate = (value: string) => {
    if (!value) return ''

    return new Date(`${value}T12:00:00`).toLocaleDateString('pt-BR')
  }

  return (
    <main className="memories-page">
      <header className="memories-header">
        <div>
          <span className="memories-eyebrow">
            <Sparkles size={14} /> PEDACINHOS DA SUA HISTÓRIA
          </span>
          <h2>Minhas lembranças <span>♡</span></h2>
          <p>Momentos que merecem ser guardados para sempre.</p>
        </div>

        <div className="memories-header-icon">
          <Camera size={29} />
        </div>
      </header>

      <section className="memories-banner">
        <div className="memories-banner-content">
          <span>UM BAÚ CHEIO DE CARINHO</span>
          <h3>Algumas coisas merecem<br />ser lembradas para sempre.</h3>
          <p>Guarde aqui os momentos que fazem sua história ser especial.</p>
        </div>
        <div className="memories-banner-decoration">
          <Heart size={45} />
          <Sparkles size={21} />
        </div>
      </section>

      <section className="memories-toolbar">
        <div>
          <span className="memories-eyebrow">SEU ÁLBUM</span>
          <h3>Suas recordações</h3>
          <p>
            {memories.length} {memories.length === 1
              ? 'lembrança guardada'
              : 'lembranças guardadas'}
          </p>
        </div>

        <button
          className="memories-add-button"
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
          {showForm ? 'Fechar' : 'Nova lembrança'}
        </button>
      </section>

      {showForm && (
        <section className="memories-form">
          <h4>
            {editingId !== null
              ? 'Editar lembrança ✨'
              : 'Guardar um momento especial ✨'}
          </h4>

          <label htmlFor="memory-title">Nome da lembrança</label>
          <input
            id="memory-title"
            value={title}
            onChange={event => setTitle(event.target.value)}
            placeholder="Ex.: Aquele dia inesquecível..."
          />

          <label htmlFor="memory-description">Conte a história</label>
          <textarea
            id="memory-description"
            value={description}
            onChange={event => setDescription(event.target.value)}
            placeholder="O que aconteceu? Por que esse momento é especial?"
            rows={3}
          />

          <label htmlFor="memory-date">Data do momento</label>
          <input
            id="memory-date"
            type="date"
            value={date}
            onChange={event => setDate(event.target.value)}
          />

          <label htmlFor="memory-category">Categoria</label>
          <select
            id="memory-category"
            value={category}
            onChange={event => setCategory(event.target.value)}
          >
            {memoryCategories.map(item => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>

          <label>Foto da lembrança</label>

          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            hidden
            onChange={event => handleImage(event.target.files?.[0])}
          />

          <button
            type="button"
            className="memories-upload"
            onClick={() => fileInput.current?.click()}
          >
            {image ? <Camera size={19} /> : <ImagePlus size={19} />}
            {image ? 'Trocar fotografia' : 'Escolher uma fotografia'}
            <Upload size={15} />
          </button>

          {image && (
            <div className="memories-preview">
              <img src={image} alt="Prévia da lembrança" />
              <button
                type="button"
                onClick={() => {
                  setImage('')
                  setImageFile(null)
                  setOldImagePath(null)
                  if (fileInput.current) {
                    fileInput.current.value = ''
                  }
                }}
                aria-label="Remover fotografia"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {errorMessage && (
            <p style={{ color: '#d94870' }}>{errorMessage}</p>
          )}

          <button
            className="memories-save-button"
            onClick={saveMemory}
            disabled={!title.trim() || saving}
          >
            {editingId !== null ? <Save size={16} /> : <Heart size={16} />}
            {saving
              ? 'Salvando...'
              : editingId !== null
                ? 'Salvar alterações'
                : 'Guardar lembrança'}
          </button>
        </section>
      )}

      {errorMessage && !showForm && (
        <p style={{ color: '#d94870' }}>{errorMessage}</p>
      )}

      {loading ? (
        <section className="memories-empty">
          <p>Carregando suas lembranças...</p>
        </section>
      ) : memories.length === 0 ? (
        <section className="memories-empty">
          <div className="memories-empty-icon">
            <Images size={31} />
          </div>
          <h4>Seu álbum está esperando por você!</h4>
          <p>Adicione sua primeira lembrança e comece a montar uma coleção de momentos especiais.</p>
        </section>
      ) : (
        <section className="memories-grid">
          {memories.map(memory => (
            <article className="memories-card" key={memory.id}>
              <div
                className={`memories-card-image ${!memory.image ? 'no-image' : ''}`}
                onClick={() => memory.image && setSelectedImage(memory.image)}
                style={{ cursor: memory.image ? 'pointer' : 'default' }}
              >
                {memory.image ? (
                  <img src={memory.image} alt={memory.title} />
                ) : (
                  <div className="memories-no-image">
                    <Camera size={30} />
                    <span>Um momento especial</span>
                  </div>
                )}

                <span className="memories-card-category">
                  {memory.category}
                </span>
              </div>

              <div className="memories-card-content">
                <div className="memories-card-top">
                  <h4>{memory.title}</h4>

                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      onClick={() => startEditing(memory)}
                      aria-label="Editar lembrança"
                      className="memories-delete"
                    >
                      <Pencil size={16} />
                    </button>

                    <button
                      onClick={() => deleteMemory(memory.id)}
                      aria-label="Excluir lembrança"
                      className="memories-delete"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                {memory.description && (
                  <p>{memory.description}</p>
                )}

                {memory.date && (
                  <span className="memories-date">
                    <CalendarDays size={14} />
                    {formatDate(memory.date)}
                  </span>
                )}

                <div className="memories-card-footer">
                  <Heart size={14} fill="currentColor" />
                  <span>Guardado com carinho</span>
                </div>
              </div>
            </article>
          ))}
        </section>
      )}

      <footer className="memories-footer">
        <Heart size={15} fill="currentColor" />
        <span>O tempo passa, mas as boas lembranças ficam. ♡</span>
      </footer>

      {selectedImage && (
        <div
          className="memories-lightbox"
          onClick={() => setSelectedImage('')}
        >
          <button
            className="memories-lightbox-close"
            onClick={() => setSelectedImage('')}
            aria-label="Fechar fotografia"
          >
            <X size={22} />
          </button>
          <img
            src={selectedImage}
            alt="Lembrança ampliada"
            onClick={event => event.stopPropagation()}
          />
        </div>
      )}
    </main>
  )
}
