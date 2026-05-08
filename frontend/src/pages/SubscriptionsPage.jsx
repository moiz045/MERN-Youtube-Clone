import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { subscriptionService } from "../services/subscription.service";
import useAuthStore from "../store/authStore";
import VideoCard, { VideoCardSkeleton } from "../components/video/VideoCard";
import { videoService } from "../services/video.service";
import Skeleton from "../components/common/Skeleton";

export default function SubscriptionsPage() {
  const { user } = useAuthStore();

  // subData.data.message is the array (ApiResponse 2nd-param inconsistency)
  const { data: subData, isLoading: subsLoading } = useQuery({
    queryKey: ["subscriptions", user?._id],
    queryFn: () => subscriptionService.getSubscribedChannels(user._id),
    enabled: !!user?._id,
  });

  const { data: feedData, isLoading: feedLoading } = useQuery({
    queryKey: ["subscriptionFeed"],
    queryFn: () =>
      videoService.getAllVideos({
        limit: 20,
        sortBy: "createdAt",
        sortType: "desc",
      }),
  });

  // Subscription records live in res.data.message (2nd ApiResponse param)
  const subscriptions = subData?.data?.message || [];
  const channels = subscriptions.map((s) => s.channel).filter(Boolean);
  const videos = feedData?.data?.data?.videos || [];

  return (
    <div className="px-4 py-6 max-w-[1280px] mx-auto">
      <h1 className="text-xl font-semibold mb-6">Subscriptions</h1>

      {/* ── Subscribed Channels ────────────────────────────── */}
      <section className="mb-8">
        <h2 className="text-sm font-semibold text-yt-muted mb-3 uppercase tracking-wide">
          Channels
        </h2>
        {subsLoading ? (
          <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="flex flex-col items-center gap-2 flex-shrink-0 w-20"
              >
                <Skeleton className="w-14 h-14 rounded-full" />
                <Skeleton className="h-3 w-16" />
              </div>
            ))}
          </div>
        ) : channels.length === 0 ? (
          <p className="text-yt-muted text-sm">
            You haven&apos;t subscribed to any channels yet.
          </p>
        ) : (
          <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
            {channels.map((ch) => (
              <Link
                key={ch._id}
                to={`/channel/${ch.username}`}
                className="flex flex-col items-center gap-2 flex-shrink-0 w-20 group"
              >
                <div className="w-14 h-14 rounded-full overflow-hidden bg-yt-hover flex-shrink-0 ring-2 ring-transparent group-hover:ring-yt-border transition-all">
                  {ch.avatar ? (
                    <img
                      src={ch.avatar}
                      alt={ch.fullname}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-yt-red flex items-center justify-center text-white font-semibold text-lg">
                      {ch.fullname?.[0]?.toUpperCase()}
                    </div>
                  )}
                </div>
                <span className="text-xs text-center line-clamp-2 leading-snug text-yt-muted group-hover:text-yt-text transition-colors">
                  {ch.fullname || ch.username}
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* ── Latest Videos ─────────────────────────────────── */}
      <section>
        <h2 className="text-sm font-semibold text-yt-muted mb-3 uppercase tracking-wide">
          Latest
        </h2>
        {feedLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <VideoCardSkeleton key={i} />
            ))}
          </div>
        ) : videos.length === 0 ? (
          <p className="text-yt-muted">
            Subscribe to channels to see their latest videos here.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {videos.map((v) => (
              <VideoCard key={v._id} video={v} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
