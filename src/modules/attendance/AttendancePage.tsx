import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Download, Lock, MapPin, X } from "lucide-react";
import { apiRequest, downloadProtectedFile } from "@/services/api";
import { useAuthStore } from "@/store/authStore";
import { useUIStore } from "@/store/uiStore";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badge";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { SelectInput } from "@/components/ui/FormModal";
import { PageHeader } from "@/components/ui/PageHeader";
import type { AttendanceItem, PaginatedResponse } from "@/types/erp";

export function AttendancePage() {
  const qc = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const selectedClientId = useUIStore((s) => s.selectedClientId);
  const pushToast = useUIStore((s) => s.pushToast);
  const [statusFilter, setStatusFilter] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["attendance", selectedClientId, statusFilter],
    queryFn: () =>
      apiRequest<PaginatedResponse<AttendanceItem>>(
        `/attendance?page_size=100${selectedClientId ? `&client_id=${selectedClientId}` : ""}${
          statusFilter ? `&status=${statusFilter}` : ""
        }`
      ),
  });

  const decideMut = useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: "approve" | "reject" }) =>
      apiRequest(`/attendance/${id}/approve?decision=${decision}`, { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["attendance"] });
      pushToast({ title: "Attendance approval updated", variant: "success" });
    },
    onError: (err: Error) => pushToast({ title: err.message, variant: "error" }),
  });

  const lockMonthMut = useMutation({
    mutationFn: () => {
      const now = new Date();
      return apiRequest<{ message: string }>(
        `/attendance/lock-month?year=${now.getFullYear()}&month=${now.getMonth() + 1}`,
        { method: "POST" }
      );
    },
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["attendance"] });
      pushToast({ title: res.message, variant: "success" });
    },
    onError: (err: Error) => pushToast({ title: err.message, variant: "error" }),
  });

  const columns: ColumnDef<AttendanceItem>[] = [
    { key: "date", header: "Date", sortable: true, sortValue: (r) => r.attendance_date, render: (r) => r.attendance_date },
    {
      key: "emp",
      header: "Employee",
      sortable: true,
      sortValue: (r) => r.employee_name || "",
      render: (r) => (
        <div>
          <p className="font-semibold text-[#172B4D]">{r.employee_name || r.employee_id}</p>
          <p className="text-[11.5px] text-[#64748B]">{r.employee_code}</p>
        </div>
      ),
    },
    { key: "site", header: "Client / Worksite", render: (r) => `${r.client_name || "-"} · ${r.worksite_name || "-"}` },
    {
      key: "times",
      header: "Check In / Out",
      render: (r) => (
        <span className="font-mono text-xs">
          {r.check_in_at ? new Date(r.check_in_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "--"} →{" "}
          {r.check_out_at ? new Date(r.check_out_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "--"}
        </span>
      ),
    },
    {
      key: "hours",
      header: "Work / OT",
      render: (r) => `${(r.working_minutes / 60).toFixed(1)}h${r.overtime_minutes > 0 ? ` (+${(r.overtime_minutes / 60).toFixed(1)}h OT)` : ""}`,
    },
    {
      key: "geo",
      header: "GPS Geofence",
      render: (r) => (
        <span className={`inline-flex items-center gap-1 text-xs font-medium ${r.geofence_verified ? "text-[#16A34A]" : "text-[#D97706]"}`}>
          <MapPin className="h-3.5 w-3.5" />
          {r.geofence_verified ? `Verified (${r.distance_from_site_meters ?? 0}m)` : "Exception"}
        </span>
      ),
    },
    { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
    { key: "approval", header: "Approval", render: (r) => <StatusBadge status={r.approval_status} /> },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (r) =>
        r.is_locked ? (
          <span className="inline-flex items-center gap-1 text-xs text-[#64748B]">
            <Lock className="h-3.5 w-3.5" /> Locked
          </span>
        ) : hasPermission("attendance:approve") && r.approval_status === "pending" ? (
          <div className="flex items-center justify-end gap-1">
            <Button
              size="sm"
              variant="secondary"
              icon={<Check className="h-3.5 w-3.5" />}
              onClick={() => decideMut.mutate({ id: r.id, decision: "approve" })}
            >
              Approve
            </Button>
            <Button
              size="sm"
              variant="outline"
              icon={<X className="h-3.5 w-3.5" />}
              onClick={() => decideMut.mutate({ id: r.id, decision: "reject" })}
            />
          </div>
        ) : (
          <span className="text-xs text-[#94A3B8]">—</span>
        ),
    },
  ];

  return (
    <div>
      <PageHeader
        breadcrumbs={["Operations", "Attendance"]}
        title="Attendance Register & Verification"
        description="Monitor GPS/QR punches, geofence compliance, overtime, and multi-tier attendance approvals"
        actions={
          <>
            {hasPermission("reports:export") && (
              <Button
                variant="outline"
                icon={<Download className="h-4 w-4" />}
                onClick={() => downloadProtectedFile("/reports/export/attendance?fmt=xlsx", "attendance_register.xlsx")}
              >
                Export Excel
              </Button>
            )}
            {hasPermission("attendance:lock") && (
              <Button
                variant="secondary"
                icon={<Lock className="h-4 w-4" />}
                onClick={() => lockMonthMut.mutate()}
                loading={lockMonthMut.isPending}
              >
                Lock Current Month
              </Button>
            )}
          </>
        }
      />

      <DataTable
        data={data?.items ?? []}
        columns={columns}
        rowKey={(r) => r.id}
        loading={isLoading}
        searchableText={(r) => `${r.employee_name || ""} ${r.employee_code || ""} ${r.worksite_name || ""} ${r.client_name || ""}`}
        toolbarExtra={
          <SelectInput value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-44">
            <option value="">All Statuses</option>
            <option value="present">Present</option>
            <option value="late">Late</option>
            <option value="pending_verification">Pending Verification</option>
            <option value="absent">Absent</option>
          </SelectInput>
        }
      />
    </div>
  );
}
