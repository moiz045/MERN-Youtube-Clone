import api from "./api";

export const videoService = {
  getAllVideos: (params = {}) => api.get("/videos", { params }),

  getVideoById: (videoId) => api.get(`/videos/${videoId}`),

  publishVideo: (formData, onUploadProgress) =>
    api.post("/videos/publish", formData, {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress,
    }),

  updateVideo: (videoId, data, onUploadProgress) => {
    const formData =
      data instanceof FormData
        ? data
        : (() => {
            const fd = new FormData();
            Object.entries(data).forEach(
              ([k, v]) => v !== undefined && fd.append(k, v),
            );
            return fd;
          })();
    return api.patch(`/videos/${videoId}`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress,
    });
  },

  deleteVideo: (videoId) => api.delete(`/videos/${videoId}`),

  togglePublishStatus: (videoId) =>
    api.patch(`/videos/toggle/publish/${videoId}`),

  incrementViews: (videoId) => api.patch(`/videos/${videoId}/view`),
};
