import { useQuery } from "@tanstack/react-query";
import { authService } from "../services/auth.service";
import VideoCard, { VideoCardSkeleton } from "../components/video/VideoCard";

export default function HistoryPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["watchHistory"],
    queryFn: () => authService.getWatchHistory(),
  });

  const videos = data?.data?.data || [];

  return (
    <div className="px-4 py-6 max-w-[1280px] mx-auto">
      <h1 className="text-xl font-semibold mb-6">Watch history</h1>
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <VideoCardSkeleton key={i} />
          ))}
        </div>
      ) : videos.length === 0 ? (
        <p className="text-yt-muted">No watch history yet.</p>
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
