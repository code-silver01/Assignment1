export type EmploymentStatus = "Active" | "Inactive";

export type AssetCategory =
  | "Laptop"
  | "Desktop"
  | "Mobile Phone"
  | "Monitor"
  | "Networking Equipment"
  | "Accessories"
  | "Other";

export type AssetStatus = "Available" | "Assigned" | "Under Maintenance" | "Retired";

export type SubscriptionCategory =
  | "Productivity Software"
  | "Cloud Infrastructure"
  | "Artificial Intelligence"
  | "Developer Tools"
  | "Security"
  | "Domain and Hosting"
  | "Communication"
  | "Other";

export type BillingCycle = "Monthly" | "Quarterly" | "Half-Yearly" | "Yearly";
export type SubscriptionStatus = "Active" | "Expired" | "Cancelled";

export const ASSET_CATEGORIES: AssetCategory[] = [
  "Laptop",
  "Desktop",
  "Mobile Phone",
  "Monitor",
  "Networking Equipment",
  "Accessories",
  "Other",
];

export const ASSET_STATUSES: AssetStatus[] = [
  "Available",
  "Assigned",
  "Under Maintenance",
  "Retired",
];

export const SUBSCRIPTION_CATEGORIES: SubscriptionCategory[] = [
  "Productivity Software",
  "Cloud Infrastructure",
  "Artificial Intelligence",
  "Developer Tools",
  "Security",
  "Domain and Hosting",
  "Communication",
  "Other",
];

export const BILLING_CYCLES: BillingCycle[] = [
  "Monthly",
  "Quarterly",
  "Half-Yearly",
  "Yearly",
];

export const SUBSCRIPTION_STATUSES: SubscriptionStatus[] = [
  "Active",
  "Expired",
  "Cancelled",
];

export interface Employee {
  id: number;
  employee_id: string;
  employee_name: string;
  email: string;
  department: string;
  employment_status: EmploymentStatus;
  assigned_assets_count: number;
  created_at: string;
  updated_at: string;
}

export interface AssetHistoryItem {
  id: number;
  asset_id: number;
  employee_id: number | null;
  employee_name: string | null;
  action: "Assigned" | "Unassigned";
  action_date: string;
  notes: string | null;
}

export interface Asset {
  id: number;
  asset_code: string;
  asset_name: string;
  asset_category: AssetCategory;
  brand: string;
  model: string;
  serial_number: string;
  purchase_date: string;
  purchase_price: string;
  warranty_expiry_date: string;
  asset_status: AssetStatus;
  assigned_employee_id: number | null;
  assigned_employee: Employee | null;
  notes: string | null;
  warranty_expiring_soon: boolean;
  created_at: string;
  updated_at: string;
  assignment_history?: AssetHistoryItem[];
}

export interface SubscriptionRenewalHistoryItem {
  id: number;
  subscription_id: number;
  previous_renewal_date: string;
  new_renewal_date: string;
  renewed_cost: string;
  renewed_at: string;
}

export interface Subscription {
  id: number;
  subscription_name: string;
  service_provider: string;
  subscription_category: SubscriptionCategory;
  subscription_cost: string;
  billing_cycle: BillingCycle;
  subscription_start_date: string;
  next_renewal_date: string;
  total_licenses: number;
  used_licenses: number;
  unused_licenses: number;
  license_utilization_pct: string;
  is_underutilized: boolean;
  monthly_equivalent_cost: string;
  annual_equivalent_cost: string;
  estimated_monthly_unused_cost: string;
  subscription_status: SubscriptionStatus;
  auto_renewal: boolean;
  notes: string | null;
  renewing_soon: boolean;
  created_at: string;
  updated_at: string;
  renewal_history?: SubscriptionRenewalHistoryItem[];
}

export interface DashboardSummary {
  total_it_assets: number;
  assigned_assets: number;
  available_assets: number;
  assets_under_maintenance: number;
  retired_assets: number;
  total_it_asset_purchase_value: string;
  active_software_subscriptions: number;
  estimated_monthly_subscription_expenses: string;
  estimated_annual_subscription_expenses: string;
  subscriptions_renewing_within_30_days: number;
  assets_warranty_expiring_within_30_days: number;
  total_unused_software_licenses: number;
  estimated_monthly_unused_license_cost: string;
  reference_date_ist: string;
}

export interface BreakdownItem {
  label: string;
  count: number;
  value: string;
}

export interface UtilizationItem {
  id: number;
  subscription_name: string;
  service_provider: string;
  total_licenses: number;
  used_licenses: number;
  unused_licenses: number;
  utilization_pct: string;
  is_underutilized: boolean;
  estimated_monthly_unused_cost: string;
}

export interface DashboardExpenses {
  expenses_by_category: BreakdownItem[];
  expenses_by_provider: BreakdownItem[];
  assets_by_category: BreakdownItem[];
  assets_by_status: BreakdownItem[];
  license_utilization: UtilizationItem[];
}

export interface DashboardUpcoming {
  reference_date_ist: string;
  upcoming_renewals: Subscription[];
  expiring_warranties: Asset[];
}
