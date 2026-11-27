import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import { Plus } from "lucide-react";
import { apiRequest } from "@/services/api";
import { useUIStore } from "@/store/uiStore";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/Badge";
import { FormField, Modal, SelectInput, TextInput } from "@/components/ui/FormModal";
import { PageHeader } from "@/components/ui/PageHeader";

interface ShiftRow {
  id: string;
  name: string;
  shift_type: string;
  start_time: string;
  end_time: string;
  crosses_midnight: boolean;
  grace_period_minutes: number;
}

interface ShiftAssignRow {
  id: string;
  employee_id: string;
  shift_id: string;
  assignment_date: string;
  status: string;
}

export function ShiftsPage() {
  const qc = useQueryClient();
  const pushToast = useUIStore((s) => s.pushToast);
  const [addOpen, setAddOpen] = useState(false);

  const [form, setForm] = useState({
    name: "",
    shift_type: "day",
    start_time: "09:00:00",
    end_time: "18:00:00",
    crosses_midnight: false,
    grace_period_minutes: 15,
  });

  const { data: shifts = [] } = useQuery({
    queryKey: ["shifts"],
    queryFn: () => apiRequest<ShiftRow[]>("/deployment/shifts"),
  });

  const { data: assignments = [] } = useQuery({
    queryKey: ["shift-assignments"],
    queryFn: () => apiRequest<ShiftAssignRow[]>("/deployment/shift-assignments"),
  });

  const createShiftMut = useMutation({
    mutationFn: () => apiRequest("/deployment/shifts", { method: "POST", body: JSON.stringify(form) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["shifts"] });
      setAddOpen(false);
      pushToast({ title: "Shift template created", variant: "success" });
    },
  });

  const calendarEvents = assignments.map((a) => ({
    id: a.id,
    title: shifts.find((s) => s.id === a.shift_id)?.name || "Assigned Shift",
    date: a.assignment_date,
    color: "#2563EB",
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={["Operations", "Shift Management"]}
        title="Shift Templates & Scheduling Calendar"
        description="Manage day, night, cross-midnight, and rotational shift schedules using FullCalendar Community"
        actions={<Button icon={<Plus className="h-4 w-4" />} onClick={() => setAddOpen(true)}>Create Shift</Button>}
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {shifts.map((s) => (
          <Card key={s.id} className="p-4">
            <div className="flex items-start justify-between gap-2">
              <p className="text-[14px] font-semibold text-[#172B4D]">{s.name}</p>
              <StatusBadge status={s.shift_type} />
            </div>
            <p className="text-[12.5px] text-[#64748B] mt-2">
              {s.start_time.slice(0, 5)} – {s.end_time.slice(0, 5)}{" "}
              {s.crosses_midnight && <span className="text-[#2563EB] font-medium">(Cross-Midnight)</span>}
            </p>
            <p className="text-[11.5px] text-[#94A3B8] mt-1">Grace: {s.grace_period_minutes} mins</p>
          </Card>
        ))}
      </div>

      <Card className="p-5">
        <FullCalendar
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
          initialView="dayGridMonth"
          headerToolbar={{
            left: "prev,next today",
            center: "title",
            right: "dayGridMonth,timeGridWeek",
          }}
          events={calendarEvents}
          height={520}
        />
      </Card>

      <Modal open={addOpen} onOpenChange={setAddOpen} title="Create Shift Template">
        <form onSubmit={(e) => { e.preventDefault(); createShiftMut.mutate(); }} className="space-y-3">
          <FormField label="Shift Name" required>
            <TextInput required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Rotational Shift B" />
          </FormField>
          <FormField label="Shift Type">
            <SelectInput value={form.shift_type} onChange={(e) => setForm({ ...form, shift_type: e.target.value })}>
              <option value="day">Day Shift</option>
              <option value="night">Night Shift</option>
              <option value="rotational">Rotational</option>
              <option value="general">General</option>
            </SelectInput>
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Start Time" required>
              <TextInput type="time" value={form.start_time.slice(0, 5)} onChange={(e) => setForm({ ...form, start_time: `${e.target.value}:00` })} />
            </FormField>
            <FormField label="End Time" required>
              <TextInput type="time" value={form.end_time.slice(0, 5)} onChange={(e) => setForm({ ...form, end_time: `${e.target.value}:00` })} />
            </FormField>
          </div>
          <label className="flex items-center gap-2 text-[13px] text-[#172B4D]">
            <input
              type="checkbox"
              checked={form.crosses_midnight}
              onChange={(e) => setForm({ ...form, crosses_midnight: e.target.checked })}
            />
            Shift crosses midnight (check-out on next calendar day)
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button type="submit" loading={createShiftMut.isPending}>Save Shift</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
