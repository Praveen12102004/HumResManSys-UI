import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Plus, X } from "lucide-react";
import { apiRequest } from "@/services/api";
import { useAuthStore } from "@/store/authStore";
import { useUIStore } from "@/store/uiStore";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badge";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { FormField, Modal, SelectInput, TextInput } from "@/components/ui/FormModal";
import { PageHeader } from "@/components/ui/PageHeader";
import type { EmployeeItem, PaginatedResponse } from "@/types/erp";

interface LeaveRow {
  id: string;
  employee_id: string;
  employee_name?: string;
  leave_type_id: string;
  leave_type_name?: string;
  start_date: string;
  end_date: string;
  total_days: number;
  reason: string;
  status: string;
}

export function LeavePage() {
  const qc = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const pushToast = useUIStore((s) => s.pushToast);
  const [applyOpen, setApplyOpen] = useState(false);

  const [form, setForm] = useState({
    employee_id: "",
    leave_type_id: "",
    start_date: new Date().toISOString().slice(0, 10),
    end_date: new Date().toISOString().slice(0, 10),
    reason: "",
  });

  const { data: requests = [], isLoading } = useQuery({
    queryKey: ["leave-requests"],
    queryFn: () => apiRequest<LeaveRow[]>("/leave/requests"),
  });
  const { data: leaveTypes = [] } = useQuery({
    queryKey: ["leave-types"],
    queryFn: () => apiRequest<Array<{ id: string; code: string; name: string }>>("/leave/types"),
  });
  const { data: emps } = useQuery({
    queryKey: ["emps-leave"],
    queryFn: () => apiRequest<PaginatedResponse<EmployeeItem>>("/employees?page_size=100"),
    enabled: hasPermission("employees:view"),
  });

  const applyMut = useMutation({
    mutationFn: () => apiRequest("/leave/requests", { method: "POST", body: JSON.stringify(form) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["leave-requests"] });
      setApplyOpen(false);
      pushToast({ title: "Leave request submitted", variant: "success" });
    },
    onError: (err: Error) => pushToast({ title: err.message, variant: "error" }),
  });

  const decideMut = useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: "approved" | "rejected" }) =>
      apiRequest(`/leave/requests/${id}/decision?decision=${decision}`, { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["leave-requests"] });
      qc.invalidateQueries({ queryKey: ["replacement-requests"] });
      pushToast({ title: "Leave decision recorded & replacement shortage checked", variant: "success" });
    },
    onError: (err: Error) => pushToast({ title: err.message, variant: "error" }),
  });

  const columns: ColumnDef<LeaveRow>[] = [
    { key: "emp", header: "Employee", render: (r) => <span className="font-semibold">{r.employee_name || r.employee_id}</span> },
    { key: "type", header: "Leave Type", render: (r) => r.leave_type_name || "-" },
    { key: "dates", header: "Period", render: (r) => `${r.start_date} → ${r.end_date}` },
    { key: "days", header: "Days", render: (r) => `${r.total_days} d` },
    { key: "reason", header: "Reason", render: (r) => <span className="max-w-xs truncate block">{r.reason}</span> },
    { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (r) =>
        hasPermission("leave:approve") && r.status === "pending" ? (
          <div className="flex justify-end gap-1.5">
            <Button size="sm" variant="secondary" icon={<Check className="h-3.5 w-3.5" />} onClick={() => decideMut.mutate({ id: r.id, decision: "approved" })}>
              Approve
            </Button>
            <Button size="sm" variant="outline" icon={<X className="h-3.5 w-3.5" />} onClick={() => decideMut.mutate({ id: r.id, decision: "rejected" })} />
          </div>
        ) : (
          <span className="text-xs text-[#94A3B8]">—</span>
        ),
    },
  ];

  return (
    <div>
      <PageHeader
        breadcrumbs={["Operations", "Leave Management"]}
        title="Leave Applications & Shortage Detection"
        description="Approving deployed worker leave automatically creates a site replacement shortage request"
        actions={
          <Button icon={<Plus className="h-4 w-4" />} onClick={() => setApplyOpen(true)}>
            Apply Leave
          </Button>
        }
      />

      <DataTable data={requests} columns={columns} rowKey={(r) => r.id} loading={isLoading} searchableText={(r) => `${r.employee_name || ""} ${r.reason}`} />

      <Modal open={applyOpen} onOpenChange={setApplyOpen} title="Submit Leave Request">
        <form onSubmit={(e) => { e.preventDefault(); applyMut.mutate(); }} className="space-y-3">
          {emps && (
            <FormField label="Employee" required>
              <SelectInput required value={form.employee_id} onChange={(e) => setForm({ ...form, employee_id: e.target.value })}>
                <option value="">Select employee...</option>
                {emps.items.map((e) => <option key={e.id} value={e.id}>{e.full_name} ({e.employee_code})</option>)}
              </SelectInput>
            </FormField>
          )}
          <FormField label="Leave Type" required>
            <SelectInput required value={form.leave_type_id} onChange={(e) => setForm({ ...form, leave_type_id: e.target.value })}>
              <option value="">Select leave type...</option>
              {leaveTypes.map((lt) => <option key={lt.id} value={lt.id}>{lt.name}</option>)}
            </SelectInput>
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Start Date" required><TextInput type="date" required value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} /></FormField>
            <FormField label="End Date" required><TextInput type="date" required value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} /></FormField>
          </div>
          <FormField label="Reason" required><TextInput required value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setApplyOpen(false)}>Cancel</Button>
            <Button type="submit" loading={applyMut.isPending}>Submit Request</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
