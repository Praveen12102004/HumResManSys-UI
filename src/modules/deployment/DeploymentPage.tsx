import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRightLeft, History, LogOut, Plus } from "lucide-react";
import { apiRequest } from "@/services/api";
import { useUIStore } from "@/store/uiStore";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badge";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { FormField, Modal, SelectInput, TextInput } from "@/components/ui/FormModal";
import { PageHeader } from "@/components/ui/PageHeader";
import type {
  ClientItem,
  EmployeeItem,
  PaginatedResponse,
  ProjectItem,
  RequirementItem,
  WorksiteItem,
} from "@/types/erp";

interface DeploymentRow {
  id: string;
  employee_id: string;
  client_id: string;
  worksite_id: string;
  project_id?: string | null;
  requirement_id?: string | null;
  employee_name?: string;
  employee_code?: string;
  client_name?: string;
  worksite_name?: string;
  project_name?: string;
  role_title: string;
  deployment_type: string;
  start_date: string;
  planned_release_date?: string | null;
  actual_release_date?: string | null;
  release_reason?: string | null;
  status: string;
}

export function DeploymentPage() {
  const qc = useQueryClient();
  const pushToast = useUIStore((s) => s.pushToast);
  const [tab, setTab] = useState<"active" | "history">("active");
  const [assignOpen, setAssignOpen] = useState(false);
  const [releaseRow, setReleaseRow] = useState<DeploymentRow | null>(null);
  const [transferRow, setTransferRow] = useState<DeploymentRow | null>(null);

  const [form, setForm] = useState({
    employee_id: "",
    client_id: "",
    worksite_id: "",
    project_id: "",
    requirement_id: "",
    role_title: "Associate",
    deployment_type: "permanent",
    start_date: new Date().toISOString().slice(0, 10),
    planned_release_date: "",
  });

  const [releaseForm, setReleaseForm] = useState({
    release_date: new Date().toISOString().slice(0, 10),
    reason: "Project phase completed",
  });

  const [transferForm, setTransferForm] = useState({
    new_client_id: "",
    new_worksite_id: "",
    new_project_id: "",
    new_role_title: "",
    effective_date: new Date().toISOString().slice(0, 10),
    reason: "Site re-balancing",
  });

  const { data: activeDeployments = [], isLoading: loadingActive } = useQuery({
    queryKey: ["deployments"],
    queryFn: () => apiRequest<DeploymentRow[]>("/deployment"),
  });

  const { data: historyDeployments = [], isLoading: loadingHistory } = useQuery({
    queryKey: ["deployment-history"],
    queryFn: () => apiRequest<DeploymentRow[]>("/deployment/history"),
    enabled: tab === "history",
  });

  const { data: emps } = useQuery({
    queryKey: ["emps-deploy"],
    queryFn: () => apiRequest<PaginatedResponse<EmployeeItem>>("/employees?page_size=100"),
  });
  const { data: clients } = useQuery({
    queryKey: ["clients-deploy"],
    queryFn: () => apiRequest<PaginatedResponse<ClientItem>>("/clients?page_size=100"),
  });
  const { data: projects = [] } = useQuery({
    queryKey: ["projects-deploy"],
    queryFn: () => apiRequest<ProjectItem[]>("/projects"),
  });
  const { data: requirements = [] } = useQuery({
    queryKey: ["reqs-deploy"],
    queryFn: () => apiRequest<RequirementItem[]>("/deployment/requirements"),
  });
  const { data: sites } = useQuery({
    queryKey: ["sites-deploy", form.client_id || transferForm.new_client_id],
    queryFn: () => {
      const cid = assignOpen ? form.client_id : transferForm.new_client_id;
      return apiRequest<PaginatedResponse<WorksiteItem>>(`/worksites?page_size=100${cid ? `&client_id=${cid}` : ""}`);
    },
  });

  const assignMut = useMutation({
    mutationFn: () =>
      apiRequest("/deployment", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          project_id: form.project_id || null,
          requirement_id: form.requirement_id || null,
          planned_release_date: form.planned_release_date || null,
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["deployments"] });
      qc.invalidateQueries({ queryKey: ["projects"] });
      qc.invalidateQueries({ queryKey: ["site-capacity-status"] });
      setAssignOpen(false);
      pushToast({ title: "Worker allocated & deployed to project", variant: "success" });
    },
    onError: (err: Error) => pushToast({ title: err.message, variant: "error" }),
  });

  const releaseMut = useMutation({
    mutationFn: () =>
      apiRequest(`/deployment/${releaseRow?.id}/release`, {
        method: "POST",
        body: JSON.stringify(releaseForm),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["deployments"] });
      qc.invalidateQueries({ queryKey: ["deployment-history"] });
      qc.invalidateQueries({ queryKey: ["emps-deploy"] });
      setReleaseRow(null);
      pushToast({ title: "Worker released back to available pool", variant: "success" });
    },
    onError: (err: Error) => pushToast({ title: err.message, variant: "error" }),
  });

  const transferMut = useMutation({
    mutationFn: () =>
      apiRequest(`/deployment/${transferRow?.id}/transfer`, {
        method: "POST",
        body: JSON.stringify({
          ...transferForm,
          new_project_id: transferForm.new_project_id || null,
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["deployments"] });
      qc.invalidateQueries({ queryKey: ["deployment-history"] });
      setTransferRow(null);
      pushToast({ title: "Worker transferred cleanly", variant: "success" });
    },
    onError: (err: Error) => pushToast({ title: err.message, variant: "error" }),
  });

  const openTransfer = (row: DeploymentRow) => {
    setTransferRow(row);
    setTransferForm({
      new_client_id: row.client_id,
      new_worksite_id: row.worksite_id,
      new_project_id: row.project_id || "",
      new_role_title: row.role_title,
      effective_date: new Date().toISOString().slice(0, 10),
      reason: "Client site reallocation",
    });
  };

  const columns: ColumnDef<DeploymentRow>[] = [
    {
      key: "emp",
      header: "Employee",
      render: (r) => (
        <div>
          <span className="font-semibold text-[#172B4D]">{r.employee_name || r.employee_id}</span>
          {r.employee_code && <p className="text-[11px] font-mono text-[#64748B]">{r.employee_code}</p>}
        </div>
      ),
    },
    { key: "project", header: "Project", render: (r) => r.project_name || "-" },
    { key: "client", header: "Client / Site", render: (r) => `${r.client_name || "-"} / ${r.worksite_name || "-"}` },
    { key: "role", header: "Role", render: (r) => r.role_title },
    {
      key: "dates",
      header: "Dates (Start / Release)",
      render: (r) => (
        <span className="text-[12px] text-[#475569]">
          {r.start_date} → {r.actual_release_date || r.planned_release_date || "Active"}
        </span>
      ),
    },
    { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
    {
      key: "actions",
      header: "Actions",
      render: (r) =>
        r.status === "active" ? (
          <div className="flex items-center gap-1.5">
            <Button size="sm" variant="secondary" icon={<ArrowRightLeft className="h-3.5 w-3.5" />} onClick={() => openTransfer(r)}>
              Transfer
            </Button>
            <Button
              size="sm"
              variant="outline"
              icon={<LogOut className="h-3.5 w-3.5" />}
              onClick={() => {
                setReleaseRow(r);
                setReleaseForm({ release_date: new Date().toISOString().slice(0, 10), reason: "Project phase completed" });
              }}
            >
              Release
            </Button>
          </div>
        ) : (
          <span className="text-[11.5px] text-[#64748B]">{r.release_reason || "Closed"}</span>
        ),
    },
  ];

  const rows = tab === "active" ? activeDeployments : historyDeployments;

  return (
    <div>
      <PageHeader
        breadcrumbs={["Operations", "Allocation & Deployment"]}
        title="Employee Allocation, Transfers & Releases"
        description="Assign employees to projects, prevent overlapping double-bookings, execute transfers, and release to the available pool"
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant={tab === "history" ? "secondary" : "outline"}
              icon={<History className="h-4 w-4" />}
              onClick={() => setTab(tab === "active" ? "history" : "active")}
            >
              {tab === "active" ? "View Allocation History" : "Back to Active Roster"}
            </Button>
            <Button icon={<Plus className="h-4 w-4" />} onClick={() => setAssignOpen(true)}>
              Allocate Worker
            </Button>
          </div>
        }
      />

      <DataTable
        data={rows}
        columns={columns}
        rowKey={(r) => r.id}
        loading={tab === "active" ? loadingActive : loadingHistory}
        searchableText={(r) =>
          `${r.employee_name || ""} ${r.client_name || ""} ${r.project_name || ""} ${r.worksite_name || ""} ${r.role_title}`
        }
      />

      <Modal open={assignOpen} onOpenChange={setAssignOpen} title="Allocate Worker to Project" maxWidth="max-w-xl">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            assignMut.mutate();
          }}
          className="space-y-3"
        >
          <FormField label="Employee" required>
            <SelectInput required value={form.employee_id} onChange={(e) => setForm({ ...form, employee_id: e.target.value })}>
              <option value="">Select worker...</option>
              {(emps?.items ?? []).map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.full_name} ({emp.skill_category} · {emp.status})
                </option>
              ))}
            </SelectInput>
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Project">
              <SelectInput
                value={form.project_id}
                onChange={(e) => {
                  const p = projects.find((pr) => pr.id === e.target.value);
                  setForm({
                    ...form,
                    project_id: e.target.value,
                    client_id: p ? p.client_id : form.client_id,
                    worksite_id: p?.worksite_id || form.worksite_id,
                  });
                }}
              >
                <option value="">Optional project...</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.client_name})
                  </option>
                ))}
              </SelectInput>
            </FormField>
            <FormField label="Manpower Requirement">
              <SelectInput value={form.requirement_id} onChange={(e) => setForm({ ...form, requirement_id: e.target.value })}>
                <option value="">Optional requirement...</option>
                {requirements.map((rq) => (
                  <option key={rq.id} value={rq.id}>
                    {rq.role_title} ({rq.vacancies} open)
                  </option>
                ))}
              </SelectInput>
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Client Company" required>
              <SelectInput required value={form.client_id} onChange={(e) => setForm({ ...form, client_id: e.target.value, worksite_id: "" })}>
                <option value="">Select client...</option>
                {(clients?.items ?? []).map((cl) => (
                  <option key={cl.id} value={cl.id}>
                    {cl.trade_name}
                  </option>
                ))}
              </SelectInput>
            </FormField>
            <FormField label="Worksite" required>
              <SelectInput required value={form.worksite_id} onChange={(e) => setForm({ ...form, worksite_id: e.target.value })}>
                <option value="">Select worksite...</option>
                {(sites?.items ?? []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </SelectInput>
            </FormField>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <FormField label="Deployed Role" required>
              <TextInput required value={form.role_title} onChange={(e) => setForm({ ...form, role_title: e.target.value })} />
            </FormField>
            <FormField label="Start Date" required>
              <TextInput type="date" required value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
            </FormField>
            <FormField label="Planned Release Date">
              <TextInput
                type="date"
                value={form.planned_release_date}
                onChange={(e) => setForm({ ...form, planned_release_date: e.target.value })}
              />
            </FormField>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setAssignOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={assignMut.isPending}>
              Confirm Allocation
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(releaseRow)} onOpenChange={(o) => !o && setReleaseRow(null)} title={`Release ${releaseRow?.employee_name || "Worker"}`}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            releaseMut.mutate();
          }}
          className="space-y-3"
        >
          <FormField label="Release Effective Date" required>
            <TextInput
              type="date"
              required
              value={releaseForm.release_date}
              onChange={(e) => setReleaseForm({ ...releaseForm, release_date: e.target.value })}
            />
          </FormField>
          <FormField label="Release Reason" required>
            <TextInput
              required
              value={releaseForm.reason}
              onChange={(e) => setReleaseForm({ ...releaseForm, reason: e.target.value })}
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setReleaseRow(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={releaseMut.isPending}>
              Release to Pool
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(transferRow)} onOpenChange={(o) => !o && setTransferRow(null)} title={`Transfer ${transferRow?.employee_name || "Worker"}`} maxWidth="max-w-lg">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            transferMut.mutate();
          }}
          className="space-y-3"
        >
          <FormField label="Destination Project">
            <SelectInput
              value={transferForm.new_project_id}
              onChange={(e) => {
                const p = projects.find((pr) => pr.id === e.target.value);
                setTransferForm({
                  ...transferForm,
                  new_project_id: e.target.value,
                  new_client_id: p ? p.client_id : transferForm.new_client_id,
                  new_worksite_id: p?.worksite_id || transferForm.new_worksite_id,
                });
              }}
            >
              <option value="">Select destination project...</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.client_name})
                </option>
              ))}
            </SelectInput>
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Destination Client" required>
              <SelectInput
                required
                value={transferForm.new_client_id}
                onChange={(e) => setTransferForm({ ...transferForm, new_client_id: e.target.value, new_worksite_id: "" })}
              >
                <option value="">Select client...</option>
                {(clients?.items ?? []).map((cl) => (
                  <option key={cl.id} value={cl.id}>
                    {cl.trade_name}
                  </option>
                ))}
              </SelectInput>
            </FormField>
            <FormField label="Destination Worksite" required>
              <SelectInput
                required
                value={transferForm.new_worksite_id}
                onChange={(e) => setTransferForm({ ...transferForm, new_worksite_id: e.target.value })}
              >
                <option value="">Select worksite...</option>
                {(sites?.items ?? []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </SelectInput>
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="New Role">
              <TextInput
                value={transferForm.new_role_title}
                onChange={(e) => setTransferForm({ ...transferForm, new_role_title: e.target.value })}
              />
            </FormField>
            <FormField label="Effective Date" required>
              <TextInput
                type="date"
                required
                value={transferForm.effective_date}
                onChange={(e) => setTransferForm({ ...transferForm, effective_date: e.target.value })}
              />
            </FormField>
          </div>
          <FormField label="Transfer Reason">
            <TextInput value={transferForm.reason} onChange={(e) => setTransferForm({ ...transferForm, reason: e.target.value })} />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setTransferRow(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={transferMut.isPending}>
              Confirm Transfer
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
