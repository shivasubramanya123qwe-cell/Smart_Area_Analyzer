import { useState } from 'react'
import { api } from '../api'
import { LayoutDashboard, Lock, Mail, User } from 'lucide-react'

export default function AuthPage({ onLogin }) {
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      if (mode === 'signup') {
        await api.signup(email, name, password)
      }
      const data = await api.login(email, password)
      onLogin(data)
    } catch (err) {
      setError(err.message || 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'radial-gradient(circle at top right, #1e293b, #0f172a)' }}>
      <div className="glass-panel" style={{ width: '100%', maxWidth: '420px', padding: '40px' }}>
        
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{ display: 'inline-flex', background: 'rgba(56, 189, 248, 0.1)', padding: '16px', borderRadius: '50%', marginBottom: '16px' }}>
            <LayoutDashboard size={32} color="#38bdf8" />
          </div>
          <h1 style={{ fontSize: '1.8rem', marginBottom: '8px' }}>SmartVenue</h1>
          <p className="muted">Sign in to manage your events</p>
        </div>

        <div style={{ display: 'flex', marginBottom: '24px', background: '#0f172a', borderRadius: '8px', padding: '4px' }}>
          <button onClick={() => { setMode('login'); setError(null) }} style={{ flex: 1, padding: '10px', border: 'none', background: mode === 'login' ? 'var(--primary)' : 'transparent', color: mode === 'login' ? '#0f172a' : 'var(--text-muted)', fontWeight: '600', borderRadius: '6px', cursor: 'pointer', transition: 'all 0.2s' }}>Login</button>
          <button onClick={() => { setMode('signup'); setError(null) }} style={{ flex: 1, padding: '10px', border: 'none', background: mode === 'signup' ? 'var(--primary)' : 'transparent', color: mode === 'signup' ? '#0f172a' : 'var(--text-muted)', fontWeight: '600', borderRadius: '6px', cursor: 'pointer', transition: 'all 0.2s' }}>Sign Up</button>
        </div>

        <form onSubmit={handleSubmit}>
          {mode === 'signup' && (
            <label style={{ marginBottom: '16px' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><User size={14} /> Full Name</span>
              <input type="text" value={name} onChange={e => setName(e.target.value)} required />
            </label>
          )}

          <label style={{ marginBottom: '16px' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><Mail size={14} /> Email Address</span>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} required />
          </label>

          <label style={{ marginBottom: '24px' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><Lock size={14} /> Password</span>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={6} />
          </label>

          {error && <div style={{ color: 'var(--danger)', fontSize: '0.85rem', marginBottom: '16px', padding: '10px', background: 'rgba(248, 113, 113, 0.1)', borderRadius: '6px' }}>{error}</div>}

          <button type="submit" className="btn" disabled={busy} style={{ width: '100%', justifyContent: 'center' }}>
            {busy ? 'Processing...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  )
}