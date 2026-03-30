const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
  minimize: () => ipcRenderer.invoke('window-minimize'),
  maximize: () => ipcRenderer.invoke('window-maximize'),
  close:    () => ipcRenderer.invoke('window-close'),

  getSidebarData:       ()      => ipcRenderer.invoke('get-sidebar-data'),
  getCategoryValues:    (cat)   => ipcRenderer.invoke('get-category-values', cat),
  getSongsBy:           (f)     => ipcRenderer.invoke('get-songs-by', f),
  getFilms:             (f)     => ipcRenderer.invoke('get-films', f),
  getSongsForFilm:      (film)  => ipcRenderer.invoke('get-songs-for-film', film),
  getPlaylistSongs:     (name)  => ipcRenderer.invoke('get-playlist-songs', name),
  globalSearch:         (q)     => ipcRenderer.invoke('global-search', q),

  getAudioUrl:          (fp)    => ipcRenderer.invoke('get-audio-url', fp),
  fileExists:           (fp)    => ipcRenderer.invoke('file-exists', fp),
  browseFolder:         ()      => ipcRenderer.invoke('browse-folder'),
  getDriveMap:          ()      => ipcRenderer.invoke('get-drive-map'),
  setDriveMap:          (d)     => ipcRenderer.invoke('set-drive-map', d),

  getUserPlaylists:     ()      => ipcRenderer.invoke('get-user-playlists'),
  getUserPlaylistSongs: (id)    => ipcRenderer.invoke('get-user-playlist-songs', id),
  createUserPlaylist:   (d)     => ipcRenderer.invoke('create-user-playlist', d),
  deleteUserPlaylist:   (id)    => ipcRenderer.invoke('delete-user-playlist', id),

  getLicense:           ()      => ipcRenderer.invoke('license-get'),
  activateLicense:      (d)     => ipcRenderer.invoke('license-activate', d),
  deactivateLicense:    ()      => ipcRenderer.invoke('license-deactivate'),
  getMachineId:         ()      => ipcRenderer.invoke('get-machine-id'),

  // Download
  browseDownloadFolder: ()      => ipcRenderer.invoke('browse-download-folder'),
  downloadSongs:        (d)     => ipcRenderer.invoke('download-songs', d),
  onDownloadProgress:   (cb)    => ipcRenderer.on('download-progress', (_e, data) => cb(data)),
  offDownloadProgress:  ()      => ipcRenderer.removeAllListeners('download-progress'),
})