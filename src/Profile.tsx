
import { useEffect, useRef, useState } from 'react'
import {
  UserRound, Camera, Heart, Sparkles,
  Save, ImagePlus, Trash2
} from 'lucide-react'
import { getAll, upsertOne } from './database'
import { supabase } from './supabase'

type ProfileData = {
  name: string
  nickname: string
  phrase: string
  photo: string
}

type ProfileRow = {
  name: string
  nickname: string
  phrase: string
  photo_path: string | null
}

const STORAGE_KEY = 'chamego-profile'
const BUCKET = 'chamego-private'

const initialProfile: ProfileData = {
  name: 'Nicole',
  nickname: 'meu bem',
  phrase: 'Floresça no seu próprio tempo. ♡',
  photo: '',
}

export default function Profile() {
  const [profile, setProfile] = useState<ProfileData>(initialProfile)
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoPath, setPhotoPath] = useState<string | null>(null)
  const [savedMessage, setSavedMessage] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    loadProfile()
  }, [])

  async function loadProfile() {
    try {
      setLoading(true)

      const rows = await getAll<ProfileRow>('profiles')
      const remote = rows[0]

      if (remote) {
        let photo = ''

        if (remote.photo_path) {
          const { data } = await supabase.storage
            .from(BUCKET)
            .createSignedUrl(remote.photo_path, 604800)

          photo = data?.signedUrl || ''
        }

        setProfile({
          name: remote.name || '',
          nickname: remote.nickname || '',
          phrase: remote.phrase || '',
          photo,
        })

        setPhotoPath(remote.photo_path)
      } else {
        const old = localStorage.getItem(STORAGE_KEY)

        if (old) {
          const parsed = {
            ...initialProfile,
            ...JSON.parse(old),
          }

          setProfile(parsed)

          if (parsed.photo?.startsWith('data:image')) {
            const response = await fetch(parsed.photo)
            const blob = await response.blob()
            const file = new File([blob], 'profile.jpg', {
              type: 'image/jpeg',
            })
            setPhotoFile(file)
          }
        } else {
          setProfile(initialProfile)
        }
      }
    } catch (error) {
      console.error('Erro ao carregar perfil:', error)
      setProfile(initialProfile)
    } finally {
      setLoading(false)
    }
  }

  function updateField(field: keyof ProfileData, value: string) {
    setProfile(current => ({
      ...current,
      [field]: value,
    }))
    setSavedMessage(false)
  }

  function handlePhotoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      alert('Escolha um arquivo de imagem.')
      return
    }

    if (file.size > 3 * 1024 * 1024) {
      alert('Escolha uma imagem de até 3 MB.')
      return
    }

    const reader = new FileReader()

    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setProfile(current => ({
          ...current,
          photo: reader.result as string,
        }))
        setPhotoFile(file)
        setSavedMessage(false)
      }
    }

    reader.readAsDataURL(file)
    event.target.value = ''
  }

  async function saveProfile() {
    try {
      setSaving(true)

      let newPhotoPath = photoPath

      if (photoFile) {
        const { data: userData, error: userError } =
          await supabase.auth.getUser()

        if (userError || !userData.user) {
          throw new Error('Usuário não autenticado.')
        }

        const extension = photoFile.name.split('.').pop() || 'jpg'
        const path = `${userData.user.id}/profile/${crypto.randomUUID()}.${extension}`

        const { error: uploadError } = await supabase.storage
          .from(BUCKET)
          .upload(path, photoFile, {
            contentType: photoFile.type,
            upsert: false,
          })

        if (uploadError) throw uploadError

        newPhotoPath = path
      }

      if (!profile.photo) {
        newPhotoPath = null
      }

      await upsertOne(
        'profiles',
        {
          name: profile.name,
          nickname: profile.nickname,
          phrase: profile.phrase,
          photo_path: newPhotoPath,
        },
        'user_id'
      )

      if (photoPath && photoPath !== newPhotoPath) {
        await supabase.storage.from(BUCKET).remove([photoPath])
      }

      let photoUrl = ''

      if (newPhotoPath) {
        const { data } = await supabase.storage
          .from(BUCKET)
          .createSignedUrl(newPhotoPath, 604800)

        photoUrl = data?.signedUrl || ''
      }

      setPhotoPath(newPhotoPath)
      setPhotoFile(null)
      setProfile(current => ({
        ...current,
        photo: photoUrl,
      }))

      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ ...profile, photo: '' })
      )

      setSavedMessage(true)
      window.setTimeout(() => setSavedMessage(false), 2500)
    } catch (error) {
      console.error('Erro ao salvar perfil:', error)
      alert('Não foi possível salvar seu perfil. Tente novamente.')
    } finally {
      setSaving(false)
    }
  }

  function removePhoto() {
    setProfile(current => ({
      ...current,
      photo: '',
    }))
    setPhotoFile(null)
    setSavedMessage(false)
  }

  if (loading) {
    return <div className="profile-page">Carregando perfil...</div>
  }

  return (
    <div className="profile-page">
      <section className="profile-heading">
        <div>
          <span className="eyebrow">
            <Sparkles size={14} /> UM POUQUINHO SOBRE VOCÊ
          </span>
          <h2>Meu perfil <span>♡</span></h2>
          <p>Seu espaço, sua personalidade, seu jeitinho.</p>
        </div>
        <div className="profile-heading-decoration">✿</div>
      </section>

      <section className="profile-hero">
        <div className="profile-avatar-area">
          <div className="profile-avatar">
            {profile.photo ? (
              <img src={profile.photo} alt="Foto de perfil" />
            ) : (
              <UserRound size={54} strokeWidth={1.2} />
            )}
          </div>

          <button
            className="profile-camera-button"
            onClick={() => fileInputRef.current?.click()}
            aria-label="Adicionar foto"
          >
            <Camera size={17} />
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            hidden
            onChange={handlePhotoChange}
          />
        </div>

        <div className="profile-hero-info">
          <span className="profile-mini-label">
            ESSE CANTINHO É SEU ♡
          </span>
          <h3>{profile.name || 'Seu nome'}</h3>
          <p>{profile.nickname || 'Seu apelido'}</p>
          <div className="profile-love-tag">
            <Heart size={13} fill="currentColor" />
            um espaço feito com carinho
          </div>
        </div>

        <div className="profile-hero-decoration">♡</div>
      </section>

      <section className="profile-card">
        <div className="profile-card-heading">
          <div className="profile-card-icon">
            <UserRound size={19} />
          </div>
          <div>
            <h3>Suas informações</h3>
            <p>Personalize seu cantinho do seu jeito.</p>
          </div>
        </div>

        <div className="profile-form">
          <label className="profile-field">
            <span>Seu nome</span>
            <input
              type="text"
              value={profile.name}
              maxLength={40}
              onChange={event => updateField('name', event.target.value)}
              placeholder="Como você se chama?"
            />
          </label>

          <label className="profile-field">
            <span>Como gosta de ser chamada?</span>
            <input
              type="text"
              value={profile.nickname}
              maxLength={40}
              onChange={event => updateField('nickname', event.target.value)}
              placeholder="Seu apelido..."
            />
          </label>

          <label className="profile-field profile-field-full">
            <span>Uma frase que combina com você</span>
            <textarea
              value={profile.phrase}
              maxLength={150}
              rows={3}
              onChange={event => updateField('phrase', event.target.value)}
              placeholder="Escreva uma frase especial..."
            />
            <small>{profile.phrase.length}/150 caracteres</small>
          </label>
        </div>

        <div className="profile-actions">
          {profile.photo && (
            <button
              className="profile-remove-photo"
              onClick={removePhoto}
            >
              <Trash2 size={15} />
              Remover foto
            </button>
          )}

          <button
            className="profile-save-button"
            onClick={saveProfile}
            disabled={saving}
          >
            <Save size={16} />
            {saving ? 'Salvando...' : 'Salvar alterações'}
          </button>
        </div>

        {savedMessage && (
          <div className="profile-success">
            <Heart size={15} fill="currentColor" />
            Seu perfil foi atualizado com carinho!
          </div>
        )}
      </section>

      <section className="profile-phrase-card">
        <div className="profile-phrase-icon">
          <Sparkles size={22} />
        </div>
        <span>UM LEMBRETE PARA VOCÊ</span>
        <p>“{profile.phrase || 'Você é especial do seu jeitinho. ♡'}”</p>
        <div className="profile-phrase-decoration">✿ ♡ ✧</div>
      </section>

      <section className="profile-photo-tip">
        <ImagePlus size={19} />
        <p>
          <strong>Dica:</strong> escolha uma foto que faça você sorrir.
          Esse espaço foi feito para guardar um pouquinho de quem você é.
        </p>
      </section>

      <footer className="profile-footer">
        feito especialmente para você ♡
      </footer>
    </div>
  )
}
