import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, FileSpreadsheet, FolderLock, Sparkles, Upload } from "lucide-react";
import { Link } from "react-router-dom";
import { apiRequest, downloadProtectedFile } from "@/services/api";
import { useUIStore } from "@/store/uiStore";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/Badge";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { FormField, Modal, SelectInput, TextInput } from "@/components/ui/FormModal";
import { PageHeader } from "@/components/ui/PageHeader";
import type { PaginatedResponse, SuggestionItem } from "@/types/erp";

export function SuggestionsPage() {
  const { data: suggestions = [], isLoading } = useQuery({
    queryKey: ["suggestions-full"],
    queryFn: () => apiRequest<SuggestionItem[]>("/analytics/suggestions"),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={["Intelligence", "Operational & Financial Insights"]}
        title="Explainable Business Intelligence & Suggestions"
        description="Rule-based diagnostics backed by live attendance, contract, statutory, and invoice ledgers"
      />
      {isLoading ? (
        <Card className="p-8 animate-pulse h-40" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {suggestions.map((s) => (
            <Card key={s.id} className="p-5 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[#2563EB]" />
                    <span className="text-[11px] uppercase font-semibold text-[#64748B]">{s.category}</span>
                  </div>
                  <StatusBadge status={s.severity} />
                </div>
                <h3 className="text-[15px] font-semibold text-[#172B4D] mt-2">{s.title}</h3>
                <p className="text-[12.5px] text-[#64748B] mt-1"><strong>Detected:</strong> {s.detected}</p>
                <p className="text-[12.5px] text-[#64748B] mt-1"><strong>Business Impact:</strong> {s.why_it_matters}</p>
                <p className="text-[12.5px] text-[#172B4D] mt-1"><strong>Recommended Action:</strong> {s.recommended_action}</p>
              </div>
              <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-between text-[12px]">
                <span className="text-[#94A3B8]">{s.confidence}</span>
                <Link to={s.action_url} className="font-semibold text-[#2563EB] hover:underline">Open Module →</Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function ReportsPage() {
  const reports = [
    { key: "projects", title: "Project Manpower & Shortage Report", desc: "Project-wise required vs deployed headcount, open vacancies, dates & site contacts" },
    { key: "allocations", title: "Allocation, Transfer & Release History", desc: "Full deployment audit trail across projects, worksites, release dates & reasons" },
    { key: "requirements", title: "Client Manpower Requirements", desc: "Client demand requests, skills, urgency, experience, and fulfilment status" },
    { key: "leave", title: "Leave & Permission Register", desc: "Full-day leave & short-hour permission requests, approval status & remarks" },
    { key: "employees", title: "Employee Master Register", desc: "Complete roster with designation, skills, mobile, status & joining date" },
    { key: "attendance", title: "Attendance & Overtime Report", desc: "Daily check-in/out logs, working minutes, overtime & geofence verification" },
    { key: "payroll", title: "Monthly Payroll & Statutory Register", desc: "Payable days, gross earnings, PF, ESI, deductions & net salary" },
    { key: "invoices", title: "Client Billing & Receivables Report", desc: "Tax invoices, GST totals, collections & outstanding balances" },
  ];

  return (
    <div className="space-y-6">
      <PageHeader breadcrumbs={["Reports", "Report Center"]} title="Enterprise Report & Export Center" description="Export verified operational, HR, payroll, and financial data to Excel (.xlsx) or CSV" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {reports.map((rep) => (
          <Card key={rep.key} className="p-5 flex flex-col justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-[10px] bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
                <FileSpreadsheet className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-[15px] font-semibold text-[#172B4D]">{rep.title}</h3>
                <p className="text-[12.5px] text-[#64748B] mt-1">{rep.desc}</p>
              </div>
            </div>
            <div className="flex gap-2 justify-end pt-3 border-t border-[#E2E8F0]">
              <Button size="sm" variant="outline" icon={<Download className="h-3.5 w-3.5" />} onClick={() => downloadProtectedFile(`/reports/export/${rep.key}?fmt=csv`, `${rep.key}.csv`)}>
                Export CSV
              </Button>
              <Button size="sm" icon={<Download className="h-3.5 w-3.5" />} onClick={() => downloadProtectedFile(`/reports/export/${rep.key}?fmt=xlsx`, `${rep.key}.xlsx`)}>
                Export Excel
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function DocumentsPage() {
  const qc = useQueryClient();
  const pushToast = useUIStore((s) => s.pushToast);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("kyc");
  const [file, setFile] = useState<File | null>(null);

  const { data: docs = [], isLoading } = useQuery({
    queryKey: ["documents"],
    queryFn: () =>
      apiRequest<
        Array<{
          id: string;
          title: string;
          category: string;
          mime_type: string;
          file_size_bytes: number;
          version: number;
          verification_status: string;
        }>
      >("/documents"),
  });

  const uploadMut = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error("Please select a file");
      const fd = new FormData();
      fd.append("entity_type", "compliance");
      fd.append("entity_id", crypto.randomUUID());
      fd.append("title", title || file.name);
      fd.append("category", category);
      fd.append("file", file);
      return apiRequest("/documents/upload", { method: "POST", body: fd });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["documents"] });
      setUploadOpen(false);
      pushToast({ title: "Document stored securely in private vault", variant: "success" });
    },
    onError: (err: Error) => pushToast({ title: err.message, variant: "error" }),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={["People", "Document Vault"]}
        title="Private Document Vault"
        description="Authorized upload, type/size validation, versioning & protected downloads"
        actions={<Button icon={<Upload className="h-4 w-4" />} onClick={() => setUploadOpen(true)}>Upload Document</Button>}
      />

      <Card className="p-4">
        {isLoading ? (
          <p className="text-[13px] text-[#64748B]">Loading documents...</p>
        ) : docs.length === 0 ? (
          <div className="py-10 text-center text-[#64748B] text-[13px]">
            <FolderLock className="h-8 w-8 mx-auto text-[#94A3B8] mb-2" />
            No documents uploaded yet. Upload compliance certificates, contracts, or employee KYC files.
          </div>
        ) : (
          <div className="divide-y divide-[#E2E8F0]">
            {docs.map((d) => (
              <div key={d.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[13.5px] font-semibold text-[#172B4D]">{d.title}</p>
                  <p className="text-[12px] text-[#64748B]">{d.category.toUpperCase()} · v{d.version} · {(d.file_size_bytes / 1024).toFixed(1)} KB</p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={d.verification_status} />
                  <Button size="sm" variant="outline" onClick={() => downloadProtectedFile(`/documents/${d.id}/download`, d.title)}>Download</Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal open={uploadOpen} onOpenChange={setUploadOpen} title="Upload Secure Document">
        <form onSubmit={(e) => { e.preventDefault(); uploadMut.mutate(); }} className="space-y-3">
          <FormField label="Document Title" required><TextInput required value={title} onChange={(e) => setTitle(e.target.value)} /></FormField>
          <FormField label="Category">
            <SelectInput value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="kyc">Employee KYC</option>
              <option value="contract">Client Contract</option>
              <option value="statutory">PF / ESI Challan</option>
              <option value="safety">Safety Certificate</option>
            </SelectInput>
          </FormField>
          <FormField label="File (PDF, PNG, JPG, CSV, XLSX · Max 10 MB)" required>
            <input type="file" required onChange={(e) => setFile(e.target.files?.[0] || null)} className="text-[13px]" />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setUploadOpen(false)}>Cancel</Button>
            <Button type="submit" loading={uploadMut.isPending}>Upload</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function AdminPages({ section }: { section: "users" | "audit" | "settings" }) {
  const { data: usersData } = useQuery({
    queryKey: ["admin-users"],
    queryFn: () => apiRequest<PaginatedResponse<{ id: string; email: string; full_name: string; roles: string[]; is_active: boolean }>>("/admin/users?page_size=50"),
    enabled: section === "users",
  });

  const { data: auditData } = useQuery({
    queryKey: ["admin-audit"],
    queryFn: () => apiRequest<PaginatedResponse<{ id: string; actor_email?: string; action: string; entity_type: string; created_at: string }>>("/admin/audit-logs?page_size=50"),
    enabled: section === "audit",
  });

  const { data: org } = useQuery({
    queryKey: ["org-current"],
    queryFn: () => apiRequest<{ name: string; legal_name?: string; gstin?: string; pan?: string; address?: string }>("/organizations/current"),
    enabled: section === "settings",
  });

  if (section === "users") {
    return (
      <div>
        <PageHeader breadcrumbs={["Administration", "Users & Roles"]} title="Users & RBAC Directory" description="Agency, Client, and Employee portal accounts with role-based permissions" />
        <DataTable
          data={usersData?.items ?? []}
          rowKey={(r) => r.id}
          columns={[
            { key: "name", header: "User", render: (r) => <div><p className="font-semibold">{r.full_name}</p><p className="text-xs text-[#64748B]">{r.email}</p></div> },
            { key: "roles", header: "Assigned Roles", render: (r) => r.roles.map((role) => <StatusBadge key={role} status={role} />) },
            { key: "active", header: "Account Status", render: (r) => <StatusBadge status={r.is_active ? "active" : "inactive"} /> },
          ]}
        />
      </div>
    );
  }

  if (section === "audit") {
    const cols: ColumnDef<{ id: string; actor_email?: string; action: string; entity_type: string; created_at: string }>[] = [
      { key: "time", header: "Timestamp", render: (r) => new Date(r.created_at).toLocaleString() },
      { key: "actor", header: "Actor", render: (r) => r.actor_email || "System" },
      { key: "action", header: "Action", render: (r) => <span className="font-mono text-xs font-semibold text-[#2563EB]">{r.action}</span> },
      { key: "entity", header: "Entity", render: (r) => r.entity_type },
    ];
    return (
      <div>
        <PageHeader breadcrumbs={["Administration", "Audit Logs"]} title="Immutable Security & Operational Audit Trail" description="Records logins, salary edits, attendance approvals, payroll locks, and data exports" />
        <DataTable data={auditData?.items ?? []} columns={cols} rowKey={(r) => r.id} searchableText={(r) => `${r.actor_email || ""} ${r.action} ${r.entity_type}`} />
      </div>
    );
  }

  return (
    <div>
      <PageHeader breadcrumbs={["Administration", "Organization Settings"]} title="Organization Settings" description="Agency legal identity, tax identifiers, and tenant configuration" />
      <Card className="p-6 max-w-2xl space-y-3 text-[13.5px]">
        <div><p className="text-xs text-[#64748B]">Agency Name</p><p className="font-semibold text-[#172B4D]">{org?.name}</p></div>
        <div><p className="text-xs text-[#64748B]">Legal Entity</p><p className="font-medium">{org?.legal_name || "-"}</p></div>
        <div className="grid grid-cols-2 gap-4">
          <div><p className="text-xs text-[#64748B]">GSTIN</p><p className="font-mono">{org?.gstin || "-"}</p></div>
          <div><p className="text-xs text-[#64748B]">PAN</p><p className="font-mono">{org?.pan || "-"}</p></div>
        </div>
        <div><p className="text-xs text-[#64748B]">Registered Address</p><p>{org?.address || "-"}</p></div>
      </Card>
    </div>
  );
}
