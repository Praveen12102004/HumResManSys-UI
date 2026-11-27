import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: "success" | "error" | "info" | "warning";
}

interface UIState {
  sidebarCollapsed: boolean;
  mobileMenuOpen: boolean;
  selectedClientId: string;
  selectedWorksiteId: string;
  toasts: ToastMessage[];
  toggleSidebar: () => void;
  setMobileMenuOpen: (open: boolean) => void;
  setSelectedClientId: (id: string) => void;
  setSelectedWorksiteId: (id: string) => void;
  pushToast: (toast: Omit<ToastMessage, "id">) => void;
  dismissToast: (id: string) => void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      mobileMenuOpen: false,
      selectedClientId: "",
      selectedWorksiteId: "",
      toasts: [],
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setMobileMenuOpen: (mobileMenuOpen) => set({ mobileMenuOpen }),
      setSelectedClientId: (selectedClientId) => set({ selectedClientId, selectedWorksiteId: "" }),
      setSelectedWorksiteId: (selectedWorksiteId) => set({ selectedWorksiteId }),
      pushToast: (toast) => {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        set((s) => ({ toasts: [...s.toasts, { ...toast, id }] }));
        setTimeout(() => {
          set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
        }, 4200);
      },
      dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
    }),
    {
      name: "prav-erp-ui",
      partialize: (state) => ({
        sidebarCollapsed: state.sidebarCollapsed,
        selectedClientId: state.selectedClientId,
        selectedWorksiteId: state.selectedWorksiteId,
      }),
    }
  )
);
