import { Link } from "react-router-dom";
import {
  formatViews,
  formatTimeAgo,
  formatDuration,
} from "../../utils/formatters";
import Skeleton from "../common/Skeleton";

export function VideoCardSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <Skeleton className="w-full aspect-video rounded-xl" />
      <div className="flex gap-3">
        <Skeleton className="w-9 h-9 rounded-full flex-shrink-0" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-3 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      </div>
    </div>
  );
}

export default function VideoCard({ video }) {
  const owner = video.owner || {};

  return (
    <Link to={`/watch/${video._id}`} className="group flex flex-col gap-3">
      {/* Thumbnail */}
      <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-yt-hover">
        <img
          src={video.thumbnailUrl}
          alt={video.title}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        {video.duration > 0 && (
          <span className="absolute bottom-1 right-1 bg-black/80 text-white text-xs px-1.5 py-0.5 rounded font-medium">
            {formatDuration(video.duration)}
          </span>
        )}
      </div>

      {/* Meta */}
      <div className="flex gap-3">
        <Link
          to={`/channel/${owner.username}`}
          onClick={(e) => e.stopPropagation()}
          className="w-9 h-9 rounded-full overflow-hidden flex-shrink-0 bg-yt-hover"
        >
          {owner.avatar ? (
            <img
              src={owner.avatar}
              alt={owner.fullname}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-yt-red flex items-center justify-center text-white text-xs font-semibold">
              {owner.fullname?.[0]?.toUpperCase() || "U"}
            </div>
          )}
        </Link>

        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-medium text-yt-text line-clamp-2 leading-snug">
            {video.title}
          </h3>
          <Link
            to={`/channel/${owner.username}`}
            onClick={(e) => e.stopPropagation()}
            className="text-xs text-yt-muted hover:text-yt-text mt-1 block"
          >
            {owner.fullname || owner.username}
          </Link>
          <p className="text-xs text-yt-muted">
            {formatViews(video.views)} • {formatTimeAgo(video.createdAt)}
          </p>
        </div>
      </div>
    </Link>
  );
}
