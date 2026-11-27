import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "outline" | "ghost" | "danger";
type Size = "sm" | "md" | "lg";

const VARIANT_CLASSES: Record<Variant, string> = {
  primary: "bg-[#2563EB] text-white hover:bg-[#1D4ED8] border border-transparent shadow-subtle",
  secondary: "bg-[#EFF6FF] text-[#2563EB] hover:bg-[#DBEAFE] border border-[#DBEAFE]",
  outline: "bg-white text-[#172B4D] hover:bg-[#F8FAFC] border border-[#E2E8F0]",
  ghost: "bg-transparent text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#172B4D] border border-transparent",
  danger: "bg-[#DC2626] text-white hover:bg-[#B91C1C] border border-transparent",
};

const SIZE_CLASSES: Record<Size, string> = {
  sm: "h-8 px-3 text-xs rounded-[6px]",
  md: "h-9 px-4 text-[13px] rounded-[8px]",
  lg: "h-11 px-5 text-sm rounded-[8px]",
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: ReactNode;
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  icon,
  children,
  className = "",
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 whitespace-nowrap font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] focus-visible:ring-offset-1 disabled:opacity-50 disabled:pointer-events-none ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {loading ? (
        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
      ) : (
        icon
      )}
      {children}
    </button>
  );
}
