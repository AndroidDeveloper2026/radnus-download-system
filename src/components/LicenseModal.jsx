// src/components/LicenseModal.jsx
import { useState } from 'react'
import { X, KeyRound, CheckCircle2, XCircle, AlertTriangle, Copy, RefreshCw } from 'lucide-react'
import { generateKey } from '../utils/licenseValidator'

const PLANS = [
  { id:'3M', code:'A3', name:'3 Months',  price:'₹299', desc:'90 days'  },
  { id:'6M', code:'B6', name:'6 Months',  price:'₹499', desc:'180 days' },
  { id:'1Y', code:'CY', name:'1 Year',    price:'₹799', desc:'365 days' },
]

const PLAN_DAYS = { '3M':90, '6M':180, '1Y':365 }

export default function LicenseModal({ license, isActive, onActivate, onDeactivate, onClose }) {
  const [plan,      setPlan]      = useState('3M')
  const [key,       setKey]       = useState('')
  const [err,       setErr]       = useState('')
  const [success,   setSuccess]   = useState('')
  const [busy,      setBusy]      = useState(false)
  const [genKey,    setGenKey]    = useState('')   // generated key preview (admin)
  const [showAdmin, setShowAdmin] = useState(false)

  const handleActivate = async () => {
    const k = key.trim()
    if (!k) { setErr('Please enter a license key.'); return }
    setBusy(true); setErr(''); setSuccess('')
    const res = await onActivate(k)
    setBusy(false)
    if (res?.success === false) {
      setErr(res.message || 'Activation failed.')
    } else {
      setSuccess(res.message || 'License activated!')
      setTimeout(() => onClose(), 1200)
    }
  }

  const handleGenerateKey = () => {
    const p = PLANS.find(x => x.id === plan)
    if (!p) return
    const expiry = new Date()
    expiry.setDate(expiry.getDate() + PLAN_DAYS[plan])
    const k = generateKey(p.code, expiry)
    setGenKey(k)
    setKey(k)
  }

  const statusClass = !license ? 'none' : isActive ? 'active' : 'expired'
  const StatusIcon  = !license   ? <AlertTriangle size={15} style={{marginRight:6,flexShrink:0}}/>
    : isActive                   ? <CheckCircle2  size={15} style={{marginRight:6,flexShrink:0}}/>
    :                              <XCircle        size={15} style={{marginRight:6,flexShrink:0}}/>
  const statusText  = !license   ? 'No active license. Select a plan and enter your key.'
    : isActive                   ? `✓ Active — ${license.plan} · ${Math.max(0,Math.floor((new Date(license.expires_at)-new Date())/(1000*60*60*24)))} days left`
    :                              'License expired. Please renew.'

  return (
    <div className="modal-overlay" onClick={e => e.target===e.currentTarget && onClose()}>
      <div className="modal" style={{ width:440 }}>

        {/* Header */}
        <div className="modal-hd">
          <span className="modal-ttl">
            <KeyRound size={16} style={{marginRight:7,verticalAlign:'middle'}}/>
            License Manager
          </span>
          <button className="modal-x" onClick={onClose}><X size={16}/></button>
        </div>

        {/* Status badge */}
        <div className={`lic-status ${statusClass}`} style={{ display:'flex', alignItems:'center' }}>
          {StatusIcon}{statusText}
        </div>

        {/* Plan selection */}
        <div className="plans-grid">
          {PLANS.map(p => (
            <div key={p.id} className={`plan-card${plan===p.id?' sel':''}`} onClick={() => setPlan(p.id)}>
              <div className="p-name">{p.name}</div>
              <div className="p-price">{p.price}</div>
              <div className="p-desc">{p.desc}</div>
            </div>
          ))}
        </div>

        {/* Key input */}
        <input
          className="lic-inp"
          placeholder="Enter license key  (e.g. RDS-A32026-0316AB-12CD)"
          value={key}
          onChange={e => { setKey(e.target.value.toUpperCase()); setErr(''); setSuccess('') }}
          onKeyDown={e => e.key==='Enter' && handleActivate()}
          autoFocus
        />

        {err     && <div className="lic-err">⚠ {err}</div>}
        {success && <div style={{ fontSize:13,fontWeight:700,color:'#006a2a',marginBottom:8 }}>✓ {success}</div>}

        {/* How to get key instructions */}
        <div className="lic-hint">
          <strong>How to get a license key:</strong><br/>
          Contact Radnus Mobiles: <strong>9500461351 / 9940973030</strong><br/>
          or visit <strong>www.radnus.in</strong> to purchase.<br/><br/>
          <strong>For testing:</strong> type any key containing <code style={{background:'rgba(0,0,0,.08)',padding:'1px 4px',borderRadius:3}}>DEMO</code>
          &nbsp;→ e.g. <code style={{background:'rgba(0,0,0,.08)',padding:'1px 4px',borderRadius:3}}>RDS-DEMO-TEST-0001</code>
        </div>

        {/* Action buttons */}
        <div className="m-row">
          {isActive && (
            <button className="m-btn danger"
              onClick={async () => { await onDeactivate(); onClose() }}
              style={{marginRight:'auto'}}>
              Deactivate
            </button>
          )}
          <button className="m-btn" onClick={onClose}>Cancel</button>
          <button className="m-btn ok" onClick={handleActivate} disabled={busy || !key.trim()}>
            {busy ? 'Activating…' : 'Activate'}
          </button>
        </div>

        {/* Admin key generator (hidden by default) */}
        <div style={{ marginTop:12, borderTop:'1px solid var(--border)', paddingTop:10 }}>
          <button
            style={{ background:'none', border:'none', cursor:'pointer', fontSize:11, color:'var(--t4)', display:'flex', alignItems:'center', gap:4 }}
            onClick={() => setShowAdmin(o=>!o)}>
            <RefreshCw size={11}/> {showAdmin ? 'Hide' : 'Admin: Generate test key'}
          </button>
          {showAdmin && (
            <div style={{ marginTop:8, display:'flex', alignItems:'center', gap:6 }}>
              <button className="m-btn" style={{ padding:'4px 12px', fontSize:12 }} onClick={handleGenerateKey}>
                Generate {PLANS.find(p=>p.id===plan)?.name} Key
              </button>
              {genKey && (
                <>
                  <code style={{ flex:1, fontSize:11, background:'var(--app-bg)', padding:'4px 8px', borderRadius:4, color:'var(--t1)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                    {genKey}
                  </code>
                  <button
                    style={{ background:'none', border:'none', cursor:'pointer', color:'var(--t3)' }}
                    title="Copy"
                    onClick={() => { navigator.clipboard.writeText(genKey); setKey(genKey) }}>
                    <Copy size={14}/>
                  </button>
                </>
              )}
            </div>
          )}
        </div>

      </div>
    </div>
  )
}