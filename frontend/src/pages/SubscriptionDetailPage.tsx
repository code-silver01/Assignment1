import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, RefreshCw, Save, AlertTriangle } from "lucide-react";
import { api } from "../api/client";
import {
  BILLING_CYCLES,
  SUBSCRIPTION_CATEGORIES,
  SUBSCRIPTION_STATUSES,
  type BillingCycle,
  type Subscription,
  type SubscriptionCategory,
  type SubscriptionStatus,
} from "../types";
import { formatDate, formatINR } from "../utils/format";
import { StatusBadge } from "../components/StatusBadge";
import { useToast } from "../components/Toast";

export const SubscriptionDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { showToast } = useToast();

  const [sub, setSub] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [renewing, setRenewing] = useState(false);

  const [form, setForm] = useState({
    subscription_name: "",
    service_provider: "",
    subscription_category: "Productivity Software" as SubscriptionCategory,
    subscription_cost: "",
    billing_cycle: "Monthly" as BillingCycle,
    subscription_start_date: "",
    next_renewal_date: "",
    total_licenses: "1",
    used_licenses: "0",
    subscription_status: "Active" as SubscriptionStatus,
    auto_renewal: true,
    notes: "",
  });

  const loadSubscription = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api.getSubscription(Number(id));
      setSub(data);
      setForm({
        subscription_name: data.subscription_name,
        service_provider: data.service_provider,
        subscription_category: data.subscription_category,
        subscription_cost: String(data.subscription_cost),
        billing_cycle: data.billing_cycle,
        subscription_start_date: data.subscription_start_date,
        next_renewal_date: data.next_renewal_date,
        total_licenses: String(data.total_licenses),
        used_licenses: String(data.used_licenses),
        subscription_status: data.subscription_status,
        auto_renewal: data.auto_renewal,
        notes: data.notes || "",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load subscription");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSubscription();
  }, [id]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sub) return;

    const cost = Number(form.subscription_cost);
    const total = Number(form.total_licenses);
    const used = Number(form.used_licenses);

    if (!Number.isFinite(cost) || cost <= 0) {
      showToast("Subscription cost must be greater than zero.", "error");
      return;
    }
    if (!Number.isInteger(total) || total <= 0) {
      showToast("Purchased licenses must be greater than zero.", "error");
      return;
    }
    if (!Number.isInteger(used) || used < 0 || used > total) {
      showToast("Used licenses cannot exceed purchased licenses.", "error");
      return;
    }
    if (form.next_renewal_date < form.subscription_start_date) {
      showToast("Next renewal date cannot be earlier than start date.", "error");
      return;
    }

    setSaving(true);
    try {
      await api.updateSubscription(sub.id, {
        ...form,
        subscription_cost: cost,
        total_licenses: total,
        used_licenses: used,
        notes: form.notes || null,
      });
      showToast("Subscription updated successfully.", "success");
      await loadSubscription();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Update failed", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleRenew = async () => {
    if (!sub) return;
    setRenewing(true);
    try {
      const updated = await api.renewSubscription(sub.id);
      showToast(
        `Renewed! Next renewal date updated to ${formatDate(updated.next_renewal_date)}.`,
        "success"
      );
      await loadSubscription();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Renewal failed", "error");
    } finally {
      setRenewing(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading subscription...</div>;
  }

  if (error || !sub) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-rose-900">
        <p className="font-semibold">{error || "Subscription not found"}</p>
        <Link to="/subscriptions" className="mt-3 inline-block text-sm text-indigo-600 underline">
          Back to Subscriptions
        </Link>
      </div>
    );
  }

  const pct = Number(sub.license_utilization_pct);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/subscriptions"
            className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-bold text-slate-900">{sub.subscription_name}</h1>
              <StatusBadge status={sub.subscription_status} />
            </div>
            <p className="text-sm text-slate-500">
              {sub.service_provider} • {sub.subscription_category} • {sub.billing_cycle}
            </p>
          </div>
        </div>
        {sub.subscription_status === "Active" && (
          <button
            onClick={handleRenew}
            disabled={renewing}
            className="inline-flex items-center gap-2 self-start rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-700 shadow-sm disabled:opacity-50"
          >
            <RefreshCw className="h-4 w-4" />
            {renewing ? "Renewing..." : "Renew Subscription"}
          </button>
        )}
      </div>

      {/* Cost & Utilization Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-medium text-slate-500 uppercase">Monthly Equivalent</div>
          <div className="mt-1 text-xl font-bold text-slate-900">
            {formatINR(sub.monthly_equivalent_cost)}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-medium text-slate-500 uppercase">Annual Equivalent</div>
          <div className="mt-1 text-xl font-bold text-slate-900">
            {formatINR(sub.annual_equivalent_cost)}
          </div>
        </div>
        <div
          className={`rounded-xl border p-4 shadow-sm ${
            sub.is_underutilized ? "border-amber-300 bg-amber-50/50" : "border-slate-200 bg-white"
          }`}
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 uppercase">
            <span>License Utilization</span>
            {sub.is_underutilized && <AlertTriangle className="h-4 w-4 text-amber-600" />}
          </div>
          <div className="mt-1 text-xl font-bold text-slate-900">
            {pct.toFixed(1)}% ({sub.used_licenses}/{sub.total_licenses})
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-medium text-slate-500 uppercase">
            Est. Monthly Unused Cost
          </div>
          <div className="mt-1 text-xl font-bold text-rose-700">
            {formatINR(sub.estimated_monthly_unused_cost)}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Edit Form */}
        <form
          onSubmit={handleUpdate}
          className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
        >
          <h2 className="text-base font-semibold text-slate-900">Subscription Settings</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Subscription Name
              </label>
              <input
                type="text"
                required
                value={form.subscription_name}
                onChange={(e) => setForm({ ...form, subscription_name: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Service Provider
              </label>
              <input
                type="text"
                required
                value={form.service_provider}
                onChange={(e) => setForm({ ...form, service_provider: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
              <select
                value={form.subscription_category}
                onChange={(e) =>
                  setForm({
                    ...form,
                    subscription_category: e.target.value as SubscriptionCategory,
                  })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {SUBSCRIPTION_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Subscription Cost (INR ₹)
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={form.subscription_cost}
                onChange={(e) => setForm({ ...form, subscription_cost: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Billing Cycle
              </label>
              <select
                value={form.billing_cycle}
                onChange={(e) =>
                  setForm({ ...form, billing_cycle: e.target.value as BillingCycle })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {BILLING_CYCLES.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
              <select
                value={form.subscription_status}
                onChange={(e) =>
                  setForm({
                    ...form,
                    subscription_status: e.target.value as SubscriptionStatus,
                  })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {SUBSCRIPTION_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Start Date</label>
              <input
                type="date"
                required
                value={form.subscription_start_date}
                onChange={(e) =>
                  setForm({ ...form, subscription_start_date: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Next Renewal Date
              </label>
              <input
                type="date"
                required
                value={form.next_renewal_date}
                onChange={(e) => setForm({ ...form, next_renewal_date: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Purchased Licenses
              </label>
              <input
                type="number"
                min="1"
                required
                value={form.total_licenses}
                onChange={(e) => setForm({ ...form, total_licenses: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Used Licenses
              </label>
              <input
                type="number"
                min="0"
                required
                value={form.used_licenses}
                onChange={(e) => setForm({ ...form, used_licenses: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              id="detail-auto-renewal"
              type="checkbox"
              checked={form.auto_renewal}
              onChange={(e) => setForm({ ...form, auto_renewal: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600"
            />
            <label htmlFor="detail-auto-renewal" className="text-sm text-slate-700">
              Auto-Renewal Enabled
            </label>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Additional Notes
            </label>
            <textarea
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>

        {/* Renewal History */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900 mb-3">Renewal History</h2>
          {!sub.renewal_history || sub.renewal_history.length === 0 ? (
            <p className="text-xs text-slate-500">
              No manual renewals recorded yet. Use &ldquo;Renew Subscription&rdquo; to advance the
              billing cycle.
            </p>
          ) : (
            <ul className="space-y-3">
              {sub.renewal_history.map((item) => (
                <li key={item.id} className="text-xs border-l-2 border-emerald-300 pl-3">
                  <div className="font-medium text-slate-900">
                    {formatDate(item.previous_renewal_date)} → {formatDate(item.new_renewal_date)}
                  </div>
                  <div className="text-slate-600">Cost: {formatINR(item.renewed_cost)}</div>
                  <div className="text-slate-400">Renewed on {formatDate(item.renewed_at)}</div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
