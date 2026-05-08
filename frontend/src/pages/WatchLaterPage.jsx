import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { HiBookmark, HiTrash } from "react-icons/hi";
import { authService } from "../services/auth.service";
import Skeleton from "../components/common/Skeleton";
import {
  formatViews,
  formatTimeAgo,
  formatDuration,
} from "../utils/formatters";

export default function WatchLaterPage() {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["watchLater"],
    queryFn: () => authService.getWatchLater(),
  });

  const removeMutation = useMutation({
    mutationFn: (videoId) => authService.toggleWatchLater(videoId),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["watchLater"] }),
  });

  const videos = data?.data?.data || [];

  if (isLoading) {
    return (
      <div className="px-4 py-6 max-w-[1280px] mx-auto">
        <h1 className="text-xl font-semibold mb-6 flex items-center gap-2">
          <HiBookmark className="text-yt-red" /> Watch Later
        </h1>
        <div className="flex flex-col gap-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex gap-3">
              <Skeleton className="w-48 h-28 rounded-xl flex-shrink-0" />
              <div className="flex-1 space-y-2 py-1">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (videos.length === 0) {
    return (
      <div className="px-4 py-6 max-w-[1280px] mx-auto">
        <h1 className="text-xl font-semibold mb-6 flex items-center gap-2">
          <HiBookmark className="text-yt-red" /> Watch Later
        </h1>
        <div className="flex flex-col items-center justify-center py-20 gap-4 text-yt-muted">
          <HiBookmark className="text-6xl opacity-20" />
          <p className="text-lg">No saved videos</p>
          <p className="text-sm text-center max-w-xs">
            Click the <strong>Save</strong> button on any video to add it here.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 py-6 max-w-[1280px] mx-auto">
      <h1 className="text-xl font-semibold mb-6 flex items-center gap-2">
        <HiBookmark className="text-yt-red" /> Watch Later
        <span className="text-sm font-normal text-yt-muted ml-2">
          {videos.length} video{videos.length !== 1 ? "s" : ""}
        </span>
      </h1>

      <div className="flex flex-col gap-3">
        {videos.map((video) => (
          <WatchLaterItem
            key={video._id}
            video={video}
            onRemove={() => removeMutation.mutate(video._id)}
            isRemoving={removeMutation.isPending}
          />
        ))}
      </div>
    </div>
  );
}

function WatchLaterItem({ video, onRemove, isRemoving }) {
  const owner = video.owner || {};
  return (
    <div className="flex gap-3 group hover:bg-yt-hover rounded-xl p-2 transition-colors">
      <Link to={`/watch/${video._id}`} className="flex-shrink-0">
        <div className="relative w-48 aspect-video rounded-xl overflow-hidden bg-yt-hover">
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
      </Link>

      <div className="flex-1 min-w-0 py-1">
        <Link to={`/watch/${video._id}`}>
          <p className="text-sm font-medium line-clamp-2 leading-snug hover:text-yt-muted transition-colors">
            {video.title}
          </p>
        </Link>
        <p className="text-xs text-yt-muted mt-1">
          {owner.fullname || owner.username}
        </p>
        <p className="text-xs text-yt-muted">
          {formatViews(video.views)} • {formatTimeAgo(video.createdAt)}
        </p>
      </div>

      <button
        onClick={onRemove}
        disabled={isRemoving}
        title="Remove from Watch Later"
        className="self-start mt-1 p-2 rounded-full text-yt-muted hover:text-yt-text hover:bg-yt-border transition-colors opacity-0 group-hover:opacity-100"
      >
        <HiTrash className="text-lg" />
      </button>
    </div>
  );
}
