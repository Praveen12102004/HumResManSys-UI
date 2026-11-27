import type { ReactNode } from "react";
import { CheckCircle2, AlertTriangle, Info, XCircle, X } from "lucide-react";
import { useUIStore } from "@/store/uiStore";

export function PageHeader({
  title,
  description,
  breadcrumbs,
  actions,
}: {
  title: string;
  description?: string;
  breadcrumbs?: string[];
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
      <div>
        {breadcrumbs && breadcrumbs.length > 0 && (
          <p className="text-[12px] text-[#64748B] mb-1">{breadcrumbs.join(" / ")}</p>
        )}
        <h1 className="text-[24px] font-semibold tracking-tight text-[#172B4D] leading-tight">
          {title}
        </h1>
        {description && <p className="text-[13px] text-[#64748B] mt-1">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

export function ToastContainer() {
  const { toasts, dismissToast } = useUIStore();
  if (toasts.length === 0) return null;

  const iconMap = {
    success: <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />,
    error: <XCircle className="h-4 w-4 text-[#DC2626]" />,
    warning: <AlertTriangle className="h-4 w-4 text-[#D97706]" />,
    info: <Info className="h-4 w-4 text-[#0284C7]" />,
  };

  return (
    <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="pointer-events-auto bg-white border border-[#E2E8F0] rounded-[10px] shadow-lg p-3.5 flex items-start gap-3"
        >
          <div className="mt-0.5 shrink-0">{iconMap[t.variant]}</div>
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-semibold text-[#172B4D]">{t.title}</p>
            {t.description && <p className="text-[12px] text-[#64748B] mt-0.5">{t.description}</p>}
          </div>
          <button
            onClick={() => dismissToast(t.id)}
            className="text-[#94A3B8] hover:text-[#172B4D]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
