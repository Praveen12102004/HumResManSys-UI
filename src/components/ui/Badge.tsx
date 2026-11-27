type Tone = "success" | "warning" | "danger" | "info" | "neutral" | "primary";

const TONE_MAP: Record<Tone, string> = {
  success: "bg-[#DCFCE7] text-[#16A34A] border-[#BBF7D0]",
  warning: "bg-[#FEF3C7] text-[#D97706] border-[#FDE68A]",
  danger: "bg-[#FEE2E2] text-[#DC2626] border-[#FECACA]",
  info: "bg-[#E0F2FE] text-[#0284C7] border-[#BAE6FD]",
  primary: "bg-[#EFF6FF] text-[#2563EB] border-[#DBEAFE]",
  neutral: "bg-[#F8FAFC] text-[#64748B] border-[#E2E8F0]",
};

const STATUS_TO_TONE: Record<string, Tone> = {
  active: "success",
  assigned: "primary",
  present: "success",
  completed: "success",
  verified: "success",
  approved: "success",
  client_approved: "success",
  supervisor_approved: "info",
  paid: "success",
  locked: "info",
  calculated: "primary",
  available: "info",
  pending: "warning",
  pending_verification: "warning",
  late: "warning",
  half_day: "warning",
  partially_paid: "warning",
  open: "warning",
  in_progress: "primary",
  interview: "info",
  screening: "neutral",
  absent: "danger",
  rejected: "danger",
  overdue: "danger",
  terminated: "danger",
  high: "danger",
  medium: "warning",
  low: "info",
};

export function StatusBadge({
  status,
  tone,
  label,
}: {
  status: string;
  tone?: Tone;
  label?: string;
}) {
  const key = status.toLowerCase();
  const resolved = tone ?? STATUS_TO_TONE[key] ?? "neutral";
  const text = label ?? status.replace(/_/g, " ");
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11.5px] font-medium capitalize border ${TONE_MAP[resolved]}`}
    >
      {text}
    </span>
  );
}
