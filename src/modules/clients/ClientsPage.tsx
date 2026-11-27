import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Building2, FileText, Plus } from "lucide-react";
import { apiRequest } from "@/services/api";
import { useUIStore } from "@/store/uiStore";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badge";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { FormField, Modal, TextInput } from "@/components/ui/FormModal";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import type { ClientItem, ContractItem, PaginatedResponse } from "@/types/erp";

export function ClientsPage() {
  const qc = useQueryClient();
  const pushToast = useUIStore((s) => s.pushToast);
  const [addOpen, setAddOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<ClientItem | null>(null);
  const [contractOpen, setContractOpen] = useState(false);

  const [form, setForm] = useState({
    code: "",
    legal_name: "",
    trade_name: "",
    industry: "",
    gstin: "",
    contact_name: "",
    contact_email: "",
    contact_phone: "",
    credit_period_days: 30,
  });

  const [contractForm, setContractForm] = useState({
    contract_number: "",
    title: "",
    start_date: new Date().toISOString().slice(0, 10),
    end_date: new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10),
    service_charge_pct: 12,
    gst_rate_pct: 18,
  });

  const { data, isLoading } = useQuery({
    queryKey: ["clients"],
    queryFn: () => apiRequest<PaginatedResponse<ClientItem>>("/clients?page_size=100"),
  });

  const { data: contracts = [] } = useQuery({
    queryKey: ["client-contracts", selectedClient?.id],
    queryFn: () => apiRequest<ContractItem[]>(`/clients/contracts/list?client_id=${selectedClient?.id}`),
    enabled: !!selectedClient,
  });

  const createClientMut = useMutation({
    mutationFn: () => apiRequest("/clients", { method: "POST", body: JSON.stringify(form) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["clients"] });
      setAddOpen(false);
      pushToast({ title: "Client account created", variant: "success" });
    },
    onError: (err: Error) => pushToast({ title: err.message, variant: "error" }),
  });

  const createContractMut = useMutation({
    mutationFn: () =>
      apiRequest("/clients/contracts", {
        method: "POST",
        body: JSON.stringify({ ...contractForm, client_id: selectedClient?.id }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["client-contracts", selectedClient?.id] });
      setContractOpen(false);
      pushToast({ title: "Contract added", variant: "success" });
    },
    onError: (err: Error) => pushToast({ title: err.message, variant: "error" }),
  });

  const columns: ColumnDef<ClientItem>[] = [
    { key: "code", header: "Code", sortable: true, sortValue: (r) => r.code, render: (r) => <span className="font-mono text-xs font-semibold">{r.code}</span> },
    {
      key: "name",
      header: "Client Company",
      sortable: true,
      sortValue: (r) => r.trade_name,
      render: (r) => (
        <div>
          <p className="font-semibold text-[#172B4D]">{r.trade_name}</p>
          <p className="text-[11.5px] text-[#64748B]">{r.legal_name}</p>
        </div>
      ),
    },
    { key: "industry", header: "Industry", render: (r) => r.industry || "-" },
    { key: "gstin", header: "GSTIN", render: (r) => r.gstin || "-" },
    { key: "contact", header: "Primary Contact", render: (r) => <span>{r.contact_name || "-"} · {r.contact_phone || ""}</span> },
    { key: "terms", header: "Credit", render: (r) => `${r.credit_period_days} days` },
    { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (r) => (
        <Button variant="outline" size="sm" onClick={() => setSelectedClient(r)}>
          Manage Contracts
        </Button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        breadcrumbs={["Business", "Clients & Contracts"]}
        title="Client Companies & Contracts"
        description="Manage corporate clients, MSAs, billing terms, and effective-dated rate cards"
        actions={
          <Button icon={<Plus className="h-4 w-4" />} onClick={() => setAddOpen(true)}>
            Add Client
          </Button>
        }
      />

      <DataTable
        data={data?.items ?? []}
        columns={columns}
        rowKey={(r) => r.id}
        loading={isLoading}
        searchableText={(r) => `${r.code} ${r.trade_name} ${r.legal_name} ${r.gstin || ""}`}
        searchPlaceholder="Search clients or GSTIN..."
      />

      {selectedClient && (
        <Card className="mt-6 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E2E8F0]">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-[10px] bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-[16px] font-semibold text-[#172B4D]">
                  {selectedClient.trade_name} — Active Contracts
                </h3>
                <p className="text-[12px] text-[#64748B]">
                  {selectedClient.legal_name} · GSTIN: {selectedClient.gstin || "N/A"}
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button size="sm" icon={<FileText className="h-3.5 w-3.5" />} onClick={() => setContractOpen(true)}>
                New Contract
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setSelectedClient(null)}>
                Close
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
            {contracts.length === 0 ? (
              <p className="text-[13px] text-[#64748B]">No contracts found for this client.</p>
            ) : (
              contracts.map((c) => (
                <div key={c.id} className="p-4 rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC]">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[13.5px] font-semibold text-[#172B4D]">{c.title}</p>
                      <p className="text-[12px] text-[#64748B] font-mono">{c.contract_number} (v{c.version})</p>
                    </div>
                    <StatusBadge status={c.status} />
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-[12px] text-[#64748B]">
                    <span>Term: {c.start_date} → {c.end_date}</span>
                    <span>Service Fee: {c.service_charge_pct}% + {c.gst_rate_pct}% GST</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      )}

      <Modal open={addOpen} onOpenChange={setAddOpen} title="Add Client Company">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createClientMut.mutate();
          }}
          className="space-y-3"
        >
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Client Code" required>
              <TextInput required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="CL-TATA" />
            </FormField>
            <FormField label="Credit Period (Days)">
              <TextInput type="number" value={form.credit_period_days} onChange={(e) => setForm({ ...form, credit_period_days: Number(e.target.value) })} />
            </FormField>
          </div>
          <FormField label="Legal Company Name" required>
            <TextInput required value={form.legal_name} onChange={(e) => setForm({ ...form, legal_name: e.target.value })} />
          </FormField>
          <FormField label="Trade Name" required>
            <TextInput required value={form.trade_name} onChange={(e) => setForm({ ...form, trade_name: e.target.value })} />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Industry">
              <TextInput value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} />
            </FormField>
            <FormField label="GSTIN">
              <TextInput value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value })} />
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Contact Name">
              <TextInput value={form.contact_name} onChange={(e) => setForm({ ...form, contact_name: e.target.value })} />
            </FormField>
            <FormField label="Contact Phone">
              <TextInput value={form.contact_phone} onChange={(e) => setForm({ ...form, contact_phone: e.target.value })} />
            </FormField>
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button type="submit" loading={createClientMut.isPending}>Save Client</Button>
          </div>
        </form>
      </Modal>

      <Modal open={contractOpen} onOpenChange={setContractOpen} title="Add Client Contract">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createContractMut.mutate();
          }}
          className="space-y-3"
        >
          <FormField label="Contract Number" required>
            <TextInput required value={contractForm.contract_number} onChange={(e) => setContractForm({ ...contractForm, contract_number: e.target.value })} />
          </FormField>
          <FormField label="Contract Title" required>
            <TextInput required value={contractForm.title} onChange={(e) => setContractForm({ ...contractForm, title: e.target.value })} />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Start Date" required>
              <TextInput type="date" required value={contractForm.start_date} onChange={(e) => setContractForm({ ...contractForm, start_date: e.target.value })} />
            </FormField>
            <FormField label="End Date" required>
              <TextInput type="date" required value={contractForm.end_date} onChange={(e) => setContractForm({ ...contractForm, end_date: e.target.value })} />
            </FormField>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Service Charge %">
              <TextInput type="number" step="0.5" value={contractForm.service_charge_pct} onChange={(e) => setContractForm({ ...contractForm, service_charge_pct: Number(e.target.value) })} />
            </FormField>
            <FormField label="GST %">
              <TextInput type="number" step="0.5" value={contractForm.gst_rate_pct} onChange={(e) => setContractForm({ ...contractForm, gst_rate_pct: Number(e.target.value) })} />
            </FormField>
          </div>
          <div className="flex justify-end gap-2 pt-3">
            <Button type="button" variant="outline" onClick={() => setContractOpen(false)}>Cancel</Button>
            <Button type="submit" loading={createContractMut.isPending}>Create Contract</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
