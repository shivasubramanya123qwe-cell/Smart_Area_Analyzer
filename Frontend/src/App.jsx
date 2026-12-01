import { useEffect, useState } from 'react'
import { LayoutDashboard, CalendarPlus, Settings, LogOut, User } from 'lucide-react'
import AuthPage from './components/AuthPage'
import VenueInput from './components/VenueInput'
import DecorationList from './components/DecorationList'
import LayoutCanvas from './components/LayoutCanvas'
import SavedEvents from './components/SavedEvents'

export default function App() {
  const [user, setUser] = useState(null)
  const [venue, setVenue] = useState({ length: 40, width: 30 })
  const [theme, setTheme] = useState('Birthday')
  const [seating, setSeating] = useState('Theatre')
  const [budget, setBudget] = useState(50000)
  const [guests, setGuests] = useState(100)

  useEffect(() => {
    const saved = localStorage.getItem('user')
    if (saved) {
      try { setUser(JSON.parse(saved)) } catch {}
    }
  }, [])

  function handleLogin(data) {
    setUser(data.user)
    localStorage.setItem('user', JSON.stringify(data.user))
  }

  function handleLogout() {
    setUser(null)
    localStorage.removeItem('user')
  }

  if (!user) return <AuthPage onLogin={handleLogin} />

  return (
    <div className="app-container">
      {/* ─── SIDEBAR ─── */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <LayoutDashboard size={24} />
          SmartVenue
        </div>
        
        <nav>
          <div className="nav-item active">
            <CalendarPlus size={20} /> Event Planner
          </div>
          <div className="nav-item">
            <Settings size={20} /> Account Settings
          </div>
        </nav>

        <div style={{ marginTop: 'auto', borderTop: '1px solid var(--border)', paddingTop: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
            <div style={{ background: 'var(--primary)', padding: '8px', borderRadius: '50%', color: '#0f172a' }}>
              <User size={18} />
            </div>
            <div>
              <div style={{ fontSize: '0.9rem', fontWeight: '600' }}>{user.name}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{user.email}</div>
            </div>
          </div>
          <button className="btn secondary" style={{ width: '100%' }} onClick={handleLogout}>
            <LogOut size={16} /> Sign Out
          </button>
        </div>
      </aside>

      {/* ─── MAIN CONTENT ─── */}
      <main className="main-content">
        <header className="top-header">
          <div>
            <h1 style={{ fontSize: '1.8rem' }}>Welcome back, {user.name.split(' ')[0]}</h1>
            <p className="muted">Let's plan your next event.</p>
          </div>
        </header>

        {/* Input Section */}
        <section className="glass-panel">
          <VenueInput
            venue={venue} setVenue={setVenue}
            theme={theme} setTheme={setTheme}
            seating={seating} setSeating={setSeating}
            budget={budget} setBudget={setBudget}
            guests={guests} setGuests={setGuests}
          />
        </section>

        {/* 3D View & Decoration List */}
        <div className="grid-2">
          <section className="glass-panel">
            <LayoutCanvas
              venue={venue} seating={seating}
              setVenue={setVenue} guests={guests} theme={theme}
            />
          </section>

          <section className="glass-panel">
            <DecorationList venue={venue} theme={theme} guests={guests} />
          </section>
        </div>

        {/* Saved Events */}
        <section className="glass-panel">
          <SavedEvents
            user={user} venue={venue} theme={theme}
            seating={seating} budget={budget} guests={guests}
            onLoad={(r) => {
              setVenue({ length: r.length, width: r.width })
              setTheme(r.theme)
              setSeating(r.seating)
              setBudget(r.budget)
            }}
          />
        </section>

      </main>
    </div>
  )
}