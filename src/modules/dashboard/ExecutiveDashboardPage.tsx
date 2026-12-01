import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  Briefcase,
  Building2,
  ClipboardList,
  Clock,
  DollarSign,
  FolderKanban,
  Receipt,
  RefreshCw,
  Sparkles,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { apiRequest, downloadProtectedFile } from "@/services/api";
import { useAuthStore } from "@/store/authStore";
import { Button } from "@/components/ui/Button";
import { Card, ChartCard, StatCard } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/Badge";
import { PageHeader } from "@/components/ui/PageHeader";
import type { DashboardData, SuggestionItem } from "@/types/erp";

function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function ExecutiveDashboardPage() {
  const { user, hasPermission } = useAuthStore();

  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ["executive-dashboard"],
    queryFn: () => apiRequest<DashboardData>("/analytics/dashboard"),
  });

  const { data: suggestions = [] } = useQuery({
    queryKey: ["intelligent-suggestions"],
    queryFn: () => apiRequest<SuggestionItem[]>("/analytics/suggestions"),
    enabled: hasPermission("analytics:view"),
  });

  const { data: siteCapacity = [] } = useQuery({
    queryKey: ["site-capacity-status"],
    queryFn: () =>
      apiRequest<
        Array<{
          worksite_id: string;
          site_code: string;
          worksite_name: string;
          required: number;
          assigned: number;
          present_today: number;
          vacant: number;
          shortage_today: number;
        }>
      >("/deployment/site-capacity-status"),
    enabled: hasPermission("deployment:view"),
  });

  const kpis = data?.kpis;

  return (
    <div>
      <PageHeader
        breadcrumbs={["Overview", "Executive Dashboard"]}
        title={`Welcome, ${user?.full_name?.split(" ")[0] || "Executive"}`}
        description={`${new Date().toLocaleDateString("en-IN", {
          weekday: "long",
          day: "numeric",
          month: "short",
          year: "numeric",
        })} — Operational workforce, attendance, payroll & billing telemetry`}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              loading={isFetching}
              icon={<RefreshCw className="h-3.5 w-3.5" />}
              onClick={() => refetch()}
            >
              Refresh
            </Button>
            {hasPermission("reports:export") && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => downloadProtectedFile("/reports/export/employees?fmt=xlsx", "workforce_summary.xlsx")}
              >
                Export Workforce
              </Button>
            )}
          </>
        }
      />

      {isLoading || !kpis ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <Card key={idx} className="p-5 h-32 animate-pulse bg-[#F8FAFC]" />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Operational KPI Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Total & Available Pool"
              value={kpis.total_employees}
              subtext={`${kpis.available_pool ?? 0} available for deployment`}
              icon={<Users className="h-5 w-5" />}
              to="/employees"
              accent="primary"
            />
            <StatCard
              label="Active Projects & Deployed"
              value={kpis.active_projects ?? 0}
              subtext={`${kpis.deployed_workers} workers deployed · ${kpis.open_positions} open`}
              icon={<FolderKanban className="h-5 w-5" />}
              to="/projects"
              accent="info"
            />
            <StatCard
              label="Present Today"
              value={kpis.present_today}
              subtext={`${kpis.absent_today} absent · ${kpis.on_leave} on leave`}
              icon={<UserCheck className="h-5 w-5" />}
              to="/attendance"
              accent="success"
            />
            <StatCard
              label="Pending Reqs & Shortages"
              value={kpis.pending_requirements ?? kpis.open_positions}
              subtext={`${kpis.pending_replacements} replacements · ${kpis.missing_punches ?? 0} missed punches`}
              icon={<AlertTriangle className="h-5 w-5" />}
              to="/requirements"
              accent={(kpis.pending_requirements ?? 0) > 0 || (kpis.missing_punches ?? 0) > 0 ? "warning" : "success"}
            />
          </div>

          {/* PM/CM Action Shortcuts */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Link to="/requirements" className="p-4 bg-white border border-[#E2E8F0] rounded-[12px] hover:border-[#2563EB] flex items-center gap-3">
              <div className="h-9 w-9 rounded-[8px] bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
                <ClipboardList className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[13.5px] font-semibold text-[#172B4D]">Manpower Requirements ({kpis.pending_requirements ?? 0})</p>
                <p className="text-[11.5px] text-[#64748B]">Assess pool feasibility & launch projects</p>
              </div>
            </Link>
            <Link to="/check-ins" className="p-4 bg-white border border-[#E2E8F0] rounded-[12px] hover:border-[#2563EB] flex items-center gap-3">
              <div className="h-9 w-9 rounded-[8px] bg-[#FFFBEB] text-[#D97706] flex items-center justify-center shrink-0">
                <Clock className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[13.5px] font-semibold text-[#172B4D]">Missing Check-outs ({kpis.missing_punches ?? 0})</p>
                <p className="text-[11.5px] text-[#64748B]">Review missed punches & time corrections</p>
              </div>
            </Link>
            <Link to="/control-room" className="p-4 bg-white border border-[#E2E8F0] rounded-[12px] hover:border-[#2563EB] flex items-center gap-3">
              <div className="h-9 w-9 rounded-[8px] bg-[#F0FDF4] text-[#16A34A] flex items-center justify-center shrink-0">
                <Briefcase className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[13.5px] font-semibold text-[#172B4D]">Workforce Monitoring</p>
                <p className="text-[11.5px] text-[#64748B]">Project-wise required, present & shortage matrix</p>
              </div>
            </Link>
          </div>

          {/* Financial KPIs (Role-Gated) */}
          {(hasPermission("payroll:view") || hasPermission("invoices:view")) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {hasPermission("payroll:view") && (
                <StatCard
                  label="Monthly Net Payroll"
                  value={formatInr(kpis.monthly_payroll)}
                  subtext="Calculated period payout"
                  icon={<Wallet className="h-5 w-5" />}
                  to="/payroll"
                  accent="primary"
                />
              )}
              {hasPermission("invoices:view") && (
                <StatCard
                  label="Client Billed Revenue"
                  value={formatInr(kpis.client_revenue)}
                  subtext="Active contract billing"
                  icon={<DollarSign className="h-5 w-5" />}
                  to="/finance/invoices"
                  accent="success"
                />
              )}
              {hasPermission("invoices:view") && (
                <StatCard
                  label="Outstanding Receivables"
                  value={formatInr(kpis.outstanding_invoices)}
                  subtext="Pending client collections"
                  icon={<Receipt className="h-5 w-5" />}
                  to="/finance/invoices"
                  accent={kpis.outstanding_invoices > 0 ? "warning" : "success"}
                />
              )}
              {hasPermission("finance:view") && (
                <StatCard
                  label="Gross Operating Margin"
                  value={formatInr(kpis.gross_margin)}
                  subtext="Revenue minus workforce & site costs"
                  icon={<Building2 className="h-5 w-5" />}
                  to="/finance/profitability"
                  accent={kpis.gross_margin >= 0 ? "info" : "danger"}
                />
              )}
            </div>
          )}

          {/* Analytics Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ChartCard
              title="7-Day Attendance Trend"
              subtitle="Daily present, late arrivals & absenteeism across deployed worksites"
            >
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.attendance_trend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#64748B" }} />
                    <YAxis tick={{ fontSize: 11, fill: "#64748B" }} />
                    <Tooltip />
                    <Area type="monotone" dataKey="present" stroke="#2563EB" fill="#DBEAFE" strokeWidth={2} />
                    <Area type="monotone" dataKey="late" stroke="#F59E0B" fill="#FEF3C7" strokeWidth={2} />
                    <Area type="monotone" dataKey="absent" stroke="#DC2626" fill="#FEE2E2" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard
              title="Client-Wise Manpower Distribution"
              subtitle="Active workers allocated across client accounts"
            >
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.client_distribution}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="client" tick={{ fontSize: 11, fill: "#64748B" }} />
                    <YAxis tick={{ fontSize: 11, fill: "#64748B" }} />
                    <Tooltip />
                    <Bar dataKey="workers" fill="#2563EB" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>

          {/* Operational Panels */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-[15px] font-semibold text-[#172B4D]">Site Workforce Capacity</h3>
                  <p className="text-[12px] text-[#64748B]">Required vs assigned vs present today</p>
                </div>
                <Link to="/deployment" className="text-[12.5px] font-medium text-[#2563EB] hover:underline">
                  Manage Allocation
                </Link>
              </div>
              <div className="space-y-3">
                {siteCapacity.map((site) => (
                  <div key={site.worksite_id} className="p-3 rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC]">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-[13px] font-semibold text-[#172B4D]">{site.worksite_name}</p>
                        <p className="text-[11.5px] text-[#64748B]">{site.site_code}</p>
                      </div>
                      <div className="flex items-center gap-2 text-[12px]">
                        <span className="px-2 py-0.5 rounded bg-white border border-[#E2E8F0]">
                          Req: <strong>{site.required}</strong>
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[#EFF6FF] text-[#2563EB]">
                          Assigned: <strong>{site.assigned}</strong>
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[#DCFCE7] text-[#16A34A]">
                          Present: <strong>{site.present_today}</strong>
                        </span>
                        {site.vacant > 0 && (
                          <span className="px-2 py-0.5 rounded bg-[#FEF3C7] text-[#D97706]">
                            Vacant: <strong>{site.vacant}</strong>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#2563EB]" />
                  <h3 className="text-[15px] font-semibold text-[#172B4D]">Operational Intelligence</h3>
                </div>
                <Link to="/suggestions" className="text-[12.5px] font-medium text-[#2563EB] hover:underline">
                  View All Insights
                </Link>
              </div>
              <div className="space-y-3">
                {suggestions.length === 0 ? (
                  <p className="text-[13px] text-[#64748B] py-6 text-center">
                    All operational, compliance, and billing checks are healthy.
                  </p>
                ) : (
                  suggestions.slice(0, 4).map((s) => (
                    <div key={s.id} className="p-3 rounded-[10px] border border-[#E2E8F0] hover:border-[#CBD5E1]">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[13px] font-semibold text-[#172B4D]">{s.title}</p>
                        <StatusBadge status={s.severity} />
                      </div>
                      <p className="text-[12px] text-[#64748B] mt-1">{s.recommended_action}</p>
                      <Link
                        to={s.action_url}
                        className="inline-block mt-2 text-[12px] font-medium text-[#2563EB] hover:underline"
                      >
                        Take Action →
                      </Link>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>

          {data.upcoming_releases && data.upcoming_releases.length > 0 && (
            <Card className="p-5">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="text-[15px] font-semibold text-[#172B4D]">Upcoming Project Releases (Replacement Pool · Next 14 Days)</h3>
                  <p className="text-[12px] text-[#64748B]">Deployed personnel scheduled to become available soon</p>
                </div>
                <Link to="/deployment" className="text-[12.5px] font-medium text-[#2563EB] hover:underline">
                  Manage Releases
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {data.upcoming_releases.map((rel, idx) => (
                  <div key={`${rel.employee_name}-${idx}`} className="p-3 rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] flex items-center justify-between">
                    <div>
                      <p className="text-[13px] font-semibold text-[#172B4D]">{rel.employee_name}</p>
                      <p className="text-[11.5px] text-[#64748B]">{rel.role_title}</p>
                    </div>
                    <span className="text-[12px] font-medium text-[#2563EB]">{rel.planned_release_date}</span>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
