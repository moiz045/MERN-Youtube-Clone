import api from "./api";

export const authService = {
  register: (formData) =>
    api.post("/users/register", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),

  login: (credentials) => api.post("/users/login", credentials),

  logout: () => api.post("/users/logout"),

  refreshToken: () => api.post("/users/refreshtoken"),

  getProfile: () => api.get("/users/user-profile"),

  updateProfile: (data) => api.patch("/users/update-profile", data),

  changePassword: (data) => api.post("/users/change-password", data),

  changeAvatar: (formData) =>
    api.patch("/users/avatar", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),

  changeCoverImage: (formData) =>
    api.patch("/users/cover-image", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),

  getChannelProfile: (username) => api.get(`/users/channel/${username}`),

  getWatchHistory: () => api.get("/users/watch-history"),

  addToWatchHistory: (videoId) => api.post(`/users/watch-history/${videoId}`),

  getWatchLater: () => api.get("/users/watch-later"),

  toggleWatchLater: (videoId) => api.patch(`/users/watch-later/${videoId}`),
};
