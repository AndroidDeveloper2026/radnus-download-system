// src/components/FilmInfo.jsx
function fmtSize(bytes) {
  if (!bytes || bytes === 0) return '—'
  const mb = bytes / (1024 * 1024)
  return mb >= 1 ? `${mb.toFixed(1)} MB` : `${(bytes/1024).toFixed(0)} KB`
}

export default function FilmInfo({ info }) {
  // Determine what rows to show based on type
  let rows = []
  let headerLabel = 'Information'

  if (!info) {
    rows = [['FILM','—'],['ACTOR','—'],['MUSIC','—'],['SINGER','—'],['YEAR','—']]
    headerLabel = 'Film Information'
  } else if (info.type === 'song') {
    headerLabel = 'Song Information'
    rows = [
      ['SONG',   info.label  || '—'],
      ['FILM',   info.film   || '—'],
      ['ACTOR',  info.actor  || '—'],
      ['MUSIC',  info.music  || '—'],
      ['SINGER', info.singer || '—'],
      ['WRITER', info.writer || '—'],
      ['YEAR',   info.year   || '—'],
      ['SIZE',   fmtSize(info.size)],
    ]
  } else if (info.type === 'film') {
    headerLabel = 'Film Information'
    rows = [
      ['FILM',   info.name   || info.label || '—'],
      ['ACTOR',  info.actor  || '—'],
      ['MUSIC',  info.music  || '—'],
      ['SINGER', info.singer || '—'],
      ['YEAR',   info.year   || '—'],
    ]
  } else if (info.type === 'actor') {
    headerLabel = 'Actor'
    rows = [['ACTOR', info.label || '—']]
  } else if (info.type === 'singer') {
    headerLabel = 'Singer'
    rows = [['SINGER', info.label || '—']]
  } else if (info.type === 'music') {
    headerLabel = 'Music Director'
    rows = [['MUSIC', info.label || '—']]
  } else if (info.type === 'writer') {
    headerLabel = 'Writer'
    rows = [['WRITER', info.label || '—']]
  } else if (info.type === 'year') {
    headerLabel = 'Year'
    rows = [['YEAR', info.label || '—']]
  } else if (info.type === 'playlist' || info.type === 'category') {
    headerLabel = info.type === 'playlist' ? 'Playlist' : 'Category'
    rows = [['NAME', info.label || '—']]
  }

  return (
    <div className="film-info">
      <div className="fi-hdr">{headerLabel}</div>
      <div className="fi-grid">
        {rows.map(([k, v]) => (
          <div key={k} style={{ display:'contents' }}>
            <span className="fi-k">{k}</span>
            <span className="fi-v" title={v}>: {v}</span>
          </div>
        ))}
      </div>
    </div>
  )
}