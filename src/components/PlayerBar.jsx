// src/components/PlayerBar.jsx
import { Square, SkipBack, Play, Pause, SkipForward,
         Volume2, VolumeX, Volume1, Repeat, Shuffle } from 'lucide-react'

function fmt(s) {
  if (!s || isNaN(s) || s <= 0) return '0:00'
  return `${Math.floor(s/60)}:${Math.floor(s%60).toString().padStart(2,'0')}`
}

export default function PlayerBar({
  currentSong, isPlaying, progress, currentTime, duration,
  volume, loading, loop, shuffle,
  onToggle, onStop, onSeek, onVolume,
  onPrev, onNext, onToggleLoop, onToggleShuffle
}) {
  const pct  = Math.round((volume ?? 1) * 100)
  const VIco = !volume || volume===0 ? <VolumeX size={15}/>
    : volume < 0.4 ? <Volume1 size={15}/> : <Volume2 size={15}/>

  const onTrack = e => {
    const r = e.currentTarget.getBoundingClientRect()
    onSeek(Math.max(0, Math.min(1, (e.clientX-r.left)/r.width)) * 100)
  }

  return (
    <div className="player-bar">
      <div className="now-pl">
        {currentSong
          ? <><em>{currentSong.name}</em>{currentSong.film_name ? ` — ${currentSong.film_name}` : ''}</>
          : 'Select a song and double-click to play · Space to play/pause'
        }
      </div>

      <div className="p-row">
        {/* Stop */}
        <button className="c-btn" title="Stop (S)" onClick={onStop}>
          <Square size={12} fill="white"/>
        </button>
        {/* Prev */}
        <button className="c-btn" title="Previous (←)" onClick={onPrev}>
          <SkipBack size={13} fill="white"/>
        </button>
        {/* Play/Pause */}
        <button className="c-btn play" title="Play/Pause (Space)" onClick={onToggle}>
          {isPlaying ? <Pause size={17} fill="white"/> : <Play size={17} fill="white"/>}
        </button>
        {/* Next */}
        <button className="c-btn" title="Next (→)" onClick={onNext}>
          <SkipForward size={13} fill="white"/>
        </button>

        {/* Loop */}
        <button
          className={`c-btn-flat${loop ? ' active' : ''}`}
          title="Loop (L)"
          onClick={onToggleLoop}
        >
          <Repeat size={14}/>
        </button>

        {/* Shuffle */}
        <button
          className={`c-btn-flat${shuffle ? ' active' : ''}`}
          title="Shuffle (R)"
          onClick={onToggleShuffle}
        >
          <Shuffle size={14}/>
        </button>

        {/* Progress */}
        <div className="prog-wrap">
          <div className="prog-track" onClick={onTrack}>
            <div className="prog-fill" style={{width:`${progress||0}%`}}/>
          </div>
          <div className="prog-times">
            <span>{fmt(currentTime)}</span>
            <span>{loading ? 'Loading…' : fmt(duration)}</span>
          </div>
        </div>

        {/* Volume */}
        <div className="vol-wrap">
          <span className="vol-ico" title="Mute (click)" onClick={()=>onVolume(pct===0?1:0)}>
            {VIco}
          </span>
          <input type="range" className="vol-slider" min={0} max={100} value={pct}
            style={{'--pct':`${pct}%`}} onChange={e=>onVolume(parseInt(e.target.value,10)/100)}/>
          <span className="vol-pct">{pct}%</span>
        </div>
      </div>
    </div>
  )
}