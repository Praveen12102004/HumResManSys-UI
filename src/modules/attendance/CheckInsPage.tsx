import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Check, Clock, MapPin, Pencil, X } from "lucide-react";
import { apiRequest } from "@/services/api";
import { useAuthStore } from "@/store/authStore";
import { useUIStore } from "@/store/uiStore";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badge";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { FormField, Modal, TextInput } from "@/components/ui/FormModal";
import { PageHeader } from "@/components/ui/PageHeader";
import type { AttendanceCorrectionItem, AttendanceItem, PaginatedResponse } from "@/types/erp";

interface MissedPunchRow {
  attendance_id: string;
  employee_id: string;
  employee_code: string;
  employee_name: string;
  attendance_date: string;
  check_in_at?: string | null;
  geofence_verified: boolean;
  status: string;
}

export function CheckInsPage() {
  const qc = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const pushToast = useUIStore((s) => s.pushToast);
  const [tab, setTab] = useState<"punches" | "missed" | "corrections">("punches");

  const [corrModal, setCorrModal] = useState<{ recordId: string; empName: string; date: string } | null>(null);
  const [corrForm, setCorrForm] = useState({
    requested_check_in: "",
    requested_check_out: "",
    reason: "",
  });

  const [reviewModal, setReviewModal] = useState<{ item: AttendanceCorrectionItem; decision: "approved" | "rejected" } | null>(
    null
  );
  const [remarks, setRemarks] = useState("");

  const { data: attendanceData, isLoading: loadingPunches } = useQuery({
    queryKey: ["attendance-checkins"],
    queryFn: () => apiRequest<PaginatedResponse<AttendanceItem>>("/attendance?page_size=100"),
  });

  const { data: missed = [], isLoading: loadingMissed } = useQuery({
    queryKey: ["missed-punches"],
    queryFn: () => apiRequest<MissedPunchRow[]>("/attendance/missed-punches"),
  });

  const { data: corrections = [], isLoading: loadingCorr } = useQuery({
    queryKey: ["attendance-corrections"],
    queryFn: () => apiRequest<AttendanceCorrectionItem[]>("/attendance/corrections"),
  });

  const submitCorrMut = useMutation({
    mutationFn: () =>
      apiRequest("/attendance/corrections", {
        method: "POST",
        body: JSON.stringify({
          attendance_record_id: corrModal?.recordId,
          requested_check_in: corrForm.requested_check_in ? `${corrForm.requested_check_in}:00Z` : null,
          requested_check_out: corrForm.requested_check_out ? `${corrForm.requested_check_out}:00Z` : null,
          reason: corrForm.reason,
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["attendance-corrections"] });
      setCorrModal(null);
      setCorrForm({ requested_check_in: "", requested_check_out: "", reason: "" });
      pushToast({ title: "Correction / missed-punch request submitted", variant: "success" });
    },
    onError: (err: Error) => pushToast({ title: err.message, variant: "error" }),
  });

  const decideCorrMut = useMutation({
    mutationFn: () =>
      apiRequest(
        `/attendance/corrections/${reviewModal?.item.id}/decision?decision=${reviewModal?.decision}${
          remarks ? `&remarks=${encodeURIComponent(remarks)}` : ""
        }`,
        { method: "POST" }
      ),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["attendance-corrections"] });
      qc.invalidateQueries({ queryKey: ["missed-punches"] });
      qc.invalidateQueries({ queryKey: ["attendance-checkins"] });
      setReviewModal(null);
      setRemarks("");
      pushToast({ title: "Correction review saved", variant: "success" });
    },
    onError: (err: Error) => pushToast({ title: err.message, variant: "error" }),
  });

  const openCorrFor = (recordId: string, empName: string, date: string, ci?: string | null, co?: string | null) => {
    setCorrModal({ recordId, empName, date });
    setCorrForm({
      requested_check_in: ci ? ci.slice(0, 16) : `${date}T09:00`,
      requested_check_out: co ? co.slice(0, 16) : `${date}T18:00`,
      reason: "Missed site check-out punch verification",
    });
  };

  const punchColumns: ColumnDef<AttendanceItem>[] = [
    { key: "date", header: "Date", render: (r) => r.attendance_date },
    {
      key: "emp",
      header: "Employee",
      render: (r) => (
        <div>
          <p className="font-semibold text-[#172B4D]">{r.employee_name || r.employee_id}</p>
          <p className="text-[11px] font-mono text-[#64748B]">{r.employee_code}</p>
        </div>
      ),
    },
    { key: "site", header: "Location / Site", render: (r) => `${r.client_name || "-"} · ${r.worksite_name || "-"}` },
    {
      key: "ci",
      header: "Check-In",
      render: (r) => (r.check_in_at ? new Date(r.check_in_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "--"),
    },
    {
      key: "co",
      header: "Check-Out",
      render: (r) =>
        r.check_out_at ? (
          new Date(r.check_out_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
        ) : (
          <span className="text-[#D97706] font-medium">Missing Out</span>
        ),
    },
    {
      key: "geo",
      header: "Method & GPS",
      render: (r) => (
        <span className={`inline-flex items-center gap-1 text-xs ${r.geofence_verified ? "text-[#16A34A]" : "text-[#D97706]"}`}>
          <MapPin className="h-3.5 w-3.5" />
          {r.punch_method} ({r.geofence_verified ? "In Zone" : "Out Zone"})
        </span>
      ),
    },
    {
      key: "action",
      header: "Correction",
      render: (r) =>
        !r.is_locked ? (
          <Button
            size="sm"
            variant="ghost"
            icon={<Pencil className="h-3.5 w-3.5" />}
            onClick={() => openCorrFor(r.id, r.employee_name || r.employee_id, r.attendance_date, r.check_in_at, r.check_out_at)}
          >
            Request Edit
          </Button>
        ) : (
          <span className="text-xs text-[#94A3B8]">Locked</span>
        ),
    },
  ];

  const missedColumns: ColumnDef<MissedPunchRow>[] = [
    { key: "date", header: "Date", render: (r) => r.attendance_date },
    { key: "emp", header: "Employee", render: (r) => `${r.employee_name} (${r.employee_code})` },
    {
      key: "ci",
      header: "Check-In Recorded",
      render: (r) => (r.check_in_at ? new Date(r.check_in_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "--"),
    },
    { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
    {
      key: "act",
      header: "Action",
      render: (r) => (
        <Button
          size="sm"
          variant="secondary"
          icon={<Clock className="h-3.5 w-3.5" />}
          onClick={() => openCorrFor(r.attendance_id, r.employee_name, r.attendance_date, r.check_in_at, null)}
        >
          Regularize Punch
        </Button>
      ),
    },
  ];

  const corrColumns: ColumnDef<AttendanceCorrectionItem>[] = [
    { key: "emp", header: "Employee", render: (r) => <span className="font-semibold">{r.employee_name || r.employee_id}</span> },
    {
      key: "orig",
      header: "Original In / Out",
      render: (r) => (
        <span className="font-mono text-[11.5px] text-[#64748B]">
          {r.original_check_in ? r.original_check_in.slice(11, 16) : "--"} → {r.original_check_out ? r.original_check_out.slice(11, 16) : "--"}
        </span>
      ),
    },
    {
      key: "req",
      header: "Requested In / Out",
      render: (r) => (
        <span className="font-mono text-[11.5px] font-semibold text-[#2563EB]">
          {r.requested_check_in ? r.requested_check_in.slice(11, 16) : "--"} →{" "}
          {r.requested_check_out ? r.requested_check_out.slice(11, 16) : "--"}
        </span>
      ),
    },
    { key: "reason", header: "Reason", render: (r) => r.reason },
    { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
    {
      key: "actions",
      header: "Supervisor Decision",
      render: (r) =>
        hasPermission("attendance:approve") && r.status === "pending" ? (
          <div className="flex gap-1.5">
            <Button
              size="sm"
              variant="secondary"
              icon={<Check className="h-3.5 w-3.5" />}
              onClick={() => setReviewModal({ item: r, decision: "approved" })}
            >
              Approve
            </Button>
            <Button
              size="sm"
              variant="outline"
              icon={<X className="h-3.5 w-3.5" />}
              onClick={() => setReviewModal({ item: r, decision: "rejected" })}
            />
          </div>
        ) : (
          <span className="text-[12px] text-[#64748B]">{r.review_remarks || "Reviewed"}</span>
        ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        breadcrumbs={["Operations", "Check-in / Check-out Management"]}
        title="Check-in / Check-out & Missed-Punch Regularization"
        description="Monitor live check-in/check-out logs, catch missed punches, and approve supervisor time corrections"
      />

      <div className="flex flex-wrap gap-2 border-b border-[#E2E8F0] pb-3">
        <button
          type="button"
          onClick={() => setTab("punches")}
          className={`px-3.5 py-1.5 rounded-[8px] text-[13px] font-medium ${
            tab === "punches" ? "bg-[#2563EB] text-white" : "bg-white border border-[#E2E8F0] text-[#475569]"
          }`}
        >
          Live Punch Logs ({attendanceData?.items.length ?? 0})
        </button>
        <button
          type="button"
          onClick={() => setTab("missed")}
          className={`px-3.5 py-1.5 rounded-[8px] text-[13px] font-medium inline-flex items-center gap-1.5 ${
            tab === "missed" ? "bg-[#D97706] text-white" : "bg-white border border-[#E2E8F0] text-[#475569]"
          }`}
        >
          <AlertCircle className="h-4 w-4" />
          Missed Check-Outs ({missed.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("corrections")}
          className={`px-3.5 py-1.5 rounded-[8px] text-[13px] font-medium ${
            tab === "corrections" ? "bg-[#2563EB] text-white" : "bg-white border border-[#E2E8F0] text-[#475569]"
          }`}
        >
          Correction Requests ({corrections.length})
        </button>
      </div>

      {tab === "punches" && (
        <DataTable
          data={attendanceData?.items ?? []}
          columns={punchColumns}
          rowKey={(r) => r.id}
          loading={loadingPunches}
          searchableText={(r) => `${r.employee_name || ""} ${r.worksite_name || ""} ${r.client_name || ""}`}
        />
      )}

      {tab === "missed" && (
        <DataTable
          data={missed}
          columns={missedColumns}
          rowKey={(r) => r.attendance_id}
          loading={loadingMissed}
          searchableText={(r) => `${r.employee_name} ${r.employee_code}`}
        />
      )}

      {tab === "corrections" && (
        <DataTable
          data={corrections}
          columns={corrColumns}
          rowKey={(r) => r.id}
          loading={loadingCorr}
          searchableText={(r) => `${r.employee_name || ""} ${r.reason}`}
        />
      )}

      <Modal
        open={Boolean(corrModal)}
        onOpenChange={(o) => !o && setCorrModal(null)}
        title={`Correction Request — ${corrModal?.empName || ""}`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitCorrMut.mutate();
          }}
          className="space-y-3"
        >
          <FormField label="Corrected Check-In (UTC)">
            <TextInput
              type="datetime-local"
              value={corrForm.requested_check_in}
              onChange={(e) => setCorrForm({ ...corrForm, requested_check_in: e.target.value })}
            />
          </FormField>
          <FormField label="Corrected Check-Out (UTC)">
            <TextInput
              type="datetime-local"
              value={corrForm.requested_check_out}
              onChange={(e) => setCorrForm({ ...corrForm, requested_check_out: e.target.value })}
            />
          </FormField>
          <FormField label="Reason / Supervisor Note" required>
            <TextInput
              required
              value={corrForm.reason}
              onChange={(e) => setCorrForm({ ...corrForm, reason: e.target.value })}
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setCorrModal(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={submitCorrMut.isPending}>
              Submit Request
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(reviewModal)}
        onOpenChange={(o) => !o && setReviewModal(null)}
        title={`${reviewModal?.decision === "approved" ? "Approve" : "Reject"} Time Correction`}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            decideCorrMut.mutate();
          }}
          className="space-y-3"
        >
          <FormField label="Supervisor Remarks">
            <TextInput
              placeholder="Verified with site biometric / supervisor register"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setReviewModal(null)}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant={reviewModal?.decision === "rejected" ? "danger" : "primary"}
              loading={decideCorrMut.isPending}
            >
              Confirm {reviewModal?.decision === "approved" ? "Approval" : "Rejection"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
