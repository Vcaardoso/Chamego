
import { useEffect, useState } from 'react'
import {
  Settings, Palette, Bell, Sparkles,
  Moon, Sun, Heart, Check, Info
} from 'lucide-react'
import { getAll, upsertOne } from './database'

type SettingsData = {
  theme: 'light' | 'soft'
  notifications: boolean
  dailyMessage: boolean
  animations: boolean
}

type SettingsRow = {
  theme: 'light' | 'soft'
  notifications: boolean
  daily_message: boolean
  animations: boolean
}

const STORAGE_KEY = 'chamego-settings'

const defaultSettings: SettingsData = {
  theme: 'light',
  notifications: true,
  dailyMessage: true,
  animations: true,
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<SettingsData>(defaultSettings)
  const [saved, setSaved] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    loadSettings()
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme
  }, [settings.theme])

  async function loadSettings() {
    try {
      setLoading(true)

      const rows = await getAll<SettingsRow>('user_settings')

      if (rows.length > 0) {
        const remote = rows[0]

        setSettings({
          theme: remote.theme || 'light',
          notifications: remote.notifications,
          dailyMessage: remote.daily_message,
          animations: remote.animations,
        })
      } else {
        const old = localStorage.getItem(STORAGE_KEY)

        if (old) {
          const parsed = {
            ...defaultSettings,
            ...JSON.parse(old),
          }

          setSettings(parsed)
        } else {
          setSettings(defaultSettings)
        }
      }
    } catch (error) {
      console.error('Erro ao carregar configurações:', error)
      setSettings(defaultSettings)
    } finally {
      setLoading(false)
    }
  }

  function updateSetting<K extends keyof SettingsData>(
    key: K,
    value: SettingsData[K]
  ) {
    setSettings(current => ({
      ...current,
      [key]: value,
    }))
    setSaved(false)
  }

  async function saveSettings() {
    try {
      setSaving(true)

      await upsertOne(
        'user_settings',
        {
          theme: settings.theme,
          notifications: settings.notifications,
          daily_message: settings.dailyMessage,
          animations: settings.animations,
        },
        'user_id'
      )

      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
      document.documentElement.dataset.theme = settings.theme

      setSaved(true)
      window.setTimeout(() => setSaved(false), 2500)
    } catch (error) {
      console.error('Erro ao salvar configurações:', error)
      alert('Não foi possível salvar suas configurações.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="settings-page">Carregando configurações...</div>
  }

  return (
    <div className="settings-page">
      <section className="settings-heading">
        <div>
          <span className="eyebrow">
            <Sparkles size={14} /> DO SEU JEITINHO
          </span>
          <h2>Configurações <span>♡</span></h2>
          <p>Personalize sua experiência no Chamego.</p>
        </div>

        <div className="settings-heading-icon">
          <Settings size={27} />
        </div>
      </section>

      <section className="settings-intro">
        <div className="settings-intro-icon">
          <Heart size={25} fill="currentColor" />
        </div>
        <div>
          <h3>Seu cantinho, suas regras!</h3>
          <p>
            Ajuste alguns detalhes para deixar o aplicativo ainda mais
            confortável e com a sua personalidade.
          </p>
        </div>
        <span className="settings-intro-decoration">✿</span>
      </section>

      <section className="settings-card">
        <div className="settings-card-heading">
          <div className="settings-card-icon pink">
            <Palette size={19} />
          </div>
          <div>
            <h3>Aparência</h3>
            <p>Escolha o estilo do seu cantinho.</p>
          </div>
        </div>

        <div className="settings-theme-options">
          <button
            className={`settings-theme-option ${
              settings.theme === 'light' ? 'selected' : ''
            }`}
            onClick={() => updateSetting('theme', 'light')}
          >
            <div className="settings-theme-preview theme-preview-light">
              <Sun size={24} />
              <span>♡</span>
            </div>
            <strong>Clássico</strong>
            <small>Clarinho e delicado</small>
            {settings.theme === 'light' && (
              <span className="settings-selected-check">
                <Check size={13} />
              </span>
            )}
          </button>

          <button
            className={`settings-theme-option ${
              settings.theme === 'soft' ? 'selected' : ''
            }`}
            onClick={() => updateSetting('theme', 'soft')}
          >
            <div className="settings-theme-preview theme-preview-soft">
              <Moon size={24} />
              <span>✧</span>
            </div>
            <strong>Lavanda</strong>
            <small>Um toque mais lilás</small>
            {settings.theme === 'soft' && (
              <span className="settings-selected-check">
                <Check size={13} />
              </span>
            )}
          </button>
        </div>
      </section>

      <section className="settings-card">
        <div className="settings-card-heading">
          <div className="settings-card-icon purple">
            <Bell size={19} />
          </div>
          <div>
            <h3>Preferências</h3>
            <p>Escolha como deseja usar o Chamego.</p>
          </div>
        </div>

        <div className="settings-options">
          <div className="settings-option">
            <div className="settings-option-icon">
              <Bell size={17} />
            </div>
            <div className="settings-option-info">
              <strong>Notificações</strong>
              <p>Permitir avisos e lembretes do aplicativo.</p>
            </div>
            <button
              className={`settings-switch ${
                settings.notifications ? 'switch-on' : ''
              }`}
              role="switch"
              aria-checked={settings.notifications}
              onClick={() =>
                updateSetting('notifications', !settings.notifications)
              }
            >
              <span />
            </button>
          </div>

          <div className="settings-option">
            <div className="settings-option-icon">
              <Heart size={17} />
            </div>
            <div className="settings-option-info">
              <strong>Mensagens positivas</strong>
              <p>Mostrar mensagens carinhosas pelo aplicativo.</p>
            </div>
            <button
              className={`settings-switch ${
                settings.dailyMessage ? 'switch-on' : ''
              }`}
              role="switch"
              aria-checked={settings.dailyMessage}
              onClick={() =>
                updateSetting('dailyMessage', !settings.dailyMessage)
              }
            >
              <span />
            </button>
          </div>

          <div className="settings-option">
            <div className="settings-option-icon">
              <Sparkles size={17} />
            </div>
            <div className="settings-option-info">
              <strong>Animações</strong>
              <p>Manter pequenos efeitos visuais na interface.</p>
            </div>
            <button
              className={`settings-switch ${
                settings.animations ? 'switch-on' : ''
              }`}
              role="switch"
              aria-checked={settings.animations}
              onClick={() =>
                updateSetting('animations', !settings.animations)
              }
            >
              <span />
            </button>
          </div>
        </div>
      </section>

      <section className="settings-about">
        <div className="settings-about-icon">
          <Info size={20} />
        </div>
        <div>
          <span>SOBRE O APLICATIVO</span>
          <h3>Chamego <span>♡</span></h3>
          <p>Um cantinho especial, feito com carinho.</p>
          <small>Versão 1.0 · Feito com amor ✿</small>
        </div>
      </section>

      <div className="settings-save-area">
        {saved && (
          <span className="settings-saved-message">
            <Check size={15} /> Preferências salvas!
          </span>
        )}

        <button
          className="settings-save-button"
          onClick={saveSettings}
          disabled={saving}
        >
          <Check size={17} />
          {saving ? 'Salvando...' : 'Salvar preferências'}
        </button>
      </div>

      <footer className="settings-footer">
        cada detalhe com um pouquinho de amor ♡
      </footer>
    </div>
  )
}
