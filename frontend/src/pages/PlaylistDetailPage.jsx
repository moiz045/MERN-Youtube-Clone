import { useParams, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { HiCollection, HiTrash, HiArrowLeft } from "react-icons/hi";
import { toast } from "react-toastify";
import { playlistService } from "../services/playlist.service";
import {
  formatViews,
  formatTimeAgo,
  formatDuration,
} from "../utils/formatters";
import Skeleton from "../components/common/Skeleton";
import useAuthStore from "../store/authStore";

function VideoRowSkeleton() {
  return (
    <div className="flex gap-3">
      <Skeleton className="w-40 aspect-video rounded-lg flex-shrink-0" />
      <div className="flex-1 space-y-2 py-1">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-3 w-1/3" />
      </div>
    </div>
  );
}

export default function PlaylistDetailPage() {
  const { playlistId } = useParams();
  const { user } = useAuthStore();
  const queryClient = useQueryClient();

  const { data, isLoading, isError } = useQuery({
    queryKey: ["playlist", playlistId],
    queryFn: () => playlistService.getPlaylistById(playlistId),
    enabled: !!playlistId,
    retry: 1,
  });

  const playlist = data?.data?.data;
  const videos = Array.isArray(playlist?.videos) ? playlist.videos : [];
  const isOwner = user?._id && playlist?.owner?._id === user._id;

  const removeMutation = useMutation({
    mutationFn: (videoId) =>
      playlistService.removeVideoFromPlaylist(videoId, playlistId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["playlist", playlistId] });
      queryClient.invalidateQueries({ queryKey: ["playlists"] });
      toast.success("Video removed from playlist");
    },
    onError: (err) =>
      toast.error(err.response?.data?.message || "Failed to remove video"),
  });

  if (isLoading) {
    return (
      <div className="px-4 py-6 max-w-[1280px] mx-auto">
        <Skeleton className="h-5 w-36 mb-6" />
        <Skeleton className="h-7 w-64 mb-2" />
        <Skeleton className="h-4 w-48 mb-6" />
        <div className="space-y-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <VideoRowSkeleton key={i} />
          ))}
        </div>
      </div>
    );
  }

  if (isError || !playlist) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3 text-yt-muted">
        <HiCollection className="text-6xl opacity-20" />
        <p className="text-base">Playlist not found.</p>
        <Link to="/playlists" className="text-blue-400 hover:underline text-sm">
          Back to playlists
        </Link>
      </div>
    );
  }

  return (
    <div className="px-4 py-6 max-w-[1280px] mx-auto">
      {/* Back link */}
      <Link
        to="/playlists"
        className="inline-flex items-center gap-1 text-sm text-yt-muted hover:text-yt-text mb-5 transition-colors"
      >
        <HiArrowLeft /> Back to playlists
      </Link>

      {/* Playlist header */}
      <div className="mb-6">
        <h1 className="text-xl font-semibold flex items-center gap-2">
          <HiCollection className="text-yt-red flex-shrink-0" />
          {playlist.name}
        </h1>
        {playlist.description && (
          <p className="text-sm text-yt-muted mt-1">{playlist.description}</p>
        )}
        <p className="text-sm text-yt-muted mt-1">
          {videos.length} video{videos.length !== 1 ? "s" : ""}
          {playlist.owner?.fullname && (
            <span>
              {" "}
              &bull;{" "}
              <Link
                to={`/channel/${playlist.owner.username}`}
                className="hover:text-yt-text transition-colors"
              >
                {playlist.owner.fullname}
              </Link>
            </span>
          )}
        </p>
      </div>

      {/* Video list */}
      {videos.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 gap-3 text-yt-muted">
          <HiCollection className="text-6xl opacity-20" />
          <p className="text-lg font-medium">No videos yet</p>
          <p className="text-sm">
            Add videos from the watch page using &ldquo;Save to playlist&rdquo;.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {videos.map((video, index) => {
            if (!video?._id) return null;
            const owner = video.owner || {};
            return (
              <div key={video._id} className="flex gap-3 group">
                {/* Index */}
                <div className="w-6 flex-shrink-0 flex items-start justify-center pt-2">
                  <span className="text-xs text-yt-muted">{index + 1}</span>
                </div>

                {/* Thumbnail */}
                <Link
                  to={`/watch/${video._id}`}
                  className="relative w-40 aspect-video rounded-lg overflow-hidden bg-yt-hover flex-shrink-0"
                >
                  {video.thumbnailUrl ? (
                    <img
                      src={video.thumbnailUrl}
                      alt={video.title}
                      loading="lazy"
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-yt-muted">
                      <HiCollection className="text-2xl opacity-30" />
                    </div>
                  )}
                  {video.duration > 0 && (
                    <span className="absolute bottom-1 right-1 bg-black/80 text-white text-xs px-1 py-0.5 rounded">
                      {formatDuration(video.duration)}
                    </span>
                  )}
                </Link>

                {/* Info */}
                <div className="flex-1 min-w-0 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link
                      to={`/watch/${video._id}`}
                      className="text-sm font-medium line-clamp-2 hover:underline leading-snug"
                    >
                      {video.title}
                    </Link>
                    <Link
                      to={`/channel/${owner.username}`}
                      className="text-xs text-yt-muted hover:text-yt-text mt-1 block transition-colors"
                    >
                      {owner.fullname || owner.username}
                    </Link>
                    <p className="text-xs text-yt-muted mt-0.5">
                      {formatViews(video.views)} &bull;{" "}
                      {formatTimeAgo(video.createdAt)}
                    </p>
                  </div>
                  {isOwner && (
                    <button
                      onClick={() => removeMutation.mutate(video._id)}
                      disabled={removeMutation.isPending}
                      title="Remove from playlist"
                      className="text-yt-muted hover:text-red-400 p-1.5 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-all rounded-full hover:bg-yt-hover"
                    >
                      <HiTrash className="text-base" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
