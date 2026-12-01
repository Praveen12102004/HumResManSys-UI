import { Suspense, lazy, type ReactNode } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useAuthStore } from "@/store/authStore";
import { AppShell } from "@/components/layout/AppShell";
import { ToastContainer } from "@/components/ui/PageHeader";
import { LoginPage } from "@/modules/authentication/LoginPage";

const ExecutiveDashboardPage = lazy(() => import("@/modules/dashboard/ExecutiveDashboardPage").then((m) => ({ default: m.ExecutiveDashboardPage })));
const ControlRoomPage = lazy(() => import("@/modules/dashboard/ControlRoomPage").then((m) => ({ default: m.ControlRoomPage })));
const ClientsPage = lazy(() => import("@/modules/clients/ClientsPage").then((m) => ({ default: m.ClientsPage })));
const ProjectsPage = lazy(() => import("@/modules/projects/ProjectsPage").then((m) => ({ default: m.ProjectsPage })));
const WorksitesPage = lazy(() => import("@/modules/worksites/WorksitesPage").then((m) => ({ default: m.WorksitesPage })));
const EmployeesPage = lazy(() => import("@/modules/employees/EmployeesPage").then((m) => ({ default: m.EmployeesPage })));
const RecruitmentPage = lazy(() => import("@/modules/employees/RecruitmentPage").then((m) => ({ default: m.RecruitmentPage })));
const DeploymentPage = lazy(() => import("@/modules/deployment/DeploymentPage").then((m) => ({ default: m.DeploymentPage })));
const RequirementsPage = lazy(() => import("@/modules/deployment/RequirementsPage").then((m) => ({ default: m.RequirementsPage })));
const ShiftsPage = lazy(() => import("@/modules/deployment/ShiftsPage").then((m) => ({ default: m.ShiftsPage })));
const CheckInsPage = lazy(() => import("@/modules/attendance/CheckInsPage").then((m) => ({ default: m.CheckInsPage })));
const AttendancePage = lazy(() => import("@/modules/attendance/AttendancePage").then((m) => ({ default: m.AttendancePage })));
const LeavePage = lazy(() => import("@/modules/leave/LeavePage").then((m) => ({ default: m.LeavePage })));
const ReplacementsPage = lazy(() => import("@/modules/replacements/ReplacementsPage").then((m) => ({ default: m.ReplacementsPage })));
const TasksPage = lazy(() => import("@/modules/tasks/TasksPage").then((m) => ({ default: m.TasksPage })));
const PayrollPage = lazy(() => import("@/modules/payroll/PayrollPage").then((m) => ({ default: m.PayrollPage })));
const CompliancePage = lazy(() => import("@/modules/payroll/CompliancePage").then((m) => ({ default: m.CompliancePage })));
const InvoicesPage = lazy(() => import("@/modules/finance/FinancePages").then((m) => ({ default: m.InvoicesPage })));
const ProfitabilityPage = lazy(() => import("@/modules/finance/FinancePages").then((m) => ({ default: m.ProfitabilityPage })));
const LoansPage = lazy(() => import("@/modules/finance/FinancePages").then((m) => ({ default: m.LoansPage })));
const SuggestionsPage = lazy(() => import("@/modules/analytics/IntelligencePages").then((m) => ({ default: m.SuggestionsPage })));
const ReportsPage = lazy(() => import("@/modules/analytics/IntelligencePages").then((m) => ({ default: m.ReportsPage })));
const DocumentsPage = lazy(() => import("@/modules/analytics/IntelligencePages").then((m) => ({ default: m.DocumentsPage })));
const AdminPages = lazy(() => import("@/modules/analytics/IntelligencePages").then((m) => ({ default: m.AdminPages })));
const UsersAdminPage = lazy(() => import("@/modules/admin/RbacAdminPage").then((m) => ({ default: m.UsersAdminPage })));
const RolesMatrixPage = lazy(() => import("@/modules/admin/RbacAdminPage").then((m) => ({ default: m.RolesMatrixPage })));
const EmployeeMobileApp = lazy(() => import("@/modules/mobile-pwa/EmployeeMobileApp").then((m) => ({ default: m.EmployeeMobileApp })));
const ClientDashboardPage = lazy(() => import("@/modules/client-portal/ClientPortalPages").then((m) => ({ default: m.ClientDashboardPage })));
const ClientWorkforcePage = lazy(() => import("@/modules/client-portal/ClientPortalPages").then((m) => ({ default: m.ClientWorkforcePage })));
const ClientAttendancePage = lazy(() => import("@/modules/client-portal/ClientPortalPages").then((m) => ({ default: m.ClientAttendancePage })));
const ClientWorksitesPage = lazy(() => import("@/modules/client-portal/ClientPortalPages").then((m) => ({ default: m.ClientWorksitesPage })));
const ClientInvoicesPage = lazy(() => import("@/modules/client-portal/ClientPortalPages").then((m) => ({ default: m.ClientInvoicesPage })));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1 },
  },
});

function ProtectedShell({ children, permission }: { children: ReactNode; permission?: string }) {
  const { user, accessToken, hasPermission } = useAuthStore();
  if (!accessToken || !user) return <Navigate to="/login" replace />;
  if (user.portal_type === "employee") return <Navigate to="/m" replace />;
  if (permission && !hasPermission(permission)) {
    return (
      <AppShell>
        <div className="p-8 bg-white border border-[#E2E8F0] rounded-[12px] text-center">
          <h2 className="text-[18px] font-semibold text-[#172B4D]">Access Restricted</h2>
          <p className="text-[13px] text-[#64748B] mt-1">
            Your role does not have permission ({permission}) to access this module.
          </p>
        </div>
      </AppShell>
    );
  }
  return <AppShell>{children}</AppShell>;
}

function ProtectedMobile({ children }: { children: ReactNode }) {
  const { user, accessToken } = useAuthStore();
  if (!accessToken || !user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function HomeRedirect() {
  const user = useAuthStore((s) => s.user);
  if (!user) return <Navigate to="/login" replace />;
  if (user.portal_type === "employee") return <Navigate to="/m" replace />;
  if (user.portal_type === "client") return <Navigate to="/client/dashboard" replace />;
  return <Navigate to="/dashboard" replace />;
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Suspense
          fallback={
            <div className="min-h-screen flex items-center justify-center bg-[#F5F7FB] text-[13px] text-[#64748B]">
              Loading module...
            </div>
          }
        >
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/" element={<HomeRedirect />} />

            {/* Employee Mobile PWA */}
            <Route path="/m" element={<ProtectedMobile><EmployeeMobileApp /></ProtectedMobile>} />

            {/* Client Management Portal */}
            <Route path="/client/dashboard" element={<ProtectedShell><ClientDashboardPage /></ProtectedShell>} />
            <Route path="/client/workforce" element={<ProtectedShell><ClientWorkforcePage /></ProtectedShell>} />
            <Route path="/client/attendance" element={<ProtectedShell><ClientAttendancePage /></ProtectedShell>} />
            <Route path="/client/worksites" element={<ProtectedShell><ClientWorksitesPage /></ProtectedShell>} />
            <Route path="/client/invoices" element={<ProtectedShell><ClientInvoicesPage /></ProtectedShell>} />

            {/* Agency Management Portal */}
            <Route path="/dashboard" element={<ProtectedShell permission="dashboard:view"><ExecutiveDashboardPage /></ProtectedShell>} />
            <Route path="/control-room" element={<ProtectedShell permission="deployment:view"><ControlRoomPage /></ProtectedShell>} />
            <Route path="/clients" element={<ProtectedShell permission="clients:view"><ClientsPage /></ProtectedShell>} />
            <Route path="/requirements" element={<ProtectedShell permission="deployment:view"><RequirementsPage /></ProtectedShell>} />
            <Route path="/projects" element={<ProtectedShell permission="projects:view"><ProjectsPage /></ProtectedShell>} />
            <Route path="/worksites" element={<ProtectedShell permission="worksites:view"><WorksitesPage /></ProtectedShell>} />
            <Route path="/employees" element={<ProtectedShell permission="employees:view"><EmployeesPage /></ProtectedShell>} />
            <Route path="/recruitment" element={<ProtectedShell permission="recruitment:view"><RecruitmentPage /></ProtectedShell>} />
            <Route path="/documents" element={<ProtectedShell permission="documents:view"><DocumentsPage /></ProtectedShell>} />
            <Route path="/deployment" element={<ProtectedShell permission="deployment:view"><DeploymentPage /></ProtectedShell>} />
            <Route path="/check-ins" element={<ProtectedShell permission="attendance:view"><CheckInsPage /></ProtectedShell>} />
            <Route path="/attendance" element={<ProtectedShell permission="attendance:view"><AttendancePage /></ProtectedShell>} />
            <Route path="/shifts" element={<ProtectedShell permission="shifts:view"><ShiftsPage /></ProtectedShell>} />
            <Route path="/leave" element={<ProtectedShell permission="leave:view"><LeavePage /></ProtectedShell>} />
            <Route path="/replacements" element={<ProtectedShell permission="replacements:view"><ReplacementsPage /></ProtectedShell>} />
            <Route path="/tasks" element={<ProtectedShell permission="tasks:view"><TasksPage /></ProtectedShell>} />
            <Route path="/payroll" element={<ProtectedShell permission="payroll:view"><PayrollPage /></ProtectedShell>} />
            <Route path="/compliance" element={<ProtectedShell permission="compliance:view"><CompliancePage /></ProtectedShell>} />
            <Route path="/finance/invoices" element={<ProtectedShell permission="invoices:view"><InvoicesPage /></ProtectedShell>} />
            <Route path="/finance/profitability" element={<ProtectedShell permission="finance:view"><ProfitabilityPage /></ProtectedShell>} />
            <Route path="/finance/loans" element={<ProtectedShell permission="loans:view"><LoansPage /></ProtectedShell>} />
            <Route path="/analytics" element={<ProtectedShell permission="analytics:view"><ProfitabilityPage /></ProtectedShell>} />
            <Route path="/suggestions" element={<ProtectedShell permission="analytics:view"><SuggestionsPage /></ProtectedShell>} />
            <Route path="/reports" element={<ProtectedShell permission="reports:view"><ReportsPage /></ProtectedShell>} />
            <Route path="/admin/users" element={<ProtectedShell permission="users:view"><UsersAdminPage /></ProtectedShell>} />
            <Route path="/admin/roles" element={<ProtectedShell permission="roles:manage"><RolesMatrixPage /></ProtectedShell>} />
            <Route path="/admin/audit" element={<ProtectedShell permission="audit:view"><AdminPages section="audit" /></ProtectedShell>} />
            <Route path="/admin/settings" element={<ProtectedShell permission="settings:manage"><AdminPages section="settings" /></ProtectedShell>} />

            <Route path="*" element={<HomeRedirect />} />
          </Routes>
        </Suspense>
        <ToastContainer />
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
