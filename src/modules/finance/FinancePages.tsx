import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, CreditCard, FileText, Plus } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { apiRequest, downloadProtectedFile } from "@/services/api";
import { useAuthStore } from "@/store/authStore";
import { useUIStore } from "@/store/uiStore";
import { Button } from "@/components/ui/Button";
import { Card, ChartCard, StatCard } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/Badge";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { FormField, Modal, SelectInput, TextInput } from "@/components/ui/FormModal";
import { PageHeader } from "@/components/ui/PageHeader";
import type { ClientItem, ContractItem, PaginatedResponse } from "@/types/erp";

interface InvoiceRow {
  id: string;
  client_id: string;
  client_name?: string;
  invoice_number: string;
  invoice_date: string;
  due_date: string;
  subtotal: number;
  tax_amount: number;
  total_amount: number;
  paid_amount: number;
  balance_due: number;
  status: string;
}

export function InvoicesPage() {
  const qc = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const pushToast = useUIStore((s) => s.pushToast);
  const [genOpen, setGenOpen] = useState(false);
  const [payInvoice, setPayInvoice] = useState<InvoiceRow | null>(null);

  const now = new Date();
  const [genForm, setGenForm] = useState({ client_id: "", contract_id: "", year: now.getFullYear(), month: now.getMonth() + 1 });
  const [payAmount, setPayAmount] = useState(0);
  const [payRef, setPayRef] = useState("");

  const { data: invoices = [], isLoading } = useQuery({
    queryKey: ["invoices"],
    queryFn: () => apiRequest<InvoiceRow[]>("/finance/invoices"),
  });
  const { data: clients } = useQuery({
    queryKey: ["clients-inv"],
    queryFn: () => apiRequest<PaginatedResponse<ClientItem>>("/clients?page_size=100"),
    enabled: hasPermission("clients:view"),
  });
  const { data: contracts = [] } = useQuery({
    queryKey: ["contracts-inv", genForm.client_id],
    queryFn: () => apiRequest<ContractItem[]>(`/clients/contracts/list?client_id=${genForm.client_id}`),
    enabled: !!genForm.client_id,
  });

  const genMut = useMutation({
    mutationFn: () => apiRequest("/finance/invoices/generate", { method: "POST", body: JSON.stringify(genForm) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["invoices"] });
      setGenOpen(false);
      pushToast({ title: "Client invoice generated from billable attendance & contract rates", variant: "success" });
    },
    onError: (err: Error) => pushToast({ title: err.message, variant: "error" }),
  });

  const payMut = useMutation({
    mutationFn: () =>
      apiRequest("/finance/payments", {
        method: "POST",
        body: JSON.stringify({
          invoice_id: payInvoice?.id,
          payment_date: new Date().toISOString().slice(0, 10),
          amount: payAmount,
          payment_mode: "bank_transfer",
          reference_number: payRef,
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["invoices"] });
      setPayInvoice(null);
      pushToast({ title: "Payment recorded & invoice ledger updated", variant: "success" });
    },
    onError: (err: Error) => pushToast({ title: err.message, variant: "error" }),
  });

  const columns: ColumnDef<InvoiceRow>[] = [
    { key: "num", header: "Invoice #", render: (r) => <span className="font-mono font-semibold text-xs">{r.invoice_number}</span> },
    { key: "client", header: "Client", render: (r) => r.client_name || "-" },
    { key: "date", header: "Due Date", render: (r) => r.due_date },
    { key: "total", header: "Total (incl. GST)", align: "right", render: (r) => `₹${r.total_amount.toLocaleString("en-IN")}` },
    { key: "due", header: "Balance Due", align: "right", render: (r) => <strong className={r.balance_due > 0 ? "text-[#D97706]" : "text-[#16A34A]"}>₹{r.balance_due.toLocaleString("en-IN")}</strong> },
    { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (r) => (
        <div className="flex justify-end gap-1.5">
          <Button size="sm" variant="outline" icon={<FileText className="h-3.5 w-3.5" />} onClick={() => downloadProtectedFile(`/finance/invoices/${r.id}/pdf`, `${r.invoice_number}.pdf`)}>
            PDF
          </Button>
          {hasPermission("payments:record") && r.balance_due > 0 && (
            <Button
              size="sm"
              variant="secondary"
              icon={<CreditCard className="h-3.5 w-3.5" />}
              onClick={() => {
                setPayInvoice(r);
                setPayAmount(r.balance_due);
              }}
            >
              Record Payment
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        breadcrumbs={["Finance", "Client Billing & Invoices"]}
        title="Client Billing & Invoices"
        description="Attendance-driven client billing using contractual rate cards (separate from employee payroll)"
        actions={hasPermission("invoices:create") && <Button icon={<Plus className="h-4 w-4" />} onClick={() => setGenOpen(true)}>Generate Invoice</Button>}
      />

      <DataTable data={invoices} columns={columns} rowKey={(r) => r.id} loading={isLoading} searchableText={(r) => `${r.invoice_number} ${r.client_name || ""}`} />

      <Modal open={genOpen} onOpenChange={setGenOpen} title="Generate Attendance-Based Client Invoice">
        <form onSubmit={(e) => { e.preventDefault(); genMut.mutate(); }} className="space-y-3">
          <FormField label="Client" required>
            <SelectInput required value={genForm.client_id} onChange={(e) => setGenForm({ ...genForm, client_id: e.target.value, contract_id: "" })}>
              <option value="">Select client...</option>
              {(clients?.items ?? []).map((c) => <option key={c.id} value={c.id}>{c.trade_name}</option>)}
            </SelectInput>
          </FormField>
          <FormField label="Contract" required>
            <SelectInput required value={genForm.contract_id} onChange={(e) => setGenForm({ ...genForm, contract_id: e.target.value })}>
              <option value="">Select contract...</option>
              {contracts.map((c) => <option key={c.id} value={c.id}>{c.contract_number} — {c.title}</option>)}
            </SelectInput>
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Year"><TextInput type="number" value={genForm.year} onChange={(e) => setGenForm({ ...genForm, year: Number(e.target.value) })} /></FormField>
            <FormField label="Month"><TextInput type="number" min={1} max={12} value={genForm.month} onChange={(e) => setGenForm({ ...genForm, month: Number(e.target.value) })} /></FormField>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setGenOpen(false)}>Cancel</Button>
            <Button type="submit" loading={genMut.isPending}>Generate Invoice</Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!payInvoice} onOpenChange={(v) => !v && setPayInvoice(null)} title={`Record Payment — ${payInvoice?.invoice_number}`}>
        <form onSubmit={(e) => { e.preventDefault(); payMut.mutate(); }} className="space-y-3">
          <FormField label="Amount (INR)" required><TextInput type="number" step="0.01" required value={payAmount} onChange={(e) => setPayAmount(Number(e.target.value))} /></FormField>
          <FormField label="UTR / Bank Reference"><TextInput value={payRef} onChange={(e) => setPayRef(e.target.value)} placeholder="HDFCR52026..." /></FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setPayInvoice(null)}>Cancel</Button>
            <Button type="submit" loading={payMut.isPending}>Record Payment</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function ProfitabilityPage() {
  const { data } = useQuery({
    queryKey: ["profitability"],
    queryFn: () =>
      apiRequest<{
        summary: { total_revenue: number; total_workforce_cost: number; total_expenses: number; net_operating_profit: number };
        by_client: Array<{ client_id: string; client_name: string; revenue: number; workforce_cost: number; direct_expenses: number; gross_margin: number; margin_pct: number }>;
      }>("/finance/profitability"),
  });

  const s = data?.summary;

  return (
    <div className="space-y-6">
      <PageHeader breadcrumbs={["Finance", "Profitability"]} title="Client & Contract Profitability" description="Revenue vs Salary + Employer PF/ESI + Direct Site Expenses" />
      {s && (
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <StatCard label="Billed Revenue" value={`₹${s.total_revenue.toLocaleString("en-IN")}`} icon={<FileText className="h-5 w-5" />} accent="primary" />
          <StatCard label="Workforce Cost" value={`₹${s.total_workforce_cost.toLocaleString("en-IN")}`} icon={<CreditCard className="h-5 w-5" />} accent="warning" />
          <StatCard label="Operational Expenses" value={`₹${s.total_expenses.toLocaleString("en-IN")}`} icon={<FileText className="h-5 w-5" />} accent="info" />
          <StatCard label="Net Operating Profit" value={`₹${s.net_operating_profit.toLocaleString("en-IN")}`} icon={<Check className="h-5 w-5" />} accent={s.net_operating_profit >= 0 ? "success" : "danger"} />
        </div>
      )}

      <ChartCard title="Revenue vs Workforce Cost by Client" subtitle="Margin performance across active client accounts">
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data?.by_client ?? []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="client_name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="revenue" name="Revenue" fill="#2563EB" radius={[4, 4, 0, 0]} />
              <Bar dataKey="workforce_cost" name="Workforce Cost" fill="#06B6D4" radius={[4, 4, 0, 0]} />
              <Bar dataKey="gross_margin" name="Gross Margin" fill="#10B981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>
    </div>
  );
}

export function LoansPage() {
  const qc = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const pushToast = useUIStore((s) => s.pushToast);

  const { data: loans = [], isLoading } = useQuery({
    queryKey: ["loans"],
    queryFn: () =>
      apiRequest<
        Array<{
          id: string;
          employee_name?: string;
          request_type: string;
          principal_amount: number;
          monthly_deduction: number;
          outstanding_balance: number;
          reason?: string;
          status: string;
        }>
      >("/finance/loans"),
  });

  const approveMut = useMutation({
    mutationFn: (id: string) => apiRequest(`/finance/loans/${id}/approve`, { method: "POST" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["loans"] });
      pushToast({ title: "Loan/advance approved for payroll deduction", variant: "success" });
    },
  });

  return (
    <div>
      <PageHeader breadcrumbs={["Finance", "Loans & Advances"]} title="Employee Loans & Salary Advances" description="Track authorized advances, monthly EMI deductions, and outstanding balances" />
      <Card className="overflow-hidden">
        <table className="w-full text-left text-[13px]">
          <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[12px] text-[#64748B]">
            <tr>
              <th className="px-4 py-3">Employee</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3 text-right">Principal</th>
              <th className="px-4 py-3 text-right">Monthly EMI</th>
              <th className="px-4 py-3 text-right">Outstanding</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {isLoading ? (
              <tr><td colSpan={7} className="p-6 text-center text-[#64748B]">Loading...</td></tr>
            ) : (
              loans.map((ln) => (
                <tr key={ln.id}>
                  <td className="px-4 py-3 font-semibold">{ln.employee_name}</td>
                  <td className="px-4 py-3 capitalize">{ln.request_type}</td>
                  <td className="px-4 py-3 text-right">₹{ln.principal_amount.toLocaleString("en-IN")}</td>
                  <td className="px-4 py-3 text-right">₹{ln.monthly_deduction.toLocaleString("en-IN")}</td>
                  <td className="px-4 py-3 text-right font-semibold">₹{ln.outstanding_balance.toLocaleString("en-IN")}</td>
                  <td className="px-4 py-3"><StatusBadge status={ln.status} /></td>
                  <td className="px-4 py-3 text-right">
                    {hasPermission("loans:approve") && ln.status === "pending" && (
                      <Button size="sm" variant="secondary" onClick={() => approveMut.mutate(ln.id)}>Approve</Button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
