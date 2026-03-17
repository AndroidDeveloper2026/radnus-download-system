// src/components/Sidebar.jsx
import { useState, useMemo } from 'react'
import {
  Library, Globe, User, Music2, Calendar, Mic, Pen,
  ListMusic, ChevronRight, ChevronDown,
  Film, Trash2, Search, Loader, Tag, Layers
} from 'lucide-react'

// ── Lazy expandable: Actor, Singer, Music, Writer, Year ───────────────────────
function BrowseSection({ category, label, icon, activeId, onValueClick }) {
  const [open,   setOpen]   = useState(false)
  const [values, setValues] = useState(null)
  const [busy,   setBusy]   = useState(false)
  const [search, setSearch] = useState('')

  async function toggle() {
    setOpen(o => !o)
    if (!open && values === null) {
      setBusy(true)
      try {
        const list = await window.electronAPI.getCategoryValues(category)
        setValues(list || [])
      } catch(e) { setValues([]) }
      setBusy(false)
    }
  }

  const filtered = useMemo(() => {
    if (!values) return []
    if (!search)  return values
    return values.filter(v => v.toLowerCase().includes(search.toLowerCase()))
  }, [values, search])

  return (
    <div>
      <div
        className={`t-node${activeId === `cat_${category}` ? ' sel' : ''}`}
        style={{ paddingLeft:10 }}
        onClick={toggle}
      >
        <span className="t-arr">{open ? <ChevronDown size={10}/> : <ChevronRight size={10}/>}</span>
        <span className="t-ico">{icon}</span>
        <span style={{ flex:1 }}>{label}</span>
        {values !== null && <span className="t-cnt">{values.length}</span>}
      </div>

      {open && (
        <>
          {busy && <div className="sb-loading"><Loader size={11}/>Loading…</div>}

          {!busy && values && values.length > 8 && (
            <div style={{ padding:'4px 8px 5px 10px', borderBottom:'1px solid #eee' }}>
              <input
                className="sb-search-inp"
                placeholder={`Search ${label.toLowerCase()}…`}
                value={search}
                onChange={e => setSearch(e.target.value)}
                onClick={e => e.stopPropagation()}
              />
            </div>
          )}

          {!busy && filtered.map(val => (
            <div
              key={val}
              className={`t-sub${activeId === `${category}__${val}` ? ' sel' : ''}`}
              onClick={() => onValueClick(category, val)}
            >
              <span style={{ flex:1, overflow:'hidden', textOverflow:'ellipsis' }}>{val}</span>
            </div>
          ))}
          {!busy && values && filtered.length === 0 && (
            <div style={{ padding:'4px 26px', fontSize:11, color:'#bbb' }}>
              {search ? 'No match' : 'No data'}
            </div>
          )}
        </>
      )}
    </div>
  )
}

// ── Language group: Tamil → (Tamil New Movies, Tamil Old Movies …) ────────────
function LangGroup({ name, icon, filters, filterCounts, activeId, onFilterClick }) {
  const [open, setOpen] = useState(false)
  const total = filters.reduce((s, f) => s + (filterCounts[f]||0), 0)
  if (total === 0) return null

  return (
    <div>
      <div className="t-node" style={{ paddingLeft:10 }} onClick={() => setOpen(o=>!o)}>
        <span className="t-arr">{open ? <ChevronDown size={10}/> : <ChevronRight size={10}/>}</span>
        <span className="t-ico">{icon}</span>
        <span style={{ flex:1 }}>{name}</span>
        <span className="t-cnt">{total.toLocaleString()}</span>
      </div>

      {open && filters.map(f => {
        const cnt = filterCounts[f] || 0
        if (!cnt) return null
        return (
          <div
            key={f}
            className={`t-sub${activeId === `filter__${f}` ? ' sel' : ''}`}
            onClick={() => onFilterClick(f)}
          >
            <span style={{ flex:1, overflow:'hidden', textOverflow:'ellipsis' }}>{f}</span>
            <span className="t-sub-cnt">{cnt.toLocaleString()}</span>
          </div>
        )
      })}
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════════
const LANG_GROUPS = [
  { name:'Tamil',      icon:<Globe  size={13}/>, filters:['Tamil New Movies','Tamil Middle Movies','Tamil Movie','Tamil Old Movies','Tamil-Album','Tamil Comedy','Tamil-Speach','Gramiya Padalgal','Gaana Songs'] },
  { name:'Hindi',      icon:<Globe  size={13}/>, filters:['Hindi New Movies','Hindi Middle Movies','Hindi Old Movies','Hindi-Album','Hindi-Col'] },
  { name:'Telugu',     icon:<Globe  size={13}/>, filters:['Telugu New Movies','Telugu Middle Movies','Telugu Movie','Telugu Old Movies','Telugu-Album'] },
  { name:'Kannada',    icon:<Globe  size={13}/>, filters:['Kannada New Movies','Kannada Movie','Kannada Middle Movies','Kannada Old Movies','Kannada-Album'] },
  { name:'Malayalam',  icon:<Globe  size={13}/>, filters:['Malayalam New Movies','Malayalam Devotional','Malaysian Album'] },
  { name:'English',    icon:<Globe  size={13}/>, filters:['English','English-Album'] },
  { name:'Devotional', icon:<Tag    size={13}/>, filters:['Tamil Hindu Devotional','Tamil Hindu Devotional - DJ Mix','Tamil Christian Devotional','Tamil Islam Devotional'] },
  { name:'Special',    icon:<Layers size={13}/>, filters:['BGM & Themes','Classical','Instrumental','Ringtone','Karaoke','Remix','Club Collections','Club Mix Ringtone','Rap-Songs','Dialogues','Political songs','Thirukkural','Functions Album','New Varity','Spoken','TNPSC','KaviyaKathaikal','Festival Collection','Samayal','Athu Ethu Athu'] },
]

const BROWSE_CATS = [
  { id:'actor',  label:'Actor',          icon:<User     size={13}/> },
  { id:'music',  label:'Music Director', icon:<Music2   size={13}/> },
  { id:'singer', label:'Singer',         icon:<Mic      size={13}/> },
  { id:'writer', label:'Writer',         icon:<Pen      size={13}/> },
  { id:'year',   label:'Year',           icon:<Calendar size={13}/> },
]

// ══════════════════════════════════════════════════════════════════════════════
export default function Sidebar({
  activeId, onSelectFilms, onValueClick, onFilterClick,
  playlistNames, onSelectPlaylist,
  userPlaylists, onSelectUserPlaylist, onDeleteUserPlaylist,
  filterCounts,
}) {
  const [libOpen,    setLibOpen]    = useState(true)
  const [browseOpen, setBrowseOpen] = useState(false)
  const [plOpen,     setPlOpen]     = useState(true)
  const [myPlOpen,   setMyPlOpen]   = useState(true)
  const [plSearch,   setPlSearch]   = useState('')

  const filteredPl = useMemo(() =>
    plSearch ? playlistNames.filter(n => n.toLowerCase().includes(plSearch.toLowerCase()))
             : playlistNames
  , [playlistNames, plSearch])

  return (
    <div className="sidebar-panel">
      <div className="tree-scroll">

        {/* ══ LIBRARY ══ */}
        <div className="sb-section" onClick={() => setLibOpen(o=>!o)}>
          {libOpen ? <ChevronDown size={11}/> : <ChevronRight size={11}/>}
          <Library size={11} style={{ marginLeft:4 }}/>
          <span style={{ marginLeft:5 }}>LIBRARY</span>
        </div>

        {libOpen && (
          <>
            <div
              className={`t-node${activeId==='allfilms' ? ' sel' : ''}`}
              style={{ paddingLeft:10 }}
              onClick={onSelectFilms}
            >
              <span className="t-arr"><span style={{ width:12, display:'inline-block' }}/></span>
              <span className="t-ico"><Film size={13}/></span>
              All Films
            </div>
            {LANG_GROUPS.map(g => (
              <LangGroup key={g.name} name={g.name} icon={g.icon}
                filters={g.filters} filterCounts={filterCounts}
                activeId={activeId} onFilterClick={onFilterClick}
              />
            ))}
          </>
        )}

        {/* ══ BROWSE BY ══ */}
        <div className="sb-section" onClick={() => setBrowseOpen(o=>!o)}>
          {browseOpen ? <ChevronDown size={11}/> : <ChevronRight size={11}/>}
          <User size={11} style={{ marginLeft:4 }}/>
          <span style={{ marginLeft:5 }}>BROWSE BY</span>
        </div>
        {browseOpen && BROWSE_CATS.map(cat => (
          <BrowseSection key={cat.id} category={cat.id} label={cat.label} icon={cat.icon}
            activeId={activeId} onValueClick={onValueClick}
          />
        ))}

        {/* ══ PLAYLISTS ══ */}
        <div className="sb-section" onClick={() => setPlOpen(o=>!o)}>
          {plOpen ? <ChevronDown size={11}/> : <ChevronRight size={11}/>}
          <ListMusic size={11} style={{ marginLeft:4 }}/>
          <span style={{ marginLeft:5 }}>PLAYLISTS ({playlistNames.length})</span>
        </div>
        {plOpen && (
          <>
            <div className="sb-search-wrap">
              <div style={{ position:'relative' }}>
                <Search size={11} style={{ position:'absolute', left:7, top:'50%', transform:'translateY(-50%)', color:'#bbb', pointerEvents:'none' }}/>
                <input
                  className="sb-search-inp"
                  style={{ paddingLeft:24 }}
                  placeholder="Search playlists…"
                  value={plSearch}
                  onChange={e => setPlSearch(e.target.value)}
                />
              </div>
            </div>
            {filteredPl.map(name => (
              <div
                key={name}
                className={`pl-sidebar-item${activeId===`pl__${name}` ? ' sel' : ''}`}
                onClick={() => onSelectPlaylist(name)}
              >
                <ListMusic size={11} style={{ marginRight:6, flexShrink:0, color:'#cc4444' }}/>
                <span className="pl-sidebar-item-name">{name}</span>
              </div>
            ))}
          </>
        )}

        {/* ══ MY PLAYLISTS ══ */}
        {userPlaylists.length > 0 && (
          <>
            <div className="sb-section" onClick={() => setMyPlOpen(o=>!o)}>
              {myPlOpen ? <ChevronDown size={11}/> : <ChevronRight size={11}/>}
              <ListMusic size={11} style={{ marginLeft:4 }}/>
              <span style={{ marginLeft:5 }}>MY PLAYLISTS ({userPlaylists.length})</span>
            </div>
            {myPlOpen && userPlaylists.map(pl => (
              <div
                key={pl.id}
                className={`pl-sidebar-item${activeId===`upl__${pl.id}` ? ' sel' : ''}`}
                onClick={() => onSelectUserPlaylist(pl)}
              >
                <ListMusic size={11} style={{ marginRight:6, flexShrink:0, color:'#cc4444' }}/>
                <span className="pl-sidebar-item-name">{pl.name}</span>
                <span className="pl-del-btn" title="Delete"
                  onClick={e => { e.stopPropagation(); onDeleteUserPlaylist(pl.id) }}>
                  <Trash2 size={11}/>
                </span>
              </div>
            ))}
          </>
        )}

      </div>
    </div>
  )
}