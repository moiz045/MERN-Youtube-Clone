import axios from "axios";

// Lazy-loaded store reference to avoid circular dependencies at module init time.
// Populated on first use (after the module graph is fully initialized).
let _authStore = null;
const getAuthStore = () => {
  if (!_authStore) {
    // Zustand stores expose getState() on the hook function itself
    _authStore = require("../store/authStore").default;
  }
  return _authStore;
};

const api = axios.create({
  baseURL: "/api/v1",
  withCredentials: true,
});

// Attach access token from localStorage if present
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("accessToken");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auto-refresh token on 401
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) prom.reject(error);
    else prom.resolve(token);
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }
      originalRequest._retry = true;
      isRefreshing = true;
      try {
        const res = await axios.post(
          "/api/v1/users/refreshtoken",
          {},
          { withCredentials: true },
        );
        const newToken = res.data?.data?.accessToken;
        if (newToken) {
          localStorage.setItem("accessToken", newToken);
          api.defaults.headers.common.Authorization = `Bearer ${newToken}`;
          processQueue(null, newToken);
        }
        return api(originalRequest);
      } catch (err) {
        processQueue(err, null);
        localStorage.removeItem("accessToken");
        // Clear auth state without a hard redirect — ProtectedRoute will handle
        // redirecting protected pages; guests can still browse public pages.
        try {
          getAuthStore().getState().setUser(null);
        } catch {
          // ignore — store may not be available yet
        }
        return Promise.reject(err);
      } finally {
        isRefreshing = false;
      }
    }
    return Promise.reject(error);
  },
);

export default api;
