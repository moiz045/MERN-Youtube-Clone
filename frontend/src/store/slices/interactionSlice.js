import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { likeService } from "../../services/like.service";
import { authService } from "../../services/auth.service";
import { subscriptionService } from "../../services/subscription.service";

// ── Thunks ────────────────────────────────────────────────────────────────────

/** Load liked video IDs, watch later IDs, and subscribed channel IDs from backend */
export const loadInteractions = createAsyncThunk(
  "interactions/load",
  async (userId) => {
    const [likedRes, watchLaterRes, subsRes] = await Promise.allSettled([
      likeService.getLikedVideos(),
      authService.getWatchLater(),
      userId
        ? subscriptionService.getSubscribedChannels(userId)
        : Promise.resolve(null),
    ]);

    const likedVideoIds =
      likedRes.status === "fulfilled"
        ? (likedRes.value.data?.data ?? []).map((v) => v._id)
        : [];

    const watchLaterIds =
      watchLaterRes.status === "fulfilled"
        ? (watchLaterRes.value.data?.data ?? []).map((v) => v._id)
        : [];

    const subscriptions =
      subsRes.status === "fulfilled" && subsRes.value
        ? (subsRes.value.data?.message ?? [])
        : [];

    const subscribedChannelIds = subscriptions
      .map((s) => s.channel?._id)
      .filter(Boolean);

    return { likedVideoIds, watchLaterIds, subscribedChannelIds };
  },
);

// ── Slice ─────────────────────────────────────────────────────────────────────

const interactionSlice = createSlice({
  name: "interactions",
  initialState: {
    likedVideoIds: [],
    watchLaterIds: [],
    subscribedChannelIds: [],
    /** channelId → subscriberCount */
    subscriberCounts: {},
    loaded: false,
  },
  reducers: {
    // ── Like ────────────────────────────────────────────────────────────────
    toggleLikedVideo(state, action) {
      const id = action.payload;
      const idx = state.likedVideoIds.indexOf(id);
      if (idx >= 0) state.likedVideoIds.splice(idx, 1);
      else state.likedVideoIds.push(id);
    },
    setLikedVideos(state, action) {
      state.likedVideoIds = action.payload;
    },

    // ── Watch Later ──────────────────────────────────────────────────────────
    toggleWatchLaterVideo(state, action) {
      const id = action.payload;
      const idx = state.watchLaterIds.indexOf(id);
      if (idx >= 0) state.watchLaterIds.splice(idx, 1);
      else state.watchLaterIds.push(id);
    },
    setWatchLaterVideos(state, action) {
      state.watchLaterIds = action.payload;
    },

    // ── Subscriptions ────────────────────────────────────────────────────────
    toggleSubscribedChannel(state, action) {
      const { channelId, subscriberCount } = action.payload;
      const idx = state.subscribedChannelIds.indexOf(channelId);
      if (idx >= 0) {
        state.subscribedChannelIds.splice(idx, 1);
      } else {
        state.subscribedChannelIds.push(channelId);
      }
      if (subscriberCount !== undefined) {
        state.subscriberCounts[channelId] = subscriberCount;
      }
    },
    setSubscribedChannels(state, action) {
      state.subscribedChannelIds = action.payload;
    },
    setSubscriberCount(state, action) {
      const { channelId, count } = action.payload;
      state.subscriberCounts[channelId] = count;
    },

    // ── Reset (on logout) ────────────────────────────────────────────────────
    resetInteractions(state) {
      state.likedVideoIds = [];
      state.watchLaterIds = [];
      state.subscribedChannelIds = [];
      state.subscriberCounts = {};
      state.loaded = false;
    },
  },
  extraReducers: (builder) => {
    builder.addCase(loadInteractions.fulfilled, (state, action) => {
      state.likedVideoIds = action.payload.likedVideoIds;
      state.watchLaterIds = action.payload.watchLaterIds;
      state.subscribedChannelIds = action.payload.subscribedChannelIds;
      state.loaded = true;
    });
  },
});

export const {
  toggleLikedVideo,
  setLikedVideos,
  toggleWatchLaterVideo,
  setWatchLaterVideos,
  toggleSubscribedChannel,
  setSubscribedChannels,
  setSubscriberCount,
  resetInteractions,
} = interactionSlice.actions;

// ── Selectors ─────────────────────────────────────────────────────────────────

export const selectIsLiked = (videoId) => (state) =>
  state.interactions.likedVideoIds.includes(videoId);

export const selectIsSaved = (videoId) => (state) =>
  state.interactions.watchLaterIds.includes(videoId);

export const selectIsSubscribed = (channelId) => (state) =>
  state.interactions.subscribedChannelIds.includes(channelId);

export const selectSubscriberCount = (channelId) => (state) =>
  state.interactions.subscriberCounts[channelId];

export default interactionSlice.reducer;
