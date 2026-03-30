// src/App.jsx
import { useState, useCallback, useEffect, useRef } from 'react'
import { Key, FolderOpen, Music, AlertCircle, Sun, Moon, Search, X, Shield } from 'lucide-react'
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
import AdminPage       from './components/AdminPage'
import DownloadModal   from './components/Downloadmodal'

export default function App() {
  const player = usePlayer()   // queue lives INSIDE player
  const lic    = useLicense()
  const lib    = useLibrary()

  const [activeId,      setActiveId]      = useState('')
  const [selectedFilm,  setSelectedFilm]  = useState(null)
  const [showFilms,     setShowFilms]     = useState(false)
  const [infoData,      setInfoData]      = useState(null)
  const [showLicense,   setShowLicense]   = useState(false)
  const [showAdmin,     setShowAdmin]     = useState(false)
  const [showDownload,  setShowDownload]  = useState(false)
  const [folderPath,    setFolderPath]    = useState('')
  const [theme,         setTheme]         = useState(() => localStorage.getItem('rds-theme') || 'light')
  const [globalSearch,  setGlobalSearch]  = useState('')
  const [searchResults, setSearchResults] = useState(null)
  const [searchBusy,    setSearchBusy]    = useState(false)
  const searchTimer = useRef(null)
  const searchRef   = useRef(null)

  // ── Theme ──────────────────────────────────────────────────────────────────
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('rds-theme', theme)
  }, [theme])

  // ── Drive map on startup ───────────────────────────────────────────────────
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
      switch (e.key) {
        case ' ':
        case 'k':          e.preventDefault(); player.toggle(); break
        case 'ArrowRight': e.preventDefault(); player.playNext(); break
        case 'ArrowLeft':  e.preventDefault(); player.playPrev(); break
        case 'ArrowUp':    e.preventDefault(); player.setVolume(Math.min(1, player.volume + 0.05)); break
        case 'ArrowDown':  e.preventDefault(); player.setVolume(Math.max(0, player.volume - 0.05)); break
        case 's':          e.preventDefault(); player.stop(); break
        case 'l':          e.preventDefault(); player.toggleLoop(); break
        case 'r':          e.preventDefault(); player.toggleShuffle(); break
        case 'f':
          if (e.ctrlKey) { e.preventDefault(); searchRef.current?.focus() }
          break
        default: break
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [player])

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
    setInfoData({ type:'playlist', label:pl.name })
    lib.loadUserPlaylistSongs(pl.id, pl.name)
  }, [lib])

  const handleDeleteUserPlaylist = useCallback(async (id) => {
    await lib.deleteUserPlaylist(id)
    if (activeId === `upl__${id}`) { setActiveId(''); setInfoData(null) }
  }, [lib, activeId])

  const handleSelectFilm = useCallback((film) => {
    setSelectedFilm(film); setInfoData({ type:'film', ...film })
    lib.loadSongsForFilm(film.name)
  }, [lib])

  const handleSongFocus = useCallback((song) => {
    if (!song) return
    setInfoData({ type:'song', label:song.name, film:song.film_name, actor:song.actor, music:song.music, singer:song.singer, writer:song.writer, year:song.year, size:song.size })
  }, [])

  // ── Play ───────────────────────────────────────────────────────────────────
  const handlePlay = useCallback((song, songList) => {
    if (!lic.isActive) { setShowLicense(true); return }
    player.play(song, songList)
    handleSongFocus(song)
  }, [lic.isActive, player, handleSongFocus])

  // ── Save queue as playlist ─────────────────────────────────────────────────
  const handleSaveQueue = useCallback(async (name) => {
    await lib.saveUserPlaylist(name, player.queue)
  }, [lib, player.queue])

  // Update info panel when song changes (e.g. auto-next)
  useEffect(() => {
    if (player.currentSong) handleSongFocus(player.currentSong)
  }, [player.currentSong])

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
          <button className="theme-btn" onClick={() => setTheme(t => t==='light'?'dark':'light')}
            title={theme==='light'?'Switch to Dark':'Switch to Light'}>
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
        <span className="m-item" style={{ color:'rgba(255,220,100,.9)' }} onClick={() => setShowAdmin(true)}>
          <Shield size={13}/>Admin
        </span>
        <div className="global-search-wrap">
          <Search size={13} className="gs-icon"/>
          <input ref={searchRef} className="gs-inp"
            placeholder="Search songs, films, artists… (Ctrl+F)"
            value={globalSearch} onChange={e => handleSearchInput(e.target.value)}
            onKeyDown={e => e.key==='Escape' && closeSearch()}/>
          {globalSearch && <button className="gs-clear" onClick={closeSearch}><X size={12}/></button>}
          {searchBusy && <span style={{fontSize:11,color:'rgba(255,255,255,.5)',marginLeft:4}}>…</span>}
        </div>
        {folderPath && <span className="m-folder">{folderPath}</span>}
      </div>

      {/* Search Results */}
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
                    <Music size={12} style={{marginRight:6,opacity:.6}}/>{name}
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
                    <button className="gs-add-btn" onClick={() => player.addToQueue(s)}>+</button>
                  </div>
                ))}
              </div>
            )}
            {!searchResults.songs.length && !searchResults.playlists.length && (
              <div style={{padding:'20px',textAlign:'center',color:'var(--t4)',fontSize:14,fontWeight:700}}>
                No results for "{globalSearch}"
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main */}
      <div className="main-layout">
        <div className="col-L">
          <Sidebar
            activeId={activeId} onSelectFilms={handleSelectFilms}
            onValueClick={handleValueClick} onFilterClick={handleFilterClick}
            playlistNames={lib.playlistNames} onSelectPlaylist={handleSelectPlaylist}
            userPlaylists={lib.userPlaylists}
            onSelectUserPlaylist={handleSelectUserPlaylist}
            onDeleteUserPlaylist={handleDeleteUserPlaylist}
            filterCounts={lib.filterCounts}
          />
          <div className="divider"/>
          <FilmInfo info={infoData}/>
        </div>

        <div className="col-C">
          {showFilms && (
            <div className="center-top">
              <FilmBrowser films={lib.films} loading={lib.loading} selectedFilm={selectedFilm} onSelectFilm={handleSelectFilm} onLoadFilms={lib.loadFilms}/>
            </div>
          )}
          <div className={showFilms ? 'center-mid' : 'center-mid-full'}>
            <SongsBrowser songs={lib.songs} contextLabel={lib.songLabel}
              currentSong={player.currentSong} onPlay={handlePlay}
              onAddToPlaylist={player.addToQueue} onSongFocus={handleSongFocus}/>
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
              loading={player.loading} loop={player.loop} shuffle={player.shuffle}
              onToggle={player.toggle} onStop={player.stop}
              onSeek={player.seek} onVolume={player.setVolume}
              onPrev={player.playPrev} onNext={player.playNext}
              onToggleLoop={player.toggleLoop} onToggleShuffle={player.toggleShuffle}
            />
            <div className="folder-bar">
              <span className="fl-lbl">Drive :</span>
              <input className="fl-inp" value={folderPath} readOnly
                placeholder="Click 'Set Drive' → select F:\\ (RDS-ELITE AUDIO)"/>
              <button className="fl-btn" onClick={handleBrowse}>{folderPath?'Change':'Browse'}</button>
            </div>
            <div className="stat-bar">
              <span>Playlists: {lib.playlistNames.length}</span>
              <span>Songs: {lib.songs.length}</span>
              <span>Queue: {player.queue.length}</span>
              <span style={{fontSize:11,color:'var(--t4)',fontWeight:600}}>
                Space=Play · ←→=Skip · ↑↓=Vol · L=Loop · R=Shuffle · Ctrl+F=Search
              </span>
            </div>
          </div>
        </div>

        <div className="col-R">
          <div className="sec-hdr"><Music size={13}/>Queue ({player.queue.length})</div>
          <Playlist
            playlist={player.queue} currentSong={player.currentSong}
            currentIdx={player.queueIdx}
            onPlay={handlePlay} onRemove={player.removeFromQueue}
            onClear={player.clearQueue} onSave={handleSaveQueue}
            shuffle={player.shuffle} loop={player.loop}
            playMode={player.playMode}
            onDownload={() => setShowDownload(true)}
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
      {showAdmin && <AdminPage onClose={() => setShowAdmin(false)}/>}
      {showDownload && (
        <DownloadModal
          songs={player.queue}
          contextLabel={lib.songLabel}
          onClose={() => setShowDownload(false)}
        />
      )}
    </div>
  )
}