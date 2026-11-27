import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Calculator, CheckCircle, Download, FileText, Lock, Plus } from "lucide-react";
import { apiRequest, downloadProtectedFile } from "@/services/api";
import { useAuthStore } from "@/store/authStore";
import { useUIStore } from "@/store/uiStore";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/Badge";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { PageHeader } from "@/components/ui/PageHeader";

interface PeriodRow {
  id: string;
  year: number;
  month: number;
  period_start: string;
  period_end: string;
  status: string;
}

interface PayrollRecRow {
  id: string;
  payroll_period_id: string;
  employee_code?: string;
  employee_name?: string;
  payable_days: number;
  gross_earnings: number;
  pf_employee: number;
  esi_employee: number;
  other_deductions: number;
  net_salary: number;
  payment_status: string;
  has_discrepancy: boolean;
  discrepancy_note?: string;
}

export function PayrollPage() {
  const qc = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const pushToast = useUIStore((s) => s.pushToast);
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>("");

  const { data: periods = [] } = useQuery({
    queryKey: ["payroll-periods"],
    queryFn: async () => {
      const list = await apiRequest<PeriodRow[]>("/payroll/periods");
      if (list.length > 0 && !selectedPeriodId) {
        setSelectedPeriodId(list[0].id);
      }
      return list;
    },
  });

  const activePeriod = periods.find((p) => p.id === selectedPeriodId) || periods[0];

  const { data: records = [], isLoading } = useQuery({
    queryKey: ["payroll-records", activePeriod?.id],
    queryFn: () => apiRequest<PayrollRecRow[]>(`/payroll/records?period_id=${activePeriod?.id}`),
    enabled: !!activePeriod?.id,
  });

  const createPeriodMut = useMutation({
    mutationFn: () => {
      const now = new Date();
      return apiRequest("/payroll/periods", {
        method: "POST",
        body: JSON.stringify({ year: now.getFullYear(), month: now.getMonth() + 1 }),
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["payroll-periods"] });
      pushToast({ title: "Payroll period ready", variant: "success" });
    },
  });

  const calcMut = useMutation({
    mutationFn: () => apiRequest(`/payroll/periods/${activePeriod?.id}/calculate`, { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["payroll-periods"] });
      qc.invalidateQueries({ queryKey: ["payroll-records"] });
      pushToast({ title: "Payroll calculated from approved attendance & statutory configs", variant: "success" });
    },
    onError: (err: Error) => pushToast({ title: err.message, variant: "error" }),
  });

  const approveMut = useMutation({
    mutationFn: () => apiRequest(`/payroll/periods/${activePeriod?.id}/approve`, { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["payroll-periods"] });
      pushToast({ title: "Payroll approved", variant: "success" });
    },
  });

  const lockMut = useMutation({
    mutationFn: () => apiRequest(`/payroll/periods/${activePeriod?.id}/lock`, { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["payroll-periods"] });
      pushToast({ title: "Payroll locked against silent edits", variant: "success" });
    },
  });

  const columns: ColumnDef<PayrollRecRow>[] = [
    {
      key: "emp",
      header: "Employee",
      render: (r) => (
        <div>
          <p className="font-semibold text-[#172B4D]">{r.employee_name}</p>
          <p className="text-[11.5px] text-[#64748B] font-mono">{r.employee_code}</p>
        </div>
      ),
    },
    { key: "days", header: "Payable Days", align: "right", render: (r) => r.payable_days },
    { key: "gross", header: "Gross (INR)", align: "right", render: (r) => r.gross_earnings.toLocaleString("en-IN") },
    { key: "pf", header: "PF", align: "right", render: (r) => r.pf_employee.toLocaleString("en-IN") },
    { key: "esi", header: "ESI", align: "right", render: (r) => r.esi_employee.toLocaleString("en-IN") },
    { key: "other", header: "PT / LWF / Loan", align: "right", render: (r) => r.other_deductions.toLocaleString("en-IN") },
    { key: "net", header: "Net Salary", align: "right", render: (r) => <strong className="text-[#2563EB]">₹{r.net_salary.toLocaleString("en-IN")}</strong> },
    {
      key: "flags",
      header: "Audit Check",
      render: (r) =>
        r.has_discrepancy ? (
          <StatusBadge status="pending" label={r.discrepancy_note || "Discrepancy"} />
        ) : (
          <StatusBadge status="verified" label="Reconciled" />
        ),
    },
    {
      key: "payslip",
      header: "Payslip",
      align: "right",
      render: (r) => (
        <Button
          size="sm"
          variant="outline"
          icon={<FileText className="h-3.5 w-3.5" />}
          onClick={() => downloadProtectedFile(`/payroll/records/${r.id}/payslip.pdf`, `payslip_${r.employee_code}.pdf`)}
        >
          PDF
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={["Payroll & Compliance", "Payroll Processing"]}
        title="Payroll Processing Engine"
        description="Effective-dated statutory calculations, attendance reconciliation, approval locks & ReportLab PDF payslips"
        actions={
          <>
            <Button variant="outline" icon={<Plus className="h-4 w-4" />} onClick={() => createPeriodMut.mutate()}>
              Current Month Period
            </Button>
            {activePeriod && hasPermission("payroll:export") && (
              <Button
                variant="outline"
                icon={<Download className="h-4 w-4" />}
                onClick={() =>
                  downloadProtectedFile(
                    `/payroll/periods/${activePeriod.id}/bank-statement.xlsx`,
                    `bank_statement_${activePeriod.year}_${activePeriod.month}.xlsx`
                  )
                }
              >
                Bank Statement (.xlsx)
              </Button>
            )}
          </>
        }
      />

      {activePeriod && (
        <Card className="p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <select
              value={activePeriod.id}
              onChange={(e) => setSelectedPeriodId(e.target.value)}
              className="h-9 px-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded-[8px] text-[13px] font-medium"
            >
              {periods.map((p) => (
                <option key={p.id} value={p.id}>
                  Payroll {p.year}-{String(p.month).padStart(2, "0")}
                </option>
              ))}
            </select>
            <StatusBadge status={activePeriod.status} />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasPermission("payroll:process") && activePeriod.status !== "locked" && (
              <Button size="sm" icon={<Calculator className="h-3.5 w-3.5" />} loading={calcMut.isPending} onClick={() => calcMut.mutate()}>
                Run / Recalculate Payroll
              </Button>
            )}
            {hasPermission("payroll:approve") && activePeriod.status === "calculated" && (
              <Button size="sm" variant="secondary" icon={<CheckCircle className="h-3.5 w-3.5" />} onClick={() => approveMut.mutate()}>
                Approve Payroll
              </Button>
            )}
            {hasPermission("payroll:lock") && activePeriod.status !== "locked" && (
              <Button size="sm" variant="outline" icon={<Lock className="h-3.5 w-3.5" />} onClick={() => lockMut.mutate()}>
                Lock Payroll
              </Button>
            )}
          </div>
        </Card>
      )}

      <DataTable
        data={records}
        columns={columns}
        rowKey={(r) => r.id}
        loading={isLoading}
        searchableText={(r) => `${r.employee_name || ""} ${r.employee_code || ""}`}
      />
    </div>
  );
}
