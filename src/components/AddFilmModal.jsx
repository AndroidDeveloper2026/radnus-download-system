// src/components/AddFilmModal.jsx
import { useState } from 'react'
import { X, Clapperboard } from 'lucide-react'

const LANGS = ['Tamil','Hindi','English','Telugu','Malayalam','Kannadam']

export default function AddFilmModal({ onAdd, onClose }) {
  const [form, setForm] = useState({ name:'', year:'', actor:'', music:'', singer:'', language:'Tamil' })
  const [err,  setErr]  = useState('')

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleAdd = async () => {
    if (!form.name.trim()) { setErr('Film name is required.'); return }
    const id = await onAdd({ ...form, year: form.year ? Number(form.year) : null })
    if (id) onClose()
    else    setErr('Could not add film.')
  }

  return (
    <div className="modal-overlay" onClick={e => e.target===e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-hd">
          <span className="modal-ttl"><Clapperboard size={16} style={{marginRight:7, verticalAlign:'middle'}}/>Add Film</span>
          <button className="modal-x" onClick={onClose}><X size={16}/></button>
        </div>

        <div className="form-row">
          <label className="form-lbl">Film Name *</label>
          <input className="form-inp" placeholder="e.g. Vikram" value={form.name} onChange={e => set('name', e.target.value)} autoFocus/>
        </div>
        <div className="form-row">
          <label className="form-lbl">Language</label>
          <select className="form-sel" value={form.language} onChange={e => set('language', e.target.value)}>
            {LANGS.map(l => <option key={l}>{l}</option>)}
          </select>
        </div>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'0 12px' }}>
          <div className="form-row">
            <label className="form-lbl">Year</label>
            <input className="form-inp" type="number" placeholder="2024" value={form.year} onChange={e => set('year', e.target.value)}/>
          </div>
          <div className="form-row">
            <label className="form-lbl">Actor</label>
            <input className="form-inp" placeholder="Actor name" value={form.actor} onChange={e => set('actor', e.target.value)}/>
          </div>
          <div className="form-row">
            <label className="form-lbl">Music</label>
            <input className="form-inp" placeholder="Music director" value={form.music} onChange={e => set('music', e.target.value)}/>
          </div>
          <div className="form-row">
            <label className="form-lbl">Singer</label>
            <input className="form-inp" placeholder="Singer name" value={form.singer} onChange={e => set('singer', e.target.value)}/>
          </div>
        </div>

        {err && <div className="lic-err">{err}</div>}
        <div className="m-actions">
          <button className="m-btn" onClick={onClose}>Cancel</button>
          <button className="m-btn primary" onClick={handleAdd}>Add Film</button>
        </div>
      </div>
    </div>
  )
}