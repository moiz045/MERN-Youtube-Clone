import api from "./api";

export const dashboardService = {
  getChannelStats: () => api.get("/dashboard/stats"),
  getChannelVideos: () => api.get("/dashboard/videos"),
};
