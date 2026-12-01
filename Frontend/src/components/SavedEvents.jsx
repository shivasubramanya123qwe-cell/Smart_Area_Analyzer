import { useEffect, useState } from 'react'
import { api } from '../api'

export default function SavedEvents({ user, venue, theme, seating, budget, guests, onLoad }) {
  const [list, setList] = useState([])
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)

  // ─── Fetch user's saved events ────────────────────────────
  async function refresh() {
    if (!user || !user.id) return
    try {
      setList(await api.savedEvents(user.id))
    } catch (e) {
      console.error(e)
    }
  }

  useEffect(() => {
    refresh()
  }, [user]) // Refresh when user changes

  // ─── Save current analysis ────────────────────────────────
  async function save() {
    setBusy(true)
    try {
      await api.saveEvent({
        user_id: user.id,
        venue_name: name || 'Untitled',
        length: venue.length, 
        width: venue.width,
        theme, 
        seating, 
        budget,
        guests
      })
      setName('')
      await refresh()
    } catch (e) {
      alert('Save failed: ' + e.message)
    } finally {
      setBusy(false)
    }
  }

  // ─── Delete event ─────────────────────────────────────────
  async function del(id) {
    if (!confirm('Delete this saved event?')) return
    await api.deleteSaved(id)
    refresh()
  }

  return (
    <div>
      <h2>💾 Save & Load Events</h2>

      <div className="row" style={{ marginBottom: 16 }}>
        <label style={{ flex: 1 }}>
          Venue Name
          <input
            type="text"
            value={name}
            placeholder="e.g., Sharma Wedding"
            onChange={e => setName(e.target.value)}
            style={{ width: '100%' }}
          />
        </label>
        <button className="btn" onClick={save} disabled={busy}>
          {busy ? 'Saving…' : '💾 Save Current Analysis'}
        </button>
      </div>

      <h3>Your Saved History ({list.length})</h3>
      {list.length === 0 && <p className="muted">No saved events yet.</p>}

      {list.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Name</th><th>Venue</th><th>Theme</th>
              <th>Seating</th><th>Capacity</th><th>Budget</th>
              <th>Saved At</th><th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {list.map(r => (
              <tr key={r.id}>
                <td>{r.venue_name}</td>
                <td>{r.length}×{r.width}</td>
                <td>{r.theme}</td>
                <td>{r.seating}</td>
                <td>{r.capacity}</td>
                <td>Rs {r.budget.toLocaleString()}</td>
                <td className="muted">{r.created_at}</td>
                <td>
                  <button className="btn secondary" onClick={() => onLoad(r)}>Load</button>{' '}
                  <button className="btn secondary" onClick={() => del(r.id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}