import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useDispatch, useSelector } from "react-redux";
import {
  HiThumbUp,
  HiThumbDown,
  HiShare,
  HiBookmark,
  HiDotsVertical,
  HiCollection,
} from "react-icons/hi";
import { toast } from "react-toastify";
import { videoService } from "../services/video.service";
import { likeService } from "../services/like.service";
import { subscriptionService } from "../services/subscription.service";
import { authService } from "../services/auth.service";
import CommentSection from "../components/comments/CommentSection";
import Skeleton from "../components/common/Skeleton";
import LoginRequiredModal from "../components/common/LoginRequiredModal";
import SaveToPlaylistModal from "../components/common/SaveToPlaylistModal";
import {
  formatViews,
  formatTimeAgo,
  formatDuration,
} from "../utils/formatters";
import useAuthStore from "../store/authStore";
import {
  selectIsLiked,
  selectIsSaved,
  selectIsSubscribed,
  selectSubscriberCount,
  toggleLikedVideo,
  toggleWatchLaterVideo,
  toggleSubscribedChannel,
  setSubscriberCount,
} from "../store/slices/interactionSlice";

function WatchSkeleton() {
  return (
    <div className="flex flex-col lg:flex-row gap-6 px-4 py-4 max-w-[1280px] mx-auto">
      <div className="flex-1 min-w-0">
        <Skeleton className="w-full aspect-video rounded-xl" />
        <div className="mt-4 space-y-3">
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      </div>
      <div className="w-full lg:w-96 flex flex-col gap-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex gap-2">
            <Skeleton className="w-40 h-24 rounded-lg flex-shrink-0" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-3 w-2/3" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function WatchPage() {
  const { videoId } = useParams();
  const { isAuthenticated, user } = useAuthStore();
  const queryClient = useQueryClient();
  const dispatch = useDispatch();
  const [showFullDesc, setShowFullDesc] = useState(false);
  const [likeCountDelta, setLikeCountDelta] = useState(0);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showPlaylistModal, setShowPlaylistModal] = useState(false);
  const viewIncrementedRef = useRef(false);

  // Helper: gate any action behind auth â€” shows modal if not signed in
  const requireAuth = (action) => {
    if (!isAuthenticated) {
      setShowLoginModal(true);
      return;
    }
    action();
  };

  // â”€â”€ Redux selectors â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  const isLiked = useSelector(selectIsLiked(videoId));
  const isSaved = useSelector(selectIsSaved(videoId));

  // â”€â”€ Queries â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  const {
    data: videoData,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["video", videoId],
    queryFn: () => videoService.getVideoById(videoId),
    enabled: !!videoId,
  });

  const { data: likesData } = useQuery({
    queryKey: ["videoLikes", videoId],
    queryFn: () => likeService.getVideoLikes(videoId),
    enabled: !!videoId && !!isAuthenticated,
  });

  const { data: suggestedData } = useQuery({
    queryKey: ["suggestedVideos"],
    queryFn: () =>
      videoService.getAllVideos({
        limit: 15,
        sortBy: "createdAt",
        sortType: "desc",
      }),
  });

  const video = videoData?.data?.data;
  const ownerId = video?.owner?._id;

  const isSubscribed = useSelector(selectIsSubscribed(ownerId ?? ""));
  const reduxSubCount = useSelector(selectSubscriberCount(ownerId ?? ""));

  // Sync server liked state into Redux on first load
  const serverLikes = likesData?.data?.message;
  const serverLikeCount = serverLikes?.likesCount ?? 0;
  useEffect(() => {
    if (serverLikes === undefined) return;
    const serverIsLiked = serverLikes?.liked ?? false;
    if (serverIsLiked !== isLiked) {
      dispatch(toggleLikedVideo(videoId));
    }
    setLikeCountDelta(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serverLikes]);

  const displayLikeCount = serverLikeCount + likeCountDelta;

  useEffect(() => {
    viewIncrementedRef.current = false;
    setLikeCountDelta(0);
  }, [videoId]);

  // â”€â”€ Side effects â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  useEffect(() => {
    if (!isAuthenticated || !videoId) return;
    authService
      .addToWatchHistory(videoId)
      .then(() => queryClient.invalidateQueries({ queryKey: ["watchHistory"] }))
      .catch(() => {});
  }, [videoId, isAuthenticated, queryClient]);

  const handleVideoPlay = useCallback(() => {
    if (viewIncrementedRef.current) return;
    viewIncrementedRef.current = true;
    videoService
      .incrementViews(videoId)
      .then((res) => {
        const newViews = res.data?.data?.views;
        if (newViews !== undefined) {
          queryClient.setQueryData(["video", videoId], (old) =>
            old
              ? {
                  ...old,
                  data: {
                    ...old.data,
                    data: { ...old.data?.data, views: newViews },
                  },
                }
              : old,
          );
        }
      })
      .catch(() => {});
  }, [videoId, queryClient]);

  // â”€â”€ Mutations â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  const likeMutation = useMutation({
    mutationFn: () => likeService.toggleVideoLike(videoId),
    onMutate: () => {
      dispatch(toggleLikedVideo(videoId));
      setLikeCountDelta((d) => d + (isLiked ? -1 : 1));
    },
    onSuccess: () => {
      setLikeCountDelta(0);
      queryClient.invalidateQueries({ queryKey: ["videoLikes", videoId] });
      queryClient.invalidateQueries({ queryKey: ["likedVideos"] });
    },
    onError: (err) => {
      dispatch(toggleLikedVideo(videoId));
      setLikeCountDelta(0);
      toast.error(err.response?.data?.message || "Failed to update like");
    },
  });

  const subscribeMutation = useMutation({
    mutationFn: () => subscriptionService.toggleSubscription(ownerId),
    onMutate: () => {
      dispatch(toggleSubscribedChannel({ channelId: ownerId }));
    },
    onSuccess: (res) => {
      const { subscriberCount } = res.data?.data ?? {};
      if (subscriberCount !== undefined) {
        dispatch(
          setSubscriberCount({ channelId: ownerId, count: subscriberCount }),
        );
        if (video?.owner?.username) {
          queryClient.setQueryData(["channel", video.owner.username], (old) => {
            if (!old) return old;
            return {
              ...old,
              data: {
                ...old.data,
                data: { ...old.data?.data, subscriberCount },
              },
            };
          });
        }
      }
      const wasSubscribed = isSubscribed; // captured before onMutate flipped it
      toast.success(wasSubscribed ? "Unsubscribed" : "Subscribed!");
      queryClient.invalidateQueries({ queryKey: ["subscriptions", user?._id] });
    },
    onError: (err) => {
      dispatch(toggleSubscribedChannel({ channelId: ownerId }));
      toast.error(
        err.response?.data?.message || "Failed to update subscription",
      );
    },
  });

  const watchLaterMutation = useMutation({
    mutationFn: () => authService.toggleWatchLater(videoId),
    onMutate: () => {
      dispatch(toggleWatchLaterVideo(videoId));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["watchLater"] });
      toast.success(
        isSaved ? "Removed from Watch Later" : "Saved to Watch Later",
      );
    },
    onError: (err) => {
      dispatch(toggleWatchLaterVideo(videoId));
      toast.error(
        err.response?.data?.message || "Failed to update Watch Later",
      );
    },
  });

  // â”€â”€ Render â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  if (isLoading) return <WatchSkeleton />;
  if (isError)
    return (
      <div className="flex items-center justify-center h-64 text-yt-muted">
        Video not found or backend is not running.
      </div>
    );

  const suggested =
    suggestedData?.data?.data?.videos?.filter((v) => v._id !== videoId) || [];

  return (
    <>
      {/* Modals */}
      {showLoginModal && (
        <LoginRequiredModal onClose={() => setShowLoginModal(false)} />
      )}
      {showPlaylistModal && isAuthenticated && (
        <SaveToPlaylistModal
          videoId={videoId}
          onClose={() => setShowPlaylistModal(false)}
        />
      )}

      <div className="flex flex-col lg:flex-row gap-6 px-4 py-4 max-w-[1280px] mx-auto">
        {/* Main content */}
        <div className="flex-1 min-w-0">
          {/* Video player */}
          <div className="w-full aspect-video bg-black rounded-xl overflow-hidden">
            <video
              src={video?.videoUrl}
              controls
              autoPlay
              className="w-full h-full"
              poster={video?.thumbnailUrl}
              onPlay={handleVideoPlay}
            />
          </div>

          {/* Video info */}
          <div className="mt-4">
            <h1 className="text-lg font-semibold leading-tight">
              {video?.title}
            </h1>

            <div className="flex flex-wrap items-center justify-between gap-4 mt-3">
              {/* Channel info */}
              <div className="flex items-center gap-3">
                <Link
                  to={`/channel/${video?.owner?.username}`}
                  className="w-10 h-10 rounded-full overflow-hidden bg-yt-hover flex-shrink-0 hover:opacity-90 transition-opacity"
                >
                  {video?.owner?.avatar ? (
                    <img
                      src={video.owner.avatar}
                      alt={video.owner.fullname}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-yt-red flex items-center justify-center text-white font-semibold">
                      {video?.owner?.fullname?.[0]?.toUpperCase()}
                    </div>
                  )}
                </Link>
                <div>
                  <Link
                    to={`/channel/${video?.owner?.username}`}
                    className="font-medium text-sm hover:underline"
                  >
                    {video?.owner?.fullname}
                  </Link>
                  <p className="text-xs text-yt-muted">
                    @{video?.owner?.username}
                  </p>
                </div>
                {/* Subscribe â€” visible to everyone; shows modal for guests */}
                {user?._id !== video?.owner?._id && (
                  <button
                    onClick={() =>
                      requireAuth(() => subscribeMutation.mutate())
                    }
                    disabled={subscribeMutation.isPending}
                    className={`ml-2 px-4 py-2 rounded-full text-sm font-semibold transition-colors ${
                      isAuthenticated && isSubscribed
                        ? "bg-yt-hover text-yt-text hover:bg-yt-border"
                        : "bg-yt-text text-yt-bg hover:bg-white/80"
                    }`}
                  >
                    {isAuthenticated && isSubscribed
                      ? "Subscribed"
                      : "Subscribe"}
                  </button>
                )}
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 flex-wrap">
                {/* Like / Dislike */}
                <div className="flex items-center bg-yt-hover rounded-full overflow-hidden">
                  <button
                    onClick={() => requireAuth(() => likeMutation.mutate())}
                    disabled={likeMutation.isPending}
                    className="flex items-center gap-2 px-4 py-2 hover:bg-yt-border transition-colors text-sm"
                  >
                    <HiThumbUp
                      className={
                        isAuthenticated && isLiked ? "text-blue-400" : ""
                      }
                    />
                    <span>{displayLikeCount}</span>
                  </button>
                  <div className="w-px h-5 bg-yt-border" />
                  <button className="px-3 py-2 hover:bg-yt-border transition-colors">
                    <HiThumbDown />
                  </button>
                </div>

                {/* Share */}
                <button className="flex items-center gap-2 bg-yt-hover px-4 py-2 rounded-full text-sm hover:bg-yt-border transition-colors">
                  <HiShare />
                  <span>Share</span>
                </button>

                {/* Save to Watch Later */}
                <button
                  onClick={() => requireAuth(() => watchLaterMutation.mutate())}
                  disabled={watchLaterMutation.isPending}
                  className={`flex items-center gap-2 bg-yt-hover px-4 py-2 rounded-full text-sm hover:bg-yt-border transition-colors ${
                    isAuthenticated && isSaved ? "text-blue-400" : ""
                  }`}
                >
                  <HiBookmark
                    className={
                      isAuthenticated && isSaved ? "text-blue-400" : ""
                    }
                  />
                  <span>{isAuthenticated && isSaved ? "Saved" : "Save"}</span>
                </button>

                {/* Save to Playlist */}
                <button
                  onClick={() => requireAuth(() => setShowPlaylistModal(true))}
                  className="flex items-center gap-2 bg-yt-hover px-4 py-2 rounded-full text-sm hover:bg-yt-border transition-colors"
                  title="Save to playlist"
                >
                  <HiCollection />
                  <span className="hidden sm:inline">Playlist</span>
                </button>
              </div>
            </div>

            {/* Description */}
            <div className="mt-4 bg-yt-hover rounded-xl p-3">
              <p className="text-sm text-yt-muted mb-1">
                {formatViews(video?.views)} â€¢{" "}
                {formatTimeAgo(video?.createdAt)}
              </p>
              <p
                className={`text-sm whitespace-pre-wrap ${!showFullDesc ? "line-clamp-2" : ""}`}
              >
                {video?.description}
              </p>
              {video?.description?.length > 120 && (
                <button
                  className="text-sm font-semibold mt-1 hover:text-yt-muted"
                  onClick={() => setShowFullDesc((v) => !v)}
                >
                  {showFullDesc ? "Show less" : "more"}
                </button>
              )}
            </div>
          </div>

          {/* Comments */}
          <CommentSection videoId={videoId} />
        </div>

        {/* Suggested videos */}
        <aside className="w-full lg:w-96 flex flex-col gap-3">
          <h3 className="font-semibold text-sm text-yt-muted px-1">Up next</h3>
          {suggested.map((v) => (
            <SuggestedVideoCard key={v._id} video={v} />
          ))}
        </aside>
      </div>
    </>
  );
}

function SuggestedVideoCard({ video }) {
  const owner = video.owner || {};
  return (
    <a
      href={`/watch/${video._id}`}
      className="flex gap-2 group hover:bg-yt-hover rounded-lg p-1 transition-colors"
    >
      <div className="relative w-40 aspect-video rounded-lg overflow-hidden bg-yt-hover flex-shrink-0">
        <img
          src={video.thumbnailUrl}
          alt={video.title}
          loading="lazy"
          className="w-full h-full object-cover"
        />
        {video.duration > 0 && (
          <span className="absolute bottom-1 right-1 bg-black/80 text-white text-xs px-1 py-0.5 rounded">
            {formatDuration(video.duration)}
          </span>
        )}
      </div>
      <div className="flex-1 min-w-0 py-1">
        <p className="text-sm font-medium line-clamp-2 leading-snug">
          {video.title}
        </p>
        <p className="text-xs text-yt-muted mt-1">
          {owner.fullname || owner.username}
        </p>
        <p className="text-xs text-yt-muted">
          {formatViews(video.views)} • {formatTimeAgo(video.createdAt)}
        </p>
      </div>
    </a>
  );
}
