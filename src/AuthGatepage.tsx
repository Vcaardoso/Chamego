
import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Heart, Sparkles, LockKeyhole } from 'lucide-react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'

type AuthGateProps = {
  children: ReactNode
}

export default function AuthGatePage({ children }: AuthGateProps) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    supabase.auth.getSession().then(({ data, error }) => {
      if (error) setError('Não foi possível verificar sua sessão.')
      setSession(data.session)
      setLoading(false)
    })

    const { data: { subscription } } =
      supabase.auth.onAuthStateChange((_event, session) => {
        setSession(session)
        setLoading(false)
      })

    return () => subscription.unsubscribe()
  }, [])

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSubmitting(true)

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })

    if (error) {
      setError('E-mail ou senha incorretos. Confira os dados.')
    }

    setSubmitting(false)
  }

  if (loading) {
    return (
      <div style={styles.loading}>
        <Heart size={32} color="#d77fa5" />
        <p>Preparando seu cantinho...</p>
      </div>
    )
  }

  if (session) return <>{children}</>

  return (
    <main style={styles.page}>
      <div style={styles.card}>
        <div style={styles.logo}>
          <Heart size={31} fill="currentColor" />
        </div>

        <div style={styles.brand}>chamego<span>✦</span></div>
        <p style={styles.subtitle}>seu cantinho especial</p>

        <div style={styles.divider}>♡</div>

        <div style={styles.welcome}>
          <Sparkles size={17} />
          <span>Que bom ter você por aqui!</span>
        </div>

        <h1 style={styles.title}>Entre no seu cantinho ♡</h1>
        <p style={styles.description}>
          Um espaço especial, feito com carinho para você.
        </p>

        <form onSubmit={handleLogin} style={styles.form}>
          <label style={styles.label}>Seu e-mail</label>
          <input
            type="email"
            value={email}
            onChange={event => setEmail(event.target.value)}
            placeholder="Digite seu e-mail"
            required
            autoComplete="email"
            style={styles.input}
          />

          <label style={styles.label}>Sua senha</label>
          <input
            type="password"
            value={password}
            onChange={event => setPassword(event.target.value)}
            placeholder="Digite sua senha"
            required
            autoComplete="current-password"
            style={styles.input}
          />

          {error && <p style={styles.error}>{error}</p>}

          <button type="submit" disabled={submitting} style={styles.button}>
            <LockKeyhole size={17} />
            {submitting ? 'Entrando...' : 'Entrar no Chamego'}
            <Heart size={16} />
          </button>
        </form>

        <p style={styles.footer}>feito com muito carinho ♡</p>
      </div>
    </main>
  )
}

const styles = {
  page: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '24px',
    boxSizing: 'border-box' as const,
    background: 'linear-gradient(135deg, #fff1f6, #f6edff, #fff8f2)',
  },
  loading: {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    justifyContent: 'center',
    gap: '12px',
    color: '#76546c',
  },
  card: {
    width: '100%',
    maxWidth: '410px',
    padding: '38px 32px 28px',
    boxSizing: 'border-box' as const,
    borderRadius: '25px',
    background: 'rgba(255,255,255,0.92)',
    boxShadow: '0 18px 55px rgba(151,105,143,0.13)',
    border: '1px solid #f6e3ed',
    textAlign: 'center' as const,
  },
  logo: {
    width: '59px',
    height: '59px',
    borderRadius: '20px',
    background: '#fce5ef',
    color: '#d77fa5',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 12px',
  },
  brand: { fontSize: '29px', fontWeight: 800, color: '#594054' },
  subtitle: { margin: '2px 0 0', fontSize: '12px', color: '#a78a9e' },
  divider: { margin: '22px 0', color: '#d78cac' },
  welcome: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    gap: '7px',
    color: '#b7799b',
    fontSize: '12px',
    fontWeight: 600,
  },
  title: { color: '#594054', fontSize: '23px', margin: '15px 0 8px' },
  description: { color: '#987f91', fontSize: '13px', margin: '0 0 25px' },
  form: { display: 'flex', flexDirection: 'column' as const, textAlign: 'left' as const, gap: '9px' },
  label: { color: '#70566b', fontSize: '12px', fontWeight: 700, marginTop: '5px' },
  input: {
    width: '100%',
    boxSizing: 'border-box' as const,
    padding: '13px 14px',
    border: '1px solid #eadce7',
    borderRadius: '12px',
    background: '#fffafd',
    color: '#594054',
    fontSize: '14px',
  },
  error: { color: '#c04e70', background: '#fff0f3', padding: '10px', fontSize: '12px' },
  button: {
    width: '100%',
    marginTop: '12px',
    padding: '14px',
    border: 'none',
    borderRadius: '13px',
    background: 'linear-gradient(100deg, #df91b3, #bd9ad9)',
    color: '#fff',
    fontSize: '14px',
    fontWeight: 700,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '9px',
    cursor: 'pointer',
  },
  footer: { color: '#b69aab', fontSize: '11px', margin: '25px 0 0' },
}
