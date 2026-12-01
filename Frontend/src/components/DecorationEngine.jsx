import { useEffect, useState } from 'react'
import { api } from '../api'

export default function DecorationEngine({ venue, theme }) {
  const [data, setData] = useState(null)

  useEffect(() => {
    if (!venue.length || !venue.width) return
    api.decoration(theme, venue.length, venue.width)
      .then(setData)
      .catch(console.error)
  }, [venue, theme])

  if (!data) return <p>Loading decoration…</p>

  return (
    <div>
      <h2>4. Decoration Engine</h2>
      <p>Theme: <b>{data.theme}</b></p>
      <ul className="checklist">
        {data.items.map(i => (
          <li key={i.item}>
            ✅ {i.item} <span className="muted">Rs {i.cost.toFixed(2)}</span>
          </li>
        ))}
      </ul>
      <p>Estimated decoration cost: <b>Rs {data.estimated_cost.toFixed(2)}</b></p>
    </div>
  )
}