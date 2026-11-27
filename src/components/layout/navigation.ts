import type { LucideIcon } from "lucide-react";
import {
  Activity,
  BarChart3,
  Briefcase,
  Building2,
  CalendarClock,
  CalendarOff,
  CheckSquare,
  ClipboardCheck,
  Clock,
  DollarSign,
  FileBarChart2,
  FileSpreadsheet,
  FileText,
  FolderLock,
  KeyRound,
  Landmark,
  LayoutDashboard,
  MapPin,
  Receipt,
  RefreshCw,
  Settings,
  ShieldCheck,
  Sparkles,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";

export interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
  permission?: string;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export const AGENCY_NAV_GROUPS: NavGroup[] = [
  {
    title: "OVERVIEW",
    items: [
      { label: "Executive Dashboard", path: "/dashboard", icon: LayoutDashboard, permission: "dashboard:view" },
      { label: "Live Control Room", path: "/control-room", icon: Activity, permission: "deployment:view" },
    ],
  },
  {
    title: "BUSINESS",
    items: [
      { label: "Clients & Contracts", path: "/clients", icon: Building2, permission: "clients:view" },
      { label: "Worksites & Maps", path: "/worksites", icon: MapPin, permission: "worksites:view" },
    ],
  },
  {
    title: "PEOPLE",
    items: [
      { label: "Employee Directory", path: "/employees", icon: Users, permission: "employees:view" },
      { label: "Recruitment", path: "/recruitment", icon: UserPlus, permission: "recruitment:view" },
      { label: "Document Vault", path: "/documents", icon: FolderLock, permission: "documents:view" },
    ],
  },
  {
    title: "OPERATIONS",
    items: [
      { label: "Workforce Deployment", path: "/deployment", icon: Briefcase, permission: "deployment:view" },
      { label: "Attendance", path: "/attendance", icon: ClipboardCheck, permission: "attendance:view" },
      { label: "Shift Management", path: "/shifts", icon: CalendarClock, permission: "shifts:view" },
      { label: "Leave Management", path: "/leave", icon: CalendarOff, permission: "leave:view" },
      { label: "Replacements", path: "/replacements", icon: RefreshCw, permission: "replacements:view" },
      { label: "Tasks & Safety", path: "/tasks", icon: CheckSquare, permission: "tasks:view" },
    ],
  },
  {
    title: "PAYROLL & COMPLIANCE",
    items: [
      { label: "Payroll Processing", path: "/payroll", icon: Wallet, permission: "payroll:view" },
      { label: "PF & ESI Compliance", path: "/compliance", icon: ShieldCheck, permission: "compliance:view" },
    ],
  },
  {
    title: "FINANCE",
    items: [
      { label: "Invoices & Billing", path: "/finance/invoices", icon: Receipt, permission: "invoices:view" },
      { label: "Profitability & Costs", path: "/finance/profitability", icon: DollarSign, permission: "finance:view" },
      { label: "Loans & Advances", path: "/finance/loans", icon: Landmark, permission: "loans:view" },
    ],
  },
  {
    title: "INTELLIGENCE",
    items: [
      { label: "Analytics & Insights", path: "/analytics", icon: BarChart3, permission: "analytics:view" },
      { label: "AI Suggestions", path: "/suggestions", icon: Sparkles, permission: "analytics:view" },
    ],
  },
  {
    title: "REPORTS",
    items: [
      { label: "Report Center", path: "/reports", icon: FileBarChart2, permission: "reports:view" },
    ],
  },
  {
    title: "ADMINISTRATION",
    items: [
      { label: "Users", path: "/admin/users", icon: UserCheck, permission: "users:view" },
      { label: "Roles & Permissions", path: "/admin/roles", icon: KeyRound, permission: "roles:manage" },
      { label: "Audit Logs", path: "/admin/audit", icon: FileText, permission: "audit:view" },
      { label: "Organization Settings", path: "/admin/settings", icon: Settings, permission: "settings:manage" },
    ],
  },
];

export const CLIENT_NAV_GROUPS: NavGroup[] = [
  {
    title: "CLIENT PORTAL",
    items: [
      { label: "Client Overview", path: "/client/dashboard", icon: LayoutDashboard },
      { label: "Deployed Workforce", path: "/client/workforce", icon: Users },
      { label: "Attendance Approvals", path: "/client/attendance", icon: Clock },
      { label: "Worksites", path: "/client/worksites", icon: MapPin },
      { label: "Invoices & Billing", path: "/client/invoices", icon: FileSpreadsheet },
    ],
  },
];
