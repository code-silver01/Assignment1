import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { api } from "../api/client";
import {
  BILLING_CYCLES,
  SUBSCRIPTION_CATEGORIES,
  SUBSCRIPTION_STATUSES,
  type BillingCycle,
  type SubscriptionCategory,
  type SubscriptionStatus,
} from "../types";
import { useToast } from "../components/Toast";

export const SubscriptionCreatePage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [form, setForm] = useState({
    subscription_name: "",
    service_provider: "",
    subscription_category: "Productivity Software" as SubscriptionCategory,
    subscription_cost: "",
    billing_cycle: "Monthly" as BillingCycle,
    subscription_start_date: "",
    next_renewal_date: "",
    total_licenses: "10",
    used_licenses: "0",
    subscription_status: "Active" as SubscriptionStatus,
    auto_renewal: true,
    notes: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cost = Number(form.subscription_cost);
    const total = Number(form.total_licenses);
    const used = Number(form.used_licenses);

    if (!Number.isFinite(cost) || cost <= 0) {
      setError("Subscription cost must be greater than zero.");
      return;
    }
    if (!Number.isInteger(total) || total <= 0) {
      setError("Number of licenses must be a whole number greater than zero.");
      return;
    }
    if (!Number.isInteger(used) || used < 0 || used > total) {
      setError("Used licenses cannot exceed purchased licenses.");
      return;
    }
    if (form.next_renewal_date < form.subscription_start_date) {
      setError("Next renewal date cannot be earlier than subscription start date.");
      return;
    }

    setSubmitting(true);
    try {
      const created = await api.createSubscription({
        subscription_name: form.subscription_name,
        service_provider: form.service_provider,
        subscription_category: form.subscription_category,
        subscription_cost: cost,
        billing_cycle: form.billing_cycle,
        subscription_start_date: form.subscription_start_date,
        next_renewal_date: form.next_renewal_date,
        total_licenses: total,
        used_licenses: used,
        subscription_status: form.subscription_status,
        auto_renewal: form.auto_renewal,
        notes: form.notes || null,
      });
      showToast("Subscription registered successfully.", "success");
      navigate(`/subscriptions/${created.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create subscription");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link
          to="/subscriptions"
          className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Add Software Subscription</h1>
          <p className="text-sm text-slate-500">
            Register a recurring SaaS, cloud, or developer tool subscription (INR)
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-5"
      >
        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Subscription Name *
            </label>
            <input
              type="text"
              required
              value={form.subscription_name}
              onChange={(e) => setForm({ ...form, subscription_name: e.target.value })}
              placeholder="Google Workspace Business"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Service Provider *
            </label>
            <input
              type="text"
              required
              value={form.service_provider}
              onChange={(e) => setForm({ ...form, service_provider: e.target.value })}
              placeholder="Google"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Category *</label>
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
              Subscription Cost (INR ₹) *
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              required
              value={form.subscription_cost}
              onChange={(e) => setForm({ ...form, subscription_cost: e.target.value })}
              placeholder="15000"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Billing Cycle *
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
            <label className="block text-xs font-medium text-slate-700 mb-1">Status *</label>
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
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Start Date *
            </label>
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
              Next Renewal Date *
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
              Purchased Licenses *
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
              Used Licenses *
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

        <div className="flex items-center gap-2">
          <input
            id="auto-renewal"
            type="checkbox"
            checked={form.auto_renewal}
            onChange={(e) => setForm({ ...form, auto_renewal: e.target.checked })}
            className="h-4 w-4 rounded border-slate-300 text-orange-600 focus:ring-orange-500"
          />
          <label htmlFor="auto-renewal" className="text-sm text-slate-700">
            Auto-Renewal Enabled (informational)
          </label>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Additional Notes</label>
          <textarea
            rows={3}
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Link
            to="/subscriptions"
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-orange-600 px-5 py-2 text-sm font-medium text-white hover:bg-orange-700 disabled:opacity-50"
          >
            {submitting ? "Saving..." : "Create Subscription"}
          </button>
        </div>
      </form>
    </div>
  );
};
