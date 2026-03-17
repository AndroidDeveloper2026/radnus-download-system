// src/components/FilmBrowser.jsx
import { useState } from 'react'
import { Film, X, Search } from 'lucide-react'

export default function FilmBrowser({ films, loading, selectedFilm, onSelectFilm, onLoadFilms }) {
  const [search, setSearch] = useState('')
  const [mode,   setMode]   = useState('first')  // 'first' | 'all'

  const handleSearch = (v) => {
    setSearch(v)
    onLoadFilms(mode === 'first' ? { search: v } : { search: v })
  }

  const handleMode = (m) => {
    setMode(m)
    onLoadFilms(m === 'first' ? { search } : { search })
  }

  const clear = () => { setSearch(''); onLoadFilms({}) }

  return (
    <div className="fb-panel">
      {/* Header */}
      <div className="sec-hdr">
        <Film size={13}/>
        <span>Films</span>
        <span style={{ marginLeft:'auto', fontSize:11, opacity:0.7, fontWeight:500 }}>
          {films.length} shown
        </span>
      </div>

      {/* Film list */}
      <div className="fb-list">
        {loading ? (
          <div className="no-msg">Loading films…</div>
        ) : films.length === 0 ? (
          <div className="no-msg">No films found. Try searching or select a playlist from the sidebar.</div>
        ) : (
          films.map((f, i) => (
            <div
              key={f.name + i}
              className={`fb-item${selectedFilm?.name === f.name ? ' sel' : ''}`}
              onClick={() => onSelectFilm(f)}
              title={`${f.name}${f.year ? ' (' + f.year + ')' : ''}${f.actor ? ' · ' + f.actor : ''}`}
            >
              {f.name}
              {f.year && <span style={{ marginLeft:6, fontSize:11, opacity:0.5, fontWeight:500 }}>({f.year})</span>}
            </div>
          ))
        )}
      </div>

      {/* Search bar */}
      <div className="fb-bot">
        <div className="radio-row">
          <label>
            <input type="radio" name="fbmode" checked={mode==='first'} onChange={() => handleMode('first')}/>
            First Letter
          </label>
          <label>
            <input type="radio" name="fbmode" checked={mode==='all'} onChange={() => handleMode('all')}/>
            All
          </label>
        </div>
        <div className="srch-row">
          <input
            className="srch-inp"
            placeholder="Search film name…"
            value={search}
            onChange={e => handleSearch(e.target.value)}
          />
          {search && (
            <button className="x-btn" onClick={clear} title="Clear">
              <X size={12}/>
            </button>
          )}
        </div>
      </div>
      <div className="fb-count">
        {selectedFilm
          ? `Selected: ${selectedFilm.name}${selectedFilm.year ? ' ('+selectedFilm.year+')' : ''}`
          : `Total: ${films.length} films`
        }
      </div>
    </div>
  )
}