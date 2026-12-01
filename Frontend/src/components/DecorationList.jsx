import { useEffect, useState } from 'react'
import { api } from '../api'

export default function DecorationList({ venue, theme, guests }) {
  const [data, setData] = useState(null)

  useEffect(() => {
    if (!venue.length || !venue.width) return
    api.decoration(theme, venue.length, venue.width, guests)
      .then(setData)
      .catch(console.error)
  }, [venue, theme, guests])

  if (!data) return <p className="muted">Calculating items...</p>

  return (
    <div>
      <h2>🎯 Required Decoration Checklist</h2>
      <p className="muted">
        Generated for <b>{data.area} sqft</b> area and <b>{data.guests} guests</b>.
      </p>

      <table style={{ marginTop: '16px' }}>
        <thead>
          <tr>
            <th>Item Description</th>
            <th>Qty</th>
            <th style={{ textAlign: 'right' }}>Est. Cost</th>
          </tr>
        </thead>
        <tbody>
          {data.items.map((i, idx) => (
            <tr key={idx}>
              <td>{i.item}</td>
              <td>{i.quantity} {i.unit}</td>
              <td style={{ textAlign: 'right', color: '#38bdf8' }}>
                Rs {i.cost.toLocaleString()}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan="2" style={{ textAlign: 'right', fontWeight: 'bold' }}>Total Estimate:</td>
            <td style={{ textAlign: 'right', fontWeight: 'bold', color: '#4ade80' }}>
              Rs {data.estimated_cost.toLocaleString()}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  )
}