// src/hooks/useLibrary.js
import { useState, useEffect, useCallback } from 'react'

const el = () => !!window.electronAPI

export function useLibrary() {
  // Sidebar
  const [playlistNames,  setPlaylistNames]  = useState([])
  const [userPlaylists,  setUserPlaylists]  = useState([])
  const [filterGroups,   setFilterGroups]   = useState({})
  const [filterCounts,   setFilterCounts]   = useState({})

  // Film browser
  const [films,   setFilms]   = useState([])
  const [loading, setLoading] = useState(false)

  // Songs panel
  const [songs,      setSongs]      = useState([])
  const [songLabel,  setSongLabel]  = useState('')  // header label

  // ── Boot ─────────────────────────────────────────────────────────────────
  const refreshSidebar = useCallback(async () => {
    if (!el()) {
      setPlaylistNames(['Tamil Top Hits','A.R.Rahman Hits','Vijay Hits'])
      return
    }
    try {
      const data = await window.electronAPI.getSidebarData()
      setPlaylistNames(data.playlistNames || [])
      setUserPlaylists(data.userPlaylists || [])
      setFilterGroups(data.filterGroups  || {})
      setFilterCounts(data.filterCounts  || {})
    } catch(e) { console.error('getSidebarData:', e) }
  }, [])

  useEffect(() => { refreshSidebar() }, [])

  // ── Playlist songs ────────────────────────────────────────────────────────
  const loadPlaylistSongs = useCallback(async (name) => {
    setSongs([]); setSongLabel(name); setFilms([])
    if (!el()) return
    try { setSongs(await window.electronAPI.getPlaylistSongs(name) || []) }
    catch(e) { console.error('getPlaylistSongs:', e) }
  }, [])

  // ── User playlist songs ───────────────────────────────────────────────────
  const loadUserPlaylistSongs = useCallback(async (id, name) => {
    setSongs([]); setSongLabel(name); setFilms([])
    if (!el()) return
    try { setSongs(await window.electronAPI.getUserPlaylistSongs(id) || []) }
    catch(e) { console.error('getUserPlaylistSongs:', e) }
  }, [])

  // ── Films ─────────────────────────────────────────────────────────────────
  const loadFilms = useCallback(async (filters={}) => {
    setFilms([]); setLoading(true); setSongs([]); setSongLabel('')
    if (!el()) { setFilms([{name:'Demo Film',year:'2020',actor:'',music:'',singer:''}]); setLoading(false); return }
    try { setFilms(await window.electronAPI.getFilms(filters) || []) }
    catch(e) { console.error('getFilms:', e) }
    setLoading(false)
  }, [])

  // ── Songs for a film ──────────────────────────────────────────────────────
  const loadSongsForFilm = useCallback(async (filmName) => {
    setSongs([]); setSongLabel(filmName)
    if (!el()) return
    try { setSongs(await window.electronAPI.getSongsForFilm(filmName) || []) }
    catch(e) { console.error('getSongsForFilm:', e) }
  }, [])

  // ── Songs by field (actor/singer/music/year/writer/filter) ────────────────
  const loadSongsBy = useCallback(async (field, value, label) => {
    setSongs([]); setSongLabel(label || `${value}`); setFilms([])
    if (!el()) return
    try { setSongs(await window.electronAPI.getSongsBy({ field, value }) || []) }
    catch(e) { console.error('getSongsBy:', e) }
  }, [])

  // ── Category values (lazy, called from Sidebar directly) ─────────────────
  const getCategoryValues = useCallback(async (category) => {
    if (!el()) return []
    try { return await window.electronAPI.getCategoryValues(category) || [] }
    catch(e) { console.error('getCategoryValues:', e); return [] }
  }, [])

  // ── User playlist management ──────────────────────────────────────────────
  const saveUserPlaylist = useCallback(async (name, songs) => {
    if (!el()) { setUserPlaylists(p=>[...p,{id:Date.now(),name}]); return }
    try { await window.electronAPI.createUserPlaylist({name, songs}); await refreshSidebar() }
    catch(e) { console.error('createUserPlaylist:', e) }
  }, [refreshSidebar])

  const deleteUserPlaylist = useCallback(async (id) => {
    if (!el()) { setUserPlaylists(p=>p.filter(x=>x.id!==id)); return }
    try { await window.electronAPI.deleteUserPlaylist(id); await refreshSidebar() }
    catch(e) { console.error('deleteUserPlaylist:', e) }
  }, [refreshSidebar])

  return {
    playlistNames, userPlaylists, filterGroups, filterCounts, refreshSidebar,
    films, loading, loadFilms, loadSongsForFilm,
    songs, songLabel,
    loadPlaylistSongs, loadUserPlaylistSongs,
    loadSongsBy, getCategoryValues,
    saveUserPlaylist, deleteUserPlaylist,
  }
}