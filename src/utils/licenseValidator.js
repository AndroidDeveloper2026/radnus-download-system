// src/utils/licenseValidator.js
// License key format: RDS-XXXX-XXXX-XXXX
// Demo keys: any key containing "DEMO" always works for testing

const SECRET  = 'RDS_ELITE_2024'

// Plan codes embedded in the key
const PLAN_MAP = {
  'A3': { name:'3 Months', days:90  },
  'B6': { name:'6 Months', days:180 },
  'CY': { name:'1 Year',   days:365 },
}

// ─── Validate a license key ───────────────────────────────────────────────────
export function validateKey(key) {
  if (!key || typeof key !== 'string') {
    return { valid:false, message:'No key provided.' }
  }

  const clean = key.trim().toUpperCase()

  // ── DEMO MODE: any key containing "DEMO" → always valid, 1 year ──────────
  if (clean.includes('DEMO')) {
    const expiresAt = new Date()
    expiresAt.setFullYear(expiresAt.getFullYear() + 1)
    return {
      valid:     true,
      plan:      '1 Year (Demo)',
      planId:    'CY',
      expiresAt: expiresAt.toISOString(),
      message:   'Demo license — valid for 1 year.',
    }
  }

  // ── Must start with RDS- ──────────────────────────────────────────────────
  if (!clean.startsWith('RDS-')) {
    return { valid:false, message:'Key must start with RDS-' }
  }

  const parts = clean.split('-')
  if (parts.length !== 4) {
    return { valid:false, message:'Key must have format RDS-XXXX-XXXX-XXXX' }
  }

  // parts[1] = planCode(2) + year(4)   e.g. "A32026"
  // parts[2] = month(2)+day(2)+cs(2)   e.g. "031622"
  // parts[3] = cs(4)                   e.g. "AB12"
  const seg1 = parts[1]
  const seg2 = parts[2]
  const seg3 = parts[3]

  const planCode = seg1.slice(0, 2)
  const yearStr  = seg1.slice(2, 6)
  const monthStr = seg2.slice(0, 2)
  const dayStr   = seg2.slice(2, 4)
  const csGiven  = seg2.slice(4, 6) + seg3

  // Validate plan code
  const plan = PLAN_MAP[planCode]
  if (!plan) {
    return {
      valid:   false,
      message: `Unknown plan code "${planCode}". Valid plans: A3 (3 months), B6 (6 months), CY (1 year).`,
    }
  }

  // Validate date
  const yearNum  = parseInt(yearStr,  10)
  const monthNum = parseInt(monthStr, 10)
  const dayNum   = parseInt(dayStr,   10)
  if (isNaN(yearNum) || isNaN(monthNum) || isNaN(dayNum) ||
      monthNum < 1 || monthNum > 12 || dayNum < 1 || dayNum > 31) {
    return { valid:false, message:'Invalid date encoded in key.' }
  }

  // Validate checksum
  const expectedCS = simpleHash(`${planCode}${yearStr}${monthStr}${dayStr}${SECRET}`)
  if (csGiven !== expectedCS.slice(0, 6)) {
    return { valid:false, message:'License key checksum is invalid. Please check for typos.' }
  }

  // Check expiry
  const expiresAt = new Date(`${yearStr}-${monthStr.padStart(2,'0')}-${dayStr.padStart(2,'0')}T23:59:59.000Z`)
  if (isNaN(expiresAt.getTime())) {
    return { valid:false, message:'Could not parse expiry date.' }
  }
  if (expiresAt < new Date()) {
    return { valid:false, message:`This license expired on ${expiresAt.toLocaleDateString()}.` }
  }

  return {
    valid:     true,
    plan:      plan.name,
    planId:    planCode,
    expiresAt: expiresAt.toISOString(),
    message:   `Valid — expires ${expiresAt.toLocaleDateString()}`,
  }
}

// ─── Generate a license key (for admin use) ──────────────────────────────────
export function generateKey(planCode, expiryDate) {
  // planCode = 'A3' | 'B6' | 'CY'
  // expiryDate = Date object
  const y = String(expiryDate.getFullYear())
  const m = String(expiryDate.getMonth() + 1).padStart(2, '0')
  const d = String(expiryDate.getDate()).padStart(2, '0')
  const cs = simpleHash(`${planCode}${y}${m}${d}${SECRET}`)
  return `RDS-${planCode}${y}-${m}${d}${cs.slice(0,2)}-${cs.slice(2,6)}`
}

// ─── Check if a stored license is still active ───────────────────────────────
export function isLicenseActive(license) {
  if (!license) return false
  if (license.is_active !== 1 && license.is_active !== true) return false
  return new Date(license.expires_at) > new Date()
}

// ─── Days remaining on a license ─────────────────────────────────────────────
export function daysRemaining(license) {
  if (!license) return 0
  const diff = new Date(license.expires_at) - new Date()
  return Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)))
}

// ─── Internal hash ────────────────────────────────────────────────────────────
function simpleHash(str) {
  let h = 5381
  for (let i = 0; i < str.length; i++) {
    h = ((h << 5) + h) ^ str.charCodeAt(i)
    h = h >>> 0
  }
  return h.toString(16).toUpperCase().padStart(8, '0')
}