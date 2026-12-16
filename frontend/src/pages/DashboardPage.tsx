import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Laptop,
  CheckCircle2,
  Package,
  Wrench,
  IndianRupee,
  CreditCard,
  TrendingUp,
  CalendarClock,
  ShieldAlert,
  Users,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { api } from "../api/client";
import type { DashboardExpenses, DashboardSummary, DashboardUpcoming } from "../types";
import { formatDate, formatINR } from "../utils/format";
import { StatusBadge } from "../components/StatusBadge";
import { useToast } from "../components/Toast";

const CHART_COLORS = [
  "#ea580c",
  "#0d9488",
  "#d97706",
  "#78716c",
  "#c2410c",
  "#0284c7",
  "#65a30d",
  "#a8a29e",
];

export const DashboardPage: React.FC = () => {
  const { showToast } = useToast();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [expenses, setExpenses] = useState<DashboardExpenses | null>(null);
  const [upcoming, setUpcoming] = useState<DashboardUpcoming | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [renewingId, setRenewingId] = useState<number | null>(null);

  const loadDashboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const [s, e, u] = await Promise.all([
        api.getDashboardSummary(),
        api.getDashboardExpenses(),
        api.getDashboardUpcoming(),
      ]);
      setSummary(s);
      setExpenses(e);
      setUpcoming(u);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleQuickRenew = async (id: number, name: string) => {
    setRenewingId(id);
    try {
      await api.renewSubscription(id);
      showToast(`Renewed "${name}" to next billing cycle.`, "success");
      await loadDashboard();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Renewal failed", "error");
    } finally {
      setRenewingId(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-64 rounded bg-slate-200 animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="h-24 rounded-xl bg-white border border-slate-200 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !summary || !expenses || !upcoming) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-rose-900">
        <h2 className="font-semibold text-base">Unable to load dashboard</h2>
        <p className="text-sm mt-1">{error || "Unknown error occurred."}</p>
        <button
          onClick={loadDashboard}
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white hover:bg-rose-700"
        >
          Retry
        </button>
      </div>
    );
  }

  const metricCards = [
    {
      label: "Total IT Assets",
      value: summary.total_it_assets,
      icon: Laptop,
      accent: "text-orange-600 bg-orange-50",
    },
    {
      label: "Assigned Assets",
      value: summary.assigned_assets,
      icon: CheckCircle2,
      accent: "text-blue-600 bg-blue-50",
    },
    {
      label: "Available Assets",
      value: summary.available_assets,
      icon: Package,
      accent: "text-emerald-600 bg-emerald-50",
    },
    {
      label: "Assets Under Maintenance",
      value: summary.assets_under_maintenance,
      icon: Wrench,
      accent: "text-amber-600 bg-amber-50",
    },
    {
      label: "Total IT Asset Value",
      value: formatINR(summary.total_it_asset_purchase_value, true),
      icon: IndianRupee,
      accent: "text-slate-700 bg-slate-100",
    },
    {
      label: "Active Subscriptions",
      value: summary.active_software_subscriptions,
      icon: CreditCard,
      accent: "text-orange-600 bg-orange-50",
    },
    {
      label: "Est. Monthly SaaS Spend",
      value: formatINR(summary.estimated_monthly_subscription_expenses),
      icon: TrendingUp,
      accent: "text-emerald-600 bg-emerald-50",
    },
    {
      label: "Est. Annual SaaS Spend",
      value: formatINR(summary.estimated_annual_subscription_expenses, true),
      icon: TrendingUp,
      accent: "text-violet-600 bg-violet-50",
    },
    {
      label: "Renewing Within 30 Days",
      value: summary.subscriptions_renewing_within_30_days,
      icon: CalendarClock,
      accent: "text-amber-600 bg-amber-50",
    },
    {
      label: "Warranties Expiring (30d)",
      value: summary.assets_warranty_expiring_within_30_days,
      icon: ShieldAlert,
      accent: "text-rose-600 bg-rose-50",
    },
    {
      label: "Total Unused Licenses",
      value: summary.total_unused_software_licenses,
      icon: Users,
      accent: "text-slate-700 bg-slate-100",
    },
    {
      label: "Est. Monthly Unused Cost",
      value: formatINR(summary.estimated_monthly_unused_license_cost),
      icon: AlertTriangle,
      accent: "text-rose-600 bg-rose-50",
    },
  ];

  const categoryChartData = expenses.expenses_by_category.map((item) => ({
    name: item.label,
    monthlySpend: Number(item.value),
  }));

  const assetStatusData = expenses.assets_by_status.map((item) => ({
    name: item.label,
    value: item.count,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Technology Management Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Consolidated IT asset inventory, SaaS expenses, and 30-day alerts (IST:{" "}
            {formatDate(summary.reference_date_ist)})
          </p>
        </div>
        <button
          onClick={loadDashboard}
          className="inline-flex items-center gap-2 self-start rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 shadow-sm"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </button>
      </div>

      {/* 12 Summary Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {metricCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm flex items-start justify-between gap-3"
            >
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">
                  {card.label}
                </p>
                <p className="mt-1.5 text-xl font-bold text-slate-900">{card.value}</p>
              </div>
              <div className={`rounded-lg p-2.5 ${card.accent}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Monthly Subscription Expenses by Category */}
        <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">
            Monthly Subscription Expenses by Category (INR)
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Active subscriptions normalized to monthly equivalent cost
          </p>
          {categoryChartData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-slate-400">
              No active subscription expense data available.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryChartData} margin={{ top: 10, right: 16, left: 10, bottom: 20 }}>
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: "#475569" }}
                    interval={0}
                    angle={-15}
                    textAnchor="end"
                    height={50}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "#475569" }}
                    tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`}
                  />
                  <Tooltip
                    formatter={(value: number) => [formatINR(value), "Monthly Equivalent"]}
                  />
                  <Bar dataKey="monthlySpend" fill="#ea580c" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* IT Asset Distribution by Status */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">IT Assets by Status</h2>
          <p className="text-xs text-slate-500 mb-4">Current lifecycle distribution</p>
          {assetStatusData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-sm text-slate-400">
              No assets recorded yet.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={assetStatusData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="45%"
                    innerRadius={48}
                    outerRadius={78}
                    paddingAngle={3}
                    isAnimationActive={false}
                  >
                    {assetStatusData.map((_, idx) => (
                      <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* License Utilization Panel */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Software License Utilization
            </h2>
            <p className="text-xs text-slate-500">
              Subscriptions below 50% utilization are highlighted for seat optimization
            </p>
          </div>
          <Link
            to="/subscriptions"
            className="text-xs font-medium text-orange-600 hover:text-orange-700"
          >
            View all subscriptions →
          </Link>
        </div>

        {expenses.license_utilization.length === 0 ? (
          <p className="text-sm text-slate-500 py-4">No active subscriptions found.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {expenses.license_utilization.map((item) => {
              const pct = Number(item.utilization_pct);
              return (
                <div
                  key={item.id}
                  className={`rounded-lg border p-3.5 ${
                    item.is_underutilized
                      ? "border-amber-300 bg-amber-50/50"
                      : "border-slate-200 bg-slate-50/40"
                  }`}
                >
                  <div className="flex items-center justify-between text-sm">
                    <Link
                      to={`/subscriptions/${item.id}`}
                      className="font-semibold text-slate-900 hover:text-orange-600"
                    >
                      {item.subscription_name}
                    </Link>
                    <span
                      className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                        item.is_underutilized
                          ? "bg-amber-100 text-amber-800"
                          : "bg-emerald-100 text-emerald-800"
                      }`}
                    >
                      {pct.toFixed(1)}% used
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        item.is_underutilized ? "bg-amber-500" : "bg-orange-600"
                      }`}
                      style={{ width: `${Math.min(100, pct)}%` }}
                    />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                    <span>
                      {item.used_licenses} / {item.total_licenses} seats ({item.unused_licenses}{" "}
                      unused)
                    </span>
                    <span>
                      Est. unused cost: {formatINR(item.estimated_monthly_unused_cost)}/mo
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Upcoming Renewals & Warranty Expiries */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming Renewals */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Upcoming Subscription Renewals (30 Days)
              </h2>
              <p className="text-xs text-slate-500">Active subscriptions renewing soon in IST</p>
            </div>
          </div>
          {upcoming.upcoming_renewals.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              No active subscriptions renewing within the next 30 days.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500 uppercase">
                    <th className="py-2 pr-3">Subscription</th>
                    <th className="py-2 pr-3">Renewal Date</th>
                    <th className="py-2 pr-3">Cost</th>
                    <th className="py-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {upcoming.upcoming_renewals.map((sub) => (
                    <tr key={sub.id}>
                      <td className="py-2.5 pr-3">
                        <Link
                          to={`/subscriptions/${sub.id}`}
                          className="font-medium text-slate-900 hover:text-orange-600"
                        >
                          {sub.subscription_name}
                        </Link>
                        <div className="text-xs text-slate-500">
                          {sub.service_provider} • {sub.billing_cycle}
                        </div>
                      </td>
                      <td className="py-2.5 pr-3 text-slate-700">
                        {formatDate(sub.next_renewal_date)}
                      </td>
                      <td className="py-2.5 pr-3 font-medium text-slate-900">
                        {formatINR(sub.subscription_cost)}
                      </td>
                      <td className="py-2.5 text-right">
                        <button
                          onClick={() => handleQuickRenew(sub.id, sub.subscription_name)}
                          disabled={renewingId === sub.id}
                          className="rounded-md bg-orange-50 px-2.5 py-1 text-xs font-medium text-orange-700 hover:bg-orange-100 disabled:opacity-50"
                        >
                          {renewingId === sub.id ? "Renewing..." : "Renew"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Expiring Warranties */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Warranty Expiries (30 Days)
              </h2>
              <p className="text-xs text-slate-500">
                Non-retired IT assets with warranty expiring soon
              </p>
            </div>
          </div>
          {upcoming.expiring_warranties.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              No non-retired assets have warranties expiring within 30 days.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500 uppercase">
                    <th className="py-2 pr-3">Asset</th>
                    <th className="py-2 pr-3">Assignee</th>
                    <th className="py-2 pr-3">Expiry</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {upcoming.expiring_warranties.map((asset) => (
                    <tr key={asset.id}>
                      <td className="py-2.5 pr-3">
                        <Link
                          to={`/assets/${asset.id}`}
                          className="font-medium text-slate-900 hover:text-orange-600"
                        >
                          {asset.asset_name}
                        </Link>
                        <div className="text-xs text-slate-500">
                          {asset.asset_code} • {asset.brand}
                        </div>
                      </td>
                      <td className="py-2.5 pr-3 text-slate-600">
                        {asset.assigned_employee?.employee_name || "Unassigned"}
                      </td>
                      <td className="py-2.5 pr-3 text-rose-700 font-medium">
                        {formatDate(asset.warranty_expiry_date)}
                      </td>
                      <td className="py-2.5">
                        <StatusBadge status={asset.asset_status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
