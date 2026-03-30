// src/components/Playlist.jsx
import { useState } from 'react'
import { X, Download, Save, Trash2, Check, Repeat, Shuffle, List, Music } from 'lucide-react'

function fmtSize(bytes) {
  if (!bytes) return ''
  const mb = bytes / (1024 * 1024)
  return mb >= 1 ? `${mb.toFixed(1)} MB` : `${(bytes/1024).toFixed(0)} KB`
}

export default function Playlist({
  playlist, currentSong, currentIdx,
  onPlay, onRemove, onClear, onSave,
  shuffle, loop, playMode, onDownload
}) {
  const [modal,    setModal]    = useState(null)
  const [saveName, setSaveName] = useState('')
  const [saved,    setSaved]    = useState(false)

  const n         = playlist.length
  const totalSize = playlist.reduce((s, x) => s + (x.size || 0), 0)
  const sizeGB    = (totalSize / (1024 * 1024 * 1024)).toFixed(3)

  const handleSave = async () => {
    if (!saveName.trim()) return
    await onSave(saveName.trim())
    setSaved(true); setTimeout(() => setSaved(false), 2000)
    setSaveName(''); setModal(null)
  }

  return (
    <div className="pl-panel">

      {/* Play mode badge */}
      <div style={{ padding:'6px 10px', background:'var(--app-bg)', borderBottom:'1px solid var(--border)', display:'flex', alignItems:'center', gap:6, flexShrink:0 }}>
        <span style={{
          fontSize:11, fontWeight:700, padding:'3px 8px', borderRadius:10,
          background: playMode === 'list' ? 'rgba(26,86,219,.15)' : 'rgba(204,0,0,.12)',
          color:      playMode === 'list' ? '#1a56db' : 'var(--red)',
          display:'flex', alignItems:'center', gap:4,
        }}>
          {playMode === 'list' ? <><List size={10}/>List Mode</> : <><Music size={10}/>Queue Mode</>}
        </span>
        <span style={{ fontSize:11, color:'var(--t4)', fontWeight:600 }}>
          {playMode === 'list'
            ? 'Auto-next from full list'
            : 'Auto-next from queue'}
        </span>
      </div>

      {/* Song list */}
      <div className="pl-list">
        {n === 0 ? (
          <div className="pl-empty">
            Queue is empty.<br/>
            <strong>Double-click</strong> a song to play it<br/>
            and auto-play the whole list.<br/><br/>
            Click <strong>+</strong> to add songs to queue.
          </div>
        ) : (
          playlist.map((s, idx) => {
            const isNow = currentIdx === idx
            return (
              <div
                key={`${s.id}-${idx}`}
                className={`pl-item${isNow ? ' now' : ''}`}
                onDoubleClick={() => onPlay(s)}
                title="Double-click to play"
              >
                <span className="pl-idx">{idx + 1}.</span>
                <span className="pl-name">
                  {s.film_name && <span className="pl-film">{s.film_name} – </span>}
                  {s.name}
                  {s.size > 0 && (
                    <span style={{ display:'block', fontSize:10, color:'var(--t4)', fontWeight:600 }}>
                      {fmtSize(s.size)}
                    </span>
                  )}
                </span>
                {/* FIXED: pass idx only, not s.id */}
                <button
                  className="pl-del"
                  onClick={e => { e.stopPropagation(); onRemove(idx) }}
                  title="Remove from queue"
                >
                  <X size={13}/>
                </button>
              </div>
            )
          })
        )}
      </div>

      {/* Footer controls */}
      <div className="pl-foot">
        {/* Loop / Shuffle status */}
        <div style={{ display:'flex', gap:8, alignItems:'center', fontSize:12, fontWeight:700 }}>
          <span style={{ display:'flex', alignItems:'center', gap:3, color: loop ? 'var(--red)' : 'var(--t4)' }}>
            <Repeat size={12}/>{loop ? 'Loop ON' : 'Loop OFF'}
          </span>
          <span style={{ display:'flex', alignItems:'center', gap:3, color: shuffle ? 'var(--red)' : 'var(--t4)' }}>
            <Shuffle size={12}/>{shuffle ? 'Shuffle ON' : 'Shuffle OFF'}
          </span>
        </div>

        {/* Action buttons */}
        <div className="pl-btns">
          <button className="pl-btn" onClick={() => n > 0 && setModal('clear')} disabled={n === 0}>
            <Trash2 size={13}/> Clear
          </button>
          <button className="pl-btn save" onClick={() => n > 0 && setModal('save')} disabled={n === 0}>
            {saved ? <><Check size={13}/> Saved!</> : <><Save size={13}/> Save</>}
          </button>
        </div>

        {/* Queue info */}
        <div className="size-block">
          <div className="size-title">Queue Info</div>
          <div className="size-row">
            <span className="sz-k">Songs</span>
            <span className="sz-v">{n}</span>
          </div>
          <div className="size-row">
            <span className="sz-k">Total Size</span>
            <span className="sz-v">{sizeGB} GB</span>
          </div>
        </div>

        <button className="dl-btn" onClick={() => n > 0 && onDownload && onDownload()} disabled={n === 0}>
          <Download size={14}/> Download {n > 0 ? `(${n} songs)` : ''}
        </button>
      </div>

      {/* Save Modal */}
      {modal === 'save' && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="modal" style={{ width:320 }}>
            <div className="modal-hd">
              <span className="modal-ttl"><Save size={14} style={{ marginRight:6, verticalAlign:'middle' }}/>Save Playlist</span>
              <button className="modal-x" onClick={() => setModal(null)}><X size={15}/></button>
            </div>
            <p style={{ fontSize:14, color:'var(--t3)', marginBottom:14, fontWeight:700 }}>
              Save {n} songs as a named playlist.
            </p>
            <div className="form-row">
              <label className="form-lbl">Playlist Name</label>
              <input className="form-inp" placeholder="e.g. Tamil Hits 2024"
                value={saveName} onChange={e => setSaveName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSave()} autoFocus/>
            </div>
            <div className="m-row">
              <button className="m-btn" onClick={() => setModal(null)}>Cancel</button>
              <button className="m-btn ok" onClick={handleSave} disabled={!saveName.trim()}>Save</button>
            </div>
          </div>
        </div>
      )}

      {/* Clear Modal */}
      {modal === 'clear' && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="modal" style={{ width:300 }}>
            <div className="modal-hd">
              <span className="modal-ttl"><Trash2 size={14} style={{ marginRight:6, verticalAlign:'middle' }}/>Clear Queue?</span>
              <button className="modal-x" onClick={() => setModal(null)}><X size={15}/></button>
            </div>
            <p className="confirm-msg">Remove all <strong>{n} songs</strong> from the queue?</p>
            <div className="m-row">
              <button className="m-btn" onClick={() => setModal(null)}>Cancel</button>
              <button className="m-btn danger" onClick={() => { onClear(); setModal(null) }}>Clear Queue</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}