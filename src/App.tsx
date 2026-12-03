
import { useState } from 'react'
import {
  House, NotebookPen, Bell, CalendarDays, Repeat,
  Heart, BookHeart, Music2, Star, Camera,
  Plus, Sparkles, Clock, CheckCircle2,
  Circle, ArrowUpRight, Menu, X,
  Play, Sun, UserRound, Settings
} from 'lucide-react'

import Notes from './Notes'
import Reminders from './Reminders'
import Calendar from './Calendar'
import Routine from './Routine'
import SelfCare from './SelfCare'
import Diary from './Diary'
import MyMusic from './MyMusic'
import Dreams from './Dreams'
import Memories from './Memories'
import Inspirations from './Inspirations'
import Profile from './Profile'
import SettingsPage from './Settings'
import AuthGate from './AuthGatepage'

const navigation = [
  { name: 'Meu espaço', icon: House },
  { name: 'Minhas anotações', icon: NotebookPen },
  { name: 'Lembretes', icon: Bell },
  { name: 'Calendário', icon: CalendarDays },
  { name: 'Minha rotina', icon: Repeat },
  { name: 'Autocuidado', icon: Heart },
  { name: 'Meu diário', icon: BookHeart },
  { name: 'Minhas músicas', icon: Music2 },
  { name: 'Meus sonhos', icon: Star },
  { name: 'Minhas lembranças', icon: Camera },
  { name: 'Meu perfil', icon: UserRound },
  { name: 'Configurações', icon: Settings },
]

const initialTasks = [
  { id: 1, title: 'Separar um tempinho para mim', done: false },
  { id: 2, title: 'Beber bastante água', done: true },
  { id: 3, title: 'Fazer algo que me deixe feliz', done: false },
]

const reminders = [
  { time: '09:00', title: 'Começar o dia com calma', color: 'pink' },
  { time: '14:00', title: 'Um tempinho para descansar', color: 'purple' },
  { time: '20:00', title: 'Momento de autocuidado', color: 'green' },
]

const days = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']

function ChamegoApp() {
  const [activePage, setActivePage] = useState('Meu espaço')
  const [mobileMenu, setMobileMenu] = useState(false)
  const [tasks, setTasks] = useState(initialTasks)
  const [newTask, setNewTask] = useState('')

  const completedTasks = tasks.filter(task => task.done).length

  function toggleTask(id: number) {
    setTasks(current =>
      current.map(task =>
        task.id === id ? { ...task, done: !task.done } : task
      )
    )
  }

  function addTask() {
    if (!newTask.trim()) return

    setTasks(current => [
      ...current,
      { id: Date.now(), title: newTask.trim(), done: false }
    ])

    setNewTask('')
  }

  return (
    <div className="app-shell">
      {mobileMenu && (
        <button
          className="mobile-overlay"
          onClick={() => setMobileMenu(false)}
          aria-label="Fechar menu"
        />
      )}

      <aside className={`sidebar ${mobileMenu ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <div className="brand-logo">♡</div>

          <div>
            <h1>chamego<span>✦</span></h1>
            <p>seu cantinho especial</p>
          </div>

          <button
            className="close-menu"
            onClick={() => setMobileMenu(false)}
          >
            <X size={20} />
          </button>
        </div>

        <div className="sidebar-decoration">
          <span>✿</span>
          <span>♡</span>
          <span>✧</span>
          <span>☁</span>
        </div>

        <div className="menu-label">SEU MENU ✦</div>

        <nav className="navigation">
          {navigation.map(({ name, icon: Icon }) => (
            <button
              key={name}
              className={`nav-item ${activePage === name ? 'active' : ''}`}
              onClick={() => {
                setActivePage(name)
                setMobileMenu(false)
              }}
            >
              <Icon size={18} strokeWidth={1.8} />
              <span>{name}</span>
              {activePage === name && (
                <span className="nav-heart">♡</span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-note">
            <Sparkles size={18} />
            <p>Você é incrível! Nunca se esqueça disso ♡</p>
          </div>

          <div className="sidebar-footer">
            feito com carinho ♡
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <button
            className="mobile-menu-button"
            onClick={() => setMobileMenu(true)}
          >
            <Menu size={23} />
          </button>

          <div className="breadcrumb">
            MEU ESPAÇO <span>/</span> {activePage.toUpperCase()}
          </div>

          <div className="topbar-right">
            <span className="online-dot" />
            <span>seu cantinho está online</span>
            <div className="avatar">♡</div>
          </div>
        </header>

        {activePage === 'Meu espaço' ? (
          <div className="dashboard">
            <section className="welcome-section">
              <div className="welcome-copy">
                <div className="eyebrow">
                  <Sparkles size={14} /> SEU ESPAÇO PESSOAL
                </div>

                <h2>Oi, meu bem! <span>♡</span></h2>

                <p>
                  Que bom ter você por aqui. Esse cantinho é todinho seu!
                </p>

                <div className="welcome-tags">
                  <span>feito para você</span>
                  <span>✿</span>
                  <span>com amor</span>
                </div>
              </div>

              <div className="welcome-art">
                <div className="art-sun">☀</div>
                <div className="art-heart">♡</div>
                <div className="art-flower">✿</div>
                <div className="art-star">✧</div>
                <div className="art-caption">you are magic!</div>
              </div>

              <span className="welcome-sticker">XOXO ♡</span>
            </section>

            <div className="section-heading">
              <div>
                <span className="eyebrow">
                  UM NOVO DIA, NOVAS POSSIBILIDADES
                </span>
                <h3>Seu cantinho de hoje <span>✿</span></h3>
              </div>

              <div className="date-pill">
                <Sun size={16} /> 02 de dezembro, 2026
              </div>
            </div>

            <section className="stats-grid">
              <div className="stat-card stat-pink">
                <div className="stat-icon">
                  <CheckCircle2 size={21} />
                </div>
                <span>TAREFAS CONCLUÍDAS</span>
                <strong>
                  {completedTasks}<small>/{tasks.length}</small>
                </strong>
                <p>você está indo bem! ♡</p>
                <div className="stat-decoration">✿</div>
              </div>

              <div className="stat-card stat-purple">
                <div className="stat-icon">
                  <NotebookPen size={21} />
                </div>
                <span>ANOTAÇÕES</span>
                <strong>03</strong>
                <p>pensamentos guardados ♡</p>
                <div className="stat-decoration">✧</div>
              </div>

              <div className="stat-card stat-green">
                <div className="stat-icon">
                  <Heart size={21} />
                </div>
                <span>MEUS HÁBITOS</span>
                <strong>02</strong>
                <p>continue cuidando de você!</p>
                <div className="stat-decoration">♡</div>
              </div>
            </section>

            <section className="music-feature">
              <div className="music-cover">
                <div className="cover-sun">☀</div>
                <div className="cover-title">
                  BOB<br />MARLEY
                </div>
                <div className="cover-bottom">REGGAE ♡ LOVE</div>
              </div>

              <div className="music-info">
                <span className="eyebrow">
                  <Music2 size={14} /> UMA MÚSICA ESPECIAL
                </span>

                <h3>Waiting in Vain <span>♡</span></h3>

                <p className="music-artist">
                  Bob Marley & The Wailers
                </p>

                <p className="music-message">
                  Tem músicas que a gente escuta e outras que fazem a gente sentir.
                  Essa é uma das suas, e merece um cantinho especial por aqui. ♡
                </p>

                <a
                  className="spotify-button"
                  href="https://open.spotify.com/search/Waiting%20in%20Vain%20Bob%20Marley"
                  target="_blank"
                  rel="noreferrer"
                >
                  <Play size={16} fill="currentColor" />
                  Ouvir música
                  <ArrowUpRight size={15} />
                </a>
              </div>

              <div className="music-decoration">♫</div>
            </section>

            <div className="content-grid">
              <section className="panel tasks-panel">
                <div className="panel-header">
                  <div>
                    <span className="eyebrow">
                      VAMOS ORGANIZAR O DIA
                    </span>
                    <h3>Minhas tarefas <span>✦</span></h3>
                  </div>

                  <span className="panel-icon">
                    <CheckCircle2 size={19} />
                  </span>
                </div>

                <div className="task-input">
                  <input
                    value={newTask}
                    onChange={e => setNewTask(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && addTask()}
                    placeholder="Adicionar uma tarefa..."
                  />

                  <button
                    onClick={addTask}
                    aria-label="Adicionar tarefa"
                  >
                    <Plus size={19} />
                  </button>
                </div>

                <div className="task-list">
                  {tasks.map(task => (
                    <button
                      key={task.id}
                      className={`task-item ${task.done ? 'task-done' : ''}`}
                      onClick={() => toggleTask(task.id)}
                    >
                      {task.done
                        ? <CheckCircle2 size={19} />
                        : <Circle size={19} />
                      }

                      <span>{task.title}</span>
                    </button>
                  ))}

                  {tasks.length === 0 && (
                    <p className="empty-state">
                      Nenhuma tarefa por aqui ainda ♡
                    </p>
                  )}
                </div>

                <div className="task-footer">
                  <span>
                    {completedTasks} de {tasks.length} concluídas
                  </span>
                  <span>um passo de cada vez ♡</span>
                </div>
              </section>

              <section className="panel reminders-panel">
                <div className="panel-header">
                  <div>
                    <span className="eyebrow">NÃO ESQUEÇA!</span>
                    <h3>Lembretes <span>♡</span></h3>
                  </div>

                  <span className="panel-icon">
                    <Bell size={19} />
                  </span>
                </div>

                <div className="reminder-list">
                  {reminders.map(reminder => (
                    <div className="reminder-item" key={reminder.time}>
                      <div className={`reminder-dot ${reminder.color}`} />

                      <div className="reminder-time">
                        <Clock size={13} /> {reminder.time}
                      </div>

                      <p>{reminder.title}</p>
                    </div>
                  ))}
                </div>

                <button
                  className="text-link"
                  onClick={() => setActivePage('Lembretes')}
                >
                  Ver todos os lembretes <ArrowUpRight size={15} />
                </button>
              </section>
            </div>

            <section className="calendar-panel panel">
              <div className="panel-header">
                <div>
                  <span className="eyebrow">SAVE THE DATE ✿</span>
                  <h3>Seu calendário <span>♡</span></h3>
                </div>

                <span className="month-label">DEZEMBRO 2026</span>
              </div>

              <div className="calendar-grid">
                {days.map((day, i) => (
                  <div className="calendar-weekday" key={i}>
                    {day}
                  </div>
                ))}

                {Array.from({ length: 35 }, (_, i) => {
                  const actualDay = i

                  return (
                    <div
                      key={i}
                      className={`calendar-day ${
                        actualDay === 2 ? 'today' : ''
                      } ${
                        actualDay > 31 ? 'muted-day' : ''
                      }`}
                    >
                      {actualDay <= 31 ? actualDay : ''}

                      {actualDay === 12 && (
                        <span className="calendar-dot" />
                      )}
                    </div>
                  )
                })}
              </div>

              <p className="calendar-note">
                <Heart size={14} />
                Que seu mês seja cheio de momentos felizes!
              </p>
            </section>

            <section className="quote-panel bob-panel">
              <div className="quote-icon">
                <Music2 size={23} />
              </div>

              <div>
                <span>CANTINHO REGGAE ♫</span>
                <h3>Bob Marley <span>♡</span></h3>

                <p>
                  Espalhe amor, cultive a paz e não deixe de sorrir.
                  A vida também é feita de pequenos momentos felizes.
                </p>

                <small>
                  Uma mensagem inspirada no espírito de suas músicas.
                </small>
              </div>

              <Sparkles className="quote-sparkle" />
            </section>

            <Inspirations />

            <footer className="page-footer">
              <span>feito com muito carinho ♡</span>
              <span>chamego ✿ 2026</span>
            </footer>
          </div>
        ) : activePage === 'Minhas anotações' ? (
          <Notes />
        ) : activePage === 'Lembretes' ? (
          <Reminders />
        ) : activePage === 'Calendário' ? (
          <Calendar />
        ) : activePage === 'Minha rotina' ? (
          <Routine />
        ) : activePage === 'Autocuidado' ? (
          <SelfCare />
        ) : activePage === 'Meu diário' ? (
          <Diary />
        ) : activePage === 'Minhas músicas' ? (
          <MyMusic />
        ) : activePage === 'Meus sonhos' ? (
          <Dreams />
        ) : activePage === 'Minhas lembranças' ? (
          <Memories />
        ) : activePage === 'Meu perfil' ? (
          <Profile />
        ) : activePage === 'Configurações' ? (
          <SettingsPage />
        ) : (
          <section className="coming-soon">
            <div className="coming-icon">
              {(() => {
                const item = navigation.find(n => n.name === activePage)
                const Icon = item?.icon || Heart
                return <Icon size={34} />
              })()}
            </div>

            <span className="eyebrow">SEU CANTINHO ESPECIAL</span>

            <h2>{activePage} <span>♡</span></h2>

            <p>
              Estamos preparando esse espaço com muito carinho para você!
            </p>

            <div className="coming-decoration">✿ ✧ ♡ ✧ ✿</div>

            <button
              className="back-home"
              onClick={() => setActivePage('Meu espaço')}
            >
              <House size={16} /> Voltar ao meu espaço
            </button>
          </section>
        )}
      </main>
    </div>
  )
}
export default function App() {
  return (
    <AuthGate>
      <ChamegoApp />
    </AuthGate>
  )
}