import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { apiRequest } from "@/services/api";
import { useUIStore } from "@/store/uiStore";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badge";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { FormField, Modal, SelectInput, TextInput } from "@/components/ui/FormModal";
import { PageHeader } from "@/components/ui/PageHeader";
import type { ClientItem, EmployeeItem, PaginatedResponse, WorksiteItem } from "@/types/erp";

interface DeploymentRow {
  id: string;
  employee_id: string;
  employee_name?: string;
  client_name?: string;
  worksite_name?: string;
  role_title: string;
  deployment_type: string;
  start_date: string;
  status: string;
}

export function DeploymentPage() {
  const qc = useQueryClient();
  const pushToast = useUIStore((s) => s.pushToast);
  const [assignOpen, setAssignOpen] = useState(false);

  const [form, setForm] = useState({
    employee_id: "",
    client_id: "",
    worksite_id: "",
    role_title: "Associate",
    deployment_type: "permanent",
    start_date: new Date().toISOString().slice(0, 10),
  });

  const { data: deployments = [], isLoading } = useQuery({
    queryKey: ["deployments"],
    queryFn: () => apiRequest<DeploymentRow[]>("/deployment"),
  });

  const { data: emps } = useQuery({
    queryKey: ["emps-deploy"],
    queryFn: () => apiRequest<PaginatedResponse<EmployeeItem>>("/employees?page_size=100"),
  });
  const { data: clients } = useQuery({
    queryKey: ["clients-deploy"],
    queryFn: () => apiRequest<PaginatedResponse<ClientItem>>("/clients?page_size=100"),
  });
  const { data: sites } = useQuery({
    queryKey: ["sites-deploy", form.client_id],
    queryFn: () =>
      apiRequest<PaginatedResponse<WorksiteItem>>(
        `/worksites?page_size=100${form.client_id ? `&client_id=${form.client_id}` : ""}`
      ),
  });

  const assignMut = useMutation({
    mutationFn: () => apiRequest("/deployment", { method: "POST", body: JSON.stringify(form) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["deployments"] });
      qc.invalidateQueries({ queryKey: ["site-capacity-status"] });
      setAssignOpen(false);
      pushToast({ title: "Worker deployed to worksite", variant: "success" });
    },
    onError: (err: Error) => pushToast({ title: err.message, variant: "error" }),
  });

  const columns: ColumnDef<DeploymentRow>[] = [
    { key: "emp", header: "Employee", render: (r) => <span className="font-semibold">{r.employee_name || r.employee_id}</span> },
    { key: "client", header: "Client", render: (r) => r.client_name || "-" },
    { key: "site", header: "Worksite", render: (r) => r.worksite_name || "-" },
    { key: "role", header: "Deployed Role", render: (r) => r.role_title },
    { key: "type", header: "Type", render: (r) => <StatusBadge status={r.deployment_type} /> },
    { key: "date", header: "Start Date", render: (r) => r.start_date },
    { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <div>
      <PageHeader
        breadcrumbs={["Operations", "Workforce Deployment"]}
        title="Workforce Deployment & Site Allocation"
        description="Assign, transfer, and balance workers across client worksites and shifts"
        actions={<Button icon={<Plus className="h-4 w-4" />} onClick={() => setAssignOpen(true)}>Deploy Worker</Button>}
      />
      <DataTable
        data={deployments}
        columns={columns}
        rowKey={(r) => r.id}
        loading={isLoading}
        searchableText={(r) => `${r.employee_name || ""} ${r.client_name || ""} ${r.worksite_name || ""} ${r.role_title}`}
      />
      <Modal open={assignOpen} onOpenChange={setAssignOpen} title="Deploy / Transfer Worker">
        <form onSubmit={(e) => { e.preventDefault(); assignMut.mutate(); }} className="space-y-3">
          <FormField label="Employee" required>
            <SelectInput required value={form.employee_id} onChange={(e) => setForm({ ...form, employee_id: e.target.value })}>
              <option value="">Select worker...</option>
              {(emps?.items ?? []).map((emp) => (
                <option key={emp.id} value={emp.id}>{emp.full_name} ({emp.skill_category} · {emp.status})</option>
              ))}
            </SelectInput>
          </FormField>
          <FormField label="Client Company" required>
            <SelectInput required value={form.client_id} onChange={(e) => setForm({ ...form, client_id: e.target.value, worksite_id: "" })}>
              <option value="">Select client...</option>
              {(clients?.items ?? []).map((cl) => <option key={cl.id} value={cl.id}>{cl.trade_name}</option>)}
            </SelectInput>
          </FormField>
          <FormField label="Worksite" required>
            <SelectInput required value={form.worksite_id} onChange={(e) => setForm({ ...form, worksite_id: e.target.value })}>
              <option value="">Select worksite...</option>
              {(sites?.items ?? []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </SelectInput>
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Role Title" required>
              <TextInput required value={form.role_title} onChange={(e) => setForm({ ...form, role_title: e.target.value })} />
            </FormField>
            <FormField label="Start Date" required>
              <TextInput type="date" required value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
            </FormField>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setAssignOpen(false)}>Cancel</Button>
            <Button type="submit" loading={assignMut.isPending}>Confirm Deployment</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
