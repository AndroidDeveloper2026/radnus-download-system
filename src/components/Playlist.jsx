// src/components/Playlist.jsx
import { useState } from 'react'
import { X, Download, Save, Trash2, Check, Repeat, Shuffle } from 'lucide-react'

function fmtSize(bytes) {
  if (!bytes) return ''
  const mb = bytes / (1024*1024)
  return mb >= 1 ? `${mb.toFixed(1)}MB` : `${(bytes/1024).toFixed(0)}KB`
}

export default function Playlist({ playlist, currentSong, currentIdx, onPlay, onRemove, onClear, onSave, shuffle, loop }) {
  const [modal,    setModal]    = useState(null)
  const [saveName, setSaveName] = useState('')
  const [saved,    setSaved]    = useState(false)

  const n          = playlist.length
  const totalSize  = playlist.reduce((s,x)=>s+(x.size||0),0)
  const occupiedGB = (totalSize/(1024*1024*1024)).toFixed(2)

  const handleSave = async () => {
    if (!saveName.trim()) return
    await onSave(saveName.trim())
    setSaved(true); setTimeout(()=>setSaved(false),2000)
    setSaveName(''); setModal(null)
  }

  return (
    <div className="pl-panel">
      <div className="pl-list">
        {n === 0
          ? <div className="pl-empty">
              Queue is empty.<br/>
              Double-click a song to play,<br/>
              or click <strong>+</strong> to add to queue.
            </div>
          : playlist.map((s,idx) => {
              const isNow = currentIdx === idx
              return (
                <div
                  key={`${s.id}-${idx}`}
                  className={`pl-item${isNow?' now':''}`}
                  onDoubleClick={() => onPlay(s)}
                  title="Double-click to play"
                >
                  <span className="pl-idx">{idx+1}.</span>
                  <span className="pl-name">
                    {s.film_name && <span className="pl-film">{s.film_name} – </span>}
                    {s.name}
                    {s.size>0 && <span style={{display:'block',fontSize:10,color:'var(--t4)',fontWeight:500}}>{fmtSize(s.size)}</span>}
                  </span>
                  <button className="pl-del" onClick={()=>onRemove(s.id,idx)} title="Remove">
                    <X size={12}/>
                  </button>
                </div>
              )
            })
        }
      </div>

      <div className="pl-foot">
        {/* Status indicators */}
        <div style={{display:'flex',gap:8,alignItems:'center',fontSize:12,color:'var(--t3)',fontWeight:600}}>
          <span style={{display:'flex',alignItems:'center',gap:3,color:loop?'var(--red)':'var(--t4)'}}>
            <Repeat size={12}/>{loop?'Loop ON':'Loop OFF'}
          </span>
          <span style={{display:'flex',alignItems:'center',gap:3,color:shuffle?'var(--red)':'var(--t4)'}}>
            <Shuffle size={12}/>{shuffle?'Shuffle ON':'Shuffle OFF'}
          </span>
        </div>

        <div className="pl-btns">
          <button className="pl-btn" onClick={()=>n>0&&setModal('clear')} disabled={n===0} title="Clear queue">
            <Trash2 size={13}/> Delete
          </button>
          <button className="pl-btn save" onClick={()=>n>0&&setModal('save')} disabled={n===0} title="Save as playlist">
            {saved ? <><Check size={13}/> Saved!</> : <><Save size={13}/> Save</>}
          </button>
        </div>

        <div className="size-block">
          <div className="size-title">Queue Info</div>
          {[
            ['Total Songs',   n],
            ['Total Size',    occupiedGB+' GB'],
          ].map(([k,v]) => (
            <div key={k} className="size-row">
              <span className="sz-k">{k}</span>
              <span className="sz-v">{v}</span>
            </div>
          ))}
        </div>

        <button className="dl-btn">
          <Download size={14}/> Download
        </button>
      </div>

      {/* Save Modal */}
      {modal==='save' && (
        <div className="modal-overlay" onClick={e=>e.target===e.currentTarget&&setModal(null)}>
          <div className="modal" style={{width:320}}>
            <div className="modal-hd">
              <span className="modal-ttl"><Save size={14} style={{marginRight:6,verticalAlign:'middle'}}/>Save Playlist</span>
              <button className="modal-x" onClick={()=>setModal(null)}><X size={15}/></button>
            </div>
            <p style={{fontSize:14,color:'var(--t3)',marginBottom:14,fontWeight:600}}>
              Save {n} songs as a named playlist. It will appear in the sidebar.
            </p>
            <div className="form-row">
              <label className="form-lbl">Playlist Name</label>
              <input className="form-inp" placeholder="e.g. Tamil Hits 2024"
                value={saveName} onChange={e=>setSaveName(e.target.value)}
                onKeyDown={e=>e.key==='Enter'&&handleSave()} autoFocus/>
            </div>
            <div className="m-row">
              <button className="m-btn" onClick={()=>setModal(null)}>Cancel</button>
              <button className="m-btn ok" onClick={handleSave} disabled={!saveName.trim()}>Save</button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Clear Modal */}
      {modal==='clear' && (
        <div className="modal-overlay" onClick={e=>e.target===e.currentTarget&&setModal(null)}>
          <div className="modal" style={{width:300}}>
            <div className="modal-hd">
              <span className="modal-ttl"><Trash2 size={14} style={{marginRight:6,verticalAlign:'middle'}}/>Clear Queue?</span>
              <button className="modal-x" onClick={()=>setModal(null)}><X size={15}/></button>
            </div>
            <p className="confirm-msg">Remove all <strong>{n} songs</strong> from the queue?</p>
            <div className="m-row">
              <button className="m-btn" onClick={()=>setModal(null)}>Cancel</button>
              <button className="m-btn danger" onClick={()=>{onClear();setModal(null)}}>Clear Queue</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}