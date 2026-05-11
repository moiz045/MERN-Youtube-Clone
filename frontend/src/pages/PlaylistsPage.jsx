import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { HiCollection, HiTrash, HiPlus } from "react-icons/hi";
import { toast } from "react-toastify";
import { playlistService } from "../services/playlist.service";
import { Link } from "react-router-dom";
import useAuthStore from "../store/authStore";
import Skeleton from "../components/common/Skeleton";

function PlaylistCardSkeleton() {
  return (
    <div className="bg-yt-surface border border-yt-border rounded-xl overflow-hidden">
      <Skeleton className="w-full aspect-video" />
      <div className="p-3 space-y-2">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    </div>
  );
}

export default function PlaylistsPage() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["playlists", user?._id],
    queryFn: () => playlistService.getUserPlaylists(user._id),
    enabled: !!user?._id,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      playlistService.createPlaylist({ name: newName, description: newDesc }),
    onSuccess: () => {
      queryClient.invalidateQueries(["playlists", user?._id]);
      setShowCreate(false);
      setNewName("");
      setNewDesc("");
      toast.success("Playlist created successfully");
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || "Failed to create playlist");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => playlistService.deletePlaylist(id),
    onSuccess: () => {
      queryClient.invalidateQueries(["playlists", user?._id]);
      toast.success("Playlist deleted");
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || "Failed to delete playlist");
    },
  });

  // Safe array extraction
  const raw = data?.data?.data;
  const playlists = Array.isArray(raw) ? raw : [];

  return (
    <div className="px-4 py-6 max-w-[1280px] mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold flex items-center gap-2">
          <HiCollection className="text-yt-red" /> Playlists
        </h1>
        <button
          onClick={() => setShowCreate((v) => !v)}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          <HiPlus /> New playlist
        </button>
      </div>

      {/* Create form */}
      {showCreate && (
        <div className="bg-yt-surface border border-yt-border rounded-xl p-4 mb-6 flex flex-col gap-3 max-w-md">
          <h3 className="font-semibold text-sm">Create new playlist</h3>
          <input
            placeholder="Playlist name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            className="bg-yt-bg border border-yt-border rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
          />
          <input
            placeholder="Description (optional)"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            className="bg-yt-bg border border-yt-border rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
          />
          <div className="flex gap-2">
            <button
              onClick={() => newName.trim() && createMutation.mutate()}
              disabled={!newName.trim() || createMutation.isPending}
              className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded text-sm disabled:opacity-50"
            >
              Create
            </button>
            <button
              onClick={() => setShowCreate(false)}
              className="bg-yt-hover px-4 py-2 rounded text-sm hover:bg-yt-border"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <PlaylistCardSkeleton key={i} />
          ))}
        </div>
      ) : playlists.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3 text-yt-muted">
          <HiCollection className="text-6xl opacity-20" />
          <p className="text-lg font-medium">No playlists yet</p>
          <p className="text-sm">Create a playlist to get started.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {playlists.map((pl) => (
            <div
              key={pl._id}
              className="bg-yt-surface border border-yt-border rounded-xl overflow-hidden group"
            >
              <Link
                to={`/playlist/${pl._id}`}
                className="block aspect-video bg-yt-hover relative overflow-hidden"
              >
                {pl.videos?.[0]?.thumbnailUrl ? (
                  <img
                    src={pl.videos[0].thumbnailUrl}
                    alt={pl.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-yt-muted">
                    <HiCollection className="text-4xl opacity-30" />
                  </div>
                )}
                <div className="absolute bottom-2 right-2 bg-black/70 text-xs px-2 py-0.5 rounded">
                  {pl.videos?.length ?? 0} videos
                </div>
              </Link>
              <div className="p-3 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-medium text-sm truncate">{pl.name}</p>
                  {pl.description && (
                    <p className="text-xs text-yt-muted truncate">
                      {pl.description}
                    </p>
                  )}
                </div>
                <button
                  onClick={() => deleteMutation.mutate(pl._id)}
                  className="text-yt-muted hover:text-red-400 p-1 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <HiTrash />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
