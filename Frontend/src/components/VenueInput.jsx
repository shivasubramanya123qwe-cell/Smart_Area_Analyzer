import { useState } from 'react'
import { api } from '../api'

export default function VenueInput({
  venue, setVenue, theme, setTheme, seating, setSeating, budget, setBudget,
  guests, setGuests,
}) {
  // ─── Compatibility result ─────────────────────────────────
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)

  // ─── OpenCV upload state (Option E) ───────────────────────
  const [uploading, setUploading] = useState(false)
  const [preview, setPreview] = useState(null)
  const [detected, setDetected] = useState(null)

  // ─── Compatibility check ──────────────────────────────────
  async function checkCompat() {
    setError(null)
    try {
      setResult(await api.classify(venue.length, venue.width))
    } catch (e) {
      setError(e.message)
    }
  }

  // ─── OpenCV floor plan upload (Option E) ──────────────────
  async function handleUpload(e) {
    const file = e.target.files[0]
    if (!file) return
    setUploading(true)
    setError(null)

    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 5000)

    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('scale', '10')

      const res = await fetch('http://localhost:5000/api/upload-plan', {
        method: 'POST',
        body: formData,
        signal: controller.signal,
      })
      clearTimeout(timeoutId)

      if (!res.ok) {
        const text = await res.text()
        throw new Error(`Server error (${res.status}): ${text.slice(0, 100)}`)
      }

      const data = await res.json()
      if (data.error) throw new Error(data.error)

      setDetected(data)
      setPreview(data.preview)
      setVenue({
        length: data.detected_length,
        width: data.detected_width,
      })
    } catch (err) {
      let msg = 'Unknown error'
      if (err.name === 'AbortError') {
        msg = '❌ Backend not responding (timeout after 5s). Is Flask running?'
      } else if (
        err.name === 'TypeError' ||
        err.message.includes('Failed to fetch') ||
        err.message.includes('NetworkError') ||
        err.message.includes('Load failed')
      ) {
        msg = '❌ Backend offline. Start Flask with: python app.py'
      } else {
        msg = err.message
      }
      setError(msg)
      setDetected(null)
      setPreview(null)
    } finally {
      clearTimeout(timeoutId)
      setUploading(false)
    }
  }

  return (
    <div>
      <h2>1. Venue Dimensions</h2>

      {/* ─── MAIN INPUT ROW ──────────────────────────────── */}
      <div className="row">
        <label>
          Length (ft)
          <input
            type="number"
            min="1"
            value={venue.length}
            onChange={e => setVenue({ ...venue, length: +e.target.value })}
          />
        </label>

        <label>
          Width (ft)
          <input
            type="number"
            min="1"
            value={venue.width}
            onChange={e => setVenue({ ...venue, width: +e.target.value })}
          />
        </label>

        <label>
          Theme
          <select value={theme} onChange={e => setTheme(e.target.value)}>
            <option>Birthday</option>
            <option>Wedding</option>
            <option>Housewarming</option>
          </select>
        </label>

        <label>
          Seating
          <select value={seating} onChange={e => setSeating(e.target.value)}>
            <option>Theatre</option>
            <option>Dining</option>
            <option>Round Table</option>
            <option>U-Shape</option>
          </select>
        </label>

        <label>
          Budget (Rs)
          <input
            type="number"
            min="0"
            value={budget}
            onChange={e => setBudget(+e.target.value)}
          />
        </label>

        <label>
  Guests
  <input
    type="number"
    min="0"
    value={guests}
    onChange={e => setGuests(+e.target.value)}
    placeholder="e.g., 150"
  />
</label>

        <button className="btn" onClick={checkCompat}>
          Check Compatibility
        </button>

        {/* ─── OPENCV UPLOAD (Option E) ──────────────────── */}
        <label>
          Upload Floor Plan
          <input
            type="file"
            accept="image/*"
            onChange={handleUpload}
            disabled={uploading}
          />
        </label>
      </div>

      {/* ─── OPENCV LOADING (Option E) ───────────────────── */}
      {uploading && <p className="muted">🔄 Analyzing floor plan…</p>}

      {/* ─── OPENCV DETECTED RESULT (Option E) ───────────── */}
      {detected && (
        <div className="compat" style={{ marginTop: 16 }}>
          <h3>🔍 Floor Plan Detected</h3>
          <p>
            <b>{detected.detected_width}</b> ft ×{' '}
            <b>{detected.detected_length}</b> ft{' '}
            <span className="muted">
              ({detected.contours_detected} contours, scale{' '}
              {detected.scale_px_per_ft} px/ft)
            </span>
          </p>

          {/* ─── ADD THIS OPEN SPACE CALCULATION ─── */}
          <p style={{ color: '#4ade80', fontWeight: 'bold', marginTop: '10px' }}>
            🟢 Total Open Space Available: {detected.detected_width * detected.detected_length} sqft
          </p>


          {preview && (
            <img
              src={preview}
              alt="Detected boundaries"
              style={{
                maxWidth: '100%',
                borderRadius: 8,
                border: '1px solid #334155',
              }}
            />
          )}
          <p className="muted">
            You can fine-tune the scale if the estimate looks off — change
            "scale" in the request from 10 px/ft to 20 px/ft.
          </p>
        </div>
      )}

      {/* ─── TOTAL AREA ──────────────────────────────────── */}
      <p className="area-tag">
        Total Area: <b>{venue.length * venue.width} sqft</b>
      </p>

      {/* ─── ERRORS ──────────────────────────────────────── */}
      {error && <p className="err">⚠️ {error}</p>}

      {/* ─── COMPATIBILITY TABLE ─────────────────────────── */}
      {result && (
        <div className="compat" style={{ marginTop: 16 }}>
          <h3>Event Compatibility</h3>
          <table>
            <thead>
              <tr>
                <th>Event</th>
                <th>Category</th>
                <th>Min Area</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {result.events.map(ev => (
                <tr key={ev.name}>
                  <td>{ev.name}</td>
                  <td>{ev.category}</td>
                  <td>{ev.min_area} sqft</td>
                  <td className={ev.compatible ? 'ok' : 'bad'}>
                    {ev.compatible
                      ? '✅ Compatible'
                      : `❌ Short by ${ev.shortfall.toFixed(0)} sqft`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}