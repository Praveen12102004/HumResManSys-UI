export type PortalType = "agency" | "client" | "employee";

export interface AuthUser {
  id: string;
  organization_id: string;
  email: string;
  full_name: string;
  roles: string[];
  permissions: string[];
  portal_type: PortalType;
  client_id: string | null;
  employee_id: string | null;
  mfa_enabled: boolean;
}

export interface AuthTokenResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in_seconds: number;
  user: AuthUser;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface ClientItem {
  id: string;
  code: string;
  legal_name: string;
  trade_name: string;
  industry?: string | null;
  gstin?: string | null;
  contact_name?: string | null;
  contact_email?: string | null;
  contact_phone?: string | null;
  billing_cycle: string;
  credit_period_days: number;
  status: string;
}

export interface ContractItem {
  id: string;
  client_id: string;
  contract_number: string;
  title: string;
  start_date: string;
  end_date: string;
  service_charge_pct: number;
  gst_rate_pct: number;
  requires_client_attendance_approval: boolean;
  version: number;
  status: string;
}

export interface WorksiteItem {
  id: string;
  client_id: string;
  site_code: string;
  name: string;
  address: string;
  city?: string | null;
  state?: string | null;
  latitude: number;
  longitude: number;
  geofence_radius_meters: number;
  required_headcount: number;
  qr_secret_token: string;
  emergency_contact?: string | null;
  is_active: boolean;
}

export interface EmployeeItem {
  id: string;
  employee_code: string;
  full_name: string;
  gender?: string | null;
  mobile: string;
  email?: string | null;
  joining_date: string;
  employment_type: string;
  department?: string | null;
  designation: string;
  skill_category: string;
  experience_years: number;
  aadhaar_masked?: string | null;
  pan_number?: string | null;
  uan_number?: string | null;
  esic_ip_number?: string | null;
  pf_eligible: boolean;
  esi_eligible: boolean;
  kyc_verified: boolean;
  current_client_id?: string | null;
  current_worksite_id?: string | null;
  client_name?: string | null;
  worksite_name?: string | null;
  bank_account_masked?: string | null;
  status: string;
}

export interface AttendanceItem {
  id: string;
  employee_id: string;
  employee_name?: string | null;
  employee_code?: string | null;
  client_id: string;
  client_name?: string | null;
  worksite_id: string;
  worksite_name?: string | null;
  shift_id?: string | null;
  attendance_date: string;
  check_in_at?: string | null;
  check_out_at?: string | null;
  distance_from_site_meters?: number | null;
  geofence_verified: boolean;
  punch_method: string;
  working_minutes: number;
  overtime_minutes: number;
  late_minutes: number;
  status: string;
  approval_status: string;
  is_locked: boolean;
  remarks?: string | null;
}

export interface DashboardData {
  kpis: {
    total_employees: number;
    active_employees: number;
    deployed_workers: number;
    present_today: number;
    absent_today: number;
    on_leave: number;
    open_positions: number;
    pending_replacements: number;
    monthly_payroll: number;
    client_revenue: number;
    outstanding_invoices: number;
    workforce_expenses: number;
    gross_margin: number;
  };
  attendance_trend: Array<{ date: string; present: number; late: number; absent: number }>;
  client_distribution: Array<{ client: string; workers: number }>;
}

export interface SuggestionItem {
  id: string;
  category: string;
  severity: "high" | "medium" | "low";
  title: string;
  detected: string;
  why_it_matters: string;
  recommended_action: string;
  action_url: string;
  confidence: string;
}
