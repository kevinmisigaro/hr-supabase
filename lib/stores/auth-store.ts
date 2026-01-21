import { create } from "zustand";
import type { User } from "@supabase/supabase-js";
import type { Profile, Employee } from "@/lib/types/database.types";

interface AuthState {
  user: User | null;
  profile: Profile | null;
  employee: Employee | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  setUser: (user: User | null) => void;
  setProfile: (profile: Profile | null) => void;
  setEmployee: (employee: Employee | null) => void;
  setLoading: (loading: boolean) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  profile: null,
  employee: null,
  isLoading: true,
  isAuthenticated: false,
  setUser: (user) =>
    set({ user, isAuthenticated: !!user, isLoading: false }),
  setProfile: (profile) => set({ profile }),
  setEmployee: (employee) => set({ employee }),
  setLoading: (isLoading) => set({ isLoading }),
  clearAuth: () =>
    set({
      user: null,
      profile: null,
      employee: null,
      isAuthenticated: false,
      isLoading: false,
    }),
}));
