import { create } from "zustand";
import { authService } from "../services/auth.service";

const useAuthStore = create((set, get) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,

  setUser: (user) => set({ user, isAuthenticated: !!user }),

  login: async (credentials) => {
    const res = await authService.login(credentials);
    // Backend sets accessToken as httpOnly cookie; user object is in res.data.data
    const user = res.data.data;
    set({ user, isAuthenticated: true });
    return res.data;
  },

  register: async (formData) => {
    const res = await authService.register(formData);
    return res.data;
  },

  logout: async () => {
    try {
      await authService.logout();
    } finally {
      localStorage.removeItem("accessToken");
      set({ user: null, isAuthenticated: false });
    }
  },

  loadUser: async () => {
    // Always try to fetch profile — auth token lives in httpOnly cookie
    try {
      const res = await authService.getProfile();
      set({ user: res.data.data, isAuthenticated: true, isLoading: false });
    } catch {
      set({ user: null, isAuthenticated: false, isLoading: false });
    }
  },
}));

export default useAuthStore;
