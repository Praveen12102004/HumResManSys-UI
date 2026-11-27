import { useQuery } from "@tanstack/react-query";
import { Building2, ClipboardCheck, FileSpreadsheet, Users } from "lucide-react";
import { apiRequest } from "@/services/api";
import { StatCard } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { AttendancePage } from "@/modules/attendance/AttendancePage";
import { EmployeesPage } from "@/modules/employees/EmployeesPage";
import { InvoicesPage } from "@/modules/finance/FinancePages";
import { WorksitesPage } from "@/modules/worksites/WorksitesPage";
import type { DashboardData } from "@/types/erp";

export function ClientDashboardPage() {
  const { data } = useQuery({
    queryKey: ["client-portal-dashboard"],
    queryFn: () => apiRequest<DashboardData>("/analytics/dashboard"),
  });

  const k = data?.kpis;
  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={["Client Portal", "Overview"]}
        title="Client Operations Overview"
        description="Real-time visibility into deployed manpower, site attendance approvals, and billing invoices"
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Assigned Workforce" value={k?.deployed_workers ?? 0} icon={<Users className="h-5 w-5" />} to="/client/workforce" accent="primary" />
        <StatCard label="Present Today" value={k?.present_today ?? 0} icon={<ClipboardCheck className="h-5 w-5" />} to="/client/attendance" accent="success" />
        <StatCard label="Open Site Positions" value={k?.open_positions ?? 0} icon={<Building2 className="h-5 w-5" />} to="/client/worksites" accent="warning" />
        <StatCard label="Outstanding Invoices" value={`₹${(k?.outstanding_invoices ?? 0).toLocaleString("en-IN")}`} icon={<FileSpreadsheet className="h-5 w-5" />} to="/client/invoices" accent="info" />
      </div>
    </div>
  );
}

export function ClientWorkforcePage() {
  return <EmployeesPage />;
}

export function ClientAttendancePage() {
  return <AttendancePage />;
}

export function ClientWorksitesPage() {
  return <WorksitesPage />;
}

export function ClientInvoicesPage() {
  return <InvoicesPage />;
}
