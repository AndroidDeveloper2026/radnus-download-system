// src/utils/fileScanner.js
// Scans a folder for .rds files and organizes them into film/song structure

/**
 * Call electron to scan a folder and return structured results
 * Expected folder structure:
 *   /MusicFolder/
 *     FilmName (Year)/
 *       01 - SongName.rds
 *       02 - SongName.rds
 *     FilmName2/
 *       SongName.rds
 */
export async function scanMusicFolder(folderPath) {
  if (!window.electronAPI) {
    return { films: [], songs: [], total: 0 }
  }

  const files = await window.electronAPI.scanFolder(folderPath)
  if (!files || files.length === 0) return { films: [], songs: [], total: 0 }

  // Group by parent folder (= film)
  const filmMap = new Map()

  for (const file of files) {
    // file.path like: C:\Music\Mersal (2017)\01 - Aalaporaan.rds
    const parts = file.path.replace(/\\/g, '/').split('/')
    const fileName  = parts[parts.length - 1]           // 01 - Aalaporaan.rds
    const filmFolder = parts[parts.length - 2] || 'Unknown'  // Mersal (2017)

    if (!filmMap.has(filmFolder)) {
      filmMap.set(filmFolder, { folder: filmFolder, songs: [] })
    }

    const trackMatch = fileName.match(/^(\d+)\s*[-–]\s*(.+)\.rds$/i)
    const trackNum   = trackMatch ? parseInt(trackMatch[1]) : 0
    const songName   = trackMatch ? trackMatch[2] : file.name

    filmMap.get(filmFolder).songs.push({
      name:         songName.trim(),
      file_path:    file.path,
      track_number: trackNum,
      format:       'RDS',
      duration:     '0:00',  // Updated after playback
    })
  }

  // Parse film info from folder name
  const films = []
  const allSongs = []

  for (const [folderName, data] of filmMap) {
    const parsed = parseFilmFolder(folderName)
    films.push({ ...parsed, folder_path: folderPath, _songs: data.songs })
    allSongs.push(...data.songs)
  }

  return { films, total: files.length }
}

/**
 * Parse "FilmName (Year)" → { name, year, language }
 */
function parseFilmFolder(folderName) {
  const yearMatch = folderName.match(/\((\d{4})\)/)
  const year = yearMatch ? parseInt(yearMatch[1]) : null
  const name = folderName.replace(/\(\d{4}\)/, '').trim()

  // Guess language from name (simple heuristic — override in UI)
  const tamilIndicators = ['en', 'the', 'a', 'of']
  const lang = guesslanguage(name)

  return { name, year, language: lang, actor: '', music: '', singer: '' }
}

function guesslanguage(name) {
  // Very basic — user can correct in the Add Film form
  return 'tamil'
}

/**
 * Format seconds to MM:SS
 */
export function formatDuration(seconds) {
  if (!seconds || isNaN(seconds)) return '0:00'
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
  return `${m}:${String(s).padStart(2, '0')}`
}

/**
 * Format bytes to human-readable
 */
export function formatBytes(bytes) {
  if (!bytes) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  let i = 0
  let val = bytes
  while (val >= 1024 && i < units.length - 1) { val /= 1024; i++ }
  return `${val.toFixed(1)} ${units[i]}`
}
