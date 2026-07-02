const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // SoundCloud & UI
  searchTracks: (q, limit, offset) => ipcRenderer.invoke('sc:search', { q, limit, offset }),
  searchUsers: (q, limit, offset) => ipcRenderer.invoke('sc:search-users', { q, limit, offset }),
  searchPlaylists: (q, limit, offset) => ipcRenderer.invoke('sc:search-playlists', { q, limit, offset }),
  trendingTracks: (genre, limit) => ipcRenderer.invoke('sc:trending', { genre, limit }),
  userLikes: (username, limit) => ipcRenderer.invoke('sc:user-likes', { username, limit }),
  resolveStream: (transcodingUrl) => ipcRenderer.invoke('sc:resolve-stream', { transcodingUrl }),
  fetchLyrics: (title, artist, durationSec) => ipcRenderer.invoke('lyrics:fetch', { title, artist, durationSec }),

  // Supabase proxy handlers — Database
  saveTracksToSupabase: (data) => ipcRenderer.invoke('save-tracks-to-supabase', data),
  getUserProfile: (data) => ipcRenderer.invoke('get-user-profile', data),
  updateUserProfile: (data) => ipcRenderer.invoke('update-user-profile', data),
  getLikedTracks: (data) => ipcRenderer.invoke('get-liked-tracks', data),
  deleteLikedTrack: (data) => ipcRenderer.invoke('delete-liked-track', data),

  // Supabase proxy handlers — Storage
  uploadProfileImage: (data) => ipcRenderer.invoke('upload-profile-image', data),
});
