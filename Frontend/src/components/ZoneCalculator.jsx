import { useEffect, useState } from 'react'
import { api } from '../api'

export default function ZoneCalculator({ venue }) {
  const [data, setData] = useState(null)

  useEffect(() => {
    if (!venue.length || !venue.width) return
    api.zones(venue.length, venue.width).then(setData).catch(console.error)
  }, [venue])

  if (!data) return <p>Loading zones…</p>

  return (
    <div>
      <h2>2. Zone Calculator</h2>
      <p>
        Total: <b>{data.total_area} sqft</b> · Usable seating:{' '}
        <b>{data.usable_area} sqft ({data.usable_percent}%)</b>
      </p>
      <table>
        <thead>
          <tr>
            <th>Zone</th>
            <th>%</th>
            <th>Area (sqft)</th>
          </tr>
        </thead>
        <tbody>
          {Object.entries(data.zones).map(([k, z]) => (
            <tr key={k}>
              <td>{z.label}</td>
              <td>{z.percent}%</td>
              <td>{z.area}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}