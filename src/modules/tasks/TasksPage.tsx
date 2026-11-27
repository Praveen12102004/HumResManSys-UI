import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Plus } from "lucide-react";
import { apiRequest } from "@/services/api";
import { useUIStore } from "@/store/uiStore";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/Badge";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { FormField, Modal, SelectInput, TextInput } from "@/components/ui/FormModal";
import { PageHeader } from "@/components/ui/PageHeader";
import type { PaginatedResponse, WorksiteItem } from "@/types/erp";

interface TaskRow {
  id: string;
  worksite_id: string;
  title: string;
  instructions?: string;
  priority: string;
  status: string;
}

interface IncidentRow {
  id: string;
  category: string;
  severity: string;
  description: string;
  status: string;
}

export function TasksPage() {
  const qc = useQueryClient();
  const pushToast = useUIStore((s) => s.pushToast);
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({ worksite_id: "", title: "", instructions: "", priority: "medium" });

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ["tasks"],
    queryFn: () => apiRequest<TaskRow[]>("/tasks"),
  });
  const { data: incidents = [] } = useQuery({
    queryKey: ["incidents"],
    queryFn: () => apiRequest<IncidentRow[]>("/tasks/incidents"),
  });
  const { data: sites } = useQuery({
    queryKey: ["sites-tasks"],
    queryFn: () => apiRequest<PaginatedResponse<WorksiteItem>>("/worksites?page_size=100"),
  });

  const createMut = useMutation({
    mutationFn: () => apiRequest("/tasks", { method: "POST", body: JSON.stringify(form) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      setAddOpen(false);
      pushToast({ title: "Worksite task created", variant: "success" });
    },
  });

  const statusMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiRequest(`/tasks/${id}/status?status=${status}`, { method: "PATCH" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      pushToast({ title: "Task status updated", variant: "success" });
    },
  });

  const columns: ColumnDef<TaskRow>[] = [
    { key: "title", header: "Task / SOP", render: (r) => <div><p className="font-semibold">{r.title}</p><p className="text-xs text-[#64748B]">{r.instructions || ""}</p></div> },
    { key: "priority", header: "Priority", render: (r) => <StatusBadge status={r.priority} /> },
    { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
    {
      key: "actions",
      header: "Update",
      align: "right",
      render: (r) =>
        r.status !== "completed" ? (
          <Button size="sm" variant="secondary" onClick={() => statusMut.mutate({ id: r.id, status: "completed" })}>
            Mark Completed
          </Button>
        ) : (
          <span className="text-xs text-[#16A34A] font-medium">Verified Done</span>
        ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={["Operations", "Tasks & Safety"]}
        title="Worksite Tasks & Safety Observations"
        description="Assign daily operational instructions, track completion, and monitor site safety incidents"
        actions={<Button icon={<Plus className="h-4 w-4" />} onClick={() => setAddOpen(true)}>Create Task</Button>}
      />

      <DataTable data={tasks} columns={columns} rowKey={(r) => r.id} loading={isLoading} searchableText={(r) => r.title} />

      <Card className="p-5">
        <div className="flex items-center gap-2 mb-3">
          <AlertTriangle className="h-4 w-4 text-[#D97706]" />
          <h3 className="text-[15px] font-semibold text-[#172B4D]">Site Safety & Incident Log</h3>
        </div>
        <div className="space-y-2.5">
          {incidents.map((inc) => (
            <div key={inc.id} className="p-3 rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between gap-3">
              <div>
                <p className="text-[13px] font-semibold capitalize text-[#172B4D]">{inc.category} Observation</p>
                <p className="text-[12.5px] text-[#64748B]">{inc.description}</p>
              </div>
              <StatusBadge status={inc.severity} />
            </div>
          ))}
        </div>
      </Card>

      <Modal open={addOpen} onOpenChange={setAddOpen} title="Create Worksite Task">
        <form onSubmit={(e) => { e.preventDefault(); createMut.mutate(); }} className="space-y-3">
          <FormField label="Worksite" required>
            <SelectInput required value={form.worksite_id} onChange={(e) => setForm({ ...form, worksite_id: e.target.value })}>
              <option value="">Select worksite...</option>
              {(sites?.items ?? []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </SelectInput>
          </FormField>
          <FormField label="Task Title" required><TextInput required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></FormField>
          <FormField label="Instructions"><TextInput value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} /></FormField>
          <FormField label="Priority">
            <SelectInput value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </SelectInput>
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button type="submit" loading={createMut.isPending}>Create Task</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
