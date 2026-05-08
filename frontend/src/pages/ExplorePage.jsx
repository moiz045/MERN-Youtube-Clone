import { useQuery } from "@tanstack/react-query";
import { useParams } from "react-router-dom";
import { HiTrendingUp, HiMusicNote, HiViewGrid, HiUsers } from "react-icons/hi";
import { videoService } from "../services/video.service";
import VideoCard, { VideoCardSkeleton } from "../components/video/VideoCard";

const CATEGORY_CONFIG = {
  trending: { label: "Trending", icon: HiTrendingUp, query: "trending" },
  music: { label: "Music", icon: HiMusicNote, query: "music" },
  gaming: { label: "Gaming", icon: HiViewGrid, query: "gaming" },
  sports: { label: "Sports", icon: HiUsers, query: "sports" },
};

export default function ExplorePage() {
  const { category } = useParams();
  const config = CATEGORY_CONFIG[category] || {
    label: category,
    icon: HiTrendingUp,
    query: category,
  };
  const Icon = config.icon;

  const { data, isLoading, isError } = useQuery({
    queryKey: ["explore", category],
    queryFn: () =>
      videoService.getAllVideos({
        query: config.query,
        limit: 24,
        sortBy: "views",
        sortType: "desc",
      }),
    retry: false,
  });

  const raw = data?.data?.data;
  const videos = Array.isArray(raw?.videos)
    ? raw.videos
    : Array.isArray(raw)
      ? raw
      : [];

  return (
    <div className="px-4 py-6 max-w-[1280px] mx-auto">
      <h1 className="text-xl font-semibold mb-6 flex items-center gap-2">
        <Icon className="text-yt-red" />
        {config.label}
      </h1>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <VideoCardSkeleton key={i} />
          ))}
        </div>
      ) : isError || videos.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3 text-yt-muted">
          <Icon className="text-6xl opacity-20" />
          <p className="text-lg">No data found</p>
          <p className="text-sm">
            No {config.label.toLowerCase()} videos available right now.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {videos.map((v) => (
            <VideoCard key={v._id} video={v} />
          ))}
        </div>
      )}
    </div>
  );
}
