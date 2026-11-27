import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MapPin, Plus, QrCode } from "lucide-react";
import { apiRequest } from "@/services/api";
import { useUIStore } from "@/store/uiStore";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/Badge";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { FormField, Modal, SelectInput, TextInput } from "@/components/ui/FormModal";
import { PageHeader } from "@/components/ui/PageHeader";
import { WorksiteMap } from "@/components/business/WorksiteMap";
import type { ClientItem, PaginatedResponse, WorksiteItem } from "@/types/erp";

export function WorksitesPage() {
  const qc = useQueryClient();
  const pushToast = useUIStore((s) => s.pushToast);
  const [addOpen, setAddOpen] = useState(false);

  const [form, setForm] = useState({
    client_id: "",
    site_code: "",
    name: "",
    address: "",
    city: "",
    state: "Maharashtra",
    latitude: 18.7606,
    longitude: 73.8636,
    geofence_radius_meters: 200,
    required_headcount: 10,
  });

  const { data, isLoading } = useQuery({
    queryKey: ["worksites"],
    queryFn: () => apiRequest<PaginatedResponse<WorksiteItem>>("/worksites?page_size=100"),
  });

  const { data: clientsData } = useQuery({
    queryKey: ["clients-for-sites"],
    queryFn: () => apiRequest<PaginatedResponse<ClientItem>>("/clients?page_size=100"),
  });

  const createMut = useMutation({
    mutationFn: () => apiRequest("/worksites", { method: "POST", body: JSON.stringify(form) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["worksites"] });
      setAddOpen(false);
      pushToast({ title: "Worksite and primary geofence created", variant: "success" });
    },
    onError: (err: Error) => pushToast({ title: err.message, variant: "error" }),
  });

  const sites = data?.items ?? [];

  const columns: ColumnDef<WorksiteItem>[] = [
    { key: "code", header: "Site Code", sortable: true, sortValue: (r) => r.site_code, render: (r) => <span className="font-mono text-xs font-semibold">{r.site_code}</span> },
    {
      key: "name",
      header: "Worksite",
      sortable: true,
      sortValue: (r) => r.name,
      render: (r) => (
        <div>
          <p className="font-semibold text-[#172B4D]">{r.name}</p>
          <p className="text-[11.5px] text-[#64748B]">{r.address}</p>
        </div>
      ),
    },
    { key: "coords", header: "GPS Coordinates", render: (r) => <span className="font-mono text-xs">{r.latitude.toFixed(4)}, {r.longitude.toFixed(4)}</span> },
    { key: "radius", header: "Geofence", render: (r) => `${r.geofence_radius_meters} m` },
    { key: "cap", header: "Required", render: (r) => `${r.required_headcount} workers` },
    {
      key: "qr",
      header: "Site QR Token",
      render: (r) => (
        <span className="inline-flex items-center gap-1 font-mono text-xs bg-[#F8FAFC] px-2 py-0.5 rounded border border-[#E2E8F0]">
          <QrCode className="h-3 w-3 text-[#2563EB]" />
          {r.qr_secret_token}
        </span>
      ),
    },
    { key: "status", header: "Status", render: (r) => <StatusBadge status={r.is_active ? "active" : "inactive"} /> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={["Business", "Worksites & Geofences"]}
        title="Worksites & GPS Geofence Map"
        description="Configure client job sites, authorized perimeter radii, headcount targets, and QR attendance tokens"
        actions={
          <Button icon={<Plus className="h-4 w-4" />} onClick={() => setAddOpen(true)}>
            Create Worksite
          </Button>
        }
      />

      <Card className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-[#2563EB]" />
            <h3 className="text-[14px] font-semibold text-[#172B4D]">
              Active Worksite Geofence Visualization (OpenStreetMap + Leaflet)
            </h3>
          </div>
          <span className="text-[12px] text-[#64748B]">{sites.length} active perimeters</span>
        </div>
        <WorksiteMap
          sites={sites.map((s) => ({
            id: s.id,
            name: s.name,
            latitude: s.latitude,
            longitude: s.longitude,
            radiusMeters: s.geofence_radius_meters,
            subtitle: `Required: ${s.required_headcount} workers`,
          }))}
        />
      </Card>

      <DataTable
        data={sites}
        columns={columns}
        rowKey={(r) => r.id}
        loading={isLoading}
        searchableText={(r) => `${r.site_code} ${r.name} ${r.city || ""}`}
        searchPlaceholder="Search worksites..."
      />

      <Modal open={addOpen} onOpenChange={setAddOpen} title="Create Worksite & Geofence">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMut.mutate();
          }}
          className="space-y-3"
        >
          <FormField label="Client Company" required>
            <SelectInput required value={form.client_id} onChange={(e) => setForm({ ...form, client_id: e.target.value })}>
              <option value="">Select client...</option>
              {(clientsData?.items ?? []).map((c) => (
                <option key={c.id} value={c.id}>{c.trade_name}</option>
              ))}
            </SelectInput>
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Site Code" required>
              <TextInput required value={form.site_code} onChange={(e) => setForm({ ...form, site_code: e.target.value })} placeholder="WS-PUNE-03" />
            </FormField>
            <FormField label="Site Name" required>
              <TextInput required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </FormField>
          </div>
          <FormField label="Address" required>
            <TextInput required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Latitude" required>
              <TextInput type="number" step="0.0001" required value={form.latitude} onChange={(e) => setForm({ ...form, latitude: Number(e.target.value) })} />
            </FormField>
            <FormField label="Longitude" required>
              <TextInput type="number" step="0.0001" required value={form.longitude} onChange={(e) => setForm({ ...form, longitude: Number(e.target.value) })} />
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Geofence Radius (m)">
              <TextInput type="number" value={form.geofence_radius_meters} onChange={(e) => setForm({ ...form, geofence_radius_meters: Number(e.target.value) })} />
            </FormField>
            <FormField label="Required Headcount">
              <TextInput type="number" value={form.required_headcount} onChange={(e) => setForm({ ...form, required_headcount: Number(e.target.value) })} />
            </FormField>
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button type="submit" loading={createMut.isPending}>Create Site</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
