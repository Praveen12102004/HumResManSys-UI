import { useQuery } from "@tanstack/react-query";
import { AlertCircle, FolderKanban, Radio, UserCheck, UserMinus } from "lucide-react";
import { apiRequest } from "@/services/api";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card, StatCard } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/Badge";
import type { AttendanceItem, PaginatedResponse } from "@/types/erp";

interface ProjectMonitoringRow {
  project_id: string;
  project_code: string;
  project_name: string;
  client_name?: string | null;
  worksite_name?: string | null;
  status: string;
  required: number;
  deployed: number;
  present_today: number;
  late_today: number;
  absent_today: number;
  vacant: number;
  shortage_today: number;
  upcoming_releases_14d: number;
}

export function ControlRoomPage() {
  const todayStr = new Date().toISOString().slice(0, 10);

  const { data: projectMonitoring = [] } = useQuery({
    queryKey: ["project-monitoring-overview"],
    queryFn: () => apiRequest<ProjectMonitoringRow[]>("/deployment/project-monitoring"),
    refetchInterval: 30000,
  });

  const { data: siteCapacity = [] } = useQuery({
    queryKey: ["control-room-capacity"],
    queryFn: () =>
      apiRequest<
        Array<{
          worksite_id: string;
          site_code: string;
          worksite_name: string;
          required: number;
          assigned: number;
          present_today: number;
          vacant: number;
          shortage_today: number;
        }>
      >("/deployment/site-capacity-status"),
    refetchInterval: 30000,
  });

  const { data: liveAttendance } = useQuery({
    queryKey: ["control-room-att", todayStr],
    queryFn: () =>
      apiRequest<PaginatedResponse<AttendanceItem>>(
        `/attendance?date_from=${todayStr}&date_to=${todayStr}&page_size=50`
      ),
    refetchInterval: 30000,
  });

  const rows = liveAttendance?.items ?? [];
  const totalReq = siteCapacity.reduce((acc, s) => acc + s.required, 0);
  const totalPresent = siteCapacity.reduce((acc, s) => acc + s.present_today, 0);
  const totalShortage = siteCapacity.reduce((acc, s) => acc + s.shortage_today, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={["Overview", "Workforce Monitoring"]}
        title="Workforce Monitoring & Live Control Room"
        description="Project-wise deployed manpower, daily attendance, shortages, upcoming releases & live site check-ins"
      />

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <StatCard label="Scheduled Required" value={totalReq} icon={<Radio className="h-5 w-5" />} accent="primary" />
        <StatCard label="Checked In Today" value={totalPresent} icon={<UserCheck className="h-5 w-5" />} accent="success" />
        <StatCard
          label="Active Shortages"
          value={totalShortage}
          icon={<UserMinus className="h-5 w-5" />}
          accent={totalShortage > 0 ? "warning" : "success"}
        />
        <StatCard
          label="Verification Exceptions"
          value={rows.filter((r) => !r.geofence_verified).length}
          icon={<AlertCircle className="h-5 w-5" />}
          accent="danger"
        />
      </div>

      <Card className="p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <FolderKanban className="h-5 w-5 text-[#2563EB]" />
            <h3 className="text-[15px] font-semibold text-[#172B4D]">Project-Wise Manpower Monitoring Matrix</h3>
          </div>
          <span className="text-[12px] text-[#64748B]">{projectMonitoring.length} project(s)</span>
        </div>
        {projectMonitoring.length === 0 ? (
          <p className="text-[13px] text-[#64748B] py-4">No projects configured yet.</p>
        ) : (
          <div className="overflow-x-auto border border-[#E2E8F0] rounded-[10px]">
            <table className="w-full text-left text-[12.5px]">
              <thead className="bg-[#F8FAFC] text-[#64748B]">
                <tr>
                  <th className="px-3 py-2.5">Project</th>
                  <th className="px-3 py-2.5">Client / Worksite</th>
                  <th className="px-3 py-2.5">Req</th>
                  <th className="px-3 py-2.5">Deployed</th>
                  <th className="px-3 py-2.5">Present</th>
                  <th className="px-3 py-2.5">Late</th>
                  <th className="px-3 py-2.5">Absent</th>
                  <th className="px-3 py-2.5">Vacant</th>
                  <th className="px-3 py-2.5">Releases (14d)</th>
                  <th className="px-3 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {projectMonitoring.map((pm) => (
                  <tr key={pm.project_id}>
                    <td className="px-3 py-2.5">
                      <p className="font-semibold text-[#172B4D]">{pm.project_name}</p>
                      <p className="text-[11px] font-mono text-[#64748B]">{pm.project_code}</p>
                    </td>
                    <td className="px-3 py-2.5 text-[#475569]">
                      {pm.client_name || "-"} / {pm.worksite_name || "-"}
                    </td>
                    <td className="px-3 py-2.5 font-medium">{pm.required}</td>
                    <td className="px-3 py-2.5 font-medium text-[#2563EB]">{pm.deployed}</td>
                    <td className="px-3 py-2.5 font-medium text-[#16A34A]">{pm.present_today}</td>
                    <td className="px-3 py-2.5 text-[#D97706]">{pm.late_today}</td>
                    <td className="px-3 py-2.5 text-[#DC2626]">{pm.absent_today}</td>
                    <td className="px-3 py-2.5 font-semibold text-[#DC2626]">{pm.vacant}</td>
                    <td className="px-3 py-2.5">{pm.upcoming_releases_14d}</td>
                    <td className="px-3 py-2.5">
                      <StatusBadge status={pm.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-5 lg:col-span-1">
          <h3 className="text-[15px] font-semibold text-[#172B4D] mb-3">Site Fill Rates</h3>
          <div className="space-y-3">
            {siteCapacity.map((s) => {
              const pct = s.required > 0 ? Math.min(100, Math.round((s.present_today / s.required) * 100)) : 0;
              return (
                <div key={s.worksite_id} className="space-y-1.5">
                  <div className="flex justify-between text-[12.5px]">
                    <span className="font-medium text-[#172B4D]">{s.worksite_name}</span>
                    <span className="text-[#64748B]">
                      {s.present_today}/{s.required} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 bg-[#F1F5F9] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${pct >= 80 ? "bg-[#16A34A]" : pct >= 50 ? "bg-[#D97706]" : "bg-[#DC2626]"}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="p-5 lg:col-span-2">
          <h3 className="text-[15px] font-semibold text-[#172B4D] mb-3">Today's Live Punch Stream</h3>
          <div className="divide-y divide-[#E2E8F0]">
            {rows.length === 0 ? (
              <p className="text-[13px] text-[#64748B] py-8 text-center">No punches recorded today yet.</p>
            ) : (
              rows.map((r) => (
                <div key={r.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[13px] font-semibold text-[#172B4D]">
                      {r.employee_name} <span className="text-[#64748B] font-normal">({r.employee_code})</span>
                    </p>
                    <p className="text-[12px] text-[#64748B]">
                      {r.client_name} · {r.worksite_name} · {r.punch_method.replace("_", " ")}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge
                      status={r.geofence_verified ? "verified" : "pending_verification"}
                      label={r.geofence_verified ? "GPS Verified" : "Outside Geofence"}
                    />
                    <StatusBadge status={r.status} />
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
