import api from "./api";

export const likeService = {
  toggleVideoLike: (videoId) => api.post(`/likes/toggle/v/${videoId}`),
  toggleCommentLike: (commentId) => api.post(`/likes/toggle/c/${commentId}`),
  toggleTweetLike: (tweetId) => api.post(`/likes/toggle/t/${tweetId}`),
  getLikedVideos: () => api.get("/likes/videos"),
  getVideoLikes: (videoId) => api.get(`/likes/videos/${videoId}`),
};
