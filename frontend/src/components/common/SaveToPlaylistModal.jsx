import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { HiX, HiCheck, HiPlus, HiCollection } from "react-icons/hi";
import { toast } from "react-toastify";
import { playlistService } from "../../services/playlist.service";
import useAuthStore from "../../store/authStore";

/**
 * Modal to save a video to one or more playlists, or create a new playlist.
 * Usage: <SaveToPlaylistModal videoId={videoId} onClose={() => setShow(false)} />
 */
export default function SaveToPlaylistModal({ videoId, onClose }) {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const [newName, setNewName] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [pending, setPending] = useState(new Set());

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["playlists", user?._id],
    queryFn: () => playlistService.getUserPlaylists(user._id),
    enabled: !!user?._id,
  });

  const playlists = Array.isArray(data?.data?.data) ? data.data.data : [];

  // Determine which playlists already contain this video
  const playlistsWithVideo = new Set(
    playlists
      .filter((pl) =>
        pl.videos?.some((v) =>
          typeof v === "string" ? v === videoId : v?._id === videoId,
        ),
      )
      .map((pl) => pl._id),
  );

  const handleToggle = async (playlistId) => {
    const isIn = playlistsWithVideo.has(playlistId);
    setPending((s) => new Set([...s, playlistId]));
    try {
      if (isIn) {
        await playlistService.removeVideoFromPlaylist(videoId, playlistId);
        toast.success("Removed from playlist");
      } else {
        await playlistService.addVideoToPlaylist(videoId, playlistId);
        toast.success("Saved to playlist");
      }
      refetch();
      queryClient.invalidateQueries({ queryKey: ["playlists"] });
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update playlist");
    } finally {
      setPending((s) => {
        const n = new Set(s);
        n.delete(playlistId);
        return n;
      });
    }
  };

  const createMutation = useMutation({
    mutationFn: () => playlistService.createPlaylist({ name: newName.trim() }),
    onSuccess: async (res) => {
      const newId = res.data?.data?._id;
      toast.success(`Playlist "${newName.trim()}" created`);
      setNewName("");
      setShowCreateForm(false);
      // Auto-add video to the newly created playlist
      if (newId) {
        try {
          await playlistService.addVideoToPlaylist(videoId, newId);
          toast.success("Video added to new playlist");
        } catch {
          // non-critical
        }
      }
      refetch();
      queryClient.invalidateQueries({ queryKey: ["playlists"] });
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || "Failed to create playlist");
    },
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4"
      onClick={onClose}
    >
      <div
        className="bg-yt-surface border border-yt-border rounded-xl p-5 w-full max-w-sm shadow-2xl flex flex-col max-h-[80vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-4 flex-shrink-0">
          <h2 className="font-semibold text-base">Save to playlist</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-yt-hover transition-colors text-yt-muted hover:text-yt-text"
          >
            <HiX className="text-lg" />
          </button>
        </div>

        {/* Playlist list */}
        <div className="flex-1 overflow-y-auto min-h-0 mb-4">
          {isLoading ? (
            <p className="text-sm text-yt-muted text-center py-4">
              Loading playlists...
            </p>
          ) : playlists.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-6 text-yt-muted">
              <HiCollection className="text-3xl opacity-30" />
              <p className="text-sm">No playlists yet</p>
            </div>
          ) : (
            <div className="space-y-0.5">
              {playlists.map((pl) => {
                const isIn = playlistsWithVideo.has(pl._id);
                const isBusy = pending.has(pl._id);
                return (
                  <button
                    key={pl._id}
                    onClick={() => handleToggle(pl._id)}
                    disabled={isBusy}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-yt-hover transition-colors text-left disabled:opacity-50"
                  >
                    <div
                      className={`w-5 h-5 rounded border-2 flex items-center justify-center flex-shrink-0 transition-colors ${
                        isIn ? "bg-blue-600 border-blue-600" : "border-yt-muted"
                      }`}
                    >
                      {isIn && <HiCheck className="text-white text-xs" />}
                    </div>
                    <span className="text-sm flex-1 truncate">{pl.name}</span>
                    <span className="text-xs text-yt-muted flex-shrink-0">
                      {pl.videos?.length ?? 0}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Create new playlist */}
        <div className="flex-shrink-0 border-t border-yt-border pt-3">
          {showCreateForm ? (
            <div className="space-y-2">
              <input
                placeholder="New playlist name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && newName.trim())
                    createMutation.mutate();
                  if (e.key === "Escape") setShowCreateForm(false);
                }}
                autoFocus
                className="w-full bg-yt-bg border border-yt-border rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
              />
              <div className="flex gap-2">
                <button
                  onClick={() => newName.trim() && createMutation.mutate()}
                  disabled={!newName.trim() || createMutation.isPending}
                  className="flex-1 bg-blue-600 hover:bg-blue-500 text-white py-2 rounded text-sm font-medium disabled:opacity-50 transition-colors"
                >
                  {createMutation.isPending ? "Creating..." : "Create"}
                </button>
                <button
                  onClick={() => {
                    setShowCreateForm(false);
                    setNewName("");
                  }}
                  className="flex-1 bg-yt-hover hover:bg-yt-border py-2 rounded text-sm transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setShowCreateForm(true)}
              className="flex items-center gap-2 text-sm text-blue-400 hover:text-blue-300 transition-colors"
            >
              <HiPlus className="text-base" />
              New playlist
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
