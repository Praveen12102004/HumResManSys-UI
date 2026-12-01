import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import { AlertTriangle, CalendarPlus, Plus } from "lucide-react";
import { apiRequest } from "@/services/api";
import { useUIStore } from "@/store/uiStore";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/Badge";
import { FormField, Modal, SelectInput, TextInput } from "@/components/ui/FormModal";
import { PageHeader } from "@/components/ui/PageHeader";
import type { HolidayItem, ProjectItem } from "@/types/erp";

interface ShiftRow {
  id: string;
  project_id?: string | null;
  name: string;
  shift_type: string;
  start_time: string;
  end_time: string;
  crosses_midnight: boolean;
  grace_period_minutes: number;
  weekly_off_days?: string[];
}

interface ShiftAssignRow {
  id: string;
  employee_id: string;
  shift_id: string;
  assignment_date: string;
  status: string;
}

interface UnscheduledWorker {
  employee_id: string;
  employee_code: string;
  full_name: string;
  project_id?: string | null;
}

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function ShiftsPage() {
  const qc = useQueryClient();
  const pushToast = useUIStore((s) => s.pushToast);
  const [addOpen, setAddOpen] = useState(false);
  const [holidayOpen, setHolidayOpen] = useState(false);

  const [form, setForm] = useState({
    name: "",
    project_id: "",
    shift_type: "day",
    start_time: "09:00:00",
    end_time: "18:00:00",
    crosses_midnight: false,
    grace_period_minutes: 15,
    weekly_off_days: ["Sunday"] as string[],
  });

  const [holidayForm, setHolidayForm] = useState({
    name: "",
    holiday_date: new Date().toISOString().slice(0, 10),
    project_id: "",
    is_optional: false,
  });

  const { data: shifts = [] } = useQuery({
    queryKey: ["shifts"],
    queryFn: () => apiRequest<ShiftRow[]>("/deployment/shifts"),
  });

  const { data: assignments = [] } = useQuery({
    queryKey: ["shift-assignments"],
    queryFn: () => apiRequest<ShiftAssignRow[]>("/deployment/shift-assignments"),
  });

  const { data: holidays = [] } = useQuery({
    queryKey: ["holidays"],
    queryFn: () => apiRequest<HolidayItem[]>("/deployment/holidays"),
  });

  const { data: unscheduled = [] } = useQuery({
    queryKey: ["unscheduled-employees"],
    queryFn: () => apiRequest<UnscheduledWorker[]>("/deployment/unscheduled-employees"),
  });

  const { data: projects = [] } = useQuery({
    queryKey: ["projects-shifts"],
    queryFn: () => apiRequest<ProjectItem[]>("/projects"),
  });

  const createShiftMut = useMutation({
    mutationFn: () =>
      apiRequest("/deployment/shifts", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          project_id: form.project_id || null,
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["shifts"] });
      setAddOpen(false);
      pushToast({ title: "Shift & weekly-off template created", variant: "success" });
    },
    onError: (err: Error) => pushToast({ title: err.message, variant: "error" }),
  });

  const createHolidayMut = useMutation({
    mutationFn: () =>
      apiRequest("/deployment/holidays", {
        method: "POST",
        body: JSON.stringify({
          ...holidayForm,
          project_id: holidayForm.project_id || null,
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["holidays"] });
      setHolidayOpen(false);
      setHolidayForm({ name: "", holiday_date: new Date().toISOString().slice(0, 10), project_id: "", is_optional: false });
      pushToast({ title: "Holiday added to calendar", variant: "success" });
    },
    onError: (err: Error) => pushToast({ title: err.message, variant: "error" }),
  });

  const toggleDay = (day: string) => {
    setForm((prev) => ({
      ...prev,
      weekly_off_days: prev.weekly_off_days.includes(day)
        ? prev.weekly_off_days.filter((d) => d !== day)
        : [...prev.weekly_off_days, day],
    }));
  };

  const calendarEvents = [
    ...assignments.map((a) => ({
      id: a.id,
      title: shifts.find((s) => s.id === a.shift_id)?.name || "Assigned Shift",
      date: a.assignment_date,
      color: "#2563EB",
    })),
    ...holidays.map((h) => ({
      id: `hol-${h.id}`,
      title: `Holiday: ${h.name}`,
      date: h.holiday_date,
      color: "#16A34A",
    })),
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={["Operations", "Shift & Schedule Management"]}
        title="Shifts, Weekly Offs & Holiday Calendar"
        description="Configure project shifts, weekly-off rules, site holidays, and spot unscheduled deployed personnel"
        actions={
          <div className="flex gap-2">
            <Button variant="outline" icon={<CalendarPlus className="h-4 w-4" />} onClick={() => setHolidayOpen(true)}>
              Add Holiday
            </Button>
            <Button icon={<Plus className="h-4 w-4" />} onClick={() => setAddOpen(true)}>
              Create Shift
            </Button>
          </div>
        }
      />

      {unscheduled.length > 0 && (
        <Card className="p-4 border-[#FDE68A] bg-[#FFFBEB]">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-[#D97706] shrink-0 mt-0.5" />
            <div>
              <p className="text-[13.5px] font-semibold text-[#92400E]">
                {unscheduled.length} Active Deployed Worker(s) Missing Shift Schedule
              </p>
              <p className="text-[12px] text-[#B45309] mt-0.5">
                {unscheduled
                  .slice(0, 6)
                  .map((w) => `${w.full_name} (${w.employee_code})`)
                  .join(", ")}
                {unscheduled.length > 6 ? ` + ${unscheduled.length - 6} more` : ""}
              </p>
            </div>
          </div>
        </Card>
      )}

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
            <p className="text-[11.5px] text-[#94A3B8] mt-1">
              Grace: {s.grace_period_minutes} mins · Weekly Off: {(s.weekly_off_days || ["Sunday"]).join(", ")}
            </p>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-5 lg:col-span-2">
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

        <Card className="p-5">
          <h3 className="text-[15px] font-semibold text-[#172B4D] mb-3">Site & Project Holidays</h3>
          {holidays.length === 0 ? (
            <p className="text-[12.5px] text-[#64748B]">No holidays configured yet.</p>
          ) : (
            <ul className="divide-y divide-[#E2E8F0]">
              {holidays.map((h) => (
                <li key={h.id} className="py-2.5 flex items-center justify-between text-[12.5px]">
                  <div>
                    <p className="font-medium text-[#172B4D]">{h.name}</p>
                    <p className="text-[11.5px] text-[#64748B]">{h.holiday_date}</p>
                  </div>
                  <StatusBadge status={h.is_optional ? "optional" : "mandatory"} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Modal open={addOpen} onOpenChange={setAddOpen} title="Create Shift Template">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createShiftMut.mutate();
          }}
          className="space-y-3"
        >
          <FormField label="Shift Name" required>
            <TextInput
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Rotational Shift B"
            />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Project (Optional)">
              <SelectInput value={form.project_id} onChange={(e) => setForm({ ...form, project_id: e.target.value })}>
                <option value="">Organization-wide</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </SelectInput>
            </FormField>
            <FormField label="Shift Type">
              <SelectInput value={form.shift_type} onChange={(e) => setForm({ ...form, shift_type: e.target.value })}>
                <option value="day">Day Shift</option>
                <option value="night">Night Shift</option>
                <option value="rotational">Rotational</option>
                <option value="general">General</option>
              </SelectInput>
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Start Time" required>
              <TextInput
                type="time"
                value={form.start_time.slice(0, 5)}
                onChange={(e) => setForm({ ...form, start_time: `${e.target.value}:00` })}
              />
            </FormField>
            <FormField label="End Time" required>
              <TextInput
                type="time"
                value={form.end_time.slice(0, 5)}
                onChange={(e) => setForm({ ...form, end_time: `${e.target.value}:00` })}
              />
            </FormField>
          </div>
          <FormField label="Weekly Off Days">
            <div className="flex flex-wrap gap-1.5">
              {WEEKDAYS.map((day) => {
                const active = form.weekly_off_days.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={`px-2.5 py-1 rounded-[6px] text-[11.5px] font-medium border ${
                      active
                        ? "bg-[#EFF6FF] border-[#2563EB] text-[#2563EB]"
                        : "bg-white border-[#E2E8F0] text-[#64748B]"
                    }`}
                  >
                    {day.slice(0, 3)}
                  </button>
                );
              })}
            </div>
          </FormField>
          <label className="flex items-center gap-2 text-[13px] text-[#172B4D]">
            <input
              type="checkbox"
              checked={form.crosses_midnight}
              onChange={(e) => setForm({ ...form, crosses_midnight: e.target.checked })}
            />
            Shift crosses midnight (check-out on next calendar day)
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={createShiftMut.isPending}>
              Save Shift
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={holidayOpen} onOpenChange={setHolidayOpen} title="Add Holiday">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createHolidayMut.mutate();
          }}
          className="space-y-3"
        >
          <FormField label="Holiday Name" required>
            <TextInput
              required
              placeholder="e.g. Pongal Festival"
              value={holidayForm.name}
              onChange={(e) => setHolidayForm({ ...holidayForm, name: e.target.value })}
            />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Date" required>
              <TextInput
                type="date"
                required
                value={holidayForm.holiday_date}
                onChange={(e) => setHolidayForm({ ...holidayForm, holiday_date: e.target.value })}
              />
            </FormField>
            <FormField label="Project (Optional)">
              <SelectInput
                value={holidayForm.project_id}
                onChange={(e) => setHolidayForm({ ...holidayForm, project_id: e.target.value })}
              >
                <option value="">All Projects</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </SelectInput>
            </FormField>
          </div>
          <label className="flex items-center gap-2 text-[13px] text-[#172B4D]">
            <input
              type="checkbox"
              checked={holidayForm.is_optional}
              onChange={(e) => setHolidayForm({ ...holidayForm, is_optional: e.target.checked })}
            />
            Optional / Restricted Holiday
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setHolidayOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={createHolidayMut.isPending}>
              Save Holiday
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
