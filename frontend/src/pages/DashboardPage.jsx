import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { dashboardService } from "../services/dashboard.service";
import { videoService } from "../services/video.service";
import { formatViews, formatTimeAgo } from "../utils/formatters";
import {
  HiEye,
  HiThumbUp,
  HiUsers,
  HiVideoCamera,
  HiPencil,
  HiTrash,
} from "react-icons/hi";
import { Link } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Skeleton from "../components/common/Skeleton";

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className="bg-yt-surface border border-yt-border rounded-xl p-5 flex items-center gap-4">
      <div
        className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}
      >
        <Icon className="text-2xl text-white" />
      </div>
      <div>
        <p className="text-2xl font-bold">{value ?? 0}</p>
        <p className="text-sm text-yt-muted">{label}</p>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const queryClient = useQueryClient();

  const { data: statsData, isLoading: statsLoading } = useQuery({
    queryKey: ["dashboardStats"],
    queryFn: () => dashboardService.getChannelStats(),
  });

  const { data: videosData, isLoading: videosLoading } = useQuery({
    queryKey: ["studioVideos"],
    queryFn: () => dashboardService.getChannelVideos(),
  });

  const deleteMutation = useMutation({
    mutationFn: (videoId) => videoService.deleteVideo(videoId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["studioVideos"] });
      queryClient.invalidateQueries({ queryKey: ["myVideos"] });
      queryClient.invalidateQueries({ queryKey: ["dashboardStats"] });
      queryClient.invalidateQueries({ queryKey: ["videos"] });
    },
  });

  const toggleMutation = useMutation({
    mutationFn: (videoId) => videoService.togglePublishStatus(videoId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["studioVideos"] });
      queryClient.invalidateQueries({ queryKey: ["videos"] });
    },
  });

  const stats =
    statsData?.data?.message &&
    typeof statsData.data.message === "object" &&
    !Array.isArray(statsData.data.message)
      ? statsData.data.message
      : {};
  const videos = Array.isArray(videosData?.data?.message)
    ? videosData.data.message
    : [];

  return (
    <div className="px-4 py-6 max-w-[1280px] mx-auto">
      <h1 className="text-xl font-semibold mb-6">Channel Dashboard</h1>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {statsLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded-xl" />
          ))
        ) : (
          <>
            <StatCard
              icon={HiEye}
              label="Total views"
              value={stats.totalViews}
              color="bg-blue-600"
            />
            <StatCard
              icon={HiThumbUp}
              label="Total likes"
              value={stats.totalLikes}
              color="bg-green-600"
            />
            <StatCard
              icon={HiUsers}
              label="Subscribers"
              value={stats.subscribersCount}
              color="bg-purple-600"
            />
            <StatCard
              icon={HiVideoCamera}
              label="Videos"
              value={stats.totalVideos}
              color="bg-yt-red"
            />
          </>
        )}
      </div>

      {/* Videos table */}
      <div className="bg-yt-surface border border-yt-border rounded-xl overflow-hidden">
        <div className="flex items-center justify-between p-4 border-b border-yt-border">
          <h2 className="font-semibold">Your videos</h2>
          <Link
            to="/upload"
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
          >
            <HiVideoCamera />
            Upload
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-yt-border text-yt-muted">
                <th className="text-left px-4 py-3">Video</th>
                <th className="text-left px-4 py-3">Status</th>
                <th className="text-left px-4 py-3">Views</th>
                <th className="text-left px-4 py-3">Date</th>
                <th className="text-left px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {videosLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="border-b border-yt-border">
                    <td className="px-4 py-3">
                      <Skeleton className="h-4 w-48" />
                    </td>
                    <td className="px-4 py-3">
                      <Skeleton className="h-4 w-20" />
                    </td>
                    <td className="px-4 py-3">
                      <Skeleton className="h-4 w-16" />
                    </td>
                    <td className="px-4 py-3">
                      <Skeleton className="h-4 w-24" />
                    </td>
                    <td className="px-4 py-3">
                      <Skeleton className="h-4 w-16" />
                    </td>
                  </tr>
                ))
              ) : videos.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-yt-muted"
                  >
                    No videos yet.{" "}
                    <Link
                      to="/upload"
                      className="text-blue-400 hover:underline"
                    >
                      Upload your first video
                    </Link>
                  </td>
                </tr>
              ) : (
                videos.map((video) => (
                  <tr
                    key={video._id}
                    className="border-b border-yt-border hover:bg-yt-hover/50 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={video.thumbnailUrl}
                          alt={video.title}
                          className="w-20 h-12 object-cover rounded"
                        />
                        <span className="line-clamp-2 max-w-xs">
                          {video.title}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => toggleMutation.mutate(video._id)}
                        className={`px-2 py-1 rounded text-xs font-medium ${
                          video.isPublished
                            ? "bg-green-900/40 text-green-400"
                            : "bg-yellow-900/40 text-yellow-400"
                        }`}
                      >
                        {video.isPublished ? "Published" : "Private"}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-yt-muted">
                      {formatViews(video.views)}
                    </td>
                    <td className="px-4 py-3 text-yt-muted">
                      {formatTimeAgo(video.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Link
                          to={`/edit/${video._id}`}
                          className="p-1.5 rounded hover:bg-yt-border transition-colors text-yt-muted hover:text-yt-text"
                        >
                          <HiPencil />
                        </Link>
                        <button
                          onClick={() => deleteMutation.mutate(video._id)}
                          className="p-1.5 rounded hover:bg-red-900/30 transition-colors text-yt-muted hover:text-red-400"
                        >
                          <HiTrash />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
