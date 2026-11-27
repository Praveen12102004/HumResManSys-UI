import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ShieldCheck, Lock, Mail } from "lucide-react";
import { apiRequest } from "@/services/api";
import { useAuthStore } from "@/store/authStore";
import { useUIStore } from "@/store/uiStore";
import { Button } from "@/components/ui/Button";
import { FormField, TextInput } from "@/components/ui/FormModal";
import type { AuthTokenResponse } from "@/types/erp";

const DEMO_ACCOUNTS = [
  { label: "Agency Owner", email: "owner@pravworkforce.in" },
  { label: "HR Manager", email: "hr@pravworkforce.in" },
  { label: "Operations Mgr", email: "ops@pravworkforce.in" },
  { label: "Payroll Mgr", email: "payroll@pravworkforce.in" },
  { label: "Client Admin", email: "client@apexmfg.in" },
  { label: "Employee Mobile", email: "arjun@pravworkforce.in" },
];

export function LoginPage() {
  const [email, setEmail] = useState("Praveen");
  const [password, setPassword] = useState("Praveen&2004");
  const [totpCode, setTotpCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const setSession = useAuthStore((s) => s.setSession);
  const pushToast = useUIStore((s) => s.pushToast);
  const navigate = useNavigate();

  const submitLogin = async (loginEmail: string, loginPass: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiRequest<AuthTokenResponse>("/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: loginEmail,
          password: loginPass,
          totp_code: totpCode || undefined,
        }),
      });
      setSession(data);
      pushToast({ title: `Welcome back, ${data.user.full_name}`, variant: "success" });

      if (data.user.portal_type === "employee") {
        navigate("/m");
      } else if (data.user.portal_type === "client") {
        navigate("/client/dashboard");
      } else {
        navigate("/dashboard");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F5F7FB]">
      {/* Left Enterprise Brand Panel */}
      <div className="hidden lg:flex lg:w-[44%] bg-[#111F3A] text-white p-12 flex-col justify-between">
        <div className="inline-flex items-center bg-white rounded-[12px] px-4 py-2.5 self-start shadow-sm">
          <img src="/tamilnex-logo.png" alt="TamilNex HRMS — Manage • Empower • Grow" className="h-12 w-auto object-contain" />
        </div>

        <div className="space-y-6">
          <h1 className="text-[32px] font-semibold leading-tight tracking-tight">
            Unified Workforce Operations, GPS Attendance, Payroll & Client Billing.
          </h1>
          <p className="text-[14px] text-[#A8B6CC] leading-relaxed">
            Built on a 100% free and open-source stack with strict multi-tenant isolation,
            effective-dated PF/ESI statutory rules, and dedicated portals for Agencies, Clients,
            and Mobile Workers.
          </p>
          <div className="grid grid-cols-2 gap-4 pt-2">
            {[
              ["Geofenced Attendance", "Haversine & PostGIS verification"],
              ["Indian Payroll & PF/ESI", "Effective-dated statutory engine"],
              ["Smart Replacements", "Skill & shift conflict ranking"],
              ["Separate Client Billing", "Contract rates & GST invoices"],
            ].map(([title, desc]) => (
              <div key={title} className="p-3.5 rounded-[10px] bg-[#172B4D] border border-[#1D3C69]">
                <p className="text-[13px] font-semibold text-white">{title}</p>
                <p className="text-[11.5px] text-[#A8B6CC] mt-0.5">{desc}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 text-[12px] text-[#A8B6CC]">
          <ShieldCheck className="h-4 w-4 text-[#38BDF8]" />
          <span>Argon2id + Rotating Refresh Tokens + Tenant Row-Level Security</span>
        </div>
      </div>

      {/* Right Login Card */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white border border-[#E2E8F0] rounded-[16px] shadow-card p-8">
          <div className="mb-6">
            <img src="/tamilnex-logo.png" alt="TamilNex HRMS" className="h-12 w-auto object-contain mb-4 lg:hidden" />
            <h2 className="text-[22px] font-semibold text-[#172B4D]">Sign in to TamilNex</h2>
            <p className="text-[13px] text-[#64748B] mt-1">
              Manage • Empower • Grow — Agency, Client & Employee Portal
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-[8px] bg-[#FEE2E2] border border-[#FECACA] text-[#DC2626] text-[12.5px]">
              {error}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitLogin(email, password);
            }}
            className="space-y-4"
          >
            <FormField label="Username or Work Email" required>
              <div className="relative">
                <Mail className="h-4 w-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
                <TextInput
                  type="text"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-9"
                />
              </div>
            </FormField>

            <FormField label="Password" required>
              <div className="relative">
                <Lock className="h-4 w-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
                <TextInput
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-9"
                />
              </div>
            </FormField>

            <FormField label="MFA TOTP Code (if enabled)" hint="Optional unless 2FA is active">
              <TextInput
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                placeholder="6-digit code"
              />
            </FormField>

            <Button type="submit" loading={loading} className="w-full h-10">
              Sign In
            </Button>
          </form>

          <div className="mt-6 pt-5 border-t border-[#E2E8F0]">
            <p className="text-[11.5px] font-medium text-[#64748B] mb-2.5">
              Quick Role Switch (Seeded Local PostgreSQL Accounts):
            </p>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword("PravErp@2026");
                    submitLogin(acc.email, "PravErp@2026");
                  }}
                  className="px-2.5 py-1.5 text-left text-[11.5px] font-medium rounded-[6px] border border-[#E2E8F0] hover:border-[#2563EB] hover:bg-[#EFF6FF] text-[#172B4D] transition-colors"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
