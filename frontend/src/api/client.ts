import type {
  Asset,
  DashboardExpenses,
  DashboardSummary,
  DashboardUpcoming,
  Employee,
  Subscription,
} from "../types";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options?.headers || {}),
    },
    ...options,
  });

  if (!res.ok) {
    let message = `Request failed with status ${res.status}`;
    try {
      const data = await res.json();
      if (typeof data.detail === "string") {
        message = data.detail;
      } else if (Array.isArray(data.detail) && data.detail.length > 0) {
        message = data.detail.map((d: { msg?: string }) => d.msg || "Validation error").join("; ");
      }
    } catch {
      // ignore json parse error
    }
    throw new ApiError(message, res.status);
  }

  return res.json() as Promise<T>;
}

function buildQuery(params: Record<string, string | number | undefined | null>): string {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== "") {
      search.append(key, String(val));
    }
  });
  const qs = search.toString();
  return qs ? `?${qs}` : "";
}

export const api = {
  // Dashboard
  getDashboardSummary: () => request<DashboardSummary>("/dashboard/summary"),
  getDashboardExpenses: () => request<DashboardExpenses>("/dashboard/expenses"),
  getDashboardUpcoming: () => request<DashboardUpcoming>("/dashboard/upcoming-renewals"),

  // Employees
  getEmployees: (params?: { department?: string; status?: string; search?: string }) =>
    request<Employee[]>(`/employees${buildQuery(params || {})}`),
  getEmployee: (id: number) => request<Employee>(`/employees/${id}`),
  createEmployee: (data: {
    employee_id: string;
    employee_name: string;
    email: string;
    department: string;
    employment_status: string;
  }) => request<Employee>("/employees", { method: "POST", body: JSON.stringify(data) }),
  updateEmployee: (
    id: number,
    data: Partial<{
      employee_id: string;
      employee_name: string;
      email: string;
      department: string;
      employment_status: string;
    }>
  ) => request<Employee>(`/employees/${id}`, { method: "PATCH", body: JSON.stringify(data) }),

  // Assets
  getAssets: (params?: {
    category?: string;
    status?: string;
    assigned_employee_id?: number | string;
    search?: string;
    sort_by?: string;
    sort_order?: string;
  }) => request<Asset[]>(`/assets${buildQuery(params || {})}`),
  getAsset: (id: number) => request<Asset>(`/assets/${id}`),
  createAsset: (data: {
    asset_code: string;
    asset_name: string;
    asset_category: string;
    brand: string;
    model: string;
    serial_number: string;
    purchase_date: string;
    purchase_price: number;
    warranty_expiry_date: string;
    notes?: string | null;
  }) => request<Asset>("/assets", { method: "POST", body: JSON.stringify(data) }),
  updateAsset: (id: number, data: Record<string, unknown>) =>
    request<Asset>(`/assets/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  assignAsset: (id: number, employee_id: number, notes?: string) =>
    request<Asset>(`/assets/${id}/assign`, {
      method: "POST",
      body: JSON.stringify({ employee_id, notes }),
    }),
  unassignAsset: (id: number, notes?: string) =>
    request<Asset>(`/assets/${id}/unassign`, {
      method: "POST",
      body: JSON.stringify({ notes }),
    }),

  // Subscriptions
  getSubscriptions: (params?: {
    category?: string;
    status?: string;
    billing_cycle?: string;
    search?: string;
  }) => request<Subscription[]>(`/subscriptions${buildQuery(params || {})}`),
  getSubscription: (id: number) => request<Subscription>(`/subscriptions/${id}`),
  createSubscription: (data: {
    subscription_name: string;
    service_provider: string;
    subscription_category: string;
    subscription_cost: number;
    billing_cycle: string;
    subscription_start_date: string;
    next_renewal_date: string;
    total_licenses: number;
    used_licenses: number;
    subscription_status: string;
    auto_renewal: boolean;
    notes?: string | null;
  }) => request<Subscription>("/subscriptions", { method: "POST", body: JSON.stringify(data) }),
  updateSubscription: (id: number, data: Record<string, unknown>) =>
    request<Subscription>(`/subscriptions/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  renewSubscription: (id: number) =>
    request<Subscription>(`/subscriptions/${id}/renew`, { method: "POST" }),
};
