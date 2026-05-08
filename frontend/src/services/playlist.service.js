import api from "./api";

export const playlistService = {
  createPlaylist: (data) => api.post("/playlists", data),
  getPlaylistById: (playlistId) => api.get(`/playlists/${playlistId}`),
  updatePlaylist: (playlistId, data) =>
    api.patch(`/playlists/${playlistId}`, data),
  deletePlaylist: (playlistId) => api.delete(`/playlists/${playlistId}`),
  addVideoToPlaylist: (videoId, playlistId) =>
    api.patch(`/playlists/add/${videoId}/${playlistId}`),
  removeVideoFromPlaylist: (videoId, playlistId) =>
    api.patch(`/playlists/remove/${videoId}/${playlistId}`),
  getUserPlaylists: (userId) => api.get(`/playlists/user/${userId}`),
};
