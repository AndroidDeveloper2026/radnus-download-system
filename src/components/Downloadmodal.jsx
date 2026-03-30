// src/components/DownloadModal.jsx
import { useState, useEffect, useCallback } from 'react'
import { X, Download, FolderOpen, Check, AlertTriangle,
         SkipForward, Music, Loader } from 'lucide-react'

export default function DownloadModal({ songs = [], contextLabel = '', onClose }) {
  const [destFolder,     setDestFolder]     = useState('')
  const [createSubFolder,setCreateSubFolder]= useState(true)
  const [subFolderName,  setSubFolderName]  = useState(contextLabel || 'RDS Download')
  const [downloading,    setDownloading]    = useState(false)
  const [done,           setDone]           = useState(false)
  const [progress,       setProgress]       = useState(null)
  // { current, total, song, status, success, failed, skipped }
  const [finalResult,    setFinalResult]    = useState(null)

  // Clean up listener on unmount
  useEffect(() => {
    return () => {
      if (window.electronAPI?.offDownloadProgress) {
        window.electronAPI.offDownloadProgress()
      }
    }
  }, [])

  const handleBrowse = async () => {
    if (!window.electronAPI) return
    const folder = await window.electronAPI.browseDownloadFolder()
    if (folder) setDestFolder(folder)
  }

  const handleDownload = async () => {
    if (!destFolder) { alert('Please select a download folder first.'); return }
    if (!songs.length) { alert('No songs to download.'); return }

    setDownloading(true)
    setDone(false)
    setProgress({ current:0, total:songs.length, song:'Starting…', status:'', success:0, failed:0, skipped:0 })

    // Listen for per-song progress updates
    window.electronAPI.onDownloadProgress((data) => {
      setProgress(data)
    })

    try {
      const result = await window.electronAPI.downloadSongs({
        songs,
        destFolder,
        createSubFolder,
        subFolderName: subFolderName.trim() || 'RDS Download',
      })
      setFinalResult(result)
      setDone(true)
    } catch (e) {
      setFinalResult({ error: e.message, success:0, failed:songs.length, skipped:0 })
      setDone(true)
    } finally {
      setDownloading(false)
      window.electronAPI.offDownloadProgress()
    }
  }

  const pct = progress ? Math.round((progress.current / progress.total) * 100) : 0

  return (
    <div className="modal-overlay" onClick={e => !downloading && e.target===e.currentTarget && onClose()}>
      <div className="modal" style={{ width:520 }}>

        {/* Header */}
        <div className="modal-hd">
          <span className="modal-ttl">
            <Download size={16} style={{ marginRight:7, verticalAlign:'middle' }}/>
            Download Songs
          </span>
          {!downloading && <button className="modal-x" onClick={onClose}><X size={16}/></button>}
        </div>

        {/* Song count */}
        <div style={{ display:'flex', alignItems:'center', gap:8, padding:'10px 14px', background:'var(--app-bg)', borderRadius:6, marginBottom:16, border:'1px solid var(--border)' }}>
          <Music size={16} style={{ color:'var(--red)', flexShrink:0 }}/>
          <div>
            <div style={{ fontSize:14, fontWeight:700, color:'var(--t1)' }}>
              {songs.length} songs to download
            </div>
            {contextLabel && (
              <div style={{ fontSize:12, color:'var(--t4)', fontWeight:600 }}>{contextLabel}</div>
            )}
          </div>
          <div style={{ marginLeft:'auto', fontSize:13, fontWeight:700, color:'var(--t3)' }}>
            ~{(songs.reduce((s,x)=>s+(x.size||0),0)/(1024*1024*1024)).toFixed(2)} GB
          </div>
        </div>

        {/* Destination folder */}
        <div className="form-row">
          <label className="form-lbl">
            <FolderOpen size={11} style={{ marginRight:4, verticalAlign:'middle' }}/>
            Download To *
          </label>
          <div style={{ display:'flex', gap:8 }}>
            <input
              className="form-inp"
              placeholder="Click Browse to select folder…"
              value={destFolder}
              readOnly
              style={{ cursor:'pointer' }}
              onClick={handleBrowse}
            />
            <button
              onClick={handleBrowse}
              disabled={downloading}
              style={{ background:'var(--red)', border:'none', color:'#fff', padding:'8px 18px', borderRadius:5, cursor:'pointer', fontSize:13, fontWeight:700, flexShrink:0 }}
            >
              Browse
            </button>
          </div>
        </div>

        {/* Subfolder option */}
        <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:12 }}>
          <input
            type="checkbox"
            id="subfolderCheck"
            checked={createSubFolder}
            onChange={e => setCreateSubFolder(e.target.checked)}
            disabled={downloading}
            style={{ width:16, height:16, accentColor:'var(--red)', cursor:'pointer' }}
          />
          <label htmlFor="subfolderCheck" style={{ fontSize:13, fontWeight:700, color:'var(--t2)', cursor:'pointer' }}>
            Create subfolder inside selected folder
          </label>
        </div>

        {/* Subfolder name */}
        {createSubFolder && (
          <div className="form-row">
            <label className="form-lbl">Subfolder Name</label>
            <input
              className="form-inp"
              placeholder="e.g. Tamil Hits, Anirudh Songs…"
              value={subFolderName}
              onChange={e => setSubFolderName(e.target.value)}
              disabled={downloading}
            />
            {destFolder && (
              <div style={{ fontSize:11, color:'var(--t4)', fontWeight:600, marginTop:4 }}>
                📁 Files will save to: {destFolder}\{subFolderName || 'RDS Download'}\
              </div>
            )}
          </div>
        )}

        {!createSubFolder && destFolder && (
          <div style={{ fontSize:11, color:'var(--t4)', fontWeight:600, marginBottom:12 }}>
            📁 Files will save directly to: {destFolder}\
          </div>
        )}

        {/* Progress section */}
        {(downloading || done) && progress && (
          <div style={{ marginBottom:16 }}>
            {/* Progress bar */}
            <div style={{ height:10, background:'var(--border)', borderRadius:5, overflow:'hidden', marginBottom:8 }}>
              <div style={{
                height:'100%', borderRadius:5, transition:'width .3s',
                width:`${pct}%`,
                background: done
                  ? (finalResult?.failed > 0 ? '#f59e0b' : '#16a34a')
                  : 'linear-gradient(90deg, var(--red-dark), var(--red))'
              }}/>
            </div>

            {/* Stats row */}
            <div style={{ display:'flex', gap:12, marginBottom:8, fontSize:12, fontWeight:700 }}>
              <span style={{ color:'#16a34a', display:'flex', alignItems:'center', gap:3 }}>
                <Check size={12}/>Copied: {progress.success}
              </span>
              <span style={{ color:'#dc2626', display:'flex', alignItems:'center', gap:3 }}>
                <AlertTriangle size={12}/>Failed: {progress.failed}
              </span>
              <span style={{ color:'var(--t4)', display:'flex', alignItems:'center', gap:3 }}>
                <SkipForward size={12}/>Skipped: {progress.skipped}
              </span>
              <span style={{ marginLeft:'auto', color:'var(--t3)' }}>
                {progress.current} / {progress.total}
              </span>
            </div>

            {/* Current song */}
            {!done && (
              <div style={{ fontSize:12, color:'var(--t3)', fontWeight:600, display:'flex', alignItems:'center', gap:6 }}>
                <Loader size={11} style={{ animation:'spin 1s linear infinite' }}/>
                {progress.song}
              </div>
            )}

            {/* Done message */}
            {done && finalResult && (
              <div style={{
                padding:'10px 14px', borderRadius:6, fontWeight:700, fontSize:13,
                background: finalResult.failed === 0 ? '#f0fff4' : '#fffbeb',
                border: `1px solid ${finalResult.failed === 0 ? '#86efac' : '#fcd34d'}`,
                color: finalResult.failed === 0 ? '#16a34a' : '#d97706',
              }}>
                {finalResult.failed === 0
                  ? `✓ All ${finalResult.success} songs downloaded successfully!`
                  : `⚠ ${finalResult.success} copied, ${finalResult.failed} failed, ${finalResult.skipped} skipped`
                }
                {finalResult.targetDir && (
                  <div style={{ fontSize:11, color:'var(--t4)', marginTop:4, fontWeight:600 }}>
                    📁 Saved to: {finalResult.targetDir}
                  </div>
                )}
                {finalResult.errors?.length > 0 && (
                  <div style={{ fontSize:11, color:'#dc2626', marginTop:6, fontWeight:600 }}>
                    Failed files:<br/>
                    {finalResult.errors.slice(0,5).map((e,i) => <div key={i}>• {e}</div>)}
                    {finalResult.errors.length > 5 && <div>...and {finalResult.errors.length-5} more</div>}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Action buttons */}
        <div className="m-row">
          <button className="m-btn" onClick={onClose} disabled={downloading}>
            {done ? 'Close' : 'Cancel'}
          </button>
          {!done && (
            <button
              className="m-btn ok"
              onClick={handleDownload}
              disabled={downloading || !destFolder || !songs.length}
              style={{ display:'flex', alignItems:'center', gap:6 }}
            >
              {downloading
                ? <><Loader size={13}/>Downloading… {pct}%</>
                : <><Download size={13}/>Download {songs.length} Songs</>
              }
            </button>
          )}
          {done && finalResult?.success > 0 && (
            <button
              className="m-btn ok"
              onClick={() => window.electronAPI?.browseDownloadFolder().then(() => {})}
              style={{ display:'flex', alignItems:'center', gap:6 }}
            >
              <FolderOpen size={13}/>Open Folder
            </button>
          )}
        </div>

      </div>
    </div>
  )
}