import api from "./api";

export const commentService = {
  getVideoComments: (videoId, params = {}) =>
    api.get(`/comments/${videoId}`, { params }),

  addComment: (videoId, content) =>
    api.post(`/comments/${videoId}`, { content }),

  updateComment: (commentId, content) =>
    api.patch(`/comments/c/${commentId}`, { content }),

  deleteComment: (commentId) => api.delete(`/comments/c/${commentId}`),
};
