import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, FolderPlus, Plus, SearchCheck } from "lucide-react";
import { apiRequest } from "@/services/api";
import { useUIStore } from "@/store/uiStore";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badge";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { FormField, Modal, SelectInput, TextInput } from "@/components/ui/FormModal";
import { PageHeader } from "@/components/ui/PageHeader";
import type {
  ClientItem,
  FeasibilityResult,
  PaginatedResponse,
  RequirementItem,
  WorksiteItem,
} from "@/types/erp";

export function RequirementsPage() {
  const qc = useQueryClient();
  const pushToast = useUIStore((s) => s.pushToast);
  const [createOpen, setCreateOpen] = useState(false);
  const [feasibilityReqId, setFeasibilityReqId] = useState<string | null>(null);
  const [convertReq, setConvertReq] = useState<RequirementItem | null>(null);
  const [projectName, setProjectName] = useState("");

  const [form, setForm] = useState({
    client_id: "",
    worksite_id: "",
    role_title: "",
    skill_category: "",
    required_count: "5",
    request_date: new Date().toISOString().slice(0, 10),
    start_date: new Date().toISOString().slice(0, 10),
    end_date: "",
    urgency: "high",
    experience_required_years: "1.0",
    qualifications: "",
    shift_pattern: "General Shift (09:00 - 18:00)",
    weekly_off_policy: "Sunday",
    clarification_notes: "",
  });

  const { data: requirements = [], isLoading } = useQuery({
    queryKey: ["requirements"],
    queryFn: () => apiRequest<RequirementItem[]>("/deployment/requirements"),
  });

  const { data: clients } = useQuery({
    queryKey: ["clients-req"],
    queryFn: () => apiRequest<PaginatedResponse<ClientItem>>("/clients?page_size=100"),
  });

  const { data: worksites } = useQuery({
    queryKey: ["worksites-req", form.client_id],
    queryFn: () =>
      apiRequest<PaginatedResponse<WorksiteItem>>(
        `/worksites?page_size=100${form.client_id ? `&client_id=${form.client_id}` : ""}`
      ),
  });

  const { data: feasibility, isLoading: loadingFeas } = useQuery({
    queryKey: ["requirement-feasibility", feasibilityReqId],
    queryFn: () => apiRequest<FeasibilityResult>(`/deployment/requirements/${feasibilityReqId}/feasibility`),
    enabled: Boolean(feasibilityReqId),
  });

  const createMut = useMutation({
    mutationFn: () =>
      apiRequest("/deployment/requirements", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          required_count: Number(form.required_count) || 1,
          experience_required_years: Number(form.experience_required_years) || 0,
          end_date: form.end_date || null,
          qualifications: form.qualifications || null,
          clarification_notes: form.clarification_notes || null,
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["requirements"] });
      setCreateOpen(false);
      pushToast({ title: "Manpower requirement recorded", variant: "success" });
    },
    onError: (err: Error) => pushToast({ title: err.message, variant: "error" }),
  });

  const statusMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiRequest(`/deployment/requirements/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["requirements"] });
      pushToast({ title: "Requirement status updated", variant: "success" });
    },
    onError: (err: Error) => pushToast({ title: err.message, variant: "error" }),
  });

  const convertProjectMut = useMutation({
    mutationFn: () =>
      apiRequest("/projects", {
        method: "POST",
        body: JSON.stringify({
          name: projectName,
          client_id: convertReq?.client_id,
          worksite_id: convertReq?.worksite_id,
          requirement_id: convertReq?.id,
          start_date: convertReq?.start_date,
          expected_end_date: convertReq?.end_date || null,
          required_headcount: convertReq?.required_count || 0,
          readiness_notes: convertReq?.clarification_notes || null,
          status: "active",
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["projects"] });
      qc.invalidateQueries({ queryKey: ["requirements"] });
      setConvertReq(null);
      pushToast({ title: "Project created from requirement", variant: "success" });
    },
    onError: (err: Error) => pushToast({ title: err.message, variant: "error" }),
  });

  const columns: ColumnDef<RequirementItem>[] = [
    {
      key: "role",
      header: "Role & Skills",
      render: (r) => (
        <div>
          <p className="font-semibold text-[#172B4D]">{r.role_title}</p>
          <p className="text-[11.5px] text-[#64748B]">
            Skill: {r.skill_category} • Exp: {r.experience_required_years}+ yrs
          </p>
        </div>
      ),
    },
    { key: "client", header: "Client / Site", render: (r) => `${r.client_name || "-"} / ${r.worksite_name || "-"}` },
    {
      key: "qty",
      header: "Headcount (Assgn / Req)",
      render: (r) => (
        <span className="font-semibold text-[#172B4D]">
          {r.assigned_count} / {r.required_count}{" "}
          {r.vacancies > 0 && <span className="text-[11px] text-[#DC2626]">({r.vacancies} open)</span>}
        </span>
      ),
    },
    { key: "urgency", header: "Urgency", render: (r) => <StatusBadge status={r.urgency} /> },
    {
      key: "dates",
      header: "Required From",
      render: (r) => r.start_date,
    },
    {
      key: "status",
      header: "Fulfilment Status",
      render: (r) => (
        <select
          value={r.status}
          onChange={(e) => statusMut.mutate({ id: r.id, status: e.target.value })}
          className="h-8 px-2 text-[12px] bg-white border border-[#E2E8F0] rounded-[6px] text-[#172B4D]"
        >
          <option value="received">Received</option>
          <option value="reviewed">Reviewed</option>
          <option value="planned">Planned</option>
          <option value="partially_fulfilled">Partially Fulfilled</option>
          <option value="fulfilled">Fulfilled</option>
          <option value="open">Open</option>
        </select>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <Button
            size="sm"
            variant="secondary"
            icon={<SearchCheck className="h-3.5 w-3.5" />}
            onClick={() => setFeasibilityReqId(r.id)}
          >
            Feasibility
          </Button>
          <Button
            size="sm"
            variant="primary"
            icon={<FolderPlus className="h-3.5 w-3.5" />}
            onClick={() => {
              setConvertReq(r);
              setProjectName(`${r.client_name || "Client"} - ${r.role_title}`);
            }}
          >
            Create Project
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        breadcrumbs={["Clients & Projects", "Manpower Requirements"]}
        title="Manpower Requirement Management"
        description="Log client manpower requests, verify fulfilment feasibility against the available pool, and launch projects"
        actions={
          <Button icon={<Plus className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>
            New Requirement
          </Button>
        }
      />

      <DataTable
        data={requirements}
        columns={columns}
        rowKey={(r) => r.id}
        loading={isLoading}
        searchableText={(r) => `${r.role_title} ${r.skill_category} ${r.client_name || ""} ${r.worksite_name || ""}`}
      />

      <Modal open={createOpen} onOpenChange={setCreateOpen} title="Record Client Manpower Request" maxWidth="max-w-xl">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMut.mutate();
          }}
          className="space-y-3"
        >
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Client" required>
              <SelectInput
                required
                value={form.client_id}
                onChange={(e) => setForm({ ...form, client_id: e.target.value, worksite_id: "" })}
              >
                <option value="">Select client...</option>
                {clients?.items.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.trade_name}
                  </option>
                ))}
              </SelectInput>
            </FormField>
            <FormField label="Worksite / Project Location" required>
              <SelectInput required value={form.worksite_id} onChange={(e) => setForm({ ...form, worksite_id: e.target.value })}>
                <option value="">Select worksite...</option>
                {worksites?.items.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </SelectInput>
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Job Role Title" required>
              <TextInput
                required
                placeholder="e.g. Assembly Technician"
                value={form.role_title}
                onChange={(e) => setForm({ ...form, role_title: e.target.value })}
              />
            </FormField>
            <FormField label="Required Skill Category" required>
              <TextInput
                required
                placeholder="e.g. Mechanical Fitter"
                value={form.skill_category}
                onChange={(e) => setForm({ ...form, skill_category: e.target.value })}
              />
            </FormField>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <FormField label="Quantity Needed" required>
              <TextInput
                type="number"
                min={1}
                required
                value={form.required_count}
                onChange={(e) => setForm({ ...form, required_count: e.target.value })}
              />
            </FormField>
            <FormField label="Urgency" required>
              <SelectInput value={form.urgency} onChange={(e) => setForm({ ...form, urgency: e.target.value })}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </SelectInput>
            </FormField>
            <FormField label="Min Experience (yrs)">
              <TextInput
                type="number"
                step="0.5"
                min={0}
                value={form.experience_required_years}
                onChange={(e) => setForm({ ...form, experience_required_years: e.target.value })}
              />
            </FormField>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <FormField label="Request Date">
              <TextInput
                type="date"
                value={form.request_date}
                onChange={(e) => setForm({ ...form, request_date: e.target.value })}
              />
            </FormField>
            <FormField label="Required By Date" required>
              <TextInput
                type="date"
                required
                value={form.start_date}
                onChange={(e) => setForm({ ...form, start_date: e.target.value })}
              />
            </FormField>
            <FormField label="Duration End Date">
              <TextInput
                type="date"
                value={form.end_date}
                onChange={(e) => setForm({ ...form, end_date: e.target.value })}
              />
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Shift Pattern">
              <TextInput value={form.shift_pattern} onChange={(e) => setForm({ ...form, shift_pattern: e.target.value })} />
            </FormField>
            <FormField label="Weekly Off Policy">
              <TextInput
                value={form.weekly_off_policy}
                onChange={(e) => setForm({ ...form, weekly_off_policy: e.target.value })}
              />
            </FormField>
          </div>
          <FormField label="Qualifications & Clarification Notes">
            <TextInput
              placeholder="ITI/Diploma, safety gear requirements, client call clarifications..."
              value={form.clarification_notes}
              onChange={(e) => setForm({ ...form, clarification_notes: e.target.value })}
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={createMut.isPending}>
              Save Requirement
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(feasibilityReqId)}
        onOpenChange={(o) => !o && setFeasibilityReqId(null)}
        title="Workforce Feasibility Assessment"
        maxWidth="max-w-xl"
      >
        {loadingFeas || !feasibility ? (
          <p className="text-[13px] text-[#64748B] py-4">Checking available employee pool & upcoming releases...</p>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-4 gap-3 text-center">
              <div className="p-3 bg-[#F8FAFC] rounded-[8px]">
                <p className="text-[11px] text-[#64748B]">Required</p>
                <p className="text-[18px] font-bold text-[#172B4D]">{feasibility.required_count}</p>
              </div>
              <div className="p-3 bg-[#F0FDF4] rounded-[8px]">
                <p className="text-[11px] text-[#15803D]">Available Match</p>
                <p className="text-[18px] font-bold text-[#16A34A]">{feasibility.immediately_available_count}</p>
              </div>
              <div className="p-3 bg-[#EFF6FF] rounded-[8px]">
                <p className="text-[11px] text-[#1D4ED8]">Releasing Soon</p>
                <p className="text-[18px] font-bold text-[#2563EB]">{feasibility.releasing_soon_count}</p>
              </div>
              <div className="p-3 bg-[#FEF2F2] rounded-[8px]">
                <p className="text-[11px] text-[#B91C1C]">Recruit Shortage</p>
                <p className="text-[18px] font-bold text-[#DC2626]">{feasibility.recruitment_shortage}</p>
              </div>
            </div>

            {feasibility.feasible_immediately && (
              <div className="flex items-center gap-2 p-3 rounded-[8px] bg-[#F0FDF4] text-[#15803D] text-[12.5px] font-medium">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                Requirement can be fulfilled immediately from the available manpower pool.
              </div>
            )}

            <div>
              <h4 className="text-[13px] font-semibold text-[#172B4D] mb-2">Matched Available Employees</h4>
              {feasibility.available_candidates.length === 0 ? (
                <p className="text-[12.5px] text-[#64748B]">No unallocated employees currently match this skill & experience filter.</p>
              ) : (
                <ul className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-[8px]">
                  {feasibility.available_candidates.map((c) => (
                    <li key={c.employee_id} className="px-3 py-2 flex items-center justify-between text-[12.5px]">
                      <span className="font-medium text-[#172B4D]">
                        {c.full_name} ({c.employee_code})
                      </span>
                      <span className="text-[#64748B]">
                        {c.designation} • {c.experience_years} yrs
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {feasibility.upcoming_releases.length > 0 && (
              <div>
                <h4 className="text-[13px] font-semibold text-[#172B4D] mb-2">Upcoming Project Releases (Within 14 Days)</h4>
                <ul className="divide-y divide-[#E2E8F0] border border-[#E2E8F0] rounded-[8px]">
                  {feasibility.upcoming_releases.map((r) => (
                    <li key={r.employee_id} className="px-3 py-2 flex items-center justify-between text-[12.5px]">
                      <span className="font-medium text-[#172B4D]">{r.full_name}</span>
                      <span className="text-[#2563EB]">Releases: {r.planned_release_date}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(convertReq)}
        onOpenChange={(o) => !o && setConvertReq(null)}
        title="Launch Project from Manpower Requirement"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            convertProjectMut.mutate();
          }}
          className="space-y-3"
        >
          <FormField label="Project Name" required>
            <TextInput required value={projectName} onChange={(e) => setProjectName(e.target.value)} />
          </FormField>
          <p className="text-[12px] text-[#64748B]">
            This will create a project for <strong>{convertReq?.client_name}</strong> at{" "}
            <strong>{convertReq?.worksite_name}</strong> with target headcount <strong>{convertReq?.required_count}</strong>.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setConvertReq(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={convertProjectMut.isPending}>
              Create Project
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
