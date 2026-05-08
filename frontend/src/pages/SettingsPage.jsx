import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import useAuthStore from "../store/authStore";
import { authService } from "../services/auth.service";
import { HiCamera } from "react-icons/hi";
import { useRef } from "react";

export default function SettingsPage() {
  const { user, setUser } = useAuthStore();
  const queryClient = useQueryClient();
  const [fullname, setFullname] = useState(user?.fullname || "");
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const avatarRef = useRef();
  const coverRef = useRef();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwSuccess, setPwSuccess] = useState("");
  const [pwError, setPwError] = useState("");

  const updateMutation = useMutation({
    mutationFn: () => authService.updateProfile({ fullname }),
    onSuccess: (res) => {
      setUser(res.data.data);
      setSuccess("Profile updated");
      setTimeout(() => setSuccess(""), 3000);
    },
    onError: (err) => setError(err.response?.data?.message || "Update failed"),
  });

  const avatarMutation = useMutation({
    mutationFn: (file) => {
      const fd = new FormData();
      fd.append("avatar", file);
      return authService.changeAvatar(fd);
    },
    onSuccess: (res) => {
      setUser(res.data.data);
      queryClient.invalidateQueries(["profile"]);
    },
  });

  const coverMutation = useMutation({
    mutationFn: (file) => {
      const fd = new FormData();
      fd.append("coverImage", file);
      return authService.changeCoverImage(fd);
    },
    onSuccess: (res) => setUser(res.data.data),
  });

  const pwMutation = useMutation({
    mutationFn: () =>
      authService.changePassword({ currentPassword, newPassword }),
    onSuccess: () => {
      setPwSuccess("Password changed");
      setCurrentPassword("");
      setNewPassword("");
      setTimeout(() => setPwSuccess(""), 3000);
    },
    onError: (err) => setPwError(err.response?.data?.message || "Failed"),
  });

  return (
    <div className="px-4 py-6 max-w-2xl mx-auto">
      <h1 className="text-xl font-semibold mb-6">Settings</h1>

      {/* Profile section */}
      <div className="bg-yt-surface border border-yt-border rounded-xl overflow-hidden mb-6">
        {/* Cover */}
        <div
          className="relative w-full h-28 bg-yt-hover cursor-pointer group overflow-hidden"
          onClick={() => coverRef.current.click()}
        >
          {user?.coverImage && (
            <img
              src={user.coverImage}
              alt="Cover"
              className="w-full h-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
            <HiCamera className="text-white text-2xl" />
          </div>
          <input
            ref={coverRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) =>
              e.target.files[0] && coverMutation.mutate(e.target.files[0])
            }
          />
        </div>

        <div className="px-6 pb-6">
          {/* Avatar */}
          <div className="flex items-end gap-4 -mt-8 mb-4">
            <div
              className="relative w-16 h-16 rounded-full overflow-hidden border-4 border-yt-surface bg-yt-hover cursor-pointer group"
              onClick={() => avatarRef.current.click()}
            >
              {user?.avatar && (
                <img
                  src={user.avatar}
                  alt={user.fullname}
                  className="w-full h-full object-cover"
                />
              )}
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-full">
                <HiCamera className="text-white text-lg" />
              </div>
              <input
                ref={avatarRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) =>
                  e.target.files[0] && avatarMutation.mutate(e.target.files[0])
                }
              />
            </div>
          </div>

          {success && <p className="text-green-400 text-sm mb-3">{success}</p>}
          {error && <p className="text-red-400 text-sm mb-3">{error}</p>}

          <div className="flex flex-col gap-4">
            <div>
              <label className="block text-xs text-yt-muted mb-1">
                Full name
              </label>
              <input
                value={fullname}
                onChange={(e) => setFullname(e.target.value)}
                className="w-full bg-yt-bg border border-yt-border rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs text-yt-muted mb-1">Email</label>
              <input
                value={user?.email || ""}
                readOnly
                className="w-full bg-yt-hover border border-yt-border rounded px-3 py-2 text-sm text-yt-muted cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block text-xs text-yt-muted mb-1">
                Username
              </label>
              <input
                value={`@${user?.username || ""}`}
                readOnly
                className="w-full bg-yt-hover border border-yt-border rounded px-3 py-2 text-sm text-yt-muted cursor-not-allowed"
              />
            </div>
            <button
              onClick={() => updateMutation.mutate()}
              disabled={updateMutation.isPending}
              className="self-start bg-blue-600 hover:bg-blue-500 text-white px-6 py-2 rounded font-medium text-sm transition-colors disabled:opacity-50"
            >
              Save changes
            </button>
          </div>
        </div>
      </div>

      {/* Change password */}
      <div className="bg-yt-surface border border-yt-border rounded-xl p-6">
        <h2 className="font-semibold mb-4">Change password</h2>
        {pwSuccess && (
          <p className="text-green-400 text-sm mb-3">{pwSuccess}</p>
        )}
        {pwError && <p className="text-red-400 text-sm mb-3">{pwError}</p>}
        <div className="flex flex-col gap-4">
          <div>
            <label className="block text-xs text-yt-muted mb-1">
              Current password
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full bg-yt-bg border border-yt-border rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs text-yt-muted mb-1">
              New password
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full bg-yt-bg border border-yt-border rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
            />
          </div>
          <button
            onClick={() => pwMutation.mutate()}
            disabled={!currentPassword || !newPassword || pwMutation.isPending}
            className="self-start bg-blue-600 hover:bg-blue-500 text-white px-6 py-2 rounded font-medium text-sm transition-colors disabled:opacity-50"
          >
            Update password
          </button>
        </div>
      </div>
    </div>
  );
}
