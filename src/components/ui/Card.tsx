import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";

export function Card({
  children,
  className = "",
}: {
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`bg-white border border-[#E2E8F0] rounded-[12px] shadow-card ${className}`}>
      {children}
    </div>
  );
}

export function StatCard({
  label,
  value,
  subtext,
  icon,
  to,
  accent = "primary",
}: {
  label: string;
  value: string | number;
  subtext?: string;
  icon: ReactNode;
  to?: string;
  accent?: "primary" | "success" | "warning" | "danger" | "info";
}) {
  const accentBg = {
    primary: "bg-[#EFF6FF] text-[#2563EB]",
    success: "bg-[#DCFCE7] text-[#16A34A]",
    warning: "bg-[#FEF3C7] text-[#D97706]",
    danger: "bg-[#FEE2E2] text-[#DC2626]",
    info: "bg-[#E0F2FE] text-[#0284C7]",
  }[accent];

  const inner = (
    <Card className="p-5 hover:border-[#CBD5E1] transition-colors h-full flex flex-col justify-between">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[12px] font-medium text-[#64748B]">{label}</p>
          <p className="mt-1.5 text-[26px] font-semibold tracking-tight text-[#172B4D] leading-tight">
            {value}
          </p>
        </div>
        <div className={`h-10 w-10 rounded-[10px] flex items-center justify-center shrink-0 ${accentBg}`}>
          {icon}
        </div>
      </div>
      {(subtext || to) && (
        <div className="mt-3 pt-2.5 border-t border-[#F1F5F9] flex items-center justify-between text-[12px] text-[#64748B]">
          <span>{subtext || "View details"}</span>
          {to && <ArrowUpRight className="h-3.5 w-3.5 text-[#2563EB]" />}
        </div>
      )}
    </Card>
  );

  return to ? <Link to={to} className="block h-full">{inner}</Link> : inner;
}

export function ChartCard({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h3 className="text-[15px] font-semibold text-[#172B4D]">{title}</h3>
          {subtitle && <p className="text-[12px] text-[#64748B] mt-0.5">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </Card>
  );
}
