import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";

export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
  maxWidth = "max-w-lg",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  maxWidth?: string;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-[#111F3A]/40 backdrop-blur-[1px] z-50" />
        <Dialog.Content
          className={`fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-[94vw] ${maxWidth} max-h-[88vh] overflow-y-auto bg-white border border-[#E2E8F0] rounded-[14px] shadow-xl p-6 focus:outline-none`}
        >
          <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E2E8F0]">
            <div>
              <Dialog.Title className="text-[17px] font-semibold text-[#172B4D]">{title}</Dialog.Title>
              {description && (
                <Dialog.Description className="text-[12.5px] text-[#64748B] mt-0.5">
                  {description}
                </Dialog.Description>
              )}
            </div>
            <Dialog.Close className="p-1.5 rounded-[6px] text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#172B4D]">
              <X className="h-4 w-4" />
            </Dialog.Close>
          </div>
          <div className="pt-4">{children}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function FormField({
  label,
  required,
  error,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-[12.5px] font-medium text-[#172B4D]">
        {label}
        {required && <span className="text-[#DC2626] ml-0.5">*</span>}
      </label>
      {children}
      {hint && !error && <p className="text-[11.5px] text-[#64748B]">{hint}</p>}
      {error && <p className="text-[11.5px] text-[#DC2626]">{error}</p>}
    </div>
  );
}

export function TextInput({ className = "", ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={`w-full h-9 px-3 text-[13px] bg-white border border-[#E2E8F0] rounded-[6px] text-[#172B4D] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 ${className}`}
      {...props}
    />
  );
}

export function SelectInput({ className = "", children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={`w-full h-9 px-3 text-[13px] bg-white border border-[#E2E8F0] rounded-[6px] text-[#172B4D] focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/15 ${className}`}
      {...props}
    >
      {children}
    </select>
  );
}
