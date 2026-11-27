import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, KeyRound, Plus, Shield, Trash2, UserCog, UserPlus } from "lucide-react";
import { apiRequest } from "@/services/api";
import { useAuthStore } from "@/store/authStore";
import { useUIStore } from "@/store/uiStore";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/Badge";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { FormField, Modal, SelectInput, TextInput } from "@/components/ui/FormModal";
import { PageHeader } from "@/components/ui/PageHeader";
import type { ClientItem, PaginatedResponse } from "@/types/erp";

interface RoleItem {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  permissions_json: string[];
  is_system: boolean;
}

interface UserItem {
  id: string;
  email: string;
  full_name: string;
  mobile?: string | null;
  is_active: boolean;
  mfa_enabled: boolean;
  client_id?: string | null;
  employee_id?: string | null;
  roles: string[];
  last_login_at?: string | null;
}

const PERMISSION_GROUP_LABELS: Record<string, string> = {
  dashboard: "Dashboard & Analytics",
  analytics: "Dashboard & Analytics",
  reports: "Reports & Exports",
  clients: "Clients & Contracts",
  contracts: "Clients & Contracts",
  worksites: "Worksites & Geofences",
  employees: "Employees & Recruitment",
  recruitment: "Employees & Recruitment",
  deployment: "Deployment & Shifts",
  shifts: "Deployment & Shifts",
  attendance: "Attendance, Leave & Replacements",
  leave: "Attendance, Leave & Replacements",
  replacements: "Attendance, Leave & Replacements",
  tasks: "Tasks & Safety",
  payroll: "Payroll & Statutory Compliance",
  payslips: "Payroll & Statutory Compliance",
  compliance: "Payroll & Statutory Compliance",
  invoices: "Finance, Billing & Loans",
  payments: "Finance, Billing & Loans",
  finance: "Finance, Billing & Loans",
  loans: "Finance, Billing & Loans",
  documents: "Documents & Notifications",
  notifications: "Documents & Notifications",
  users: "Administration & RBAC",
  roles: "Administration & RBAC",
  audit: "Administration & RBAC",
  settings: "Administration & RBAC",
};

export function UsersAdminPage() {
  const qc = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const pushToast = useUIStore((s) => s.pushToast);

  const [createOpen, setCreateOpen] = useState(false);
  const [editUser, setEditUser] = useState<UserItem | null>(null);
  const [editRoles, setEditRoles] = useState<string[]>([]);
  const [editReason, setEditReason] = useState("");

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    mobile: "",
    password: "",
    role_codes: ["hr_executive"],
    client_id: "",
  });

  const { data: usersData, isLoading } = useQuery({
    queryKey: ["admin-users"],
    queryFn: () => apiRequest<PaginatedResponse<UserItem>>("/admin/users?page_size=100"),
  });

  const { data: roles = [] } = useQuery({
    queryKey: ["admin-roles"],
    queryFn: () => apiRequest<RoleItem[]>("/admin/roles"),
  });

  const { data: clientsData } = useQuery({
    queryKey: ["clients-for-users"],
    queryFn: () => apiRequest<PaginatedResponse<ClientItem>>("/clients?page_size=100"),
    enabled: hasPermission("clients:view"),
  });

  const createUserMut = useMutation({
    mutationFn: () =>
      apiRequest("/admin/users", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          client_id: form.client_id || null,
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-users"] });
      setCreateOpen(false);
      setForm({ full_name: "", email: "", mobile: "", password: "", role_codes: ["hr_executive"], client_id: "" });
      pushToast({ title: "User account created and roles assigned", variant: "success" });
    },
    onError: (err: Error) => pushToast({ title: err.message, variant: "error" }),
  });

  const updateRolesMut = useMutation({
    mutationFn: () =>
      apiRequest(`/admin/users/${editUser?.id}/roles`, {
        method: "PUT",
        body: JSON.stringify({ role_codes: editRoles, reason: editReason || undefined }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-users"] });
      setEditUser(null);
      setEditReason("");
      pushToast({ title: "User roles updated & audited", variant: "success" });
    },
    onError: (err: Error) => pushToast({ title: err.message, variant: "error" }),
  });

  const toggleActiveMut = useMutation({
    mutationFn: (id: string) => apiRequest<{ message: string }>(`/admin/users/${id}/toggle-active`, { method: "PATCH" }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["admin-users"] });
      pushToast({ title: res.message, variant: "success" });
    },
    onError: (err: Error) => pushToast({ title: err.message, variant: "error" }),
  });

  const toggleRoleSelection = (list: string[], code: string, setter: (next: string[]) => void) => {
    if (list.includes(code)) {
      if (list.length > 1) setter(list.filter((c) => c !== code));
    } else {
      setter([...list, code]);
    }
  };

  const columns: ColumnDef<UserItem>[] = [
    {
      key: "user",
      header: "User",
      sortable: true,
      sortValue: (r) => r.full_name,
      render: (r) => (
        <div>
          <p className="font-semibold text-[#172B4D]">{r.full_name}</p>
          <p className="text-[11.5px] text-[#64748B]">{r.email}</p>
        </div>
      ),
    },
    {
      key: "roles",
      header: "Assigned Roles",
      render: (r) => (
        <div className="flex flex-wrap gap-1">
          {r.roles.map((rc) => (
            <StatusBadge key={rc} status={rc} />
          ))}
        </div>
      ),
    },
    {
      key: "portal",
      header: "Scope",
      render: (r) => (
        <span className="text-xs text-[#64748B]">
          {r.client_id ? "Client Scoped" : r.employee_id ? "Employee Portal" : "Agency Organization"}
        </span>
      ),
    },
    {
      key: "mfa",
      header: "MFA",
      render: (r) => <StatusBadge status={r.mfa_enabled ? "verified" : "neutral"} label={r.mfa_enabled ? "TOTP On" : "Off"} />,
    },
    {
      key: "status",
      header: "Status",
      render: (r) => <StatusBadge status={r.is_active ? "active" : "inactive"} />,
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (r) =>
        hasPermission("users:manage") ? (
          <div className="flex justify-end gap-1.5">
            <Button
              size="sm"
              variant="outline"
              icon={<UserCog className="h-3.5 w-3.5" />}
              onClick={() => {
                setEditUser(r);
                setEditRoles(r.roles);
              }}
            >
              Edit Roles
            </Button>
            <Button size="sm" variant="ghost" onClick={() => toggleActiveMut.mutate(r.id)}>
              {r.is_active ? "Deactivate" : "Activate"}
            </Button>
          </div>
        ) : (
          <span className="text-xs text-[#94A3B8]">View Only</span>
        ),
    },
  ];

  return (
    <div>
      <PageHeader
        breadcrumbs={["Administration", "Users"]}
        title="User Accounts & Role Assignment"
        description="Provision Agency, Client, and Employee accounts with least-privilege RBAC roles and full audit tracking"
        actions={
          hasPermission("users:manage") && (
            <Button icon={<UserPlus className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>
              Create User
            </Button>
          )
        }
      />

      <DataTable
        data={usersData?.items ?? []}
        columns={columns}
        rowKey={(r) => r.id}
        loading={isLoading}
        searchableText={(r) => `${r.full_name} ${r.email} ${r.roles.join(" ")}`}
        searchPlaceholder="Search users or roles..."
      />

      {/* Create User Modal */}
      <Modal open={createOpen} onOpenChange={setCreateOpen} title="Provision User Account" maxWidth="max-w-xl">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createUserMut.mutate();
          }}
          className="space-y-3.5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Full Name" required>
              <TextInput required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} />
            </FormField>
            <FormField label="Work Email" required>
              <TextInput type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </FormField>
            <FormField label="Mobile">
              <TextInput value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} />
            </FormField>
            <FormField label="Initial Password" required>
              <TextInput type="password" minLength={8} required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            </FormField>
          </div>

          <FormField label="Client Account Binding (Optional — only for Client Portal users)">
            <SelectInput value={form.client_id} onChange={(e) => setForm({ ...form, client_id: e.target.value })}>
              <option value="">Agency Internal User (All Authorized Clients)</option>
              {(clientsData?.items ?? []).map((c) => (
                <option key={c.id} value={c.id}>{c.trade_name}</option>
              ))}
            </SelectInput>
          </FormField>

          <FormField label="Assign RBAC Roles" required>
            <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto p-2.5 border border-[#E2E8F0] rounded-[8px] bg-[#F8FAFC]">
              {roles.map((r) => (
                <label key={r.id} className="flex items-center gap-2 text-[12.5px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.role_codes.includes(r.code)}
                    onChange={() =>
                      toggleRoleSelection(form.role_codes, r.code, (next) => setForm({ ...form, role_codes: next }))
                    }
                  />
                  <span className="truncate">{r.name}</span>
                </label>
              ))}
            </div>
          </FormField>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#E2E8F0]">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" loading={createUserMut.isPending}>Create Account</Button>
          </div>
        </form>
      </Modal>

      {/* Edit User Roles Modal */}
      <Modal open={!!editUser} onOpenChange={(v) => !v && setEditUser(null)} title={`Edit Roles — ${editUser?.full_name}`}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateRolesMut.mutate();
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-2 max-h-56 overflow-y-auto p-3 border border-[#E2E8F0] rounded-[8px] bg-[#F8FAFC]">
            {roles.map((r) => (
              <label key={r.id} className="flex items-center gap-2 text-[12.5px] cursor-pointer">
                <input
                  type="checkbox"
                  checked={editRoles.includes(r.code)}
                  onChange={() => toggleRoleSelection(editRoles, r.code, setEditRoles)}
                />
                <span className="truncate">{r.name}</span>
              </label>
            ))}
          </div>
          <FormField label="Audit Reason (Recommended)">
            <TextInput
              value={editReason}
              onChange={(e) => setEditReason(e.target.value)}
              placeholder="e.g. Promoted to Site Operations Lead"
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setEditUser(null)}>Cancel</Button>
            <Button type="submit" loading={updateRolesMut.isPending}>Save Role Assignment</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function RolesMatrixPage() {
  const qc = useQueryClient();
  const hasPermission = useAuthStore((s) => s.hasPermission);
  const pushToast = useUIStore((s) => s.pushToast);

  const [selectedRoleId, setSelectedRoleId] = useState<string>("");
  const [draftPerms, setDraftPerms] = useState<string[]>([]);
  const [createOpen, setCreateOpen] = useState(false);
  const [roleForm, setRoleForm] = useState({ code: "", name: "", description: "" });

  const { data: roles = [] } = useQuery({
    queryKey: ["admin-roles"],
    queryFn: () => apiRequest<RoleItem[]>("/admin/roles"),
  });

  const { data: allPermissions = [] } = useQuery({
    queryKey: ["admin-all-permissions"],
    queryFn: () => apiRequest<string[]>("/admin/permissions"),
  });

  const activeRole = roles.find((r) => r.id === selectedRoleId) || roles[0];

  useEffect(() => {
    if (activeRole) {
      setSelectedRoleId(activeRole.id);
      setDraftPerms(activeRole.permissions_json);
    }
  }, [activeRole]);

  const groupedPermissions = useMemo(() => {
    const groups: Record<string, string[]> = {};
    allPermissions.forEach((perm) => {
      const prefix = perm.split(":")[0];
      const label = PERMISSION_GROUP_LABELS[prefix] || "Other";
      groups[label] = groups[label] || [];
      groups[label].push(perm);
    });
    return groups;
  }, [allPermissions]);

  const savePermsMut = useMutation({
    mutationFn: () =>
      apiRequest(`/admin/roles/${activeRole?.id}`, {
        method: "PATCH",
        body: JSON.stringify({ permissions_json: draftPerms }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-roles"] });
      pushToast({ title: `Saved permissions for ${activeRole?.name}`, variant: "success" });
    },
    onError: (err: Error) => pushToast({ title: err.message, variant: "error" }),
  });

  const createRoleMut = useMutation({
    mutationFn: () =>
      apiRequest<RoleItem>("/admin/roles", {
        method: "POST",
        body: JSON.stringify({ ...roleForm, permissions_json: ["dashboard:view"] }),
      }),
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: ["admin-roles"] });
      setSelectedRoleId(created.id);
      setCreateOpen(false);
      setRoleForm({ code: "", name: "", description: "" });
      pushToast({ title: `Custom role '${created.name}' created`, variant: "success" });
    },
    onError: (err: Error) => pushToast({ title: err.message, variant: "error" }),
  });

  const deleteRoleMut = useMutation({
    mutationFn: (id: string) => apiRequest<{ message: string }>(`/admin/roles/${id}`, { method: "DELETE" }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["admin-roles"] });
      setSelectedRoleId("");
      pushToast({ title: res.message, variant: "success" });
    },
    onError: (err: Error) => pushToast({ title: err.message, variant: "error" }),
  });

  const canManageRoles = hasPermission("roles:manage");

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={["Administration", "Roles & Permissions"]}
        title="Role-Based Access Control (RBAC) Matrix"
        description="Configure module-level permissions across all 16 Agency & Client roles or create custom organization roles"
        actions={
          canManageRoles && (
            <Button icon={<Plus className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>
              Create Custom Role
            </Button>
          )
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Roles List */}
        <Card className="p-4 lg:col-span-4 space-y-2 max-h-[700px] overflow-y-auto">
          <p className="text-[11.5px] font-semibold uppercase text-[#64748B] px-2 pb-1">
            Defined Roles ({roles.length})
          </p>
          {roles.map((r) => {
            const isSelected = activeRole?.id === r.id;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  setSelectedRoleId(r.id);
                  setDraftPerms(r.permissions_json);
                }}
                className={`w-full text-left p-3 rounded-[10px] border transition-colors ${
                  isSelected
                    ? "bg-[#EFF6FF] border-[#2563EB]"
                    : "bg-white border-[#E2E8F0] hover:bg-[#F8FAFC]"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13.5px] font-semibold text-[#172B4D]">{r.name}</span>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-white border border-[#E2E8F0] text-[#64748B]">
                    {r.permissions_json.length} perms
                  </span>
                </div>
                <div className="flex items-center justify-between mt-1">
                  <span className="font-mono text-[11px] text-[#64748B]">{r.code}</span>
                  <span className="text-[10.5px] text-[#94A3B8]">{r.is_system ? "System" : "Custom"}</span>
                </div>
              </button>
            );
          })}
        </Card>

        {/* Permission Matrix */}
        <Card className="p-5 lg:col-span-8">
          {activeRole ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E2E8F0]">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-[10px] bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
                    <Shield className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-[16px] font-semibold text-[#172B4D]">{activeRole.name}</h3>
                    <p className="text-[12px] text-[#64748B] font-mono">
                      {activeRole.code} · {draftPerms.length} / {allPermissions.length} permissions enabled
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {canManageRoles && !activeRole.is_system && (
                    <Button
                      size="sm"
                      variant="outline"
                      icon={<Trash2 className="h-3.5 w-3.5 text-[#DC2626]" />}
                      onClick={() => deleteRoleMut.mutate(activeRole.id)}
                    >
                      Delete Role
                    </Button>
                  )}
                  {canManageRoles && (
                    <Button
                      size="sm"
                      icon={<Check className="h-3.5 w-3.5" />}
                      loading={savePermsMut.isPending}
                      onClick={() => savePermsMut.mutate()}
                    >
                      Save Permissions
                    </Button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {Object.entries(groupedPermissions).map(([groupTitle, perms]) => (
                  <div key={groupTitle} className="p-3.5 rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC]">
                    <div className="flex items-center justify-between mb-2.5">
                      <p className="text-[12.5px] font-semibold text-[#172B4D] flex items-center gap-1.5">
                        <KeyRound className="h-3.5 w-3.5 text-[#2563EB]" />
                        {groupTitle}
                      </p>
                      {canManageRoles && (
                        <button
                          type="button"
                          onClick={() => {
                            const allSelected = perms.every((p) => draftPerms.includes(p));
                            if (allSelected) {
                              setDraftPerms(draftPerms.filter((p) => !perms.includes(p)));
                            } else {
                              setDraftPerms(Array.from(new Set([...draftPerms, ...perms])));
                            }
                          }}
                          className="text-[11px] font-medium text-[#2563EB] hover:underline"
                        >
                          Toggle All
                        </button>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      {perms.map((perm) => (
                        <label
                          key={perm}
                          className="flex items-center gap-2 text-[12px] text-[#172B4D] cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            disabled={!canManageRoles}
                            checked={draftPerms.includes(perm)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setDraftPerms([...draftPerms, perm]);
                              } else {
                                setDraftPerms(draftPerms.filter((p) => p !== perm));
                              }
                            }}
                          />
                          <span className="font-mono text-[11.5px]">{perm}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-[13px] text-[#64748B]">Select a role to inspect permissions.</p>
          )}
        </Card>
      </div>

      <Modal open={createOpen} onOpenChange={setCreateOpen} title="Create Custom RBAC Role">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createRoleMut.mutate();
          }}
          className="space-y-3"
        >
          <FormField label="Role Code (lowercase & underscores)" required>
            <TextInput
              required
              pattern="^[a-z0-9_]+$"
              placeholder="regional_coordinator"
              value={roleForm.code}
              onChange={(e) => setRoleForm({ ...roleForm, code: e.target.value })}
            />
          </FormField>
          <FormField label="Display Name" required>
            <TextInput
              required
              placeholder="Regional Coordinator"
              value={roleForm.name}
              onChange={(e) => setRoleForm({ ...roleForm, name: e.target.value })}
            />
          </FormField>
          <FormField label="Description">
            <TextInput
              value={roleForm.description}
              onChange={(e) => setRoleForm({ ...roleForm, description: e.target.value })}
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" loading={createRoleMut.isPending}>Create Role</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
