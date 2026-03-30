// src/components/AdminPage.jsx
import { useState, useCallback } from 'react'
import { Shield, Key, Copy, Check, Lock, LogOut,
         RefreshCw, User, Calendar, AlertTriangle, CheckCircle } from 'lucide-react'
import { generateKey, validateKey } from '../utils/licenseValidator'

// Admin password — change this to whatever you want
const ADMIN_PASSWORD = 'RDS@Admin2024'

const PLANS = [
  { id:'3M', code:'A3', name:'3 Months',  price:'₹299', days:90,  color:'#1a56db' },
  { id:'6M', code:'B6', name:'6 Months',  price:'₹499', days:180, color:'#0d7a0d' },
  { id:'1Y', code:'CY', name:'1 Year',    price:'₹799', days:365, color:'#cc0000' },
]

function fmtDate(d) {
  return d.toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' })
}

export default function AdminPage({ onClose }) {
  const [authed,      setAuthed]      = useState(false)
  const [password,    setPassword]    = useState('')
  const [pwError,     setPwError]     = useState('')

  // Generator state
  const [selPlan,     setSelPlan]     = useState('3M')
  const [customDays,  setCustomDays]  = useState('')
  const [custName,    setCustName]    = useState('')
  const [custPhone,   setCustPhone]   = useState('')
  const [custPrice,   setCustPrice]   = useState('')
  const [genKey,      setGenKey]      = useState('')
  const [genExpiry,   setGenExpiry]   = useState('')
  const [copied,      setCopied]      = useState(false)
  const [history,     setHistory]     = useState(() => {
    try { return JSON.parse(localStorage.getItem('rds_admin_history') || '[]') }
    catch { return [] }
  })

  // Verify state
  const [verifyKey,   setVerifyKey]   = useState('')
  const [verifyResult,setVerifyResult]= useState(null)

  // ── Login ──────────────────────────────────────────────────────────────────
  const handleLogin = () => {
    if (password === ADMIN_PASSWORD) { setAuthed(true); setPwError('') }
    else { setPwError('Incorrect password. Please try again.') }
  }

  // ── Generate key ───────────────────────────────────────────────────────────
  const handleGenerate = useCallback(() => {
    // Determine days and plan details
    let days, planName, planPrice, planCode

    if (selPlan === 'CUSTOM') {
      const d = parseInt(customDays)
      if (!d || d < 1 || d > 3650) { alert('Please enter valid days (1 to 3650)'); return }
      days      = d
      planName  = `Custom (${d} days)`
      planPrice = custPrice.trim() || '—'
      // Pick plan code based on days range
      planCode  = d <= 120 ? 'A3' : d <= 200 ? 'B6' : 'CY'
    } else {
      const plan = PLANS.find(p => p.id === selPlan)
      if (!plan) return
      days      = plan.days
      planName  = plan.name
      planPrice = plan.price
      planCode  = plan.code
    }

    const expiry = new Date()
    expiry.setDate(expiry.getDate() + days)
    const key = generateKey(planCode, expiry)
    setGenKey(key)
    setGenExpiry(fmtDate(expiry))
    setCopied(false)

    // Save to history
    const entry = {
      key,
      plan:     planName,
      price:    planPrice,
      days:     days,
      customer: custName.trim() || 'Unknown',
      phone:    custPhone.trim() || '—',
      expiry:   expiry.toISOString(),
      date:     new Date().toISOString(),
    }
    const h = [entry, ...history].slice(0, 50)
    setHistory(h)
    localStorage.setItem('rds_admin_history', JSON.stringify(h))
  }, [selPlan, customDays, custPrice, custName, custPhone, history])

  const handleCopy = () => {
    if (!genKey) return
    navigator.clipboard.writeText(genKey)
    setCopied(true)
    setTimeout(() => setCopied(false), 2500)
  }

  // ── Verify key ─────────────────────────────────────────────────────────────
  const handleVerify = () => {
    if (!verifyKey.trim()) return
    const result = validateKey(verifyKey.trim())
    setVerifyResult(result)
  }

  // ── Clear history ──────────────────────────────────────────────────────────
  const clearHistory = () => {
    if (!confirm('Delete all key history? This cannot be undone.')) return
    setHistory([]); localStorage.removeItem('rds_admin_history')
  }

  // ── Login screen ───────────────────────────────────────────────────────────
  if (!authed) {
    return (
      <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,.7)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:10000 }}>
        <div style={{ background:'var(--panel-bg)', borderRadius:12, padding:40, width:360, boxShadow:'0 16px 48px rgba(0,0,0,.4)', borderTop:'4px solid var(--red)' }}>
          <div style={{ textAlign:'center', marginBottom:24 }}>
            <div style={{ width:56, height:56, background:'var(--red)', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 14px' }}>
              <Lock size={26} color="#fff"/>
            </div>
            <div style={{ fontSize:20, fontWeight:700, color:'var(--t1)' }}>Admin Access</div>
            <div style={{ fontSize:13, color:'var(--t4)', marginTop:4, fontWeight:600 }}>RDS Elite — License Management</div>
          </div>

          <div style={{ marginBottom:12 }}>
            <div style={{ fontSize:11, fontWeight:700, color:'var(--t3)', textTransform:'uppercase', letterSpacing:.5, marginBottom:6 }}>Admin Password</div>
            <input
              type="password"
              style={{ width:'100%', background:'var(--input-bg)', border:'1px solid var(--input-border)', borderRadius:6, padding:'10px 14px', fontSize:15, fontWeight:600, color:'var(--t1)' }}
              placeholder="Enter admin password"
              value={password}
              onChange={e => { setPassword(e.target.value); setPwError('') }}
              onKeyDown={e => e.key === 'Enter' && handleLogin()}
              autoFocus
            />
            {pwError && (
              <div style={{ marginTop:8, fontSize:12, fontWeight:700, color:'#cc0000', display:'flex', alignItems:'center', gap:5 }}>
                <AlertTriangle size={12}/>{pwError}
              </div>
            )}
          </div>

          <div style={{ display:'flex', gap:8, marginTop:20 }}>
            <button onClick={onClose} style={{ flex:1, padding:'10px', borderRadius:6, border:'1px solid var(--border)', background:'var(--app-bg)', color:'var(--t2)', fontSize:14, fontWeight:700, cursor:'pointer' }}>
              Cancel
            </button>
            <button onClick={handleLogin} style={{ flex:2, padding:'10px', borderRadius:6, border:'none', background:'var(--red)', color:'#fff', fontSize:14, fontWeight:700, cursor:'pointer' }}>
              <Shield size={14} style={{ marginRight:6, verticalAlign:'middle' }}/>Login
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ── Admin dashboard ────────────────────────────────────────────────────────
  return (
    <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,.7)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:10000, padding:20 }}>
      <div style={{ background:'var(--app-bg)', borderRadius:12, width:'100%', maxWidth:920, maxHeight:'90vh', overflow:'hidden', display:'flex', flexDirection:'column', boxShadow:'0 16px 48px rgba(0,0,0,.5)' }}>

        {/* Header */}
        <div style={{ background:'var(--red)', padding:'14px 20px', display:'flex', alignItems:'center', gap:10, flexShrink:0 }}>
          <Shield size={18} color="#fff"/>
          <span style={{ fontSize:16, fontWeight:700, color:'#fff', flex:1 }}>Admin Panel — License Management</span>
          <span style={{ fontSize:12, color:'rgba(255,255,255,.7)', fontWeight:600 }}>RDS Elite v1.0</span>
          <button onClick={() => { setAuthed(false); setPassword(''); onClose() }}
            style={{ background:'rgba(255,255,255,.15)', border:'none', color:'#fff', padding:'5px 12px', borderRadius:5, cursor:'pointer', fontSize:13, fontWeight:700, display:'flex', alignItems:'center', gap:5 }}>
            <LogOut size={13}/>Exit
          </button>
        </div>

        <div style={{ display:'flex', flex:1, overflow:'hidden' }}>

          {/* LEFT: Key Generator */}
          <div style={{ flex:1, padding:20, overflowY:'auto', borderRight:'1px solid var(--border)' }}>
            <div style={{ fontSize:13, fontWeight:700, color:'var(--red)', textTransform:'uppercase', letterSpacing:1.5, marginBottom:16, display:'flex', alignItems:'center', gap:6 }}>
              <Key size={14}/>Generate License Key
            </div>

            {/* Customer info */}
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10, marginBottom:16 }}>
              <div>
                <div style={{ fontSize:11, fontWeight:700, color:'var(--t3)', textTransform:'uppercase', letterSpacing:.5, marginBottom:5 }}>
                  <User size={10} style={{ marginRight:3, verticalAlign:'middle' }}/>Customer Name
                </div>
                <input
                  style={{ width:'100%', background:'var(--panel-bg)', border:'1px solid var(--border)', borderRadius:5, padding:'8px 10px', fontSize:13, fontWeight:600, color:'var(--t1)' }}
                  placeholder="e.g. Ravi Kumar (optional)"
                  value={custName}
                  onChange={e => setCustName(e.target.value)}
                />
              </div>
              <div>
                <div style={{ fontSize:11, fontWeight:700, color:'var(--t3)', textTransform:'uppercase', letterSpacing:.5, marginBottom:5 }}>
                  Phone Number
                </div>
                <input
                  style={{ width:'100%', background:'var(--panel-bg)', border:'1px solid var(--border)', borderRadius:5, padding:'8px 10px', fontSize:13, fontWeight:600, color:'var(--t1)' }}
                  placeholder="e.g. 9876543210 (optional)"
                  value={custPhone}
                  onChange={e => setCustPhone(e.target.value)}
                />
              </div>
            </div>

            {/* Plan selection */}
            <div style={{ fontSize:11, fontWeight:700, color:'var(--t3)', textTransform:'uppercase', letterSpacing:.5, marginBottom:8 }}>Select Plan</div>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:8, marginBottom:12 }}>
              {PLANS.map(p => (
                <div
                  key={p.id}
                  onClick={() => { setSelPlan(p.id); setCustomDays('') }}
                  style={{
                    border: `2px solid ${selPlan===p.id ? p.color : 'var(--border)'}`,
                    borderRadius:8, padding:'10px 6px', textAlign:'center', cursor:'pointer',
                    background: selPlan===p.id ? `${p.color}18` : 'var(--panel-bg)',
                    transition:'all .15s',
                  }}
                >
                  <div style={{ fontSize:12, fontWeight:700, color:'var(--t1)' }}>{p.name}</div>
                  <div style={{ fontSize:19, fontWeight:700, color:p.color, margin:'4px 0' }}>{p.price}</div>
                  <div style={{ fontSize:10, fontWeight:600, color:'var(--t4)' }}>{p.days} days</div>
                </div>
              ))}

              {/* Custom days card */}
              <div
                onClick={() => setSelPlan('CUSTOM')}
                style={{
                  border: `2px solid ${selPlan==='CUSTOM' ? '#9333ea' : 'var(--border)'}`,
                  borderRadius:8, padding:'10px 6px', textAlign:'center', cursor:'pointer',
                  background: selPlan==='CUSTOM' ? '#9333ea18' : 'var(--panel-bg)',
                  transition:'all .15s',
                }}
              >
                <div style={{ fontSize:12, fontWeight:700, color:'var(--t1)' }}>Custom</div>
                <div style={{ fontSize:19, fontWeight:700, color:'#9333ea', margin:'4px 0' }}>Any</div>
                <div style={{ fontSize:10, fontWeight:600, color:'var(--t4)' }}>Set days</div>
              </div>
            </div>

            {/* Custom days input — shown only when Custom selected */}
            {selPlan === 'CUSTOM' && (
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:10, marginBottom:14, padding:14, background:'#9333ea12', border:'2px solid #9333ea', borderRadius:8 }}>
                <div>
                  <div style={{ fontSize:11, fontWeight:700, color:'#9333ea', textTransform:'uppercase', letterSpacing:.5, marginBottom:5 }}>
                    <Calendar size={10} style={{ marginRight:3, verticalAlign:'middle' }}/>
                    Number of Days *
                  </div>
                  <input
                    type="number"
                    min="1" max="3650"
                    style={{ width:'100%', background:'var(--panel-bg)', border:'2px solid #9333ea', borderRadius:5, padding:'8px 10px', fontSize:16, fontWeight:700, color:'var(--t1)' }}
                    placeholder="e.g. 15, 45, 180"
                    value={customDays}
                    onChange={e => setCustomDays(e.target.value)}
                    autoFocus
                  />
                  {customDays && (
                    <div style={{ fontSize:11, color:'#9333ea', fontWeight:700, marginTop:4 }}>
                      📅 Expires: {fmtDate(new Date(Date.now() + parseInt(customDays||0)*86400000))}
                    </div>
                  )}
                </div>
                <div>
                  <div style={{ fontSize:11, fontWeight:700, color:'var(--t3)', textTransform:'uppercase', letterSpacing:.5, marginBottom:5 }}>
                    Price (optional)
                  </div>
                  <input
                    style={{ width:'100%', background:'var(--panel-bg)', border:'1px solid var(--border)', borderRadius:5, padding:'8px 10px', fontSize:14, fontWeight:700, color:'var(--t1)' }}
                    placeholder="e.g. ₹150"
                    value={custPrice}
                    onChange={e => setCustPrice(e.target.value)}
                  />
                  <div style={{ fontSize:11, color:'var(--t4)', fontWeight:600, marginTop:4 }}>
                    For your records only
                  </div>
                </div>
              </div>
            )}

            {/* Generate button */}
            <button
              onClick={handleGenerate}
              disabled={selPlan === 'CUSTOM' && !customDays}
              style={{ width:'100%', background: selPlan==='CUSTOM' ? '#9333ea' : 'var(--red)', border:'none', color:'#fff', borderRadius:7, padding:'12px', fontSize:15, fontWeight:700, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:8, opacity: (selPlan==='CUSTOM' && !customDays) ? .5 : 1 }}
            >
              <RefreshCw size={15}/>
              {selPlan === 'CUSTOM'
                ? customDays ? `Generate Key — ${customDays} Days` : 'Enter days above'
                : `Generate ${PLANS.find(p=>p.id===selPlan)?.name} Key`
              }
            </button>

            {/* Generated key display */}
            {genKey && (
              <div style={{ marginTop:16, background:'var(--panel-bg)', border:'2px solid var(--red)', borderRadius:8, padding:14 }}>
                <div style={{ fontSize:11, fontWeight:700, color:'var(--red)', textTransform:'uppercase', letterSpacing:1, marginBottom:8 }}>
                  ✓ Key Generated — Send this to customer
                </div>
                <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:8 }}>
                  <code style={{ flex:1, fontSize:15, fontWeight:700, color:'var(--t1)', background:'var(--app-bg)', padding:'10px 12px', borderRadius:5, letterSpacing:1.5, border:'1px solid var(--border)' }}>
                    {genKey}
                  </code>
                  <button
                    onClick={handleCopy}
                    style={{ background: copied ? '#0d7a0d' : 'var(--sel-bg)', border:'none', color:'#fff', padding:'10px 14px', borderRadius:5, cursor:'pointer', fontWeight:700, fontSize:13, display:'flex', alignItems:'center', gap:5, flexShrink:0 }}
                  >
                    {copied ? <><Check size={13}/>Copied!</> : <><Copy size={13}/>Copy</>}
                  </button>
                </div>
                <div style={{ fontSize:12, color:'var(--t3)', fontWeight:600 }}>
                  📅 Expires: <strong>{genExpiry}</strong>
                  &nbsp;·&nbsp;
                  👤 {custName || 'No name'}
                  &nbsp;·&nbsp;
                  📞 {custPhone || 'No phone'}
                </div>
              </div>
            )}

            {/* Divider */}
            <div style={{ borderTop:'1px solid var(--border)', margin:'20px 0 14px' }}/>

            {/* Verify key section */}
            <div style={{ fontSize:13, fontWeight:700, color:'var(--t3)', textTransform:'uppercase', letterSpacing:1, marginBottom:10, display:'flex', alignItems:'center', gap:6 }}>
              <Shield size={13}/>Verify a Key
            </div>
            <div style={{ display:'flex', gap:8 }}>
              <input
                style={{ flex:1, background:'var(--panel-bg)', border:'1px solid var(--border)', borderRadius:5, padding:'8px 12px', fontSize:13, fontWeight:700, color:'var(--t1)', letterSpacing:.5 }}
                placeholder="Paste any key to verify…"
                value={verifyKey}
                onChange={e => setVerifyKey(e.target.value.toUpperCase())}
                onKeyDown={e => e.key==='Enter' && handleVerify()}
              />
              <button onClick={handleVerify} style={{ background:'var(--t3)', border:'none', color:'#fff', padding:'8px 16px', borderRadius:5, cursor:'pointer', fontWeight:700, fontSize:13 }}>
                Check
              </button>
            </div>
            {verifyResult && (
              <div style={{ marginTop:10, padding:'10px 14px', borderRadius:6, border:`1px solid ${verifyResult.valid ? '#8fd4a8' : '#faa'}`, background: verifyResult.valid ? '#f0fff5' : '#fff5f5', fontSize:13, fontWeight:700, color: verifyResult.valid ? '#006a2a' : '#cc0000', display:'flex', alignItems:'center', gap:8 }}>
                {verifyResult.valid ? <CheckCircle size={14}/> : <AlertTriangle size={14}/>}
                {verifyResult.valid
                  ? `✓ Valid — ${verifyResult.plan} · Expires ${new Date(verifyResult.expiresAt).toLocaleDateString('en-IN')}`
                  : `✗ Invalid — ${verifyResult.message}`}
              </div>
            )}
          </div>

          {/* RIGHT: History */}
          <div style={{ width:320, display:'flex', flexDirection:'column', overflow:'hidden' }}>
            <div style={{ padding:'14px 16px', borderBottom:'1px solid var(--border)', display:'flex', alignItems:'center', justifyContent:'space-between', flexShrink:0, background:'var(--panel-bg)' }}>
              <span style={{ fontSize:13, fontWeight:700, color:'var(--t1)', display:'flex', alignItems:'center', gap:6 }}>
                <Calendar size={13}/>History ({history.length})
              </span>
              {history.length > 0 && (
                <button onClick={clearHistory} style={{ background:'none', border:'none', color:'var(--t4)', cursor:'pointer', fontSize:12, fontWeight:700 }}>
                  Clear All
                </button>
              )}
            </div>

            <div style={{ flex:1, overflowY:'auto', padding:12 }}>
              {history.length === 0 && (
                <div style={{ textAlign:'center', color:'var(--t4)', fontSize:13, fontWeight:700, padding:'30px 0' }}>
                  No keys generated yet.<br/>Generated keys will appear here.
                </div>
              )}
              {history.map((entry, i) => (
                <div key={i} style={{ background:'var(--panel-bg)', border:'1px solid var(--border)', borderRadius:7, padding:10, marginBottom:8 }}>
                  <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:5 }}>
                    <span style={{
                      fontSize:11, fontWeight:700,
                      color:      entry.plan?.includes('Custom') ? '#9333ea' : 'var(--red)',
                      background: entry.plan?.includes('Custom') ? '#9333ea15' : 'var(--red-pale)',
                      padding:'2px 7px', borderRadius:10
                    }}>
                      {entry.plan}{entry.days && !entry.plan?.includes('Custom') ? ` · ${entry.days}d` : ''}
                    </span>
                    <span style={{ fontSize:10, color:'var(--t4)', fontWeight:600 }}>
                      {new Date(entry.date).toLocaleDateString('en-IN')}
                    </span>
                  </div>
                  <code style={{ fontSize:11, fontWeight:700, color:'var(--t2)', display:'block', marginBottom:5, letterSpacing:.5, wordBreak:'break-all' }}>
                    {entry.key}
                  </code>
                  <div style={{ fontSize:11, color:'var(--t3)', fontWeight:600 }}>
                    👤 {entry.customer} &nbsp;·&nbsp; 📞 {entry.phone}
                  </div>
                  <div style={{ fontSize:11, color:'var(--t4)', fontWeight:600, marginTop:2 }}>
                    📅 Expires: {new Date(entry.expiry).toLocaleDateString('en-IN')}
                  </div>
                  <button
                    onClick={() => { navigator.clipboard.writeText(entry.key) }}
                    style={{ marginTop:6, width:'100%', background:'var(--app-bg)', border:'1px solid var(--border)', borderRadius:4, padding:'4px', fontSize:11, fontWeight:700, color:'var(--t3)', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:4 }}
                  >
                    <Copy size={10}/>Copy Key
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div style={{ padding:'8px 20px', background:'var(--red)', display:'flex', alignItems:'center', justifyContent:'space-between', flexShrink:0 }}>
          <span style={{ fontSize:11, fontWeight:700, color:'rgba(255,255,255,.7)' }}>
            🔒 Admin Panel — Keep this password confidential
          </span>
          <span style={{ fontSize:11, fontWeight:700, color:'rgba(255,255,255,.7)' }}>
            © Radnus Mobiles (P) Ltd.
          </span>
        </div>
      </div>
    </div>
  )
}