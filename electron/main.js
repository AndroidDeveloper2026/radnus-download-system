/**
 * electron/main.js — RDS Elite v1.0
 * Audio: custom rds-audio:// protocol streams files directly (no base64 overhead)
 * Performance: pre-built indexes at startup
 */

const { app, BrowserWindow, ipcMain, dialog, protocol, net } = require('electron')
const path = require('path')
const fs   = require('fs')
const url  = require('url')

let mainWindow
const isDev = process.env.NODE_ENV === 'development'

// ─── Data + Indexes ───────────────────────────────────────────────────────────
let SONGS     = []
let PLAYLISTS = {}
const IDX = { filter:{}, actor:{}, music:{}, singer:{}, writer:{}, year:{}, film:{} }

function loadData() {
  try {
    const sf = path.join(__dirname, '../Songsdata.json')
    const pf = path.join(__dirname, '../Playlistdata.json')
    if (fs.existsSync(sf)) {
      SONGS = JSON.parse(fs.readFileSync(sf, 'utf-8'))
      console.log('[RDS] Songs:', SONGS.length)
      buildIndexes()
    }
    if (fs.existsSync(pf)) {
      PLAYLISTS = JSON.parse(fs.readFileSync(pf, 'utf-8'))
      console.log('[RDS] Playlists:', Object.keys(PLAYLISTS).length)
    }
  } catch(e) { console.error('[RDS] Load error:', e.message) }
}

function buildIndexes() {
  console.time('[RDS] Index')
  for (const f of Object.keys(IDX)) IDX[f] = {}
  for (let i = 0; i < SONGS.length; i++) {
    const s = SONGS[i]
    for (const f of Object.keys(IDX)) {
      const v = (s[f] || '').trim()
      if (v) { if (!IDX[f][v]) IDX[f][v] = []; IDX[f][v].push(i) }
    }
  }
  console.timeEnd('[RDS] Index')
}

function toSong(s, i) {
  return {
    id: parseInt(s.id)||(i+1), name:s.name||'', film_name:s.film||'',
    actor:s.actor||'', music:s.music||'', singer:s.singer||'',
    writer:s.writer||'', file_path:s.file||'', year:s.year||'',
    filter:s.filter||'', size:s.size||0, duration:'',
  }
}

function queryIdx(field, value) {
  return (IDX[field]?.[value.trim()] || []).map(i => toSong(SONGS[i], i))
}

// ─── Local DB ─────────────────────────────────────────────────────────────────
let DB = null, dbFile = null
function loadDB() {
  if (DB) return DB
  dbFile = path.join(app.getPath('userData'), 'rds_elite.json')
  const empty = { user_playlists:[], license:[], driveMap:{from:'Y:',to:'Y:'}, _seq:{up:0,lic:0} }
  try { DB = fs.existsSync(dbFile) ? JSON.parse(fs.readFileSync(dbFile,'utf-8')) : empty }
  catch(_) { DB = empty }
  DB.user_playlists = DB.user_playlists||[]; DB.license=DB.license||[]
  DB.driveMap=DB.driveMap||{from:'Y:',to:'Y:'}; DB._seq=DB._seq||{up:0,lic:0}
  return DB
}
function saveDB() { if(DB&&dbFile) fs.writeFileSync(dbFile,JSON.stringify(DB,null,2),'utf-8') }
function nextId(k){ DB._seq[k]=(DB._seq[k]||0)+1; return DB._seq[k] }

function remapPath(fp) {
  if (!fp) return fp
  loadDB()
  const {from,to} = DB.driveMap||{from:'Y:',to:'Y:'}
  if (from&&to&&fp.toUpperCase().startsWith(from.toUpperCase()))
    return to + fp.slice(from.length)
  return fp
}

// ─── Register custom audio protocol BEFORE app ready ─────────────────────────
// rds-audio://play?f=<base64-encoded-path>
// This streams the file directly with proper Range support for seeking
protocol.registerSchemesAsPrivileged([
  { scheme:'rds-audio', privileges:{ stream:true, bypassCSP:true, corsEnabled:true, supportFetchAPI:true } }
])

// ─── Window ───────────────────────────────────────────────────────────────────
function createWindow() {
  mainWindow = new BrowserWindow({
    width:1280, height:780, minWidth:960, minHeight:640,
    frame:false, resizable:true, backgroundColor:'#ffffff',
    webPreferences: {
      preload:path.join(__dirname,'preload.js'),
      contextIsolation:true, nodeIntegration:false, sandbox:false, webSecurity:false,
    },
  })
  isDev ? mainWindow.loadURL('http://localhost:5173')
        : mainWindow.loadFile(path.join(__dirname,'../dist/index.html'))
}

app.whenReady().then(() => {
  loadData()
  loadDB()

  // Register the streaming audio protocol handler
  protocol.handle('rds-audio', (request) => {
    try {
      const reqUrl  = new URL(request.url)
      const encoded = reqUrl.searchParams.get('f')
      if (!encoded) return new Response('No file param', {status:400})

      const filePath = remapPath(Buffer.from(encoded, 'base64').toString('utf-8'))
      if (!filePath || !fs.existsSync(filePath)) {
        return new Response(`File not found: ${filePath}`, {status:404})
      }

      const stat     = fs.statSync(filePath)
      const fileSize = stat.size
      const ext      = filePath.toLowerCase().split('.').pop()
      const mimeMap  = { mp3:'audio/mpeg', m4a:'audio/mp4', aac:'audio/aac', flac:'audio/flac', wav:'audio/wav', ogg:'audio/ogg', mp4:'audio/mp4' }
      const mime     = mimeMap[ext] || 'audio/mpeg'

      // Handle range requests for seeking
      const rangeHeader = request.headers.get('range')
      if (rangeHeader) {
        const [startStr, endStr] = rangeHeader.replace('bytes=','').split('-')
        const start = parseInt(startStr, 10)
        const end   = endStr ? parseInt(endStr, 10) : fileSize - 1
        const chunkSize = end - start + 1
        const buf   = Buffer.alloc(chunkSize)
        const fd    = fs.openSync(filePath, 'r')
        fs.readSync(fd, buf, 0, chunkSize, start)
        fs.closeSync(fd)
        return new Response(buf, {
          status:206,
          headers: {
            'Content-Type':   mime,
            'Content-Range':  `bytes ${start}-${end}/${fileSize}`,
            'Accept-Ranges':  'bytes',
            'Content-Length': String(chunkSize),
          }
        })
      }

      // Full file
      const buf = fs.readFileSync(filePath)
      return new Response(buf, {
        status:200,
        headers: {
          'Content-Type':   mime,
          'Content-Length': String(fileSize),
          'Accept-Ranges':  'bytes',
        }
      })
    } catch(e) {
      console.error('[RDS] Audio protocol error:', e.message)
      return new Response(e.message, {status:500})
    }
  })

  createWindow()
})
app.on('window-all-closed', ()=>{ if(process.platform!=='darwin') app.quit() })
app.on('activate', ()=>{ if(!BrowserWindow.getAllWindows().length) createWindow() })

function handle(ch, fn) { try{ipcMain.removeHandler(ch)}catch(_){} ipcMain.handle(ch,fn) }

// ─── IPC: Window ──────────────────────────────────────────────────────────────
handle('window-minimize', ()=>mainWindow.minimize())
handle('window-maximize', ()=>mainWindow.isMaximized()?mainWindow.unmaximize():mainWindow.maximize())
handle('window-close',    ()=>mainWindow.close())

// ─── IPC: Get audio URL (returns rds-audio:// URL for direct streaming) ──────
handle('get-audio-url', (_, filePath) => {
  if (!filePath) return null
  const mapped  = remapPath(filePath)
  if (!fs.existsSync(mapped)) {
    // Try alternate extensions
    const exts = ['.mp3','.MP3','.m4a','.aac','.wav','.ogg','.flac']
    const base  = mapped.replace(/\.[^.]+$/, '')
    for (const ext of exts) {
      if (fs.existsSync(base+ext)) {
        const encoded = Buffer.from(base+ext,'utf-8').toString('base64')
        return `rds-audio://play?f=${encoded}`
      }
    }
    return null  // file genuinely not found
  }
  const encoded = Buffer.from(mapped,'utf-8').toString('base64')
  return `rds-audio://play?f=${encoded}`
})

handle('file-exists', (_,fp) => { try{return fp&&fs.existsSync(remapPath(fp))}catch(_){return false} })

// ─── IPC: Drive map ───────────────────────────────────────────────────────────
handle('get-drive-map', ()=>{ loadDB(); return DB.driveMap })
handle('set-drive-map', (_,{from,to})=>{ loadDB(); DB.driveMap={from,to}; saveDB(); return true })
handle('browse-folder', async ()=>{
  const r = await dialog.showOpenDialog(mainWindow,{properties:['openDirectory'],title:'Select RDS-ELITE (AUDIO) drive — e.g. F:\\'})
  if (r.canceled) return null
  const chosen = r.filePaths[0]
  const drive  = chosen.match(/^([a-zA-Z]:)/)?.[1]
  if (drive) { loadDB(); DB.driveMap={from:'Y:',to:drive}; saveDB() }
  return chosen
})

// ─── IPC: Sidebar ─────────────────────────────────────────────────────────────
handle('get-sidebar-data', ()=>{
  const playlistNames = Object.keys(PLAYLISTS).sort((a,b)=>a.localeCompare(b))
  const userPlaylists = (loadDB().user_playlists||[]).map(p=>({id:p.id,name:p.name}))
  const filterCounts  = {}
  for(const [v,idxs] of Object.entries(IDX.filter)) filterCounts[v]=idxs.length
  return {playlistNames,userPlaylists,filterCounts}
})

handle('get-category-values', (_,cat)=>{
  const idx = IDX[cat]; if(!idx) return []
  const arr = Object.keys(idx)
  return cat==='year' ? arr.filter(y=>y&&y!=='0').sort((a,b)=>parseInt(b)-parseInt(a)) : arr.sort((a,b)=>a.localeCompare(b))
})

// ─── IPC: Films & Songs ───────────────────────────────────────────────────────
handle('get-films', (_,filters={})=>{
  const q=((filters.search||'')).toLowerCase(), first=!!filters.firstLetter
  const filmMap={}
  for(const [name,idxs] of Object.entries(IDX.film)){
    if(q&&(first?!name.toLowerCase().startsWith(q):!name.toLowerCase().includes(q))) continue
    const s=SONGS[idxs[0]]
    filmMap[name]={name,actor:s.actor||'',music:s.music||'',singer:s.singer||'',year:s.year||''}
  }
  return Object.values(filmMap).sort((a,b)=>a.name.localeCompare(b.name))
})
handle('get-songs-for-film', (_,n) => queryIdx('film',n))
handle('get-songs-by',       (_,{field,value}) => field&&value?queryIdx(field,value):[])

handle('get-playlist-songs', (_,name)=>{
  const list=PLAYLISTS[name]||[]
  return list.map((s,i)=>{
    const sid=parseInt(s.id)
    const full=SONGS.find(x=>parseInt(x.id)===sid)
    return full ? toSong(full,i) : {id:sid||(i+1),name:s.name,file_path:s.file,film_name:'',actor:'',music:'',singer:'',writer:'',year:'',size:s.size||0,duration:''}
  })
})

// ─── IPC: Global search ───────────────────────────────────────────────────────
handle('global-search', (_,query)=>{
  if(!query||query.length<2) return {songs:[],playlists:[]}
  const q = query.toLowerCase()
  // Search songs by name or film
  const songs = SONGS.filter(s=>
    s.name.toLowerCase().includes(q) || (s.film||'').toLowerCase().includes(q) ||
    (s.actor||'').toLowerCase().includes(q) || (s.singer||'').toLowerCase().includes(q)
  ).slice(0,100).map(toSong)
  // Search playlists
  const playlists = Object.keys(PLAYLISTS).filter(n=>n.toLowerCase().includes(q)).slice(0,20)
  return {songs, playlists}
})

// ─── IPC: User playlists ──────────────────────────────────────────────────────
handle('get-user-playlists',      ()          => loadDB().user_playlists||[])
handle('get-user-playlist-songs', (_,id)      => { loadDB(); const p=DB.user_playlists.find(x=>x.id===id); return p?p.songs||[]:[] })
handle('create-user-playlist',    (_,{name,songs})=>{
  loadDB()
  const ex=DB.user_playlists.find(p=>p.name===name)
  if(ex){ex.songs=songs||[];saveDB();return ex.id}
  const id=nextId('up')
  DB.user_playlists.push({id,name,songs:songs||[],created_at:new Date().toISOString()})
  saveDB();return id
})
handle('delete-user-playlist', (_,id)=>{ loadDB();DB.user_playlists=DB.user_playlists.filter(p=>p.id!==id);saveDB();return true })

// ─── IPC: License ─────────────────────────────────────────────────────────────
handle('license-get', ()=>{ loadDB();const a=DB.license.filter(l=>l.is_active===1);return a.length?a[a.length-1]:null })
handle('license-activate', (_,{key,plan,expiresAt})=>{
  loadDB();DB.license.forEach(l=>{l.is_active=0})
  DB.license.push({id:nextId('lic'),key,plan,activated_at:new Date().toISOString(),expires_at:expiresAt,is_active:1})
  saveDB();return {success:true}
})
handle('license-deactivate', ()=>{ loadDB();DB.license.forEach(l=>{l.is_active=0});saveDB();return true })

// Legacy stubs
;['db-get-films','db-get-playlists','db-get-playlist-songs','scan-folder','db-add-film',
  'db-delete-film','db-get-songs','db-add-song','db-add-songs-bulk','db-create-playlist',
  'db-delete-playlist','db-add-to-playlist','db-remove-from-playlist','get-playlist-names',
  'read-audio-file','read-rds-file',
].forEach(ch=>handle(ch,()=>null))