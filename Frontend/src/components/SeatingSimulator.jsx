import { useEffect, useState } from 'react'
import { api } from '../api'

export default function SeatingSimulator({ venue }) {
  const [data, setData] = useState(null)

  useEffect(() => {
    if (!venue.length || !venue.width) return
    api.seating(venue.length, venue.width).then(setData).catch(console.error)
  }, [venue])

  if (!data) return <p>Loading layouts…</p>

  const max = Math.max(...data.layouts.map(l => l.capacity), 1)

  return (
    <div>
      <h2>3. Seating Simulator</h2>
      <p>Usable seating area: <b>{data.usable_area} sqft</b></p>
      {data.layouts.map(l => (
        <div key={l.name} className="bar-row">
          <div className="bar-label">
            {l.name}{' '}
            <span className="muted">({l.sqft_per_person} sqft/person)</span>
          </div>
          <div className="bar">
            <div
              className="bar-fill"
              style={{ width: `${(l.capacity / max) * 100}%` }}
            />
          </div>
          <div className="bar-val">{l.capacity}</div>
        </div>
      ))}
    </div>
  )
}