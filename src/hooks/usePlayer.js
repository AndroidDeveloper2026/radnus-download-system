// src/hooks/usePlayer.js
// Two play modes:
//   1. QUEUE mode  — songs you manually add to queue, plays those only
//   2. LIST mode   — plays from the current song list (playlist/category), auto-next in order
// When you double-click a song: it plays AND loads the full song list as the play source.

import { useState, useEffect, useRef, useCallback } from 'react'

export function usePlayer() {
  const audioRef       = useRef(null)
  const loadAndPlayRef = useRef(null)
  const queueRef       = useRef([])
  const queueIdxRef    = useRef(-1)
  const songListRef    = useRef([])    // full current list (playlist/category songs)
  const songListIdxRef = useRef(-1)   // position in songList
  const shuffleRef     = useRef(false)
  const loopRef        = useRef(false)
  const useSongListRef = useRef(false) // true = auto-next from songList, false = from queue

  if (!audioRef.current) {
    audioRef.current = new Audio()
    audioRef.current.volume = 1.0
  }
  const audio = audioRef.current

  const [currentSong, setCurrentSong] = useState(null)
  const [isPlaying,   setIsPlaying]   = useState(false)
  const [progress,    setProgress]    = useState(0)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration,    setDuration]    = useState(0)
  const [volume,      setVolumeState] = useState(1.0)
  const [loading,     setLoading]     = useState(false)
  const [error,       setError]       = useState(null)
  const [loop,        setLoopState]   = useState(false)
  const [queue,       setQueue]       = useState([])
  const [queueIdx,    setQueueIdx]    = useState(-1)
  const [shuffle,     setShuffle]     = useState(false)
  const [playMode,    setPlayMode]    = useState('list') // 'list' | 'queue'

  // Sync state → refs every render
  queueRef.current    = queue
  queueIdxRef.current = queueIdx
  shuffleRef.current  = shuffle
  loopRef.current     = loop

  useEffect(() => { audio.volume = Math.max(0, Math.min(1, volume)) }, [volume])
  useEffect(() => { audio.loop = loop }, [loop])

  // ── Audio events (registered once) ────────────────────────────────────────
  useEffect(() => {
    const onTime    = () => {
      if (!audio.duration) return
      setCurrentTime(audio.currentTime)
      setProgress((audio.currentTime / audio.duration) * 100)
    }
    const onMeta    = () => { setDuration(audio.duration || 0); setLoading(false) }
    const onCanPlay = () => setLoading(false)
    const onPlay    = () => setIsPlaying(true)
    const onPause   = () => setIsPlaying(false)
    const onErr     = () => {
      setLoading(false); setIsPlaying(false)
      if (audio.src && audio.src !== '' && audio.src !== window.location.href) {
        const c = audio.error?.code
        setError(c === 2 ? 'Cannot read file — is F:\\ drive connected?' :
                 c === 3 ? 'Audio file corrupted.' :
                 c === 4 ? 'Audio format not supported.' : 'Playback error.')
      }
    }

    const onEnded = () => {
      setIsPlaying(false); setProgress(0); setCurrentTime(0)
      if (loopRef.current) return

      // Decide source: queue or song list
      if (useSongListRef.current) {
        // AUTO-NEXT from song list (the full playlist/category)
        const list = songListRef.current
        const idx  = songListIdxRef.current
        if (!list.length) return

        let next
        if (shuffleRef.current) {
          do { next = Math.floor(Math.random() * list.length) }
          while (next === idx && list.length > 1)
        } else {
          next = idx + 1
          if (next >= list.length) next = 0
        }
        songListIdxRef.current = next
        setPlayMode('list')
        loadAndPlayRef.current(list[next])
      } else {
        // AUTO-NEXT from manual queue
        const q   = queueRef.current
        const idx = queueIdxRef.current
        if (!q.length) return

        let next
        if (shuffleRef.current) {
          do { next = Math.floor(Math.random() * q.length) }
          while (next === idx && q.length > 1)
        } else {
          next = idx + 1
          if (next >= q.length) next = 0
        }
        setQueueIdx(next)
        loadAndPlayRef.current(q[next])
      }
    }

    audio.addEventListener('timeupdate',     onTime)
    audio.addEventListener('loadedmetadata', onMeta)
    audio.addEventListener('canplay',        onCanPlay)
    audio.addEventListener('ended',          onEnded)
    audio.addEventListener('play',           onPlay)
    audio.addEventListener('pause',          onPause)
    audio.addEventListener('error',          onErr)
    return () => {
      audio.removeEventListener('timeupdate',     onTime)
      audio.removeEventListener('loadedmetadata', onMeta)
      audio.removeEventListener('canplay',        onCanPlay)
      audio.removeEventListener('ended',          onEnded)
      audio.removeEventListener('play',           onPlay)
      audio.removeEventListener('pause',          onPause)
      audio.removeEventListener('error',          onErr)
    }
  }, [])

  // ── loadAndPlay — plain async function stored in ref every render ──────────
  const loadAndPlay = async (song) => {
    if (!song?.file_path) { setError('No file path for this song.'); return }
    if (!window.electronAPI) { setError('Playback requires the desktop app.'); return }

    setLoading(true); setError(null)
    audio.pause()
    setProgress(0); setCurrentTime(0); setDuration(0)
    audio.src = ''

    try {
      const url = await window.electronAPI.getAudioUrl(song.file_path)
      if (!url) {
        setError(`File not found: ${song.file_path}\n\nClick "Set Drive" → select F:\\ drive.`)
        setLoading(false); return
      }
      audio.src  = url
      audio.loop = loopRef.current
      audio.load()
      setCurrentSong(song)
      setTimeout(() => {
        audio.play().catch(e => { if (e.name !== 'NotAllowedError') setError(e.message) })
      }, 80)
    } catch (e) { setError(e.message); setLoading(false) }
  }
  loadAndPlayRef.current = loadAndPlay

  // ── PUBLIC: play a song ────────────────────────────────────────────────────
  // songList = the full list visible in SongsBrowser (for auto-next from list)
  const play = useCallback((song, songList) => {
    if (!song) { audio.play().catch(() => {}); return }

    if (songList && songList.length > 0) {
      // Play from song list — auto-next goes through the whole list
      songListRef.current    = songList
      const idx = songList.findIndex(s => s.id === song.id)
      songListIdxRef.current = idx >= 0 ? idx : 0
      useSongListRef.current = true
      setPlayMode('list')
    } else {
      // Play from queue
      useSongListRef.current = false
      setPlayMode('queue')
      // Auto-add to queue if not present
      const qi = queueRef.current.findIndex(s => s.id === song.id)
      if (qi !== -1) {
        setQueueIdx(qi)
      } else {
        const newIdx = queueRef.current.length
        setQueue(q => [...q, {...song}])
        setQueueIdx(newIdx)
      }
    }

    loadAndPlayRef.current(song)
  }, [])

  // ── Prev / Next ────────────────────────────────────────────────────────────
  const playNext = useCallback(() => {
    if (useSongListRef.current) {
      const list = songListRef.current; if (!list.length) return
      let next = shuffleRef.current
        ? Math.floor(Math.random() * list.length)
        : (songListIdxRef.current + 1) % list.length
      songListIdxRef.current = next
      loadAndPlayRef.current(list[next])
    } else {
      const q = queueRef.current; if (!q.length) return
      let next = shuffleRef.current
        ? Math.floor(Math.random() * q.length)
        : (queueIdxRef.current + 1) % q.length
      setQueueIdx(next)
      loadAndPlayRef.current(q[next])
    }
  }, [])

  const playPrev = useCallback(() => {
    if (useSongListRef.current) {
      const list = songListRef.current; if (!list.length) return
      const prev = songListIdxRef.current <= 0 ? list.length - 1 : songListIdxRef.current - 1
      songListIdxRef.current = prev
      loadAndPlayRef.current(list[prev])
    } else {
      const q = queueRef.current; if (!q.length) return
      const prev = queueIdxRef.current <= 0 ? q.length - 1 : queueIdxRef.current - 1
      setQueueIdx(prev)
      loadAndPlayRef.current(q[prev])
    }
  }, [])

  const pause         = useCallback(() => audio.pause(), [])
  const toggle        = useCallback(() => {
    if (audio.paused || audio.ended) audio.play().catch(() => {})
    else audio.pause()
  }, [])
  const stop          = useCallback(() => {
    audio.pause(); audio.currentTime = 0
    setProgress(0); setCurrentTime(0); setError(null)
  }, [])
  const seek          = useCallback((pct) => { if (audio.duration) audio.currentTime = (pct / 100) * audio.duration }, [])
  const setVolume     = useCallback((v) => setVolumeState(Math.max(0, Math.min(1, parseFloat(v) || 0))), [])
  const toggleLoop    = useCallback(() => setLoopState(l => !l), [])
  const toggleShuffle = useCallback(() => setShuffle(s => !s), [])

  // ── Queue management ───────────────────────────────────────────────────────
  const addToQueue = useCallback((song) => {
    setQueue(q => q.find(s => s.id === song.id) ? q : [...q, {...song}])
  }, [])

  // FIXED: takes index only (not id)
  const removeFromQueue = useCallback((idx) => {
    setQueue(q => q.filter((_, i) => i !== idx))
    setQueueIdx(qi => qi > idx ? qi - 1 : qi === idx ? Math.max(0, qi - 1) : qi)
  }, [])

  const clearQueue = useCallback(() => {
    audio.pause(); audio.src = ''
    setQueue([]); setQueueIdx(-1)
    songListRef.current    = []
    songListIdxRef.current = -1
    useSongListRef.current = false
    setCurrentSong(null); setIsPlaying(false)
    setProgress(0); setCurrentTime(0); setDuration(0)
    setPlayMode('list')
  }, [])

  useEffect(() => () => { audio.pause(); audio.src = '' }, [])

  return {
    currentSong, isPlaying, progress, currentTime, duration,
    volume, loading, error, loop, shuffle, playMode,
    queue, queueIdx,
    play, pause, toggle, stop, seek, setVolume,
    toggleLoop, toggleShuffle, playNext, playPrev,
    addToQueue, removeFromQueue, clearQueue,
  }
}