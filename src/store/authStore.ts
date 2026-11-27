import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { AuthTokenResponse, AuthUser } from "@/types/erp";

interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  refreshToken: string | null;
  setSession: (data: AuthTokenResponse) => void;
  updateAccessToken: (accessToken: string, refreshToken: string) => void;
  logout: () => void;
  hasPermission: (permission: string) => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      setSession: (data) =>
        set({
          user: data.user,
          accessToken: data.access_token,
          refreshToken: data.refresh_token,
        }),
      updateAccessToken: (accessToken, refreshToken) => set({ accessToken, refreshToken }),
      logout: () => set({ user: null, accessToken: null, refreshToken: null }),
      hasPermission: (permission) => {
        const user = get().user;
        if (!user) return false;
        if (user.roles.includes("platform_super_admin") || user.roles.includes("agency_owner")) {
          return true;
        }
        return user.permissions.includes(permission);
      },
    }),
    { name: "prav-erp-auth" }
  )
);
