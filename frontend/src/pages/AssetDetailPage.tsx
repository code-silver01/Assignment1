import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, UserPlus, UserMinus, Save } from "lucide-react";
import { api } from "../api/client";
import {
  ASSET_CATEGORIES,
  type Asset,
  type AssetCategory,
  type AssetStatus,
  type Employee,
} from "../types";
import { formatDate, formatINR } from "../utils/format";
import { StatusBadge } from "../components/StatusBadge";
import { useToast } from "../components/Toast";

export const AssetDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { showToast } = useToast();

  const [asset, setAsset] = useState<Asset | null>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editForm, setEditForm] = useState({
    asset_name: "",
    asset_category: "Laptop" as AssetCategory,
    brand: "",
    model: "",
    serial_number: "",
    purchase_date: "",
    purchase_price: "",
    warranty_expiry_date: "",
    asset_status: "Available" as AssetStatus,
    notes: "",
  });
  const [saving, setSaving] = useState(false);
  const [assignEmpId, setAssignEmpId] = useState("");
  const [assigning, setAssigning] = useState(false);

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [assetData, empData] = await Promise.all([
        api.getAsset(Number(id)),
        api.getEmployees({ status: "Active" }),
      ]);
      setAsset(assetData);
      setEmployees(empData);
      setEditForm({
        asset_name: assetData.asset_name,
        asset_category: assetData.asset_category,
        brand: assetData.brand,
        model: assetData.model,
        serial_number: assetData.serial_number,
        purchase_date: assetData.purchase_date,
        purchase_price: String(assetData.purchase_price),
        warranty_expiry_date: assetData.warranty_expiry_date,
        asset_status: assetData.asset_status,
        notes: assetData.notes || "",
      });
      if (empData.length > 0 && !assignEmpId) {
        setAssignEmpId(String(empData[0].id));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load asset details");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!asset) return;

    const price = Number(editForm.purchase_price);
    if (!Number.isFinite(price) || price <= 0) {
      showToast("Purchase price must be greater than zero.", "error");
      return;
    }
    if (editForm.warranty_expiry_date < editForm.purchase_date) {
      showToast("Warranty expiry date cannot be earlier than purchase date.", "error");
      return;
    }

    setSaving(true);
    try {
      await api.updateAsset(asset.id, {
        ...editForm,
        purchase_price: price,
        notes: editForm.notes || null,
      });
      showToast("Asset details updated.", "success");
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update asset", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleAssign = async () => {
    if (!asset || !assignEmpId) return;
    setAssigning(true);
    try {
      await api.assignAsset(asset.id, Number(assignEmpId));
      showToast("Asset assigned successfully.", "success");
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Assignment failed", "error");
    } finally {
      setAssigning(false);
    }
  };

  const handleUnassign = async () => {
    if (!asset) return;
    setAssigning(true);
    try {
      await api.unassignAsset(asset.id);
      showToast("Asset unassigned and marked Available.", "success");
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Unassign failed", "error");
    } finally {
      setAssigning(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading asset details...</div>;
  }

  if (error || !asset) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-rose-900">
        <p className="font-semibold">{error || "Asset not found"}</p>
        <Link to="/assets" className="mt-3 inline-block text-sm text-indigo-600 underline">
          Back to IT Assets
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/assets"
            className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-bold text-slate-900">{asset.asset_name}</h1>
              <StatusBadge status={asset.asset_status} />
            </div>
            <p className="text-sm text-slate-500">
              {asset.asset_code} • {asset.brand} {asset.model} • Serial: {asset.serial_number}
            </p>
          </div>
        </div>
        <div className="text-sm text-right">
          <div className="text-slate-500">Purchase Value</div>
          <div className="text-lg font-bold text-slate-900">{formatINR(asset.purchase_price)}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 columns: Edit Asset Details */}
        <form
          onSubmit={handleUpdate}
          className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
        >
          <h2 className="text-base font-semibold text-slate-900">Asset Specifications & Status</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Asset Name</label>
              <input
                type="text"
                required
                value={editForm.asset_name}
                onChange={(e) => setEditForm({ ...editForm, asset_name: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
              <select
                value={editForm.asset_category}
                onChange={(e) =>
                  setEditForm({ ...editForm, asset_category: e.target.value as AssetCategory })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {ASSET_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Brand</label>
              <input
                type="text"
                required
                value={editForm.brand}
                onChange={(e) => setEditForm({ ...editForm, brand: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Model</label>
              <input
                type="text"
                required
                value={editForm.model}
                onChange={(e) => setEditForm({ ...editForm, model: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Serial Number
              </label>
              <input
                type="text"
                required
                value={editForm.serial_number}
                onChange={(e) => setEditForm({ ...editForm, serial_number: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Purchase Price (INR ₹)
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={editForm.purchase_price}
                onChange={(e) => setEditForm({ ...editForm, purchase_price: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Purchase Date
              </label>
              <input
                type="date"
                required
                value={editForm.purchase_date}
                onChange={(e) => setEditForm({ ...editForm, purchase_date: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Warranty Expiry Date
              </label>
              <input
                type="date"
                required
                value={editForm.warranty_expiry_date}
                onChange={(e) =>
                  setEditForm({ ...editForm, warranty_expiry_date: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Asset Status</label>
              <select
                value={editForm.asset_status}
                onChange={(e) =>
                  setEditForm({ ...editForm, asset_status: e.target.value as AssetStatus })
                }
                disabled={asset.asset_status === "Assigned"}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white disabled:bg-slate-100"
              >
                <option value="Available">Available</option>
                {asset.asset_status === "Assigned" && <option value="Assigned">Assigned</option>}
                <option value="Under Maintenance">Under Maintenance</option>
                <option value="Retired">Retired</option>
              </select>
              {asset.asset_status === "Assigned" && (
                <p className="text-[11px] text-slate-500 mt-1">
                  Unassign the asset first to change its status.
                </p>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Additional Notes
            </label>
            <textarea
              rows={3}
              value={editForm.notes}
              onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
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

        {/* Right column: Assignment & History */}
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
            <h2 className="text-base font-semibold text-slate-900">Employee Assignment</h2>
            {asset.assigned_employee ? (
              <div className="space-y-3">
                <div className="rounded-lg bg-blue-50 border border-blue-200 p-3.5 text-sm">
                  <div className="font-semibold text-blue-950">
                    {asset.assigned_employee.employee_name}
                  </div>
                  <div className="text-xs text-blue-800 mt-0.5">
                    {asset.assigned_employee.employee_id} • {asset.assigned_employee.department}
                  </div>
                  <div className="text-xs text-blue-700 mt-0.5">
                    {asset.assigned_employee.email}
                  </div>
                </div>
                <button
                  onClick={handleUnassign}
                  disabled={assigning}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-amber-600 px-4 py-2 text-sm font-medium text-white hover:bg-amber-700 disabled:opacity-50"
                >
                  <UserMinus className="h-4 w-4" />
                  {assigning ? "Unassigning..." : "Unassign Asset"}
                </button>
              </div>
            ) : asset.asset_status === "Available" ? (
              <div className="space-y-3">
                <select
                  value={assignEmpId}
                  onChange={(e) => setAssignEmpId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="">Select active employee...</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.employee_name} ({emp.department})
                    </option>
                  ))}
                </select>
                <button
                  onClick={handleAssign}
                  disabled={assigning || !assignEmpId}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  <UserPlus className="h-4 w-4" />
                  {assigning ? "Assigning..." : "Assign to Employee"}
                </button>
              </div>
            ) : (
              <div className="rounded-lg bg-slate-100 p-3 text-xs text-slate-600">
                Assets with status <strong>{asset.asset_status}</strong> cannot be assigned. Change
                status to <strong>Available</strong> first.
              </div>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-semibold text-slate-900 mb-3">Assignment History</h2>
            {!asset.assignment_history || asset.assignment_history.length === 0 ? (
              <p className="text-xs text-slate-500">No assignment activity recorded yet.</p>
            ) : (
              <ul className="space-y-3">
                {asset.assignment_history.map((item) => (
                  <li key={item.id} className="text-xs border-l-2 border-indigo-200 pl-3">
                    <div className="font-medium text-slate-900">
                      {item.action} {item.employee_name ? `— ${item.employee_name}` : ""}
                    </div>
                    <div className="text-slate-500">{formatDate(item.action_date)}</div>
                    {item.notes && <div className="text-slate-600 mt-0.5">{item.notes}</div>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
