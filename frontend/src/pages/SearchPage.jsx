import { useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import VideoCard, { VideoCardSkeleton } from "../components/video/VideoCard";
import { videoService } from "../services/video.service";

export default function SearchPage() {
  const [searchParams] = useSearchParams();
  const query = searchParams.get("q") || "";

  const { data, isLoading, isError } = useQuery({
    queryKey: ["search", query],
    queryFn: () => videoService.getAllVideos({ query, limit: 20 }),
    enabled: !!query,
  });

  const videos = data?.data?.data?.videos || [];

  return (
    <div className="px-4 py-6 max-w-[1280px] mx-auto">
      <h2 className="text-base text-yt-muted mb-6">
        {query ? `Search results for "${query}"` : "Search something..."}
      </h2>

      {isLoading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <VideoCardSkeleton key={i} />
          ))}
        </div>
      )}

      {!isLoading && videos.length === 0 && query && (
        <div className="flex flex-col items-center py-20 text-yt-muted gap-3">
          <svg
            className="w-16 h-16 opacity-30"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z" />
          </svg>
          <p>No results found for "{query}"</p>
        </div>
      )}

      {!isLoading && videos.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {videos.map((video) => (
            <VideoCard key={video._id} video={video} />
          ))}
        </div>
      )}

      {isError && (
        <p className="text-center text-yt-muted py-10">
          Search failed. Make sure the backend is running.
        </p>
      )}
    </div>
  );
}
