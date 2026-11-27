import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, UserCheck } from "lucide-react";
import { apiRequest } from "@/services/api";
import { useUIStore } from "@/store/uiStore";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badge";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { FormField, Modal, TextInput } from "@/components/ui/FormModal";
import { PageHeader } from "@/components/ui/PageHeader";

interface ApplicantRow {
  id: string;
  full_name: string;
  mobile: string;
  applied_role: string;
  skill_category: string;
  experience_years: number;
  stage: string;
  verification_status: string;
  converted_employee_id?: string | null;
}

export function RecruitmentPage() {
  const qc = useQueryClient();
  const pushToast = useUIStore((s) => s.pushToast);
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({
    full_name: "",
    mobile: "",
    applied_role: "Machine Operator",
    skill_category: "Machine Operator",
    experience_years: 2,
  });

  const { data: applicants = [], isLoading } = useQuery({
    queryKey: ["applicants"],
    queryFn: () => apiRequest<ApplicantRow[]>("/recruitment/applicants"),
  });

  const addMut = useMutation({
    mutationFn: () => apiRequest("/recruitment/applicants", { method: "POST", body: JSON.stringify(form) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["applicants"] });
      setAddOpen(false);
      pushToast({ title: "Applicant added to pipeline", variant: "success" });
    },
  });

  const convertMut = useMutation({
    mutationFn: (id: string) => apiRequest<{ employee_code: string }>(`/recruitment/applicants/${id}/convert`, { method: "POST" }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["applicants"] });
      qc.invalidateQueries({ queryKey: ["employees"] });
      pushToast({ title: `Converted to Employee ${res.employee_code}`, variant: "success" });
    },
    onError: (err: Error) => pushToast({ title: err.message, variant: "error" }),
  });

  const columns: ColumnDef<ApplicantRow>[] = [
    { key: "name", header: "Candidate", render: (r) => <div><p className="font-semibold">{r.full_name}</p><p className="text-xs text-[#64748B]">{r.mobile}</p></div> },
    { key: "role", header: "Applied Role", render: (r) => `${r.applied_role} (${r.skill_category})` },
    { key: "exp", header: "Experience", render: (r) => `${r.experience_years} yrs` },
    { key: "stage", header: "Stage", render: (r) => <StatusBadge status={r.stage} /> },
    { key: "kyc", header: "Verification", render: (r) => <StatusBadge status={r.verification_status} /> },
    {
      key: "actions",
      header: "Action",
      align: "right",
      render: (r) =>
        r.converted_employee_id ? (
          <span className="text-xs text-[#16A34A] font-medium">Converted</span>
        ) : (
          <Button
            size="sm"
            variant="secondary"
            icon={<UserCheck className="h-3.5 w-3.5" />}
            onClick={() => convertMut.mutate(r.id)}
          >
            Convert to Employee
          </Button>
        ),
    },
  ];

  return (
    <div>
      <PageHeader
        breadcrumbs={["People", "Recruitment Pipeline"]}
        title="Recruitment & Onboarding Pipeline"
        description="Track applicants from screening and interviews through KYC verification and employee conversion"
        actions={<Button icon={<Plus className="h-4 w-4" />} onClick={() => setAddOpen(true)}>Add Applicant</Button>}
      />
      <DataTable
        data={applicants}
        columns={columns}
        rowKey={(r) => r.id}
        loading={isLoading}
        searchableText={(r) => `${r.full_name} ${r.applied_role} ${r.skill_category}`}
      />
      <Modal open={addOpen} onOpenChange={setAddOpen} title="Add Applicant">
        <form onSubmit={(e) => { e.preventDefault(); addMut.mutate(); }} className="space-y-3">
          <FormField label="Full Name" required><TextInput required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></FormField>
          <FormField label="Mobile" required><TextInput required value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} /></FormField>
          <FormField label="Applied Role" required><TextInput required value={form.applied_role} onChange={(e) => setForm({ ...form, applied_role: e.target.value })} /></FormField>
          <FormField label="Skill Category" required><TextInput required value={form.skill_category} onChange={(e) => setForm({ ...form, skill_category: e.target.value })} /></FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button type="submit" loading={addMut.isPending}>Save Applicant</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
