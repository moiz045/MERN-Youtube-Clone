import { useParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useDispatch, useSelector } from "react-redux";
import { authService } from "../services/auth.service";
import { subscriptionService } from "../services/subscription.service";
import VideoCard, { VideoCardSkeleton } from "../components/video/VideoCard";
import { videoService } from "../services/video.service";
import Skeleton from "../components/common/Skeleton";
import useAuthStore from "../store/authStore";
import {
  selectIsSubscribed,
  selectSubscriberCount,
  toggleSubscribedChannel,
  setSubscriberCount,
} from "../store/slices/interactionSlice";

function ChannelSkeleton() {
  return (
    <div>
      <Skeleton className="w-full h-40" />
      <div className="px-6 -mt-8 flex items-end gap-4">
        <Skeleton className="w-20 h-20 rounded-full" />
        <div className="pb-2 flex-1 space-y-2">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-3 w-24" />
        </div>
      </div>
    </div>
  );
}

export default function ChannelPage() {
  const { username } = useParams();
  const { user: currentUser, isAuthenticated } = useAuthStore();
  const queryClient = useQueryClient();
  const dispatch = useDispatch();

  const { data, isLoading } = useQuery({
    queryKey: ["channel", username],
    queryFn: () => authService.getChannelProfile(username),
    enabled: !!username,
  });

  const channel = data?.data?.data;

  const { data: videosData, isLoading: videosLoading } = useQuery({
    queryKey: ["channelVideos", channel?._id],
    queryFn: () => videoService.getAllVideos({ userId: channel._id }),
    enabled: !!channel?._id,
  });

  // isSubscribed: from Redux — persists across all routes
  const isSubscribed = useSelector(selectIsSubscribed(channel?._id ?? ""));
  // subscriberCount: from Redux if updated, otherwise from channel aggregate
  const reduxSubCount = useSelector(selectSubscriberCount(channel?._id ?? ""));
  const subscriberCount = reduxSubCount ?? channel?.subscriberCount ?? 0;

  const subscribeMutation = useMutation({
    mutationFn: () => subscriptionService.toggleSubscription(channel._id),
    onMutate: () => {
      // Optimistic: flip Redux state instantly
      dispatch(toggleSubscribedChannel({ channelId: channel._id }));
    },
    onSuccess: (res) => {
      const { subscriberCount: newCount } = res.data?.data ?? {};
      if (newCount !== undefined) {
        dispatch(
          setSubscriberCount({ channelId: channel._id, count: newCount }),
        );
        // Keep React Query channel cache in sync too
        queryClient.setQueryData(["channel", username], (old) => {
          if (!old) return old;
          return {
            ...old,
            data: {
              ...old.data,
              data: { ...old.data?.data, subscriberCount: newCount },
            },
          };
        });
      }
      queryClient.invalidateQueries({
        queryKey: ["subscriptions", currentUser?._id],
      });
    },
    onError: () => {
      // Revert Redux
      dispatch(toggleSubscribedChannel({ channelId: channel._id }));
    },
  });

  const videos = videosData?.data?.data?.videos || [];
  const isOwnChannel = currentUser?.username === username;

  if (isLoading) return <ChannelSkeleton />;
  if (!channel)
    return (
      <div className="flex items-center justify-center h-64 text-yt-muted">
        Channel not found.
      </div>
    );

  return (
    <div>
      {/* Cover */}
      <div className="w-full h-32 sm:h-48 bg-yt-hover overflow-hidden">
        {channel.coverImage ? (
          <img
            src={channel.coverImage}
            alt="Cover"
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-r from-yt-surface to-yt-hover" />
        )}
      </div>

      {/* Channel info */}
      <div className="px-4 sm:px-8 max-w-[1280px] mx-auto">
        <div className="flex flex-wrap items-end gap-4 -mt-8 pb-4 border-b border-yt-border">
          <div className="w-20 h-20 rounded-full overflow-hidden border-4 border-yt-bg bg-yt-hover flex-shrink-0">
            {channel.avatar ? (
              <img
                src={channel.avatar}
                alt={channel.fullname}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-yt-red flex items-center justify-center text-white text-2xl font-semibold">
                {channel.fullname?.[0]?.toUpperCase()}
              </div>
            )}
          </div>
          <div className="flex-1 pb-1">
            <h1 className="text-xl font-semibold">{channel.fullname}</h1>
            <p className="text-sm text-yt-muted">@{channel.username}</p>
            <p className="text-sm text-yt-muted">
              {subscriberCount} subscribers • {videos.length} videos
            </p>
          </div>
          {isAuthenticated && !isOwnChannel && (
            <button
              onClick={() => subscribeMutation.mutate()}
              disabled={subscribeMutation.isPending}
              className={`px-5 py-2 rounded-full font-semibold text-sm transition-colors ${
                isSubscribed
                  ? "bg-yt-hover text-yt-text hover:bg-yt-border"
                  : "bg-yt-text text-yt-bg hover:bg-white/80"
              }`}
            >
              {isSubscribed ? "Subscribed" : "Subscribe"}
            </button>
          )}
        </div>

        {/* Videos */}
        <div className="py-6">
          <h2 className="text-base font-semibold mb-4">Videos</h2>
          {videosLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <VideoCardSkeleton key={i} />
              ))}
            </div>
          ) : videos.length === 0 ? (
            <p className="text-yt-muted text-sm">No videos yet.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {videos.map((v) => (
                <VideoCard key={v._id} video={v} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
