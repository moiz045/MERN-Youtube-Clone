import api from "./api";

export const subscriptionService = {
  toggleSubscription: (channelId) => api.post(`/subscriptions/c/${channelId}`),
  getSubscribedChannels: (channelId) =>
    api.get(`/subscriptions/c/${channelId}`),
  getChannelSubscribers: (subscriberId) =>
    api.get(`/subscriptions/u/${subscriberId}`),
  checkSubscription: (channelId) =>
    api.get(`/subscriptions/check/${channelId}`),
};
