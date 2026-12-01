import { useEffect, useState, type ReactNode } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Menu,
  Search,
  Smartphone,
  X,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/services/api";
import { useAuthStore } from "@/store/authStore";
import { useUIStore } from "@/store/uiStore";
import { AGENCY_NAV_GROUPS, CLIENT_NAV_GROUPS } from "./navigation";
import { Modal } from "@/components/ui/FormModal";
import { StatusBadge } from "@/components/ui/Badge";
import type { ClientItem, PaginatedResponse } from "@/types/erp";

interface SearchResultPayload {
  employees: Array<{ id: string; label: string; sub: string }>;
  clients: Array<{ id: string; label: string; sub: string }>;
  worksites: Array<{ id: string; label: string; sub: string }>;
  invoices: Array<{ id: string; label: string; sub: string }>;
}

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  category: string;
  action_url?: string;
  is_read: boolean;
  created_at: string;
}

export function AppShell({ children }: { children: ReactNode }) {
  const { user, logout, hasPermission } = useAuthStore();
  const {
    sidebarCollapsed,
    toggleSidebar,
    mobileMenuOpen,
    setMobileMenuOpen,
    selectedClientId,
    setSelectedClientId,
  } = useUIStore();
  const navigate = useNavigate();

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [notifOpen, setNotifOpen] = useState(false);

  const isClientPortal = user?.portal_type === "client";
  const navGroups = isClientPortal ? CLIENT_NAV_GROUPS : AGENCY_NAV_GROUPS;

  const { data: clientsData } = useQuery({
    queryKey: ["topbar-clients"],
    queryFn: () => apiRequest<PaginatedResponse<ClientItem>>("/clients?page_size=50"),
    enabled: !isClientPortal && hasPermission("clients:view"),
  });

  const { data: notifications = [], refetch: refetchNotifs } = useQuery({
    queryKey: ["notifications"],
    queryFn: () => apiRequest<NotificationItem[]>("/notifications"),
    enabled: !!user,
  });

  const { data: searchResults } = useQuery({
    queryKey: ["global-search", searchQuery],
    queryFn: () => apiRequest<SearchResultPayload>(`/analytics/global-search?q=${encodeURIComponent(searchQuery)}`),
    enabled: searchOpen && searchQuery.trim().length >= 2,
  });

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex flex-col h-full bg-[#111F3A] text-[#F8FAFC]">
      <div className="h-16 px-4 flex items-center justify-between border-b border-[#1D3C69]/60 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/tamilnex-icon.png"
            alt="TamilNex"
            className="h-8 w-8 rounded-[8px] bg-white object-contain p-0.5 shrink-0"
          />
          {(!sidebarCollapsed || isMobile) && (
            <div className="truncate">
              <p className="text-[14.5px] font-semibold leading-tight text-white truncate">TamizhNex</p>
              <p className="text-[10.5px] text-[#38BDF8] truncate">
                {isClientPortal ? "Client Portal" : "HRMS Suite"}
              </p>
            </div>
          )}
        </div>
        {isMobile ? (
          <button onClick={() => setMobileMenuOpen(false)} className="p-1 text-[#A8B6CC] hover:text-white">
            <X className="h-5 w-5" />
          </button>
        ) : (
          <button
            onClick={toggleSidebar}
            title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="p-1.5 rounded-[6px] text-[#A8B6CC] hover:bg-[#172B4D] hover:text-white"
          >
            {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto sidebar-scroll py-4 px-2.5 space-y-5">
        {navGroups.map((group) => {
          const visibleItems = group.items.filter(
            (item) => !item.permission || hasPermission(item.permission)
          );
          if (visibleItems.length === 0) return null;
          return (
            <div key={group.title}>
              {(!sidebarCollapsed || isMobile) && (
                <p className="px-2.5 mb-1.5 text-[10.5px] font-semibold tracking-wider text-[#A8B6CC]/75 uppercase">
                  {group.title}
                </p>
              )}
              <div className="space-y-0.5">
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      onClick={() => isMobile && setMobileMenuOpen(false)}
                      title={sidebarCollapsed && !isMobile ? item.label : undefined}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-2.5 py-2 rounded-[8px] text-[13px] font-medium transition-colors ${
                          isActive
                            ? "bg-[#1D3C69] text-white"
                            : "text-[#A8B6CC] hover:bg-[#172B4D] hover:text-[#F8FAFC]"
                        }`
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {(!sidebarCollapsed || isMobile) && <span className="truncate">{item.label}</span>}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[#1D3C69]/60 space-y-2 shrink-0">
        {!isClientPortal && (
          <NavLink
            to="/m"
            className="flex items-center gap-2.5 px-2.5 py-2 rounded-[8px] text-[12.5px] font-medium text-[#38BDF8] bg-[#172B4D] hover:bg-[#1D3C69] transition-colors"
          >
            <Smartphone className="h-4 w-4 shrink-0" />
            {(!sidebarCollapsed || isMobile) && <span>Employee Mobile PWA</span>}
          </NavLink>
        )}
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[8px] text-[12.5px] font-medium text-[#A8B6CC] hover:bg-[#172B4D] hover:text-white transition-colors"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {(!sidebarCollapsed || isMobile) && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F5F7FB]">
      {/* Desktop Sticky Sidebar */}
      <aside
        className={`hidden lg:block sticky top-0 h-screen shrink-0 transition-all duration-200 z-30 ${
          sidebarCollapsed ? "w-[68px]" : "w-[252px]"
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#111F3A]/50" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative w-64 h-full z-10">{renderSidebarContent(true)}</div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 bg-white border-b border-[#E2E8F0] px-4 lg:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-[8px] border border-[#E2E8F0] text-[#172B4D]"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>

            <button
              onClick={() => setSearchOpen(true)}
              className="hidden sm:flex items-center gap-2.5 h-9 px-3 w-64 md:w-80 bg-[#F8FAFC] border border-[#E2E8F0] rounded-[8px] text-[13px] text-[#64748B] hover:border-[#CBD5E1] transition-colors"
            >
              <Search className="h-4 w-4 text-[#94A3B8]" />
              <span className="flex-1 text-left truncate">Search employees, clients, sites...</span>
              <kbd className="text-[11px] bg-white border border-[#E2E8F0] px-1.5 py-0.5 rounded text-[#64748B]">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-3">
            {!isClientPortal && clientsData && (
              <select
                aria-label="Filter by client"
                value={selectedClientId}
                onChange={(e) => setSelectedClientId(e.target.value)}
                className="hidden md:block h-9 px-3 text-[12.5px] bg-[#F8FAFC] border border-[#E2E8F0] rounded-[8px] text-[#172B4D] focus:outline-none focus:border-[#2563EB]"
              >
                <option value="">All Client Accounts</option>
                {clientsData.items.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.trade_name}
                  </option>
                ))}
              </select>
            )}

            <button
              onClick={() => {
                setNotifOpen(true);
                refetchNotifs();
              }}
              className="relative p-2 rounded-[8px] border border-[#E2E8F0] text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#172B4D]"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-[#DC2626] text-white text-[10px] font-semibold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            <div className="flex items-center gap-2.5 pl-2 border-l border-[#E2E8F0]">
              <div className="h-8 w-8 rounded-full bg-[#EFF6FF] border border-[#DBEAFE] text-[#2563EB] font-semibold text-[12px] flex items-center justify-center">
                {user?.full_name?.slice(0, 2).toUpperCase() || "PR"}
              </div>
              <div className="hidden sm:block text-left leading-tight">
                <p className="text-[12.5px] font-semibold text-[#172B4D] max-w-[160px] truncate">
                  {user?.full_name}
                </p>
                <p className="text-[11px] text-[#64748B] capitalize">
                  {user?.roles?.[0]?.replace(/_/g, " ") || "User"}
                </p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto">{children}</main>
      </div>

      {/* Global Search / Command Palette Modal */}
      <Modal
        open={searchOpen}
        onOpenChange={setSearchOpen}
        title="Global Permission-Aware Search"
        description="Search across authorized employees, clients, worksites, and invoices"
        maxWidth="max-w-xl"
      >
        <div className="space-y-4">
          <input
            autoFocus
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Type at least 2 characters (e.g. Arjun, Apex, INV)..."
            className="w-full h-10 px-3.5 text-[13.5px] border border-[#CBD5E1] rounded-[8px] focus:outline-none focus:border-[#2563EB]"
          />
          {searchResults && (
            <div className="space-y-3 max-h-80 overflow-y-auto">
              {(
                [
                  ["Employees", searchResults.employees, "/employees"],
                  ["Clients", searchResults.clients, "/clients"],
                  ["Worksites", searchResults.worksites, "/worksites"],
                  ["Invoices", searchResults.invoices, "/finance/invoices"],
                ] as const
              ).map(([group, rows, target]) =>
                rows.length > 0 ? (
                  <div key={group}>
                    <p className="text-[11px] font-semibold uppercase text-[#64748B] mb-1">{group}</p>
                    <div className="space-y-1">
                      {rows.map((r) => (
                        <button
                          key={r.id}
                          onClick={() => {
                            setSearchOpen(false);
                            navigate(target);
                          }}
                          className="w-full flex items-center justify-between px-3 py-2 rounded-[8px] hover:bg-[#EFF6FF] text-left"
                        >
                          <span className="text-[13px] font-medium text-[#172B4D]">{r.label}</span>
                          <span className="text-[12px] text-[#64748B]">{r.sub}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null
              )}
            </div>
          )}
        </div>
      </Modal>

      {/* Notifications Drawer Modal */}
      <Modal
        open={notifOpen}
        onOpenChange={setNotifOpen}
        title="Notification Center"
        description="Operational alerts, approvals, contract & compliance reminders"
      >
        <div className="space-y-2.5 max-h-96 overflow-y-auto">
          {notifications.length === 0 ? (
            <p className="text-[13px] text-[#64748B] py-6 text-center">No notifications right now.</p>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`p-3 rounded-[10px] border ${
                  n.is_read ? "bg-white border-[#E2E8F0]" : "bg-[#EFF6FF] border-[#DBEAFE]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[13px] font-semibold text-[#172B4D]">{n.title}</p>
                  <StatusBadge status={n.category} />
                </div>
                <p className="text-[12.5px] text-[#64748B] mt-1">{n.message}</p>
                {!n.is_read && (
                  <button
                    onClick={async () => {
                      await apiRequest(`/notifications/${n.id}/read`, { method: "POST" });
                      refetchNotifs();
                    }}
                    className="mt-2 text-[11.5px] font-medium text-[#2563EB] hover:underline"
                  >
                    Mark as read
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      </Modal>
    </div>
  );
}
