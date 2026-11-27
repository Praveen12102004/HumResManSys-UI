import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CalendarOff,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  LogOut,
  MapPin,
  RefreshCw,
  WifiOff,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { apiRequest, downloadProtectedFile } from "@/services/api";
import { useAuthStore } from "@/store/authStore";
import { useUIStore } from "@/store/uiStore";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/Badge";
import { FormField, SelectInput, TextInput } from "@/components/ui/FormModal";
import type { AttendanceItem, EmployeeItem, PaginatedResponse } from "@/types/erp";

interface OfflinePunch {
  action: "check_in" | "check_out";
  worksite_id?: string;
  latitude?: number;
  longitude?: number;
  client_punch_uuid: string;
  punched_at: string;
}

const OFFLINE_KEY = "prav-offline-punches";

export function EmployeeMobileApp() {
  const { user, logout } = useAuthStore();
  const pushToast = useUIStore((s) => s.pushToast);
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [tab, setTab] = useState<"home" | "attendance" | "leave" | "payslips">("home");
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [offlineQueue, setOfflineQueue] = useState<OfflinePunch[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(OFFLINE_KEY) || "[]");
    } catch {
      return [];
    }
  });
  const [leaveForm, setLeaveForm] = useState({
    leave_type_id: "",
    start_date: new Date().toISOString().slice(0, 10),
    end_date: new Date().toISOString().slice(0, 10),
    reason: "",
  });

  useEffect(() => {
    const onUp = () => setIsOnline(true);
    const onDown = () => setIsOnline(false);
    window.addEventListener("online", onUp);
    window.addEventListener("offline", onDown);
    return () => {
      window.removeEventListener("online", onUp);
      window.removeEventListener("offline", onDown);
    };
  }, []);

  const { data: empData } = useQuery({
    queryKey: ["mobile-emp"],
    queryFn: () => apiRequest<PaginatedResponse<EmployeeItem>>("/employees?page_size=1"),
    enabled: !!user,
  });
  const profile = empData?.items?.[0];

  const { data: attData } = useQuery({
    queryKey: ["mobile-att"],
    queryFn: () => apiRequest<PaginatedResponse<AttendanceItem>>("/attendance?page_size=15"),
    enabled: !!user,
  });
  const todayStr = new Date().toISOString().slice(0, 10);
  const todayPunch = attData?.items?.find((a) => a.attendance_date === todayStr);

  const { data: payslips = [] } = useQuery({
    queryKey: ["mobile-payslips"],
    queryFn: () =>
      apiRequest<
        Array<{
          payroll_record_id: string;
          year: number;
          month: number;
          payable_days: number;
          net_salary: number;
          payment_status: string;
        }>
      >("/payroll/my-payslips"),
    enabled: !!user,
  });

  const { data: balances = [] } = useQuery({
    queryKey: ["mobile-leave-bal", profile?.id],
    queryFn: () =>
      apiRequest<Array<{ id: string; leave_type_id: string; leave_type_name: string; remaining_days: number }>>(
        `/leave/balances${profile?.id ? `?employee_id=${profile.id}` : ""}`
      ),
    enabled: !!user && !!profile?.id,
  });

  const getLocation = (): Promise<{ latitude?: number; longitude?: number }> =>
    new Promise((resolve) => {
      if (!navigator.geolocation) {
        resolve({});
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
        () => resolve({}),
        { enableHighAccuracy: true, timeout: 6000 }
      );
    });

  const saveQueue = (next: OfflinePunch[]) => {
    setOfflineQueue(next);
    localStorage.setItem(OFFLINE_KEY, JSON.stringify(next));
  };

  const handlePunch = async (action: "check_in" | "check_out") => {
    const coords = await getLocation();
    const punchUuid = crypto.randomUUID();

    if (!navigator.onLine) {
      const queued: OfflinePunch = {
        action,
        worksite_id: profile?.current_worksite_id || undefined,
        latitude: coords.latitude,
        longitude: coords.longitude,
        client_punch_uuid: punchUuid,
        punched_at: new Date().toISOString(),
      };
      saveQueue([...offlineQueue, queued]);
      pushToast({ title: "Saved offline — will sync automatically when connected", variant: "info" });
      return;
    }

    try {
      if (action === "check_in") {
        if (!profile?.current_worksite_id) {
          pushToast({ title: "No worksite assigned to your profile yet", variant: "warning" });
          return;
        }
        await apiRequest("/attendance/punch-in", {
          method: "POST",
          body: JSON.stringify({
            worksite_id: profile.current_worksite_id,
            latitude: coords.latitude,
            longitude: coords.longitude,
            client_punch_uuid: punchUuid,
          }),
        });
        pushToast({ title: "Checked in successfully", variant: "success" });
      } else {
        await apiRequest("/attendance/punch-out", {
          method: "POST",
          body: JSON.stringify({
            latitude: coords.latitude,
            longitude: coords.longitude,
            client_punch_uuid: punchUuid,
          }),
        });
        pushToast({ title: "Checked out successfully", variant: "success" });
      }
      qc.invalidateQueries({ queryKey: ["mobile-att"] });
    } catch (err) {
      pushToast({ title: err instanceof Error ? err.message : "Punch failed", variant: "error" });
    }
  };

  const syncOfflineMut = useMutation({
    mutationFn: () =>
      apiRequest<{ synced_count: number }>("/attendance/sync-offline", {
        method: "POST",
        body: JSON.stringify(offlineQueue),
      }),
    onSuccess: (res) => {
      saveQueue([]);
      qc.invalidateQueries({ queryKey: ["mobile-att"] });
      pushToast({ title: `Synced ${res.synced_count} offline punch(es)`, variant: "success" });
    },
  });

  const applyLeaveMut = useMutation({
    mutationFn: () => apiRequest("/leave/requests", { method: "POST", body: JSON.stringify(leaveForm) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["mobile-leave-bal"] });
      pushToast({ title: "Leave request submitted", variant: "success" });
    },
    onError: (err: Error) => pushToast({ title: err.message, variant: "error" }),
  });

  return (
    <div className="min-h-screen bg-[#F5F7FB] pb-24 max-w-md mx-auto border-x border-[#E2E8F0]">
      {/* Mobile Header */}
      <header className="bg-[#111F3A] text-white px-4 py-4 flex items-center justify-between sticky top-0 z-20">
        <div className="flex items-center gap-2.5">
          <img
            src="/tamilnex-icon.png"
            alt="TamilNex"
            className="h-9 w-9 rounded-[8px] bg-white object-contain p-0.5 shrink-0"
          />
          <div>
            <p className="text-[11px] text-[#38BDF8] font-medium uppercase tracking-wider">TamilNex • Employee</p>
            <p className="text-[16px] font-semibold leading-tight">{profile?.full_name || user?.full_name}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {user?.portal_type !== "employee" && (
            <button
              onClick={() => navigate("/dashboard")}
              className="text-[11.5px] px-2.5 py-1 rounded bg-[#1D3C69] text-white"
            >
              Admin
            </button>
          )}
          <button
            onClick={() => {
              logout();
              navigate("/login");
            }}
            className="p-2 rounded-[8px] bg-[#172B4D] text-[#A8B6CC]"
            aria-label="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      {!isOnline && (
        <div className="bg-[#FEF3C7] text-[#D97706] px-4 py-2 text-[12px] flex items-center gap-2">
          <WifiOff className="h-4 w-4" /> Offline Mode — punches are queued locally
        </div>
      )}

      {offlineQueue.length > 0 && isOnline && (
        <div className="bg-[#EFF6FF] px-4 py-2.5 flex items-center justify-between border-b border-[#DBEAFE]">
          <span className="text-[12px] text-[#2563EB] font-medium">{offlineQueue.length} offline punch(es) pending sync</span>
          <Button size="sm" icon={<RefreshCw className="h-3.5 w-3.5" />} onClick={() => syncOfflineMut.mutate()}>
            Sync Now
          </Button>
        </div>
      )}

      <main className="p-4 space-y-4">
        {tab === "home" && (
          <>
            <Card className="p-4 bg-white">
              <p className="text-[11.5px] text-[#64748B]">Assigned Deployment</p>
              <p className="text-[15px] font-semibold text-[#172B4D] mt-0.5">
                {profile?.client_name || "Unassigned"} · {profile?.worksite_name || "Pool"}
              </p>
              <p className="text-[12px] text-[#64748B] mt-0.5">
                {profile?.designation} ({profile?.employee_code})
              </p>
            </Card>

            {/* Primary Check-In / Check-Out Action */}
            <Card className="p-5 text-center space-y-4">
              <div className="flex items-center justify-center gap-2 text-[12.5px] text-[#64748B]">
                <MapPin className="h-4 w-4 text-[#2563EB]" />
                <span>GPS location is captured only during punch-in/out for site verification</span>
              </div>

              {!todayPunch?.check_in_at ? (
                <button
                  onClick={() => handlePunch("check_in")}
                  className="w-full py-5 rounded-[14px] bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold text-[18px] shadow-md active:scale-[0.99] transition"
                >
                  TAP TO CHECK IN
                </button>
              ) : !todayPunch.check_out_at ? (
                <button
                  onClick={() => handlePunch("check_out")}
                  className="w-full py-5 rounded-[14px] bg-[#16A34A] hover:bg-[#15803D] text-white font-semibold text-[18px] shadow-md active:scale-[0.99] transition"
                >
                  TAP TO CHECK OUT
                </button>
              ) : (
                <div className="p-4 rounded-[12px] bg-[#DCFCE7] text-[#16A34A] font-semibold text-[14px] flex items-center justify-center gap-2">
                  <CheckCircle2 className="h-5 w-5" /> Shift Completed ({(todayPunch.working_minutes / 60).toFixed(1)} hrs)
                </div>
              )}

              {todayPunch && (
                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#E2E8F0] text-left text-[12.5px]">
                  <div>
                    <p className="text-[#64748B]">Check In</p>
                    <p className="font-semibold text-[#172B4D]">
                      {todayPunch.check_in_at ? new Date(todayPunch.check_in_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "--"}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#64748B]">Geofence</p>
                    <StatusBadge status={todayPunch.geofence_verified ? "verified" : "pending_verification"} />
                  </div>
                </div>
              )}
            </Card>

            <Card className="p-4">
              <h3 className="text-[14px] font-semibold text-[#172B4D] mb-2">Leave Balances</h3>
              <div className="grid grid-cols-2 gap-2">
                {balances.map((b) => (
                  <div key={b.id} className="p-3 rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0]">
                    <p className="text-[11.5px] text-[#64748B]">{b.leave_type_name}</p>
                    <p className="text-[18px] font-semibold text-[#172B4D]">{b.remaining_days} days</p>
                  </div>
                ))}
              </div>
            </Card>
          </>
        )}

        {tab === "attendance" && (
          <div className="space-y-2.5">
            <h2 className="text-[16px] font-semibold text-[#172B4D]">Recent Attendance</h2>
            {(attData?.items ?? []).map((a) => (
              <Card key={a.id} className="p-3.5 flex items-center justify-between">
                <div>
                  <p className="text-[13px] font-semibold text-[#172B4D]">{a.attendance_date}</p>
                  <p className="text-[12px] text-[#64748B]">{a.worksite_name} · {(a.working_minutes / 60).toFixed(1)}h</p>
                </div>
                <StatusBadge status={a.status} />
              </Card>
            ))}
          </div>
        )}

        {tab === "leave" && (
          <Card className="p-4 space-y-3">
            <h2 className="text-[16px] font-semibold text-[#172B4D]">Apply for Leave</h2>
            <form onSubmit={(e) => { e.preventDefault(); applyLeaveMut.mutate(); }} className="space-y-3">
              <FormField label="Leave Type" required>
                <SelectInput required value={leaveForm.leave_type_id} onChange={(e) => setLeaveForm({ ...leaveForm, leave_type_id: e.target.value })}>
                  <option value="">Select...</option>
                  {balances.map((b) => <option key={b.leave_type_id} value={b.leave_type_id}>{b.leave_type_name} ({b.remaining_days} left)</option>)}
                </SelectInput>
              </FormField>
              <div className="grid grid-cols-2 gap-2">
                <FormField label="From" required><TextInput type="date" value={leaveForm.start_date} onChange={(e) => setLeaveForm({ ...leaveForm, start_date: e.target.value })} /></FormField>
                <FormField label="To" required><TextInput type="date" value={leaveForm.end_date} onChange={(e) => setLeaveForm({ ...leaveForm, end_date: e.target.value })} /></FormField>
              </div>
              <FormField label="Reason" required><TextInput required value={leaveForm.reason} onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })} /></FormField>
              <Button type="submit" loading={applyLeaveMut.isPending} className="w-full h-11">Submit Leave Application</Button>
            </form>
          </Card>
        )}

        {tab === "payslips" && (
          <div className="space-y-2.5">
            <h2 className="text-[16px] font-semibold text-[#172B4D]">My Payslips</h2>
            {payslips.map((ps) => (
              <Card key={ps.payroll_record_id} className="p-4 flex items-center justify-between">
                <div>
                  <p className="text-[14px] font-semibold text-[#172B4D]">
                    {ps.year}-{String(ps.month).padStart(2, "0")}
                  </p>
                  <p className="text-[12px] text-[#64748B]">
                    Net: <strong className="text-[#2563EB]">₹{ps.net_salary.toLocaleString("en-IN")}</strong> · {ps.payable_days} days
                  </p>
                </div>
                <Button
                  size="sm"
                  icon={<Download className="h-3.5 w-3.5" />}
                  onClick={() => downloadProtectedFile(`/payroll/records/${ps.payroll_record_id}/payslip.pdf`, `payslip_${ps.year}_${ps.month}.pdf`)}
                >
                  PDF
                </Button>
              </Card>
            ))}
          </div>
        )}
      </main>

      {/* Bottom Mobile Navigation */}
      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md bg-white border-t border-[#E2E8F0] grid grid-cols-4 h-16 z-20">
        {(
          [
            ["home", "Punch", Clock],
            ["attendance", "History", CheckCircle2],
            ["leave", "Leave", CalendarOff],
            ["payslips", "Payslips", FileText],
          ] as const
        ).map(([key, label, Icon]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium ${
              tab === key ? "text-[#2563EB]" : "text-[#64748B]"
            }`}
          >
            <Icon className="h-4 w-4" />
            <span>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
