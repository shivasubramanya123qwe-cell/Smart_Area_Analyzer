const BASE = 'http://localhost:5000/api'

async function post(path, body) {
  const res = await fetch(`${BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  })
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

async function get(path) {
  const res = await fetch(`${BASE}${path}`)
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

export const api = {
  health: () => get('/health'),
  events: () => get('/events'),
  assets: () => get('/assets'),
  classify: (length, width) => post('/classify', { length, width }),
  zones: (length, width) => post('/zones', { length, width }),
  seating: (length, width) => post('/seating', { length, width }),
  decoration: (theme, length, width, guests) => 
  post('/decoration', { theme, length, width, guests }),
  budget: (total_budget, split) => post('/budget', { total_budget, split }),
  report: (payload) => post('/report', payload),
  saveEvent: (payload) => post('/save-event', payload),
  autoLayout: (length, width, guests, seating, assets) =>
    post('/auto-layout', { length, width, guests, seating, assets }),
  decorationStyles: (length, width, theme, guests) =>
    post('/decoration-styles', { length, width, theme, guests }),
  signup: (email, name, password) => post('/signup', { email, name, password }),
  login: (email, password) => post('/login', { email, password }),
  savedEvents: (userId) => get(`/saved-events?user_id=${userId}`),
    deleteSaved: async (id) => {
      const res = await fetch(`${BASE}/saved-events/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error(await res.text())
      return res.json()
    },
}
