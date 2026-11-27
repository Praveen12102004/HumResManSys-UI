import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CreditCard, Download, Plus, ShieldCheck } from "lucide-react";
import { apiRequest, downloadProtectedFile } from "@/services/api";
import { useUIStore } from "@/store/uiStore";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badge";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { FormField, Modal, SelectInput, TextInput } from "@/components/ui/FormModal";
import { PageHeader } from "@/components/ui/PageHeader";
import type { EmployeeItem, PaginatedResponse } from "@/types/erp";

export function EmployeesPage() {
  const qc = useQueryClient();
  const pushToast = useUIStore((s) => s.pushToast);
  const selectedClientId = useUIStore((s) => s.selectedClientId);
  const [addOpen, setAddOpen] = useState(false);
  const [selectedEmp, setSelectedEmp] = useState<EmployeeItem | null>(null);

  const [form, setForm] = useState({
    full_name: "",
    mobile: "",
    email: "",
    joining_date: new Date().toISOString().slice(0, 10),
    designation: "Machine Operator",
    skill_category: "Machine Operator",
    employment_type: "contract",
    uan_number: "",
    esic_ip_number: "",
    aadhaar_number: "",
    bank_name: "",
    ifsc_code: "",
    bank_account_number: "",
  });

  const { data, isLoading } = useQuery({
    queryKey: ["employees", selectedClientId],
    queryFn: () =>
      apiRequest<PaginatedResponse<EmployeeItem>>(
        `/employees?page_size=100${selectedClientId ? `&client_id=${selectedClientId}` : ""}`
      ),
  });

  const createMut = useMutation({
    mutationFn: () => apiRequest("/employees", { method: "POST", body: JSON.stringify(form) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["employees"] });
      setAddOpen(false);
      pushToast({ title: "Employee onboarded successfully", variant: "success" });
    },
    onError: (err: Error) => pushToast({ title: err.message, variant: "error" }),
  });

  const columns: ColumnDef<EmployeeItem>[] = [
    { key: "code", header: "Emp ID", sortable: true, sortValue: (r) => r.employee_code, render: (r) => <span className="font-mono text-xs font-semibold">{r.employee_code}</span> },
    {
      key: "name",
      header: "Employee",
      sortable: true,
      sortValue: (r) => r.full_name,
      render: (r) => (
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-full bg-[#EFF6FF] text-[#2563EB] font-semibold text-xs flex items-center justify-center shrink-0">
            {r.full_name.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <p className="font-semibold text-[#172B4D]">{r.full_name}</p>
            <p className="text-[11.5px] text-[#64748B]">{r.mobile}</p>
          </div>
        </div>
      ),
    },
    { key: "designation", header: "Designation", sortable: true, sortValue: (r) => r.designation, render: (r) => r.designation },
    { key: "client", header: "Client / Worksite", render: (r) => r.client_name ? `${r.client_name} · ${r.worksite_name || ""}` : "Unassigned Pool" },
    {
      key: "stat",
      header: "PF / ESI",
      render: (r) => (
        <div className="text-[11.5px] text-[#64748B]">
          <span>UAN: {r.uan_number || "Missing"}</span>
          <br />
          <span>ESIC: {r.esic_ip_number || "Missing"}</span>
        </div>
      ),
    },
    { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (r) => (
        <div className="flex items-center justify-end gap-1.5">
          <Button variant="outline" size="sm" onClick={() => setSelectedEmp(r)}>
            Profile
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={<CreditCard className="h-3.5 w-3.5" />}
            onClick={() => downloadProtectedFile(`/employees/${r.id}/id-card.pdf`, `${r.employee_code}_id_card.pdf`)}
          >
            ID Card
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        breadcrumbs={["People", "Employee Directory"]}
        title="Employee & Worker Master"
        description="Complete workforce registry with encrypted PII protection, statutory IDs, and QR ID card generation"
        actions={
          <>
            <Button
              variant="outline"
              icon={<Download className="h-4 w-4" />}
              onClick={() => downloadProtectedFile("/reports/export/employees?fmt=xlsx", "employees_master.xlsx")}
            >
              Export Excel
            </Button>
            <Button icon={<Plus className="h-4 w-4" />} onClick={() => setAddOpen(true)}>
              Onboard Employee
            </Button>
          </>
        }
      />

      <DataTable
        data={data?.items ?? []}
        columns={columns}
        rowKey={(r) => r.id}
        loading={isLoading}
        searchableText={(r) => `${r.employee_code} ${r.full_name} ${r.mobile} ${r.designation} ${r.client_name || ""}`}
        searchPlaceholder="Search name, ID, mobile, designation..."
      />

      <Modal open={addOpen} onOpenChange={setAddOpen} title="Onboard New Employee" maxWidth="max-w-2xl">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMut.mutate();
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Full Name" required>
              <TextInput required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
            </FormField>
            <FormField label="Mobile Number" required>
              <TextInput required value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} />
            </FormField>
            <FormField label="Designation" required>
              <TextInput required value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} />
            </FormField>
            <FormField label="Skill Category" required>
              <TextInput required value={form.skill_category} onChange={(e) => setForm({ ...form, skill_category: e.target.value })} />
            </FormField>
            <FormField label="Joining Date" required>
              <TextInput type="date" required value={form.joining_date} onChange={(e) => setForm({ ...form, joining_date: e.target.value })} />
            </FormField>
            <FormField label="Employment Type">
              <SelectInput value={form.employment_type} onChange={(e) => setForm({ ...form, employment_type: e.target.value })}>
                <option value="contract">Contract Workforce</option>
                <option value="permanent">Permanent Staff</option>
                <option value="temporary">Temporary / Relief</option>
              </SelectInput>
            </FormField>
            <FormField label="UAN Number">
              <TextInput value={form.uan_number} onChange={(e) => setForm({ ...form, uan_number: e.target.value })} />
            </FormField>
            <FormField label="ESIC IP Number">
              <TextInput value={form.esic_ip_number} onChange={(e) => setForm({ ...form, esic_ip_number: e.target.value })} />
            </FormField>
            <FormField label="Aadhaar Number (Encrypted at Rest)">
              <TextInput value={form.aadhaar_number} onChange={(e) => setForm({ ...form, aadhaar_number: e.target.value })} />
            </FormField>
            <FormField label="Bank Account Number (Encrypted)">
              <TextInput value={form.bank_account_number} onChange={(e) => setForm({ ...form, bank_account_number: e.target.value })} />
            </FormField>
            <FormField label="Bank Name">
              <TextInput value={form.bank_name} onChange={(e) => setForm({ ...form, bank_name: e.target.value })} />
            </FormField>
            <FormField label="IFSC Code">
              <TextInput value={form.ifsc_code} onChange={(e) => setForm({ ...form, ifsc_code: e.target.value })} />
            </FormField>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button type="submit" loading={createMut.isPending}>Create Employee</Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!selectedEmp} onOpenChange={(v) => !v && setSelectedEmp(null)} title={selectedEmp?.full_name || "Employee Profile"}>
        {selectedEmp && (
          <div className="space-y-4 text-[13px]">
            <div className="flex items-center justify-between p-3.5 rounded-[10px] bg-[#F8FAFC] border border-[#E2E8F0]">
              <div>
                <p className="font-semibold text-[#172B4D]">{selectedEmp.designation}</p>
                <p className="text-[12px] text-[#64748B]">{selectedEmp.employee_code} · Joined {selectedEmp.joining_date}</p>
              </div>
              <StatusBadge status={selectedEmp.status} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><p className="text-[#64748B] text-[11.5px]">Mobile</p><p className="font-medium">{selectedEmp.mobile}</p></div>
              <div><p className="text-[#64748B] text-[11.5px]">Skill Category</p><p className="font-medium">{selectedEmp.skill_category}</p></div>
              <div><p className="text-[#64748B] text-[11.5px]">Aadhaar (Masked)</p><p className="font-mono">{selectedEmp.aadhaar_masked || "Not provided"}</p></div>
              <div><p className="text-[#64748B] text-[11.5px]">UAN / ESIC</p><p className="font-mono">{selectedEmp.uan_number || "-"} / {selectedEmp.esic_ip_number || "-"}</p></div>
            </div>
            <div className="flex items-center gap-2 text-[12px] text-[#16A34A] bg-[#DCFCE7] px-3 py-2 rounded-[8px]">
              <ShieldCheck className="h-4 w-4" />
              <span>Sensitive Aadhaar & Bank identifiers are encrypted at rest via AES-Fernet</span>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
