// src/App.jsx
import { useState, useCallback, useEffect, useRef } from 'react'
import { Key, FolderOpen, Music, AlertCircle, Sun, Moon, Search, X,
         Repeat, Shuffle } from 'lucide-react'
import { usePlayer }   from './hooks/usePlayer'
import { useLicense }  from './hooks/useLicense'
import { useLibrary }  from './hooks/useLibrary'
import Sidebar         from './components/Sidebar'
import FilmInfo        from './components/FilmInfo'
import FilmBrowser     from './components/FilmBrowser'
import SongsBrowser    from './components/SongsBrowser'
import PlayerBar       from './components/PlayerBar'
import Playlist        from './components/Playlist'
import LicenseModal    from './components/LicenseModal'

export default function App() {
  const player = usePlayer()
  const lic    = useLicense()
  const lib    = useLibrary()

  const [activeId,      setActiveId]      = useState('')
  const [selectedFilm,  setSelectedFilm]  = useState(null)
  const [showFilms,     setShowFilms]     = useState(false)
  const [infoData,      setInfoData]      = useState(null)
  const [queue,         setQueue]         = useState([])
  const [queueIdx,      setQueueIdx]      = useState(-1)
  const [shuffle,       setShuffle]       = useState(false)
  const [showLicense,   setShowLicense]   = useState(false)
  const [folderPath,    setFolderPath]    = useState('')
  const [theme,         setTheme]         = useState(() => localStorage.getItem('rds-theme') || 'light')
  const [globalSearch,  setGlobalSearch]  = useState('')
  const [searchResults, setSearchResults] = useState(null)
  const [searchBusy,    setSearchBusy]    = useState(false)
  const searchTimer  = useRef(null)
  const searchRef    = useRef(null)

  // ── Always-current refs for the onEnded callback ─────────────────────────
  const queueRef    = useRef([])
  const queueIdxRef = useRef(-1)
  const shuffleRef  = useRef(false)

  // Keep refs in sync with state every render
  queueRef.current    = queue
  queueIdxRef.current = queueIdx
  shuffleRef.current  = shuffle

  // ── Register auto-next handler — updates every time queue/shuffle changes ─
  // This is the ONLY correct way: re-register whenever deps change so the
  // handler always captures fresh values without stale closure bugs.
  useEffect(() => {
    player.registerOnEnded(() => {
      const q   = queueRef.current
      const idx = queueIdxRef.current
      if (!q.length) return

      let next
      if (shuffleRef.current) {
        // Pick random, avoid same song
        do { next = Math.floor(Math.random() * q.length) } while (next === idx && q.length > 1)
      } else {
        next = idx + 1
        if (next >= q.length) next = 0   // wrap around
      }

      const song = q[next]
      if (!song) return
      setQueueIdx(next)
      player.play(song)
    })
  })   // ← NO dependency array → re-runs every render → always fresh, never stale

  // ── Theme ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('rds-theme', theme)
  }, [theme])

  // ── Load drive map on startup ──────────────────────────────────────────────
  useEffect(() => {
    if (window.electronAPI) {
      window.electronAPI.getDriveMap().then(map => {
        if (map?.to && map.to !== 'Y:')
          setFolderPath(`${map.to}\\  ✓  Y: → ${map.to}`)
      })
    }
  }, [])

  // ── Keyboard shortcuts ─────────────────────────────────────────────────────
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return
      switch(e.key) {
        case ' ':
        case 'k':          e.preventDefault(); player.toggle(); break
        case 'ArrowRight': e.preventDefault(); handleNext(); break
        case 'ArrowLeft':  e.preventDefault(); handlePrev(); break
        case 'ArrowUp':    e.preventDefault(); player.setVolume(Math.min(1, player.volume + 0.1)); break
        case 'ArrowDown':  e.preventDefault(); player.setVolume(Math.max(0, player.volume - 0.1)); break
        case 's':          e.preventDefault(); player.stop(); break
        case 'l':          e.preventDefault(); player.toggleLoop(); break
        case 'r':          e.preventDefault(); setShuffle(s => !s); break
        case 'f':
          if (e.ctrlKey) { e.preventDefault(); searchRef.current?.focus() }
          break
        default: break
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [player])

  const toggleTheme = () => setTheme(t => t === 'light' ? 'dark' : 'light')

  // ── Global search ──────────────────────────────────────────────────────────
  const handleSearchInput = (val) => {
    setGlobalSearch(val)
    clearTimeout(searchTimer.current)
    if (!val.trim() || val.length < 2) { setSearchResults(null); return }
    setSearchBusy(true)
    searchTimer.current = setTimeout(async () => {
      if (!window.electronAPI) { setSearchBusy(false); return }
      const r = await window.electronAPI.globalSearch(val.trim())
      setSearchResults(r); setSearchBusy(false)
    }, 300)
  }
  const closeSearch = () => { setGlobalSearch(''); setSearchResults(null) }

  // ── Sidebar handlers ───────────────────────────────────────────────────────
  const handleSelectFilms = useCallback(() => {
    setActiveId('allfilms'); setShowFilms(true); setSelectedFilm(null); setInfoData(null)
    lib.loadFilms({})
  }, [lib])

  const handleFilterClick = useCallback((f) => {
    setActiveId(`filter__${f}`); setShowFilms(false); setSelectedFilm(null)
    setInfoData({ type:'category', label:f }); lib.loadSongsBy('filter', f, f)
  }, [lib])

  const handleValueClick = useCallback((category, value) => {
    setActiveId(`${category}__${value}`); setShowFilms(false); setSelectedFilm(null)
    setInfoData({ type:category, label:value })
    lib.loadSongsBy(category, value, `${value} — ${category}`)
  }, [lib])

  const handleSelectPlaylist = useCallback((name) => {
    setActiveId(`pl__${name}`); setShowFilms(false); setSelectedFilm(null)
    setInfoData({ type:'playlist', label:name }); lib.loadPlaylistSongs(name)
  }, [lib])

  const handleSelectUserPlaylist = useCallback((pl) => {
    setActiveId(`upl__${pl.id}`); setShowFilms(false); setSelectedFilm(null)
    setInfoData({ type:'playlist', label:pl.name }); lib.loadUserPlaylistSongs(pl.id, pl.name)
  }, [lib])

  const handleDeleteUserPlaylist = useCallback(async (id) => {
    await lib.deleteUserPlaylist(id)
    if (activeId === `upl__${id}`) { setActiveId(''); setInfoData(null) }
  }, [lib, activeId])

  const handleSelectFilm = useCallback((film) => {
    setSelectedFilm(film); setInfoData({ type:'film', ...film }); lib.loadSongsForFilm(film.name)
  }, [lib])

  const handleSongFocus = useCallback((song) => {
    if (!song) return
    setInfoData({ type:'song', label:song.name, film:song.film_name, actor:song.actor, music:song.music, singer:song.singer, writer:song.writer, year:song.year, size:song.size })
  }, [])

  // ── Play a song ────────────────────────────────────────────────────────────
  const handlePlay = useCallback((song) => {
    if (!lic.isActive) { setShowLicense(true); return }
    player.play(song)
    handleSongFocus(song)
    // Update queue index if this song is already in queue
    const idx = queueRef.current.findIndex(s => s.id === song.id)
    if (idx !== -1) setQueueIdx(idx)
  }, [lic.isActive, player, handleSongFocus])

  // ── Queue management ───────────────────────────────────────────────────────
  const handleAddToQueue = useCallback((song) => {
    setQueue(q => q.find(s => s.id === song.id) ? q : [...q, {...song}])
  }, [])

  const handleRemoveFromQueue = useCallback((_, idx) => {
    setQueue(q => q.filter((_, i) => i !== idx))
    setQueueIdx(qi => qi >= idx && qi > 0 ? qi - 1 : qi)
  }, [])

  const handleClearQueue = useCallback(() => {
    setQueue([]); setQueueIdx(-1); player.stop()
  }, [player])

  const handleSaveQueue = useCallback(async (name) => {
    await lib.saveUserPlaylist(name, queueRef.current)
  }, [lib])

  // ── Prev / Next ────────────────────────────────────────────────────────────
  const handleNext = useCallback(() => {
    const q = queueRef.current
    if (!q.length) return
    let i = shuffleRef.current
      ? Math.floor(Math.random() * q.length)
      : (queueIdxRef.current + 1) % q.length
    setQueueIdx(i); handlePlay(q[i])
  }, [handlePlay])

  const handlePrev = useCallback(() => {
    const q = queueRef.current
    if (!q.length) return
    let i = queueIdxRef.current - 1
    if (i < 0) i = q.length - 1
    setQueueIdx(i); handlePlay(q[i])
  }, [handlePlay])

  // Update info panel when playing song changes
  useEffect(() => { if (player.currentSong) handleSongFocus(player.currentSong) }, [player.currentSong])

  const handleBrowse = useCallback(async () => {
    if (!window.electronAPI) return
    await window.electronAPI.browseFolder()
    const map = await window.electronAPI.getDriveMap()
    if (map) setFolderPath(map.to === map.from ? `${map.to}\\` : `${map.to}\\  ✓  Y: → ${map.to}`)
  }, [])

  const licLabel = lic.loading ? 'Checking…'
    : lic.isActive ? `${lic.license?.plan} — ${lic.daysLeft}d left`
    : 'No License'

  return (
    <div className="app-shell">

      {/* Title Bar */}
      <div className="title-bar">
        <span className="tb-logo"><Music size={14}/></span>
        <span className="tb-text">RDS Elite v1.0</span>
        <div className="tb-ctrls">
          <button className="theme-btn" onClick={toggleTheme} title={theme==='light'?'Dark mode':'Light mode'}>
            {theme === 'light' ? <Moon size={12}/> : <Sun size={12}/>}
          </button>
          <button className="wc" onClick={() => window.electronAPI?.minimize()}>─</button>
          <button className="wc" onClick={() => window.electronAPI?.maximize()}>□</button>
          <button className="wc close" onClick={() => window.electronAPI?.close()}>✕</button>
        </div>
      </div>

      {/* Menu Bar */}
      <div className="menu-bar">
        <span className="m-item lic" onClick={() => setShowLicense(true)}>
          <Key size={13}/>{licLabel}
        </span>
        <span className="m-item" onClick={handleBrowse}>
          <FolderOpen size={13}/>Set Drive
        </span>

        {/* Global Search */}
        <div className="global-search-wrap">
          <Search size={13} className="gs-icon"/>
          <input
            ref={searchRef}
            className="gs-inp"
            placeholder="Search songs, films, artists… (Ctrl+F)"
            value={globalSearch}
            onChange={e => handleSearchInput(e.target.value)}
            onKeyDown={e => e.key === 'Escape' && closeSearch()}
          />
          {globalSearch && <button className="gs-clear" onClick={closeSearch}><X size={12}/></button>}
          {searchBusy && <span style={{fontSize:11,color:'rgba(255,255,255,.5)',marginLeft:4}}>…</span>}
        </div>

        {folderPath && <span className="m-folder">{folderPath}</span>}
      </div>

      {/* Search Results Dropdown */}
      {searchResults && (
        <div className="gs-results">
          <div className="gs-results-inner">
            <div className="gs-results-hdr">
              {searchResults.songs.length} songs · {searchResults.playlists.length} playlists
              <button className="gs-close-btn" onClick={closeSearch}><X size={14}/></button>
            </div>
            {searchResults.playlists.length > 0 && (
              <div className="gs-section">
                <div className="gs-sec-label">PLAYLISTS</div>
                {searchResults.playlists.map(name => (
                  <div key={name} className="gs-pl-item" onClick={() => { handleSelectPlaylist(name); closeSearch() }}>
                    <Music size={12} style={{marginRight:6,flexShrink:0,opacity:.6}}/>{name}
                  </div>
                ))}
              </div>
            )}
            {searchResults.songs.length > 0 && (
              <div className="gs-section">
                <div className="gs-sec-label">SONGS</div>
                {searchResults.songs.map((s,i) => (
                  <div key={`${s.id}-${i}`} className="gs-song-item">
                    <div className="gs-song-info" onClick={() => { handlePlay(s); closeSearch() }}>
                      <span className="gs-song-name">{s.name}</span>
                      <span className="gs-song-sub">{s.film_name}{s.year?` (${s.year})`:''}{s.actor?` · ${s.actor}`:''}</span>
                    </div>
                    <button className="gs-add-btn" title="Add to queue" onClick={() => handleAddToQueue(s)}>+</button>
                  </div>
                ))}
              </div>
            )}
            {searchResults.songs.length === 0 && searchResults.playlists.length === 0 && (
              <div style={{padding:'20px',textAlign:'center',color:'var(--t4)',fontSize:14,fontWeight:700}}>
                No results for "{globalSearch}"
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main layout */}
      <div className="main-layout">

        {/* Left */}
        <div className="col-L">
          <Sidebar
            activeId={activeId}
            onSelectFilms={handleSelectFilms}
            onValueClick={handleValueClick}
            onFilterClick={handleFilterClick}
            playlistNames={lib.playlistNames}
            onSelectPlaylist={handleSelectPlaylist}
            userPlaylists={lib.userPlaylists}
            onSelectUserPlaylist={handleSelectUserPlaylist}
            onDeleteUserPlaylist={handleDeleteUserPlaylist}
            filterCounts={lib.filterCounts}
          />
          <div className="divider"/>
          <FilmInfo info={infoData}/>
        </div>

        {/* Centre */}
        <div className="col-C">
          {showFilms && (
            <div className="center-top">
              <FilmBrowser films={lib.films} loading={lib.loading} selectedFilm={selectedFilm} onSelectFilm={handleSelectFilm} onLoadFilms={lib.loadFilms}/>
            </div>
          )}
          <div className={showFilms ? 'center-mid' : 'center-mid-full'}>
            <SongsBrowser songs={lib.songs} contextLabel={lib.songLabel} currentSong={player.currentSong} onPlay={handlePlay} onAddToPlaylist={handleAddToQueue} onSongFocus={handleSongFocus}/>
          </div>
          <div className="center-bottom">
            {player.error && (
              <div className="error-bar">
                <AlertCircle size={14}/>{player.error}
                <span className="error-close" onClick={player.stop}>✕</span>
              </div>
            )}
            <PlayerBar
              currentSong={player.currentSong} isPlaying={player.isPlaying}
              progress={player.progress} currentTime={player.currentTime}
              duration={player.duration} volume={player.volume}
              loading={player.loading} loop={player.loop} shuffle={shuffle}
              onToggle={player.toggle} onStop={player.stop}
              onSeek={player.seek} onVolume={player.setVolume}
              onPrev={handlePrev} onNext={handleNext}
              onToggleLoop={player.toggleLoop}
              onToggleShuffle={() => setShuffle(s => !s)}
            />
            <div className="folder-bar">
              <span className="fl-lbl">Drive :</span>
              <input className="fl-inp" value={folderPath} readOnly placeholder="Click 'Set Drive' → select F:\\ (RDS-ELITE AUDIO)"/>
              <button className="fl-btn" onClick={handleBrowse}>{folderPath ? 'Change' : 'Browse'}</button>
            </div>
            <div className="stat-bar">
              <span>Playlists: {lib.playlistNames.length}</span>
              <span>Songs: {lib.songs.length}</span>
              <span>Queue: {queue.length}</span>
              <span style={{fontSize:11,color:'var(--t4)',fontWeight:600}}>
                Space=Play · ←→=Skip · ↑↓=Vol · L=Loop · R=Shuffle · Ctrl+F=Search
              </span>
            </div>
          </div>
        </div>

        {/* Right */}
        <div className="col-R">
          <div className="sec-hdr"><Music size={13}/>Queue ({queue.length})</div>
          <Playlist
            playlist={queue} currentSong={player.currentSong} currentIdx={queueIdx}
            onPlay={handlePlay} onRemove={handleRemoveFromQueue}
            onClear={handleClearQueue} onSave={handleSaveQueue}
            shuffle={shuffle} loop={player.loop}
          />
        </div>
      </div>

      {/* Footer */}
      <div className="footer-bar">
        <span>© Radnus Mobiles (P) Ltd.</span>
        <div className="f-links">
          <a href="#" onClick={e=>e.preventDefault()}>www.univercellmobile.co.in</a>
          <a href="#" onClick={e=>e.preventDefault()}>www.radnus.in</a>
          <a href="#" onClick={e=>e.preventDefault()}>9500461351 / 9940973030</a>
        </div>
      </div>

      {showLicense && (
        <LicenseModal license={lic.license} isActive={lic.isActive}
          onActivate={lic.activate} onDeactivate={lic.deactivate}
          onClose={() => setShowLicense(false)}/>
      )}
    </div>
  )
}