import ThreeLayout from './ThreeLayout'
import { useEffect, useRef, useState } from 'react'
import { api } from '../api'

export default function LayoutCanvas({ venue, seating, setVenue, guests, theme }) {
  const wrapRef = useRef(null)
  const [allAssets, setAllAssets] = useState([])
  const [selected, setSelected] = useState(['Stage Deck', 'Food Counter'])
  const [layout, setLayout] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  
  // Decoration Styles State
  const [decorationStyles, setDecorationStyles] = useState([])
  const [activeStyle, setActiveStyle] = useState(null)
  const [offset, setOffset] = useState(0)
  const [hasMore, setHasMore] = useState(true)
  const [loadingStyles, setLoadingStyles] = useState(false)
  const [stylesError, setStylesError] = useState(null)

  useEffect(() => {
    let cancelled = false
    api.assets()
      .then(assets => {
        if (!cancelled) setAllAssets(assets)
      })
      .catch(error => {
        if (!cancelled) setError(`Unable to load assets: ${error.message}`)
      })

    return () => {
      cancelled = true
    }
  }, [])

  // Re-generate layout when venue, guests, or seating changes
  useEffect(() => {
    if (!venue.length || !venue.width) return
    generateLayout()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [venue.length, venue.width, guests, selected, seating])

  // Re-generate styles when venue, guests, or theme changes
  useEffect(() => {
    if (!venue.length || !venue.width) return
    resetAndGenerateStyles()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [venue.length, venue.width, guests, theme])

    async function generateLayout(L = venue.length, W = venue.width, G = guests, S = seating, A = selected) {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('http://localhost:5000/api/auto-layout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          length: L, width: W, guests: G, seating: S, assets: A,
        }),
      })
      if (!res.ok) throw new Error(`Server error ${res.status}`)
      setLayout(await res.json())
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  // ─── DECORATION STYLE GENERATOR (Pagination) ───
  async function resetAndGenerateStyles() {
    setDecorationStyles([])
    setOffset(0)
    setHasMore(true)
    await fetchStyles(0, true)
  }

  async function fetchStyles(currentOffset, reset = false) {
    setLoadingStyles(true)
    setStylesError(null)
    try {
      const res = await fetch('http://localhost:5000/api/decoration-styles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          length: venue.length, width: venue.width,
          theme, guests, offset: currentOffset, limit: 5
        }),
      })
      if (!res.ok) throw new Error(`Server error ${res.status}`)
      const data = await res.json()
      
      if (reset) {
        setDecorationStyles(data.styles)
      } else {
        setDecorationStyles(prev => [...prev, ...data.styles])
      }
      setOffset(data.next_offset)
      setHasMore(data.has_more)
    } catch (e) {
      setStylesError(e.message)
    } finally {
      setLoadingStyles(false)
    }
  }

  function toggleAsset(name) {
    const newSelected = selected.includes(name) 
      ? selected.filter(n => n !== name) 
      : [...selected, name]
    setSelected(newSelected)
    
    // Instantly fetch the new layout
    generateLayout(venue.length, venue.width, guests, seating, newSelected)
  }

  const grid = layout?.seating_grid

  return (
    <div ref={wrapRef}>
      <h2>6. Auto-Generated Floor Plan</h2>
      <p className="muted">
        Floor plan recalculates based on <b>guest count</b> and chosen assets.
      </p>

      {/* Asset Selector */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
        {allAssets.map(a => {
          const isOn = selected.includes(a.name)
          return (
            <button
              key={a.id}
              onClick={() => toggleAsset(a.name)}
              style={{
                background: isOn ? '#0ea5e9' : '#1e293b',
                color: isOn ? '#0b1424' : '#e2e8f0',
                border: `1px solid ${isOn ? '#38bdf8' : '#334155'}`,
                fontWeight: isOn ? 700 : 400,
                padding: '8px 14px', borderRadius: 8, cursor: 'pointer', fontSize: '0.85rem',
              }}
            >
              {isOn ? '✓ ' : '+ '}{a.name}
            </button>
          )
        })}
      </div>

      {/* Capacity Status */}
      {grid && (
        <div style={{
          padding: 10, borderRadius: 8, marginBottom: 12,
          background: grid.fits ? '#064e3b' : '#7f1d1d',
          border: `1px solid ${grid.fits ? '#4ade80' : '#f87171'}`,
          fontSize: '0.85rem'
        }}>
          {grid.fits ? (
            <>✅ <b>{guests}</b> guests fit! Placed <b>{grid.chairs_total}</b> chairs · Capacity: <b>{grid.capacity}</b></>
          ) : (
            <>⚠️ <b>Overflow!</b> Only <b>{grid.capacity}</b> of {guests} guests fit.</>
          )}
        </div>
      )}

      {loading && <p className="muted">🔄 Generating layout…</p>}
      {error && <p className="err">⚠️ {error}</p>}

      {/* ─── 3D FLOOR PLAN ─────────────────────────────────── */}
      <div style={{ marginTop: 16 }}>
        <ThreeLayout layout={layout} venue={venue} seating={seating} />
      </div>

      {/* Decoration Styles Gallery */}
      <div style={{ marginTop: 32 }}>
        <h3 style={{ color: '#38bdf8', marginBottom: 8 }}>🎨 Decoration Styles ({theme})</h3>
        <p className="muted" style={{ marginTop: 0 }}>Click a style to enlarge. These are generated to match your exact dimensions.</p>
        {stylesError && <p className="err">⚠️ {stylesError}</p>}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16, marginTop: 12 }}>
          {decorationStyles.map(s => (
            <div key={s.id} onClick={() => setActiveStyle(s)} style={{
              background: '#111c33', border: '1px solid #334155', borderRadius: 10, padding: 10, cursor: 'pointer'
            }}>
              {/* Real world inspiration photo */}
              <img 
                src={s.image} 
                alt={s.name} 
                style={{ width: '100%', height: '220px', objectFit: 'cover', borderRadius: '8px' }} 
              />
              
              {/* Custom generated layout for their uploaded floor plan */}
              <div style={{ marginTop: 10, background: '#0b1424', borderRadius: 8, padding: 6, border: '1px solid #1e293b' }}>
                <p style={{ margin: '0 0 4px', fontSize: '0.75rem', color: '#94a3b8' }}>Generated Layout Preview:</p>
                <img 
                  src={s.blueprint} 
                  alt="Layout Blueprint" 
                  style={{ width: '100%', height: 'auto', borderRadius: 4 }} 
                />
              </div>

              <h4 style={{ margin: '10px 0 4px', color: '#e2e8f0', fontSize: '0.95rem' }}>{s.name}</h4>
              <p style={{ margin: 0, fontSize: '0.78rem', color: '#94a3b8' }}>{s.description}</p>
            </div>
          ))}
        </div>

        {/* Load More Button */}
        {hasMore && (
          <div style={{ textAlign: 'center', marginTop: 20 }}>
            <button className="btn" onClick={() => fetchStyles(offset)} disabled={loadingStyles}>
              {loadingStyles ? 'Loading…' : '⬇ Load 5 More Ideas'}
            </button>
          </div>
        )}
      </div>

      {/* Modal */}
      {activeStyle && (
        <div onClick={() => setActiveStyle(null)} style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.85)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, zIndex: 1000, cursor: 'zoom-out'
        }}>
          <div style={{ maxWidth: '90vw', maxHeight: '90vh' }}>
            <img src={activeStyle.image} alt={activeStyle.name} style={{ maxWidth: '100%', maxHeight: '80vh', borderRadius: 10, border: '2px solid #38bdf8' }} />
            <p style={{ color: 'white', textAlign: 'center', marginTop: 12, fontSize: '1.1rem' }}><b>{activeStyle.name}</b> — {activeStyle.description}</p>
          </div>
        </div>
      )}
    </div>
  )
}