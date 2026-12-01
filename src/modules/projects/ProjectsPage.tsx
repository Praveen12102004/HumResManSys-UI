import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, FolderKanban, Pencil, Plus } from "lucide-react";
import { apiRequest } from "@/services/api";
import { useUIStore } from "@/store/uiStore";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badge";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { FormField, Modal, SelectInput, TextInput } from "@/components/ui/FormModal";
import { PageHeader } from "@/components/ui/PageHeader";
import type {
  ClientItem,
  PaginatedResponse,
  ProjectItem,
  RequirementItem,
  WorksiteItem,
} from "@/types/erp";

interface ProjectMonitoring {
  project: {
    id: string;
    project_code: string;
    name: string;
    required_headcount: number;
    deployed_count: number;
    shortage: number;
    present_today: number;
    absent_today: number;
    status: string;
  };
  roster: Array<{
    deployment_id: string;
    employee_id: string;
    employee_code: string;
    full_name: string;
    role_title: string;
    start_date: string;
    planned_release_date?: string | null;
    today_status: string;
  }>;
}

export function ProjectsPage() {
  const qc = useQueryClient();
  const pushToast = useUIStore((s) => s.pushToast);
  const [createOpen, setCreateOpen] = useState(false);
  const [editProject, setEditProject] = useState<ProjectItem | null>(null);
  const [monitorId, setMonitorId] = useState<string | null>(null);

  const [form, setForm] = useState({
    project_code: "",
    name: "",
    client_id: "",
    worksite_id: "",
    requirement_id: "",
    scope_summary: "",
    start_date: new Date().toISOString().slice(0, 10),
    expected_end_date: "",
    required_headcount: "10",
    site_contact_name: "",
    site_contact_phone: "",
    readiness_notes: "",
    status: "active",
  });

  const [editForm, setEditForm] = useState({
    name: "",
    required_headcount: "0",
    expected_end_date: "",
    readiness_notes: "",
    status: "active",
  });

  const { data: projects = [], isLoading } = useQuery({
    queryKey: ["projects"],
    queryFn: () => apiRequest<ProjectItem[]>("/projects"),
  });

  const { data: clients } = useQuery({
    queryKey: ["clients-proj"],
    queryFn: () => apiRequest<PaginatedResponse<ClientItem>>("/clients?page_size=100"),
  });

  const { data: worksites } = useQuery({
    queryKey: ["worksites-proj", form.client_id],
    queryFn: () =>
      apiRequest<PaginatedResponse<WorksiteItem>>(
        `/worksites?page_size=100${form.client_id ? `&client_id=${form.client_id}` : ""}`
      ),
  });

  const { data: requirements = [] } = useQuery({
    queryKey: ["requirements-proj"],
    queryFn: () => apiRequest<RequirementItem[]>("/deployment/requirements"),
  });

  const { data: monitoring } = useQuery({
    queryKey: ["project-monitoring", monitorId],
    queryFn: () => apiRequest<ProjectMonitoring>(`/projects/${monitorId}/monitoring`),
    enabled: Boolean(monitorId),
  });

  const createMut = useMutation({
    mutationFn: () =>
      apiRequest("/projects", {
        method: "POST",
        body: JSON.stringify({
          project_code: form.project_code || undefined,
          name: form.name,
          client_id: form.client_id,
          worksite_id: form.worksite_id || null,
          requirement_id: form.requirement_id || null,
          scope_summary: form.scope_summary || null,
          start_date: form.start_date,
          expected_end_date: form.expected_end_date || null,
          required_headcount: Number(form.required_headcount) || 0,
          site_contact_name: form.site_contact_name || null,
          site_contact_phone: form.site_contact_phone || null,
          readiness_notes: form.readiness_notes || null,
          status: form.status,
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["projects"] });
      setCreateOpen(false);
      pushToast({ title: "Project created successfully", variant: "success" });
    },
    onError: (err: Error) => pushToast({ title: err.message, variant: "error" }),
  });

  const updateMut = useMutation({
    mutationFn: () =>
      apiRequest(`/projects/${editProject?.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: editForm.name,
          required_headcount: Number(editForm.required_headcount) || 0,
          expected_end_date: editForm.expected_end_date || null,
          readiness_notes: editForm.readiness_notes || null,
          status: editForm.status,
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["projects"] });
      setEditProject(null);
      pushToast({ title: "Project updated", variant: "success" });
    },
    onError: (err: Error) => pushToast({ title: err.message, variant: "error" }),
  });

  const openEdit = (p: ProjectItem) => {
    setEditProject(p);
    setEditForm({
      name: p.name,
      required_headcount: String(p.required_headcount),
      expected_end_date: p.expected_end_date || "",
      readiness_notes: p.readiness_notes || "",
      status: p.status,
    });
  };

  const columns: ColumnDef<ProjectItem>[] = [
    {
      key: "code",
      header: "Project",
      render: (r) => (
        <div>
          <p className="font-semibold text-[#172B4D]">{r.name}</p>
          <p className="text-[11.5px] font-mono text-[#64748B]">{r.project_code}</p>
        </div>
      ),
    },
    { key: "client", header: "Client", render: (r) => r.client_name || "-" },
    { key: "site", header: "Worksite", render: (r) => r.worksite_name || "-" },
    {
      key: "dates",
      header: "Schedule",
      render: (r) => (
        <span className="text-[12.5px] text-[#475569]">
          {r.start_date} → {r.expected_end_date || "Ongoing"}
        </span>
      ),
    },
    {
      key: "headcount",
      header: "Manpower (Dep / Req)",
      render: (r) => (
        <div className="flex items-center gap-2">
          <span className="font-semibold text-[#172B4D]">
            {r.deployed_count ?? 0} / {r.required_headcount}
          </span>
          {(r.vacancies ?? 0) > 0 && (
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#FEF2F2] text-[#DC2626]">
              -{r.vacancies} short
            </span>
          )}
        </div>
      ),
    },
    {
      key: "present",
      header: "Present Today",
      render: (r) => <span className="font-medium text-[#16A34A]">{r.present_today ?? 0}</span>,
    },
    { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
    {
      key: "actions",
      header: "Actions",
      render: (r) => (
        <div className="flex items-center gap-1.5">
          <Button size="sm" variant="secondary" icon={<Eye className="h-3.5 w-3.5" />} onClick={() => setMonitorId(r.id)}>
            Roster
          </Button>
          <Button size="sm" variant="ghost" icon={<Pencil className="h-3.5 w-3.5" />} onClick={() => openEdit(r)}>
            Edit
          </Button>
        </div>
      ),
    },
  ];

  const totalRequired = projects.reduce((s, p) => s + p.required_headcount, 0);
  const totalDeployed = projects.reduce((s, p) => s + (p.deployed_count ?? 0), 0);
  const activeCount = projects.filter((p) => p.status === "active").length;

  return (
    <div>
      <PageHeader
        breadcrumbs={["Clients & Projects", "Project Management"]}
        title="Project Management & Site Operations"
        description="Track client projects, required headcount, site readiness, and live deployment coverage"
        actions={
          <Button icon={<Plus className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>
            Create Project
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
        <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-4 flex items-center justify-between">
          <div>
            <p className="text-[12px] text-[#64748B]">Active Projects</p>
            <p className="text-[22px] font-bold text-[#172B4D]">{activeCount}</p>
          </div>
          <FolderKanban className="h-6 w-6 text-[#2563EB]" />
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-4">
          <p className="text-[12px] text-[#64748B]">Total Deployed / Required</p>
          <p className="text-[22px] font-bold text-[#172B4D]">
            {totalDeployed} / {totalRequired}
          </p>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-[12px] p-4">
          <p className="text-[12px] text-[#64748B]">Open Vacancies Across Projects</p>
          <p className="text-[22px] font-bold text-[#DC2626]">{Math.max(0, totalRequired - totalDeployed)}</p>
        </div>
      </div>

      <DataTable
        data={projects}
        columns={columns}
        rowKey={(r) => r.id}
        loading={isLoading}
        searchableText={(r) => `${r.name} ${r.project_code} ${r.client_name || ""} ${r.worksite_name || ""}`}
      />

      <Modal open={createOpen} onOpenChange={setCreateOpen} title="Create Client Project" maxWidth="max-w-xl">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMut.mutate();
          }}
          className="space-y-3"
        >
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Project Name" required>
              <TextInput
                required
                placeholder="e.g. Hosur Assembly Line B"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </FormField>
            <FormField label="Project Code (optional)">
              <TextInput
                placeholder="Auto-generated if blank"
                value={form.project_code}
                onChange={(e) => setForm({ ...form, project_code: e.target.value })}
              />
            </FormField>
          </div>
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
            <FormField label="Worksite / Location">
              <SelectInput value={form.worksite_id} onChange={(e) => setForm({ ...form, worksite_id: e.target.value })}>
                <option value="">Select worksite...</option>
                {worksites?.items.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </SelectInput>
            </FormField>
          </div>
          <FormField label="Linked Manpower Requirement (optional)">
            <SelectInput
              value={form.requirement_id}
              onChange={(e) => setForm({ ...form, requirement_id: e.target.value })}
            >
              <option value="">None / Direct Project</option>
              {requirements.map((req) => (
                <option key={req.id} value={req.id}>
                  {req.role_title} ({req.client_name || "Client"} - {req.required_count} heads)
                </option>
              ))}
            </SelectInput>
          </FormField>
          <div className="grid grid-cols-3 gap-3">
            <FormField label="Start Date" required>
              <TextInput
                type="date"
                required
                value={form.start_date}
                onChange={(e) => setForm({ ...form, start_date: e.target.value })}
              />
            </FormField>
            <FormField label="Expected End Date">
              <TextInput
                type="date"
                value={form.expected_end_date}
                onChange={(e) => setForm({ ...form, expected_end_date: e.target.value })}
              />
            </FormField>
            <FormField label="Required Headcount" required>
              <TextInput
                type="number"
                min={0}
                required
                value={form.required_headcount}
                onChange={(e) => setForm({ ...form, required_headcount: e.target.value })}
              />
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Site Contact Name">
              <TextInput
                value={form.site_contact_name}
                onChange={(e) => setForm({ ...form, site_contact_name: e.target.value })}
              />
            </FormField>
            <FormField label="Site Contact Phone">
              <TextInput
                value={form.site_contact_phone}
                onChange={(e) => setForm({ ...form, site_contact_phone: e.target.value })}
              />
            </FormField>
          </div>
          <FormField label="Site Readiness / Scope Notes">
            <TextInput
              placeholder="PPE checks, gate pass prerequisites, shift briefing..."
              value={form.readiness_notes}
              onChange={(e) => setForm({ ...form, readiness_notes: e.target.value })}
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={createMut.isPending}>
              Create Project
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(editProject)} onOpenChange={(o) => !o && setEditProject(null)} title="Update Project">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateMut.mutate();
          }}
          className="space-y-3"
        >
          <FormField label="Project Name" required>
            <TextInput
              required
              value={editForm.name}
              onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
            />
          </FormField>
          <div className="grid grid-cols-3 gap-3">
            <FormField label="Required Headcount" required>
              <TextInput
                type="number"
                min={0}
                required
                value={editForm.required_headcount}
                onChange={(e) => setEditForm({ ...editForm, required_headcount: e.target.value })}
              />
            </FormField>
            <FormField label="Expected End Date">
              <TextInput
                type="date"
                value={editForm.expected_end_date}
                onChange={(e) => setEditForm({ ...editForm, expected_end_date: e.target.value })}
              />
            </FormField>
            <FormField label="Status">
              <SelectInput value={editForm.status} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}>
                <option value="planned">Planned</option>
                <option value="active">Active</option>
                <option value="on_hold">On Hold</option>
                <option value="completed">Completed</option>
              </SelectInput>
            </FormField>
          </div>
          <FormField label="Readiness & Operational Notes">
            <TextInput
              value={editForm.readiness_notes}
              onChange={(e) => setEditForm({ ...editForm, readiness_notes: e.target.value })}
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setEditProject(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={updateMut.isPending}>
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(monitorId)}
        onOpenChange={(o) => !o && setMonitorId(null)}
        title={monitoring ? `${monitoring.project.name} — Live Roster` : "Project Monitoring"}
        maxWidth="max-w-2xl"
      >
        {monitoring ? (
          <div className="space-y-4">
            <div className="grid grid-cols-4 gap-3 text-center">
              <div className="p-3 bg-[#F8FAFC] rounded-[8px]">
                <p className="text-[11px] text-[#64748B]">Required</p>
                <p className="text-[18px] font-bold text-[#172B4D]">{monitoring.project.required_headcount}</p>
              </div>
              <div className="p-3 bg-[#F8FAFC] rounded-[8px]">
                <p className="text-[11px] text-[#64748B]">Deployed</p>
                <p className="text-[18px] font-bold text-[#2563EB]">{monitoring.project.deployed_count}</p>
              </div>
              <div className="p-3 bg-[#F8FAFC] rounded-[8px]">
                <p className="text-[11px] text-[#64748B]">Present Today</p>
                <p className="text-[18px] font-bold text-[#16A34A]">{monitoring.project.present_today}</p>
              </div>
              <div className="p-3 bg-[#F8FAFC] rounded-[8px]">
                <p className="text-[11px] text-[#64748B]">Shortage</p>
                <p className="text-[18px] font-bold text-[#DC2626]">{monitoring.project.shortage}</p>
              </div>
            </div>
            {monitoring.roster.length === 0 ? (
              <p className="text-[13px] text-[#64748B] py-4 text-center">No active workers allocated to this project yet.</p>
            ) : (
              <div className="border border-[#E2E8F0] rounded-[10px] overflow-hidden">
                <table className="w-full text-left text-[12.5px]">
                  <thead className="bg-[#F8FAFC] text-[#64748B]">
                    <tr>
                      <th className="px-3 py-2">Employee</th>
                      <th className="px-3 py-2">Role</th>
                      <th className="px-3 py-2">Planned Release</th>
                      <th className="px-3 py-2">Today</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {monitoring.roster.map((row) => (
                      <tr key={row.deployment_id}>
                        <td className="px-3 py-2 font-medium text-[#172B4D]">
                          {row.full_name} <span className="text-[#64748B] font-mono text-[11px]">({row.employee_code})</span>
                        </td>
                        <td className="px-3 py-2">{row.role_title}</td>
                        <td className="px-3 py-2">{row.planned_release_date || "-"}</td>
                        <td className="px-3 py-2">
                          <StatusBadge status={row.today_status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <p className="text-[13px] text-[#64748B] py-4">Loading project roster...</p>
        )}
      </Modal>
    </div>
  );
}
