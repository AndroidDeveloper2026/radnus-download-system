// src/components/SongsBrowser.jsx
import { useState, useCallback, useEffect } from 'react'
import { Music, Play, Plus, Check, ListPlus } from 'lucide-react'

function fmtSize(bytes) {
  if (!bytes || bytes === 0) return ''
  const mb = bytes / (1024 * 1024)
  return mb >= 1 ? `${mb.toFixed(1)} MB` : `${(bytes/1024).toFixed(0)} KB`
}

export default function SongsBrowser({ songs=[], contextLabel='', currentSong, onPlay, onAddToPlaylist, onSongFocus }) {
  const [search,  setSearch]  = useState('')
  const [checked, setChecked] = useState(new Set())

  useEffect(() => { setSearch(''); setChecked(new Set()) }, [contextLabel])

  const filtered = songs.filter(s =>
    !search || s.name.toLowerCase().includes(search.toLowerCase()) ||
    (s.film_name||'').toLowerCase().includes(search.toLowerCase())
  )

  const allChecked   = filtered.length > 0 && filtered.every(s => checked.has(s.id))
  const someChecked  = !allChecked && filtered.some(s => checked.has(s.id))
  const checkedCount = filtered.filter(s => checked.has(s.id)).length

  const toggleAll = () => {
    setChecked(prev => {
      const n = new Set(prev)
      if (allChecked) filtered.forEach(s => n.delete(s.id))
      else            filtered.forEach(s => n.add(s.id))
      return n
    })
  }
  const toggleOne = useCallback((id) => {
    setChecked(prev => { const n=new Set(prev); n.has(id)?n.delete(id):n.add(id); return n })
  }, [])
  const addChecked = () => { filtered.filter(s=>checked.has(s.id)).forEach(s=>onAddToPlaylist(s)); setChecked(new Set()) }

  return (
    <div className="sb-panel">
      <div className="sec-hdr">
        <Music size={13}/>
        <span>Songs</span>
        {contextLabel && (
          <span style={{ marginLeft:8, opacity:.7, fontSize:11, fontWeight:500, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', maxWidth:340 }}>
            — {contextLabel}
          </span>
        )}
        <span style={{ marginLeft:'auto', fontSize:11, opacity:.65 }}>{filtered.length} songs</span>
      </div>

      <div className="sb-top">
        <div className="cb-wrap" onClick={toggleAll} title="Check / uncheck all">
          <div className={`cb-box${allChecked?' chk':someChecked?' half':''}`}>
            {allChecked  && <Check size={9} color="#fff" strokeWidth={3}/>}
            {someChecked && <span style={{ width:6,height:2,background:'#fff',borderRadius:1,display:'block' }}/>}
          </div>
          <span className="cb-lbl">All</span>
        </div>
        <input className="sb-srch" placeholder="Search songs or film…"
          value={search} onChange={e => setSearch(e.target.value)}/>
        <span className="sb-cnt">Total: {filtered.length}</span>
      </div>

      {checkedCount > 0 && (
        <div className="bulk-bar">
          <span className="bulk-lbl">
            <Check size={12} style={{ marginRight:4, verticalAlign:'middle' }}/>
            {checkedCount} song{checkedCount>1?'s':''} selected
          </span>
          <button className="bulk-btn" onClick={addChecked}><ListPlus size={12}/> Add to Queue</button>
          <button className="bulk-btn" style={{ background:'rgba(0,0,0,.25)' }} onClick={()=>setChecked(new Set())}>Clear</button>
        </div>
      )}

      <div className="song-list">
        {songs.length===0 && !contextLabel && (
          <div className="no-msg">← Select a playlist, category, or film from the sidebar</div>
        )}
        {songs.length===0 && contextLabel && (
          <div className="no-msg">Loading songs…</div>
        )}
        {songs.length>0 && filtered.length===0 && (
          <div className="no-msg">No songs match "{search}"</div>
        )}

        {filtered.map((s, i) => {
          const isPlaying = currentSong?.id === s.id
          const isChecked = checked.has(s.id)
          // Sub-info line: show film+year or actor+music depending on what's available
          const sub = [s.film_name, s.year ? `(${s.year})` : ''].filter(Boolean).join(' ')
          const sub2 = [s.actor, s.music ? `🎵 ${s.music}` : ''].filter(Boolean).join(' · ')

          return (
            <div
              key={`${s.id}-${i}`}
              className={`s-item${isPlaying?' playing':isChecked?' checked':''}`}
              onDoubleClick={() => onPlay(s, filtered)}
              onClick={() => onSongFocus && onSongFocus(s)}
              title={`${s.name}\n${s.film_name||''} ${s.year?'('+s.year+')':''}\n${s.file_path||''}`}
            >
              <div className={`s-cb${isChecked?' on':''}`}
                onClick={e => { e.stopPropagation(); toggleOne(s.id) }}>
                {isChecked && <Check size={9} color="#fff" strokeWidth={3}/>}
              </div>
              <span className="s-num">{i+1}.</span>
              <span className="s-name">
                {s.name}
                {sub && <span className="s-sub">{sub}{sub2 ? ' · '+sub2 : ''}</span>}
              </span>
              {s.size>0 && <span className="s-dur">{fmtSize(s.size)}</span>}
              <div className="s-acts">
                <button className="s-act" onClick={e=>{e.stopPropagation();onPlay(s, filtered)}} title="Play">
                  <Play size={10}/> Play
                </button>
                <button className="s-act add-btn" onClick={e=>{e.stopPropagation();onAddToPlaylist(s)}} title="Add to queue">
                  <Plus size={11}/>
                </button>
              </div>
            </div>
          )
        })}
      </div>

      <div className="sb-tip">Double-click to play · click to view info · hover for Play/Add · check to bulk-add</div>
    </div>
  )
}