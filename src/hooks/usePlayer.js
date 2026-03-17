// src/hooks/usePlayer.js
import { useState, useEffect, useRef, useCallback } from 'react'

export function usePlayer() {
  const audioRef     = useRef(null)
  // This ref is set by App to always point to the latest "play next" function
  const onEndedRef   = useRef(null)
  const loopRef      = useRef(false)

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

  // Keep loopRef in sync
  useEffect(() => {
    loopRef.current  = loop
    audio.loop       = loop
  }, [loop])

  // Audio events — registered once, use refs to avoid stale closures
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

    const onEnded = () => {
      setIsPlaying(false)
      setProgress(0)
      setCurrentTime(0)
      // If loop is on, audio.loop handles it natively — don't call onEnded
      if (!loopRef.current) {
        // Call whatever App registered — always fresh via ref
        if (typeof onEndedRef.current === 'function') {
          onEndedRef.current()
        }
      }
    }

    const onErr = () => {
      setLoading(false)
      setIsPlaying(false)
      if (audio.src && audio.src !== window.location.href && audio.src !== '') {
        const code = audio.error?.code
        const msgs = {
          1: 'Playback aborted.',
          2: 'Cannot read file — is F:\\ drive connected?',
          3: 'Audio file is corrupted.',
          4: 'Audio format not supported.',
        }
        setError(msgs[code] || `Playback error (code ${code}).`)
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
  }, []) // empty deps — events registered once, use refs for dynamic values

  useEffect(() => { audio.volume = Math.max(0, Math.min(1, volume)) }, [volume])

  // Load a song and start playing
  const playSong = useCallback(async (song) => {
    if (!song?.file_path) {
      setError('No audio file path for this song.')
      return
    }
    setLoading(true)
    setError(null)
    audio.pause()
    setProgress(0); setCurrentTime(0); setDuration(0)
    audio.src = ''

    if (!window.electronAPI) {
      setError('Playback requires the desktop app.')
      setLoading(false)
      return
    }

    try {
      const audioUrl = await window.electronAPI.getAudioUrl(song.file_path)
      if (!audioUrl) {
        setError(
          `File not found on drive.\nPath: ${song.file_path}\n\nClick "Set Drive" → select F:\\ (RDS-ELITE AUDIO).`
        )
        setLoading(false)
        return
      }
      audio.src  = audioUrl
      audio.loop = loopRef.current
      audio.load()
      setCurrentSong(song)

      // Small delay for src to settle, then play
      setTimeout(() => {
        audio.play().catch(e => {
          // Autoplay blocked — user must interact first, not an error
          if (e.name !== 'NotAllowedError') setError(e.message)
        })
      }, 80)

    } catch (e) {
      setError(e.message)
      setLoading(false)
    }
  }, [])

  // currentSongRef so play(null) can resume without stale state
  const currentSongRef = useRef(null)
  useEffect(() => { currentSongRef.current = currentSong }, [currentSong])

  const play = useCallback(async (song) => {
    if (song && song.id !== currentSongRef.current?.id) {
      await playSong(song)
    } else {
      // Resume
      audio.play().catch(e => { if (e.name !== 'NotAllowedError') setError(e.message) })
    }
  }, [playSong])

  const pause  = useCallback(() => audio.pause(), [])
  const toggle = useCallback(() => {
    if (audio.paused) {
      audio.play().catch(e => { if (e.name !== 'NotAllowedError') setError(e.message) })
    } else {
      audio.pause()
    }
  }, [])
  const stop   = useCallback(() => {
    audio.pause(); audio.currentTime = 0
    setProgress(0); setCurrentTime(0); setError(null)
  }, [])
  const seek   = useCallback((pct) => {
    if (audio.duration) audio.currentTime = (pct / 100) * audio.duration
  }, [])
  const setVolume    = useCallback((v) => setVolumeState(Math.max(0, Math.min(1, parseFloat(v) || 0))), [])
  const toggleLoop   = useCallback(() => setLoopState(l => !l), [])

  // App calls this once to register its "play next" function
  // Because it's a ref assignment (not a hook), it never causes stale closures
  const registerOnEnded = useCallback((fn) => { onEndedRef.current = fn }, [])

  useEffect(() => () => { audio.pause(); audio.src = '' }, [])

  return {
    currentSong, isPlaying, progress, currentTime, duration,
    volume, loading, error, loop,
    play, pause, toggle, stop, seek, setVolume, toggleLoop,
    registerOnEnded,   // App uses this to register the auto-next handler
  }
}