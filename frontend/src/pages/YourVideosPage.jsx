import { useQuery } from "@tanstack/react-query";
import { HiVideoCamera } from "react-icons/hi";
import { videoService } from "../services/video.service";
import VideoCard, { VideoCardSkeleton } from "../components/video/VideoCard";
import useAuthStore from "../store/authStore";
import { Link } from "react-router-dom";

export default function YourVideosPage() {
  const { user } = useAuthStore();

  const { data, isLoading } = useQuery({
    queryKey: ["myVideos"],
    queryFn: () => videoService.getAllVideos({ userId: user._id }),
    enabled: !!user?._id,
  });

  const raw = data?.data?.data;
  const videos = Array.isArray(raw?.videos)
    ? raw.videos
    : Array.isArray(raw)
      ? raw
      : [];

  return (
    <div className="px-4 py-6 max-w-[1280px] mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold flex items-center gap-2">
          <HiVideoCamera className="text-yt-red" /> Your Videos
        </h1>
        <Link
          to="/upload"
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          <HiVideoCamera /> Upload
        </Link>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <VideoCardSkeleton key={i} />
          ))}
        </div>
      ) : videos.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3 text-yt-muted">
          <HiVideoCamera className="text-6xl opacity-20" />
          <p className="text-lg">No data found</p>
          <p className="text-sm">
            You haven't uploaded any videos yet.{" "}
            <Link to="/upload" className="text-blue-400 hover:underline">
              Upload your first video
            </Link>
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
