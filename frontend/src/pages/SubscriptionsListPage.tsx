import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Search, RefreshCw, Download, AlertTriangle } from "lucide-react";
import { api } from "../api/client";
import {
  BILLING_CYCLES,
  SUBSCRIPTION_CATEGORIES,
  SUBSCRIPTION_STATUSES,
  type Subscription,
} from "../types";
import { exportToCsv, formatDate, formatINR } from "../utils/format";
import { StatusBadge } from "../components/StatusBadge";
import { useToast } from "../components/Toast";

export const SubscriptionsListPage: React.FC = () => {
  const { showToast } = useToast();
  const [subs, setSubs] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [cycleFilter, setCycleFilter] = useState("");
  const [renewingId, setRenewingId] = useState<number | null>(null);

  const fetchSubscriptions = async () => {
    setLoading(true);
    try {
      const data = await api.getSubscriptions({
        category: categoryFilter || undefined,
        status: statusFilter || undefined,
        billing_cycle: cycleFilter || undefined,
        search: search || undefined,
      });
      setSubs(data);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load subscriptions", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubscriptions();
  }, [categoryFilter, statusFilter, cycleFilter]);

  const handleRenew = async (sub: Subscription) => {
    setRenewingId(sub.id);
    try {
      const updated = await api.renewSubscription(sub.id);
      showToast(
        `Renewed ${sub.subscription_name}. Next renewal: ${formatDate(updated.next_renewal_date)}`,
        "success"
      );
      await fetchSubscriptions();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to renew subscription", "error");
    } finally {
      setRenewingId(null);
    }
  };

  const handleExport = () => {
    exportToCsv(
      "software-subscriptions.csv",
      [
        "Subscription Name",
        "Service Provider",
        "Category",
        "Cost (INR)",
        "Billing Cycle",
        "Monthly Equivalent (INR)",
        "Annual Equivalent (INR)",
        "Next Renewal Date",
        "Used Licenses",
        "Total Licenses",
        "Utilization %",
        "Status",
      ],
      subs.map((s) => [
        s.subscription_name,
        s.service_provider,
        s.subscription_category,
        s.subscription_cost,
        s.billing_cycle,
        s.monthly_equivalent_cost,
        s.annual_equivalent_cost,
        s.next_renewal_date,
        s.used_licenses,
        s.total_licenses,
        s.license_utilization_pct,
        s.subscription_status,
      ])
    );
    showToast("Exported subscriptions to CSV.", "success");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Software Subscriptions</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track SaaS renewals, INR recurring expenses, and license utilization
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <Link
            to="/subscriptions/new"
            className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-orange-700 shadow-sm"
          >
            <Plus className="h-4 w-4" />
            Add Subscription
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && fetchSubscriptions()}
            placeholder="Search subscription or provider..."
            className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-orange-500 focus:outline-none"
        >
          <option value="">All Categories</option>
          {SUBSCRIPTION_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={cycleFilter}
          onChange={(e) => setCycleFilter(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-orange-500 focus:outline-none"
        >
          <option value="">All Billing Cycles</option>
          {BILLING_CYCLES.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-orange-500 focus:outline-none"
          >
            <option value="">All Statuses</option>
            {SUBSCRIPTION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <button
            onClick={fetchSubscriptions}
            className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Go
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading subscriptions...</div>
        ) : subs.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-700">No subscriptions found</p>
            <p className="text-xs text-slate-500 mt-1">
              Adjust your filters or add a new software subscription.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Subscription</th>
                  <th className="px-4 py-3">Provider</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Cost</th>
                  <th className="px-4 py-3">Billing Cycle</th>
                  <th className="px-4 py-3">Next Renewal</th>
                  <th className="px-4 py-3">License Utilization</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {subs.map((sub) => {
                  const pct = Number(sub.license_utilization_pct);
                  return (
                    <tr
                      key={sub.id}
                      className={`hover:bg-slate-50/80 ${
                        sub.is_underutilized && sub.subscription_status === "Active"
                          ? "bg-amber-50/40"
                          : ""
                      }`}
                    >
                      <td className="px-4 py-3">
                        <Link
                          to={`/subscriptions/${sub.id}`}
                          className="font-medium text-slate-900 hover:text-orange-600"
                        >
                          {sub.subscription_name}
                        </Link>
                        <div className="text-xs text-slate-400">
                          {formatINR(sub.monthly_equivalent_cost)}/mo eq.
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-700">{sub.service_provider}</td>
                      <td className="px-4 py-3 text-slate-600">{sub.subscription_category}</td>
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {formatINR(sub.subscription_cost)}
                      </td>
                      <td className="px-4 py-3 text-slate-700">{sub.billing_cycle}</td>
                      <td className="px-4 py-3">
                        <span
                          className={
                            sub.renewing_soon ? "font-medium text-amber-700" : "text-slate-700"
                          }
                        >
                          {formatDate(sub.next_renewal_date)}
                        </span>
                      </td>
                      <td className="px-4 py-3 min-w-[160px]">
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="text-slate-700">
                            {sub.used_licenses}/{sub.total_licenses} ({pct.toFixed(0)}%)
                          </span>
                          {sub.is_underutilized && (
                            <span
                              className="inline-flex items-center gap-0.5 text-amber-700 font-medium"
                              title="Utilization below 50%"
                            >
                              <AlertTriangle className="h-3 w-3" />
                              Low
                            </span>
                          )}
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              sub.is_underutilized ? "bg-amber-500" : "bg-emerald-500"
                            }`}
                            style={{ width: `${Math.min(100, pct)}%` }}
                          />
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={sub.subscription_status} />
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                        {sub.subscription_status === "Active" && (
                          <button
                            onClick={() => handleRenew(sub)}
                            disabled={renewingId === sub.id}
                            className="inline-flex items-center gap-1 rounded-md bg-orange-50 px-2.5 py-1 text-xs font-medium text-orange-700 hover:bg-orange-100 disabled:opacity-50"
                          >
                            <RefreshCw className="h-3 w-3" />
                            {renewingId === sub.id ? "Renewing..." : "Renew"}
                          </button>
                        )}
                        <Link
                          to={`/subscriptions/${sub.id}`}
                          className="inline-flex items-center rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
