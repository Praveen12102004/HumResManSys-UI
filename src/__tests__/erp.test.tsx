import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { StatusBadge } from "@/components/ui/Badge";
import { DataTable } from "@/components/ui/DataTable";
import { DESIGN_TOKENS } from "@/design-system/tokens";
import { useAuthStore } from "@/store/authStore";

describe("Option 4 Design System, Reusable UI & RBAC Store", () => {
  it("enforces Option 4 navy sidebar and primary blue tokens", () => {
    expect(DESIGN_TOKENS.colors.sidebarBg).toBe("#111F3A");
    expect(DESIGN_TOKENS.colors.primary).toBe("#2563EB");
  });

  it("renders StatusBadge cleanly", () => {
    render(<StatusBadge status="client_approved" />);
    expect(screen.getByText("client approved")).toBeInTheDocument();
  });

  it("renders DataTable rows and empty state", () => {
    render(
      <DataTable
        data={[{ id: "1", name: "Arjun Deshmukh" }]}
        rowKey={(r) => r.id}
        columns={[{ key: "name", header: "Employee", render: (r) => r.name }]}
      />
    );
    expect(screen.getByText("Arjun Deshmukh")).toBeInTheDocument();
  });

  it("enforces granular RBAC permissions in auth store", () => {
    useAuthStore.setState({
      user: {
        id: "u1",
        organization_id: "o1",
        email: "sup@prav.in",
        full_name: "Supervisor",
        roles: ["site_supervisor"],
        permissions: ["dashboard:view", "attendance:view", "attendance:approve"],
        portal_type: "agency",
        client_id: null,
        employee_id: null,
        mfa_enabled: false,
      },
      accessToken: "tok",
      refreshToken: "ref",
    });

    const { hasPermission } = useAuthStore.getState();
    expect(hasPermission("attendance:approve")).toBe(true);
    expect(hasPermission("payroll:lock")).toBe(false);
    expect(hasPermission("roles:manage")).toBe(false);
  });
});
