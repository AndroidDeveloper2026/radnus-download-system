// src/hooks/useLicense.js
import { useState, useEffect, useCallback } from 'react'
import { validateKey, isLicenseActive, daysRemaining } from '../utils/licenseValidator'

export function useLicense() {
  const [license,  setLicense]  = useState(null)
  const [loading,  setLoading]  = useState(true)
  const [isActive, setIsActive] = useState(false)
  const [daysLeft, setDaysLeft] = useState(0)

  const loadLicense = useCallback(async () => {
    setLoading(true)
    try {
      let lic = null
      if (window.electronAPI) {
        lic = await window.electronAPI.getLicense()
      } else {
        const s = localStorage.getItem('rds_license')
        if (s) lic = JSON.parse(s)
      }
      setLicense(lic)
      setIsActive(isLicenseActive(lic))
      setDaysLeft(daysRemaining(lic))
    } catch(e) {
      console.error('License load error:', e)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadLicense() }, [])

  const activate = useCallback(async (key) => {
    // Validate key first (client-side)
    const result = validateKey(key)
    if (!result.valid) return { success:false, message: result.message }

    const licData = { key, plan: result.plan, expiresAt: result.expiresAt }
    try {
      if (window.electronAPI) {
        await window.electronAPI.activateLicense(licData)
      } else {
        const lic = {
          key, plan: result.plan,
          expires_at: result.expiresAt,
          activated_at: new Date().toISOString(),
          is_active: 1,
        }
        localStorage.setItem('rds_license', JSON.stringify(lic))
      }
      await loadLicense()
      return { success:true, message: result.message }
    } catch(e) {
      return { success:false, message: e.message }
    }
  }, [loadLicense])

  const deactivate = useCallback(async () => {
    try {
      if (window.electronAPI) await window.electronAPI.deactivateLicense()
      else localStorage.removeItem('rds_license')
      setLicense(null); setIsActive(false); setDaysLeft(0)
    } catch(e) { console.error(e) }
  }, [])

  return { license, loading, isActive, daysLeft, activate, deactivate, reload:loadLicense }
}