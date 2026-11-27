import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, ShieldCheck } from "lucide-react";
import { apiRequest } from "@/services/api";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/Badge";
import { PageHeader } from "@/components/ui/PageHeader";

interface ComplianceSummary {
  pf_records: Array<{
    id: string;
    employee_name: string;
    uan_number?: string;
    epf_wages: number;
    employee_share: number;
    employer_epf_share: number;
    employer_eps_share: number;
    filing_status: string;
  }>;
  esi_records: Array<{
    id: string;
    employee_name: string;
    esic_ip_number?: string;
    esi_wages: number;
    employee_share: number;
    employer_share: number;
    filing_status: string;
  }>;
  missing_uan_employees: string[];
  missing_esic_employees: string[];
}

export function CompliancePage() {
  const { data } = useQuery({
    queryKey: ["pf-esi-summary"],
    queryFn: () => apiRequest<ComplianceSummary>("/payroll/compliance/pf-esi-summary"),
  });

  const { data: configs = [] } = useQuery({
    queryKey: ["statutory-configs"],
    queryFn: () =>
      apiRequest<
        Array<{
          id: string;
          state_code: string;
          effective_from: string;
          pf_employee_rate_pct: number;
          pf_wage_ceiling: number;
          esi_employee_rate_pct: number;
          esi_employer_rate_pct: number;
          esi_wage_ceiling: number;
          pt_monthly_amount: number;
        }>
      >("/payroll/statutory-configs"),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={["Payroll & Compliance", "PF & ESI"]}
        title="PF, ESI & Statutory Compliance"
        description="Effective-dated Indian statutory configurations, employee/employer contribution splits, and missing UAN/ESIC alerts"
      />

      {((data?.missing_uan_employees.length ?? 0) > 0 || (data?.missing_esic_employees.length ?? 0) > 0) && (
        <Card className="p-4 border-[#FDE68A] bg-[#FEF3C7]/40 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-[#D97706] shrink-0 mt-0.5" />
          <div className="text-[13px]">
            <p className="font-semibold text-[#172B4D]">Missing Statutory Identifiers Detected</p>
            {(data?.missing_uan_employees.length ?? 0) > 0 && (
              <p className="text-[#64748B]">Missing UAN: {data?.missing_uan_employees.join(", ")}</p>
            )}
            {(data?.missing_esic_employees.length ?? 0) > 0 && (
              <p className="text-[#64748B]">Missing ESIC IP: {data?.missing_esic_employees.join(", ")}</p>
            )}
          </div>
        </Card>
      )}

      <Card className="p-5">
        <div className="flex items-center gap-2 mb-3">
          <ShieldCheck className="h-4 w-4 text-[#2563EB]" />
          <h3 className="text-[15px] font-semibold text-[#172B4D]">Active Effective-Dated Statutory Rules</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {configs.map((c) => (
            <div key={c.id} className="p-4 rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] text-[12.5px] space-y-1">
              <div className="flex justify-between font-semibold text-[#172B4D]">
                <span>State: {c.state_code}</span>
                <span>Effective From: {c.effective_from}</span>
              </div>
              <p className="text-[#64748B]">
                PF: {c.pf_employee_rate_pct}% Employee · Wage Ceiling ₹{c.pf_wage_ceiling.toLocaleString("en-IN")}
              </p>
              <p className="text-[#64748B]">
                ESI: {c.esi_employee_rate_pct}% Employee / {c.esi_employer_rate_pct}% Employer · Ceiling ₹
                {c.esi_wage_ceiling.toLocaleString("en-IN")}
              </p>
              <p className="text-[#64748B]">Professional Tax: ₹{c.pt_monthly_amount}/month</p>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5">
          <h3 className="text-[15px] font-semibold text-[#172B4D] mb-3">Provident Fund (PF) Contributions</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[12.5px]">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[#64748B]">
                  <th className="py-2">Employee</th>
                  <th className="py-2">UAN</th>
                  <th className="py-2 text-right">EE Share</th>
                  <th className="py-2 text-right">ER EPF+EPS</th>
                  <th className="py-2 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {(data?.pf_records ?? []).map((r) => (
                  <tr key={r.id}>
                    <td className="py-2 font-medium">{r.employee_name}</td>
                    <td className="py-2 font-mono text-xs">{r.uan_number || "Missing"}</td>
                    <td className="py-2 text-right">₹{r.employee_share}</td>
                    <td className="py-2 text-right">₹{(r.employer_epf_share + r.employer_eps_share).toFixed(2)}</td>
                    <td className="py-2 text-right"><StatusBadge status={r.filing_status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="text-[15px] font-semibold text-[#172B4D] mb-3">ESI Contributions</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[12.5px]">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[#64748B]">
                  <th className="py-2">Employee</th>
                  <th className="py-2">ESIC IP</th>
                  <th className="py-2 text-right">EE Share</th>
                  <th className="py-2 text-right">ER Share</th>
                  <th className="py-2 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {(data?.esi_records ?? []).map((r) => (
                  <tr key={r.id}>
                    <td className="py-2 font-medium">{r.employee_name}</td>
                    <td className="py-2 font-mono text-xs">{r.esic_ip_number || "Missing"}</td>
                    <td className="py-2 text-right">₹{r.employee_share}</td>
                    <td className="py-2 text-right">₹{r.employer_share}</td>
                    <td className="py-2 text-right"><StatusBadge status={r.filing_status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
