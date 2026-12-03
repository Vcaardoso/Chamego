
import { useEffect, useRef, useState } from 'react'
import type { FormEvent, ChangeEvent } from 'react'
import {
  Sparkles, Plus, Heart, Camera, Trash2, ArrowLeft,
  ImagePlus, FolderHeart, ExternalLink, Pin, X
} from 'lucide-react'
import {
  getAll, insertOne, updateOne, deleteOne
} from './database'
import { supabase } from './supabase'

type Photo = {
  id: number
  album_id: number
  image_path: string
  caption: string
  favorite: boolean
  image?: string
}

type Album = {
  id: number
  name: string
  description: string
  photos: Photo[]
}

type PinterestBoard = {
  id: number
  name: string
  url: string
}

type AlbumRow = {
  id: number
  name: string
  description: string
}

const ALBUMS_KEY = 'chamego-inspiration-albums'
const PINTEREST_KEY = 'chamego-pinterest-boards'
const BUCKET = 'chamego-private'

function compressImage(file: File): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = () => {
      const image = new Image()

      image.onload = () => {
        const canvas = document.createElement('canvas')
        const maxSize = 1200
        const scale = Math.min(
          1,
          maxSize / Math.max(image.width, image.height)
        )

        canvas.width = Math.round(image.width * scale)
        canvas.height = Math.round(image.height * scale)

        const context = canvas.getContext('2d')

        if (!context) {
          reject(new Error('Não foi possível processar a imagem.'))
          return
        }

        context.drawImage(image, 0, 0, canvas.width, canvas.height)

        canvas.toBlob(
          blob => {
            if (blob) resolve(blob)
            else reject(new Error('Não foi possível comprimir a imagem.'))
          },
          'image/jpeg',
          0.78
        )
      }

      image.onerror = () => reject(new Error('Imagem inválida.'))
      image.src = reader.result as string
    }

    reader.onerror = () => reject(new Error('Não foi possível ler a imagem.'))
    reader.readAsDataURL(file)
  })
}

async function getUserFolder() {
  const { data, error } = await supabase.auth.getUser()

  if (error || !data.user) {
    throw new Error('Usuário não autenticado.')
  }

  return data.user.id
}

async function uploadPhoto(blob: Blob) {
  const userId = await getUserFolder()
  const path = `${userId}/inspirations/${crypto.randomUUID()}.jpg`

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, blob, {
      contentType: 'image/jpeg',
      upsert: false,
    })

  if (error) throw error

  return path
}

async function getPhotoUrl(path: string) {
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(path, 604800)

  if (error) {
    console.error('Erro ao carregar foto:', error)
    return ''
  }

  return data.signedUrl
}

async function removePhotoFile(path: string) {
  const { error } = await supabase.storage
    .from(BUCKET)
    .remove([path])

  if (error) {
    console.error('Erro ao remover foto do Storage:', error)
  }
}

export default function Inspirations() {
  const [albums, setAlbums] = useState<Album[]>([])
  const [boards, setBoards] = useState<PinterestBoard[]>([])
  const [loading, setLoading] = useState(true)

  const [activeAlbumId, setActiveAlbumId] = useState<number | null>(null)
  const [albumName, setAlbumName] = useState('')
  const [albumDescription, setAlbumDescription] = useState('')
  const [showAlbumForm, setShowAlbumForm] = useState(false)

  const [boardName, setBoardName] = useState('')
  const [boardUrl, setBoardUrl] = useState('')
  const [showPinterestForm, setShowPinterestForm] = useState(false)

  const [activeTab, setActiveTab] = useState<'albums' | 'pinterest'>('albums')
  const [error, setError] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    loadData()
  }, [])

  const activeAlbum = albums.find(album => album.id === activeAlbumId)

  const totalPhotos = albums.reduce(
    (total, album) => total + album.photos.length,
    0
  )

  const totalFavorites = albums.reduce(
    (total, album) =>
      total + album.photos.filter(photo => photo.favorite).length,
    0
  )

  async function loadData() {
    try {
      setLoading(true)
      setError('')

      let albumRows = await getAll<AlbumRow>('inspiration_albums')
      let photoRows = await getAll<Photo>('inspiration_photos')
      let boardRows = await getAll<PinterestBoard>('pinterest_boards')

      const albumsMigrated = localStorage.getItem(
        'chamego-inspiration-albums-migrated'
      )
      const boardsMigrated = localStorage.getItem(
        'chamego-pinterest-boards-migrated'
      )

      if (albumRows.length === 0 && !albumsMigrated) {
        const oldAlbums = JSON.parse(
          localStorage.getItem(ALBUMS_KEY) || '[]'
        ) as {
          id: number
          name: string
          description: string
          photos: {
            id: number
            image: string
            caption: string
            favorite: boolean
          }[]
        }[]

        for (const oldAlbum of oldAlbums) {
          const newAlbum = await insertOne('inspiration_albums', {
            name: oldAlbum.name,
            description: oldAlbum.description,
          }) as AlbumRow

          for (const oldPhoto of oldAlbum.photos || []) {
            try {
              const response = await fetch(oldPhoto.image)
              const blob = await response.blob()
              const path = await uploadPhoto(blob)

              await insertOne('inspiration_photos', {
                id: oldPhoto.id,
                album_id: newAlbum.id,
                image_path: path,
                caption: oldPhoto.caption || '',
                favorite: oldPhoto.favorite || false,
              })
            } catch (photoError) {
              console.error('Erro ao migrar foto:', photoError)
            }
          }
        }

        localStorage.setItem(
          'chamego-inspiration-albums-migrated',
          'true'
        )

        albumRows = await getAll<AlbumRow>('inspiration_albums')
        photoRows = await getAll<Photo>('inspiration_photos')
      }

      if (boardRows.length === 0 && !boardsMigrated) {
        const oldBoards = JSON.parse(
          localStorage.getItem(PINTEREST_KEY) || '[]'
        ) as { name: string; url: string }[]

        for (const board of oldBoards) {
          await insertOne('pinterest_boards', {
            name: board.name,
            url: board.url,
          })
        }

        localStorage.setItem(
          'chamego-pinterest-boards-migrated',
          'true'
        )

        boardRows = await getAll<PinterestBoard>('pinterest_boards')
      }

      const albumsWithPhotos = await Promise.all(
        albumRows.map(async album => {
          const photos = await Promise.all(
            photoRows
              .filter(photo => photo.album_id === album.id)
              .map(async photo => ({
                ...photo,
                image: await getPhotoUrl(photo.image_path),
              }))
          )

          return {
            ...album,
            photos,
          }
        })
      )

      setAlbums(albumsWithPhotos)
      setBoards(boardRows)
    } catch (loadError) {
      console.error('Erro ao carregar inspirações:', loadError)
      setError('Não foi possível carregar suas inspirações.')
    } finally {
      setLoading(false)
    }
  }

  async function createAlbum(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!albumName.trim()) return

    try {
      const album = await insertOne('inspiration_albums', {
        name: albumName.trim(),
        description: albumDescription.trim(),
      }) as AlbumRow

      setAlbums(current => [
        { ...album, photos: [] },
        ...current,
      ])

      setAlbumName('')
      setAlbumDescription('')
      setShowAlbumForm(false)
      setError('')
    } catch (createError) {
      console.error(createError)
      setError('Não foi possível criar o álbum.')
    }
  }

  async function deleteAlbum(id: number) {
    if (!window.confirm('Quer mesmo excluir este álbum e todas as suas fotos?')) {
      return
    }

    try {
      const album = albums.find(item => item.id === id)

      if (album) {
        for (const photo of album.photos) {
          await deleteOne('inspiration_photos', photo.id)
          await removePhotoFile(photo.image_path)
        }
      }

      await deleteOne('inspiration_albums', id)

      setAlbums(current => current.filter(item => item.id !== id))
      setActiveAlbumId(null)
      setError('')
    } catch (deleteError) {
      console.error(deleteError)
      setError('Não foi possível excluir o álbum.')
    }
  }

  async function addPhotos(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files || [])
    const albumId = activeAlbumId

    if (!albumId || files.length === 0) return

    setError('')

    try {
      for (const file of files) {
        if (!file.type.startsWith('image/')) continue

        const blob = await compressImage(file)
        const path = await uploadPhoto(blob)

        const photo = await insertOne('inspiration_photos', {
          id: Date.now() + Math.random(),
          album_id: albumId,
          image_path: path,
          caption: file.name.replace(/\.[^/.]+$/, ''),
          favorite: false,
        }) as Photo

        const imageUrl = await getPhotoUrl(path)

        setAlbums(current =>
          current.map(album =>
            album.id === albumId
              ? {
                  ...album,
                  photos: [
                    { ...photo, image: imageUrl },
                    ...album.photos,
                  ],
                }
              : album
          )
        )
      }
    } catch (uploadError) {
      console.error(uploadError)
      setError('Não foi possível salvar algumas fotos. Tente novamente.')
    }

    event.target.value = ''
  }

  async function updateCaption(
    albumId: number,
    photoId: number,
    caption: string
  ) {
    setAlbums(current =>
      current.map(album =>
        album.id === albumId
          ? {
              ...album,
              photos: album.photos.map(photo =>
                photo.id === photoId ? { ...photo, caption } : photo
              ),
            }
          : album
      )
    )
  }

  async function saveCaption(photoId: number, caption: string) {
    try {
      await updateOne('inspiration_photos', photoId, { caption })
    } catch (captionError) {
      console.error(captionError)
      setError('Não foi possível salvar a legenda.')
    }
  }

  async function toggleFavorite(albumId: number, photoId: number) {
    const photo = albums
      .find(album => album.id === albumId)
      ?.photos.find(item => item.id === photoId)

    if (!photo) return

    try {
      await updateOne('inspiration_photos', photoId, {
        favorite: !photo.favorite,
      })

      setAlbums(current =>
        current.map(album =>
          album.id === albumId
            ? {
                ...album,
                photos: album.photos.map(item =>
                  item.id === photoId
                    ? { ...item, favorite: !item.favorite }
                    : item
                ),
              }
            : album
        )
      )
    } catch (favoriteError) {
      console.error(favoriteError)
      setError('Não foi possível atualizar o favorito.')
    }
  }

  async function deletePhoto(albumId: number, photoId: number) {
    if (!window.confirm('Deseja excluir esta foto?')) return

    try {
      const photo = albums
        .find(album => album.id === albumId)
        ?.photos.find(item => item.id === photoId)

      await deleteOne('inspiration_photos', photoId)

      if (photo) {
        await removePhotoFile(photo.image_path)
      }

      setAlbums(current =>
        current.map(album =>
          album.id === albumId
            ? {
                ...album,
                photos: album.photos.filter(item => item.id !== photoId),
              }
            : album
        )
      )
    } catch (photoError) {
      console.error(photoError)
      setError('Não foi possível excluir a foto.')
    }
  }

  async function addPinterestBoard(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const url = boardUrl.trim()

    try {
      const parsed = new URL(url)

      if (
        !['pinterest.com', 'www.pinterest.com', 'br.pinterest.com'].includes(
          parsed.hostname
        )
      ) {
        setError('Adicione um link válido do Pinterest.')
        return
      }

      const board = await insertOne('pinterest_boards', {
        name: boardName.trim() || 'Meu painel',
        url,
      }) as PinterestBoard

      setBoards(current => [board, ...current])
      setBoardName('')
      setBoardUrl('')
      setShowPinterestForm(false)
      setError('')
    } catch (boardError) {
      console.error(boardError)
      setError('Confira o endereço do painel e tente novamente.')
    }
  }

  async function deleteBoard(id: number) {
    try {
      await deleteOne('pinterest_boards', id)
      setBoards(current => current.filter(board => board.id !== id))
    } catch (boardError) {
      console.error(boardError)
      setError('Não foi possível remover o painel.')
    }
  }

  return (
    <section className="inspirations-section">
      <header className="inspirations-heading">
        <div>
          <span className="inspirations-eyebrow">
            <Sparkles size={14} /> SEU MURAL PARTICULAR
          </span>
          <h3>Meu universo <span>♡</span></h3>
          <p>Um lugar para guardar tudo aquilo que inspira você.</p>
        </div>

        <div className="inspirations-heading-icon">
          <FolderHeart size={27} />
        </div>
      </header>

      <div className="inspirations-stats">
        <div>
          <Camera size={17} />
          <strong>{albums.length}</strong>
          <span>álbuns</span>
        </div>
        <div>
          <ImagePlus size={17} />
          <strong>{totalPhotos}</strong>
          <span>fotos</span>
        </div>
        <div>
          <Heart size={17} />
          <strong>{totalFavorites}</strong>
          <span>favoritas</span>
        </div>
      </div>

      <div className="inspirations-tabs">
        <button
          className={activeTab === 'albums' ? 'active' : ''}
          onClick={() => {
            setActiveTab('albums')
            setActiveAlbumId(null)
            setError('')
          }}
        >
          <FolderHeart size={17} /> Meus álbuns
        </button>

        <button
          className={activeTab === 'pinterest' ? 'active' : ''}
          onClick={() => {
            setActiveTab('pinterest')
            setActiveAlbumId(null)
            setError('')
          }}
        >
          <Pin size={17} /> Pinterest
        </button>
      </div>

      {error && (
        <div className="inspirations-error">
          {error}
          <button onClick={() => setError('')} aria-label="Fechar aviso">
            <X size={15} />
          </button>
        </div>
      )}

      {loading ? (
        <div className="inspirations-empty">
          <p>Carregando suas inspirações...</p>
        </div>
      ) : (
        <>
          {activeTab === 'albums' && (
            <>
              {activeAlbum ? (
                <div className="inspirations-album-view">
                  <div className="inspirations-album-toolbar">
                    <button
                      className="inspirations-back"
                      onClick={() => {
                        setActiveAlbumId(null)
                        setError('')
                      }}
                    >
                      <ArrowLeft size={17} /> Voltar aos álbuns
                    </button>

                    <button
                      className="inspirations-add-photo"
                      onClick={() => fileInput.current?.click()}
                    >
                      <Plus size={17} /> Adicionar fotos
                    </button>

                    <input
                      ref={fileInput}
                      type="file"
                      accept="image/*"
                      multiple
                      hidden
                      onChange={addPhotos}
                    />
                  </div>

                  <div className="inspirations-album-title">
                    <div>
                      <span className="inspirations-eyebrow">MEU ÁLBUM</span>
                      <h4>{activeAlbum.name}</h4>
                      {activeAlbum.description && (
                        <p>{activeAlbum.description}</p>
                      )}
                    </div>

                    <button
                      className="inspirations-delete-album"
                      onClick={() => deleteAlbum(activeAlbum.id)}
                      aria-label="Excluir álbum"
                      title="Excluir álbum"
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>

                  {activeAlbum.photos.length === 0 ? (
                    <div className="inspirations-empty">
                      <div><ImagePlus size={30} /></div>
                      <h4>Seu álbum está esperando por fotos!</h4>
                      <p>Adicione imagens que tenham a sua cara.</p>
                      <button
                        className="inspirations-primary"
                        onClick={() => fileInput.current?.click()}
                      >
                        <Plus size={17} /> Escolher fotos
                      </button>
                    </div>
                  ) : (
                    <div className="inspirations-photo-grid">
                      {activeAlbum.photos.map(photo => (
                        <article
                          className="inspirations-photo-card"
                          key={photo.id}
                        >
                          <div className="inspirations-photo-image">
                            <img
                              src={photo.image}
                              alt={photo.caption || 'Foto do álbum'}
                            />

                            <button
                              className={`inspirations-photo-favorite ${photo.favorite ? 'selected' : ''}`}
                              onClick={() =>
                                toggleFavorite(activeAlbum.id, photo.id)
                              }
                              aria-label="Favoritar foto"
                            >
                              <Heart
                                size={18}
                                fill={photo.favorite ? 'currentColor' : 'none'}
                              />
                            </button>

                            <button
                              className="inspirations-photo-delete"
                              onClick={() =>
                                deletePhoto(activeAlbum.id, photo.id)
                              }
                              aria-label="Excluir foto"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>

                          <input
                            className="inspirations-caption"
                            value={photo.caption}
                            onChange={event =>
                              updateCaption(
                                activeAlbum.id,
                                photo.id,
                                event.target.value
                              )
                            }
                            onBlur={event =>
                              saveCaption(photo.id, event.target.value)
                            }
                            placeholder="Escreva uma legenda..."
                            aria-label="Legenda da foto"
                          />
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <div className="inspirations-section-toolbar">
                    <div>
                      <span className="inspirations-eyebrow">
                        GUARDE SUAS IDEIAS
                      </span>
                      <h4>Meus álbuns</h4>
                    </div>

                    <button
                      className="inspirations-primary"
                      onClick={() => setShowAlbumForm(value => !value)}
                    >
                      <Plus size={17} /> Criar álbum
                    </button>
                  </div>

                  {showAlbumForm && (
                    <form
                      className="inspirations-form"
                      onSubmit={createAlbum}
                    >
                      <h4>Novo álbum ♡</h4>

                      <input
                        value={albumName}
                        onChange={event => setAlbumName(event.target.value)}
                        placeholder="Nome do álbum (ex.: Looks dos sonhos)"
                        maxLength={45}
                        required
                      />

                      <input
                        value={albumDescription}
                        onChange={event =>
                          setAlbumDescription(event.target.value)
                        }
                        placeholder="Uma pequena descrição (opcional)"
                        maxLength={100}
                      />

                      <div className="inspirations-form-actions">
                        <button
                          type="button"
                          onClick={() => setShowAlbumForm(false)}
                        >
                          Cancelar
                        </button>
                        <button
                          type="submit"
                          className="inspirations-primary"
                        >
                          Criar álbum
                        </button>
                      </div>
                    </form>
                  )}

                  {albums.length === 0 ? (
                    <div className="inspirations-empty">
                      <div><FolderHeart size={30} /></div>
                      <h4>Seu universo começa aqui!</h4>
                      <p>
                        Crie seu primeiro álbum para guardar fotos, ideias e
                        referências.
                      </p>
                      <button
                        className="inspirations-primary"
                        onClick={() => setShowAlbumForm(true)}
                      >
                        <Plus size={17} /> Criar meu primeiro álbum
                      </button>
                    </div>
                  ) : (
                    <div className="inspirations-album-grid">
                      {albums.map(album => (
                        <button
                          className="inspirations-album-card"
                          key={album.id}
                          onClick={() => {
                            setActiveAlbumId(album.id)
                            setError('')
                          }}
                        >
                          <div className="inspirations-album-cover">
                            {album.photos.length > 0 ? (
                              <img
                                src={album.photos[0].image}
                                alt=""
                              />
                            ) : (
                              <div className="inspirations-album-placeholder">
                                <FolderHeart size={35} />
                                <span>♡</span>
                              </div>
                            )}
                            <span className="inspirations-album-count">
                              {album.photos.length}{' '}
                              {album.photos.length === 1 ? 'foto' : 'fotos'}
                            </span>
                          </div>

                          <div className="inspirations-album-info">
                            <strong>{album.name}</strong>
                            <span>
                              {album.description ||
                                'Seu cantinho de referências ♡'}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </>
          )}

          {activeTab === 'pinterest' && (
            <div className="inspirations-pinterest">
              <div className="inspirations-section-toolbar">
                <div>
                  <span className="inspirations-eyebrow">
                    SUAS REFERÊNCIAS FAVORITAS
                  </span>
                  <h4>Meu Pinterest</h4>
                </div>

                <button
                  className="inspirations-primary"
                  onClick={() =>
                    setShowPinterestForm(value => !value)
                  }
                >
                  <Plus size={17} /> Adicionar painel
                </button>
              </div>

              <p className="inspirations-pinterest-intro">
                Guarde aqui os links dos painéis que você ama e acesse tudo
                pelo Chamego.
              </p>

              {showPinterestForm && (
                <form
                  className="inspirations-form"
                  onSubmit={addPinterestBoard}
                >
                  <h4>Adicionar painel do Pinterest ♡</h4>

                  <input
                    value={boardName}
                    onChange={event => setBoardName(event.target.value)}
                    placeholder="Nome do painel (ex.: Decoração)"
                    maxLength={45}
                  />

                  <input
                    value={boardUrl}
                    onChange={event => setBoardUrl(event.target.value)}
                    placeholder="Cole o link do painel do Pinterest"
                    type="url"
                    required
                  />

                  <div className="inspirations-form-actions">
                    <button
                      type="button"
                      onClick={() => setShowPinterestForm(false)}
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="inspirations-primary"
                    >
                      Salvar painel
                    </button>
                  </div>
                </form>
              )}

              {boards.length === 0 ? (
                <div className="inspirations-empty">
                  <div><Pin size={30} /></div>
                  <h4>Seu Pinterest também tem espaço aqui!</h4>
                  <p>
                    Adicione o link de um painel para encontrá-lo facilmente
                    no Chamego.
                  </p>
                  <button
                    className="inspirations-primary"
                    onClick={() => setShowPinterestForm(true)}
                  >
                    <Plus size={17} /> Adicionar primeiro painel
                  </button>
                </div>
              ) : (
                <div className="inspirations-board-grid">
                  {boards.map(board => (
                    <article
                      className="inspirations-board-card"
                      key={board.id}
                    >
                      <div className="inspirations-board-art">
                        <Pin size={30} />
                        <span>Pinterest ♡</span>
                      </div>

                      <div className="inspirations-board-info">
                        <strong>{board.name}</strong>

                        <a
                          href={board.url}
                          target="_blank"
                          rel="noreferrer"
                        >
                          Abrir painel <ExternalLink size={14} />
                        </a>
                      </div>

                      <button
                        className="inspirations-board-delete"
                        onClick={() => deleteBoard(board.id)}
                        aria-label="Remover painel"
                      >
                        <Trash2 size={16} />
                      </button>
                    </article>
                  ))}
                </div>
              )}

              <p className="inspirations-pinterest-note">
                Os painéis ficam salvos aqui como atalhos. A visualização
                incorporada do Pinterest pode ser uma próxima etapa.
              </p>
            </div>
          )}
        </>
      )}

      <div className="inspirations-bottom">
        <Heart size={16} />
        <span>
          Um espaço para guardar tudo aquilo que faz seus olhos brilharem.
        </span>
      </div>
    </section>
  )
}
