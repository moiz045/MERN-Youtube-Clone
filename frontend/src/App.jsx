import { lazy, Suspense, useEffect } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import Layout from "./components/layout/Layout";
import ProtectedRoute from "./routes/ProtectedRoute";
import useAuthStore from "./store/authStore";
import {
  loadInteractions,
  resetInteractions,
} from "./store/slices/interactionSlice";

const HomePage = lazy(() => import("./pages/HomePage"));
const WatchPage = lazy(() => import("./pages/WatchPage"));
const SearchPage = lazy(() => import("./pages/SearchPage"));
const LoginPage = lazy(() => import("./pages/LoginPage"));
const RegisterPage = lazy(() => import("./pages/RegisterPage"));
const ChannelPage = lazy(() => import("./pages/ChannelPage"));
const UploadPage = lazy(() => import("./pages/UploadPage"));
const DashboardPage = lazy(() => import("./pages/DashboardPage"));
const LikedVideosPage = lazy(() => import("./pages/LikedVideosPage"));
const HistoryPage = lazy(() => import("./pages/HistoryPage"));
const SubscriptionsPage = lazy(() => import("./pages/SubscriptionsPage"));
const SettingsPage = lazy(() => import("./pages/SettingsPage"));
const WatchLaterPage = lazy(() => import("./pages/WatchLaterPage"));
const PlaylistsPage = lazy(() => import("./pages/PlaylistsPage"));
const YourVideosPage = lazy(() => import("./pages/YourVideosPage"));
const PlaylistDetailPage = lazy(() => import("./pages/PlaylistDetailPage"));
const ExplorePage = lazy(() => import("./pages/ExplorePage"));

function PageLoader() {
  return (
    <div className="flex items-center justify-center min-h-[40vh]">
      <div className="w-8 h-8 border-4 border-yt-border border-t-yt-red rounded-full animate-spin" />
    </div>
  );
}

export default function App() {
  const { loadUser, isAuthenticated, user, isLoading } = useAuthStore();
  const dispatch = useDispatch();

  // Resolve auth on mount (runs once — loadUser is a stable Zustand reference)
  useEffect(() => {
    loadUser();
  }, [loadUser]);

  // Load interaction state only after auth state is fully resolved
  useEffect(() => {
    if (isLoading) return; // Still resolving — don't act on intermediate false state
    if (isAuthenticated && user?._id) {
      dispatch(loadInteractions(user._id));
    } else {
      dispatch(resetInteractions());
    }
  }, [isAuthenticated, user?._id, isLoading, dispatch]);

  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* Auth pages (no layout) */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Main layout */}
        <Route element={<Layout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/watch/:videoId" element={<WatchPage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/channel/:username" element={<ChannelPage />} />
          <Route
            path="/playlist/:playlistId"
            element={<PlaylistDetailPage />}
          />

          {/* Protected */}
          <Route
            path="/upload"
            element={
              <ProtectedRoute>
                <UploadPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/liked-videos"
            element={
              <ProtectedRoute>
                <LikedVideosPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/history"
            element={
              <ProtectedRoute>
                <HistoryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/subscriptions"
            element={
              <ProtectedRoute>
                <SubscriptionsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/settings"
            element={
              <ProtectedRoute>
                <SettingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/watch-later"
            element={
              <ProtectedRoute>
                <WatchLaterPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/playlists"
            element={
              <ProtectedRoute>
                <PlaylistsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/your-videos"
            element={
              <ProtectedRoute>
                <YourVideosPage />
              </ProtectedRoute>
            }
          />
          <Route path="/explore/:category" element={<ExplorePage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
