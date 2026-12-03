
import { useEffect, useState } from 'react'
import {
  Music2,
  Headphones,
  Heart,
  Sparkles,
  ExternalLink,
  Disc3,
  Plus,
  Pencil,
  Trash2,
  X,
  Save,
} from 'lucide-react'
import { getSpotifyEmbedUrl } from './spotify'
import { getAll, insertOne, updateOne, deleteOne } from './database'

type Playlist = {
  id: number
  name: string
  description: string
  spotify_playlist_id: string
  position: number
}

const initialPlaylists = [
  {
    name: 'Playlist 01',
    description: 'Um cantinho musical da Nicole',
    spotify_playlist_id: '3YEqcpbHNwCzsnsiCjQxXh',
    position: 0,
  },
  {
    name: 'Playlist 02',
    description: 'Mais músicas que fazem parte dela',
    spotify_playlist_id: '0uUHtee14YKGSDm2A4BJII',
    position: 1,
  },
  {
    name: 'Radio Mix 2010–2013',
    description: 'Uma viagem musical no tempo',
    spotify_playlist_id: '4DYQFh1r9rr3tBmPIrBgpd',
    position: 2,
  },
]

function getPlaylistId(value: string) {
  const trimmed = value.trim()

  const match = trimmed.match(
    /(?:spotify\.com\/playlist\/|spotify:playlist:)([a-zA-Z0-9]+)/
  )

  if (match) return match[1]

  if (/^[a-zA-Z0-9]{22}$/.test(trimmed)) return trimmed

  return null
}

export default function MyMusic() {
  const [playlists, setPlaylists] = useState<Playlist[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [showForm, setShowForm] = useState(false)

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [spotifyUrl, setSpotifyUrl] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  async function loadPlaylists() {
    try {
      setLoading(true)

      let data = await getAll<Playlist>('spotify_playlists')

      const migrationKey = 'chamego-spotify-playlists-migrated'

      if (data.length === 0 && !localStorage.getItem(migrationKey)) {
        for (const playlist of initialPlaylists) {
          await insertOne('spotify_playlists', playlist)
        }

        localStorage.setItem(migrationKey, 'true')
        data = await getAll<Playlist>('spotify_playlists')
      }

      setPlaylists(data.sort((a, b) => a.position - b.position))
    } catch (error) {
      console.error('Erro ao carregar playlists:', error)
      setErrorMessage('Não foi possível carregar suas playlists.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPlaylists()
  }, [])

  function resetForm() {
    setName('')
    setDescription('')
    setSpotifyUrl('')
    setEditingId(null)
    setShowForm(false)
    setErrorMessage('')
  }

  function startEditing(playlist: Playlist) {
    setName(playlist.name)
    setDescription(playlist.description)
    setSpotifyUrl(
      `https://open.spotify.com/playlist/${playlist.spotify_playlist_id}`
    )
    setEditingId(playlist.id)
    setShowForm(true)
    setErrorMessage('')
  }

  async function handleSave() {
    const playlistId = getPlaylistId(spotifyUrl)

    if (!name.trim()) {
      setErrorMessage('Digite um nome para a playlist.')
      return
    }

    if (!playlistId) {
      setErrorMessage('Cole um link válido de uma playlist do Spotify.')
      return
    }

    try {
      setSaving(true)
      setErrorMessage('')

      if (editingId !== null) {
        await updateOne('spotify_playlists', editingId, {
          name: name.trim(),
          description: description.trim(),
          spotify_playlist_id: playlistId,
        })
      } else {
        await insertOne('spotify_playlists', {
          name: name.trim(),
          description: description.trim(),
          spotify_playlist_id: playlistId,
          position: playlists.length,
        })
      }

      await loadPlaylists()
      resetForm()
    } catch (error) {
      console.error('Erro ao salvar playlist:', error)
      setErrorMessage('Não foi possível salvar. Tente novamente.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: number) {
    const confirmed = window.confirm(
      'Tem certeza que deseja excluir esta playlist?'
    )

    if (!confirmed) return

    try {
      await deleteOne('spotify_playlists', id)
      setPlaylists((current) => current.filter((item) => item.id !== id))
    } catch (error) {
      console.error('Erro ao excluir playlist:', error)
      setErrorMessage('Não foi possível excluir a playlist.')
    }
  }

  return (
    <main className="mymusic-page mymusic-spotify-page">
      <header className="mymusic-spotify-heading">
        <div>
          <span className="mymusic-spotify-eyebrow">
            <Sparkles size={14} />
            SUA TRILHA SONORA
          </span>

          <h2>Minhas músicas <span>♫</span></h2>

          <p>
            Um lugar para guardar as músicas que combinam com você.
          </p>
        </div>

        <div className="mymusic-spotify-heading-icon">
          <Headphones size={30} />
        </div>
      </header>

      <section className="mymusic-spotify-featured">
        <div className="mymusic-spotify-featured-icon">
          <Disc3 size={48} />
          <span>UMA MÚSICA ESPECIAL</span>
        </div>

        <div className="mymusic-spotify-featured-info">
          <span className="mymusic-spotify-tag">
            <Heart size={13} fill="currentColor" />
            ESCOLHA ESPECIAL
          </span>

          <h3>Waiting in Vain</h3>
          <p>Bob Marley &amp; The Wailers</p>

          <a
            href="https://open.spotify.com/search/Waiting%20in%20Vain%20Bob%20Marley"
            target="_blank"
            rel="noreferrer"
            className="mymusic-spotify-button"
          >
            <Headphones size={16} />
            Encontrar música
            <ExternalLink size={14} />
          </a>
        </div>

        <span className="mymusic-spotify-decoration">♫</span>
      </section>

      <section className="mymusic-spotify-library">
        <div className="mymusic-spotify-section-heading">
          <div>
            <span className="mymusic-spotify-eyebrow">BIBLIOTECA</span>
            <h3>Suas playlists</h3>
            <p>Suas músicas, reunidas em um só lugar.</p>
          </div>

          <span className="mymusic-spotify-count">
            {playlists.length} playlists
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            resetForm()
            setShowForm(true)
          }}
          className="mymusic-spotify-button"
          style={{ marginBottom: 20, cursor: 'pointer', border: 'none' }}
        >
          <Plus size={17} />
          Adicionar playlist
        </button>

        {showForm && (
          <div
            className="mymusic-spotify-card"
            style={{ padding: 20, marginBottom: 24 }}
          >
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 18,
            }}>
              <h4>{editingId !== null ? 'Editar playlist' : 'Nova playlist'}</h4>

              <button
                type="button"
                onClick={resetForm}
                aria-label="Fechar formulário"
                style={{ background: 'none', border: 'none', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ display: 'grid', gap: 12 }}>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Nome da playlist"
                className="mymusic-spotify-input"
              />

              <input
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Descrição (opcional)"
                className="mymusic-spotify-input"
              />

              <input
                value={spotifyUrl}
                onChange={(event) => setSpotifyUrl(event.target.value)}
                placeholder="Cole o link da playlist do Spotify"
                className="mymusic-spotify-input"
              />

              {errorMessage && (
                <p style={{ color: '#d94870', fontSize: 13 }}>
                  {errorMessage}
                </p>
              )}

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="mymusic-spotify-button"
                  style={{ border: 'none', cursor: 'pointer' }}
                >
                  <Save size={16} />
                  {saving ? 'Salvando...' : 'Salvar playlist'}
                </button>

                <button
                  type="button"
                  onClick={resetForm}
                  className="mymusic-spotify-open"
                  style={{ border: 'none', cursor: 'pointer' }}
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        )}

        {errorMessage && !showForm && (
          <p style={{ color: '#d94870', marginBottom: 16 }}>
            {errorMessage}
          </p>
        )}

        {loading ? (
          <p>Carregando suas playlists...</p>
        ) : playlists.length === 0 ? (
          <p>Você ainda não adicionou nenhuma playlist. ♡</p>
        ) : (
          <div className="mymusic-spotify-grid">
            {playlists.map((playlist, index) => {
              const url = `https://open.spotify.com/playlist/${playlist.spotify_playlist_id}`
              const embedUrl = getSpotifyEmbedUrl(url)

              return (
                <article
                  className="mymusic-spotify-card"
                  key={playlist.id}
                >
                  <div className="mymusic-spotify-card-heading">
                    <div className="mymusic-spotify-card-number">
                      <Music2 size={18} />
                    </div>

                    <div className="mymusic-spotify-card-title">
                      <span>PLAYLIST {String(index + 1).padStart(2, '0')}</span>
                      <h4>{playlist.name}</h4>
                      <p>{playlist.description}</p>
                    </div>
                  </div>

                  {embedUrl ? (
                    <iframe
                      className="mymusic-spotify-player"
                      src={embedUrl}
                      title={`Spotify - ${playlist.name}`}
                      width="100%"
                      height="352"
                      allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                      loading="lazy"
                    />
                  ) : (
                    <div className="mymusic-spotify-error">
                      Não foi possível carregar esta playlist.
                    </div>
                  )}

                  <a
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="mymusic-spotify-open"
                  >
                    Abrir no Spotify
                    <ExternalLink size={14} />
                  </a>

                  <div style={{
                    display: 'flex',
                    gap: 10,
                    marginTop: 12,
                  }}>
                    <button
                      type="button"
                      onClick={() => startEditing(playlist)}
                      className="mymusic-spotify-open"
                      style={{ border: 'none', cursor: 'pointer' }}
                    >
                      <Pencil size={14} />
                      Editar
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(playlist.id)}
                      className="mymusic-spotify-open"
                      style={{ border: 'none', cursor: 'pointer' }}
                    >
                      <Trash2 size={14} />
                      Excluir
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>

      <footer className="mymusic-spotify-footer">
        <div>
          <Heart size={17} fill="currentColor" />
          <span>
            Algumas músicas conseguem guardar sentimentos inteiros. ♡
          </span>
        </div>

        <span>
          <Music2 size={14} />
          Feito com carinho
        </span>
      </footer>
    </main>
  )
}
