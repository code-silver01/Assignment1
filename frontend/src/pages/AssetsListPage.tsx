import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Search, Download, UserPlus, UserMinus, ArrowUpDown } from "lucide-react";
import { api } from "../api/client";
import { ASSET_CATEGORIES, ASSET_STATUSES, type Asset, type Employee } from "../types";
import { exportToCsv, formatDate, formatINR } from "../utils/format";
import { StatusBadge } from "../components/StatusBadge";
import { useToast } from "../components/Toast";

export const AssetsListPage: React.FC = () => {
  const { showToast } = useToast();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [employeeFilter, setEmployeeFilter] = useState("");
  const [sortBy, setSortBy] = useState<"created_at" | "purchase_price" | "purchase_date">("created_at");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  const [assignModalAsset, setAssignModalAsset] = useState<Asset | null>(null);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>("");
  const [assigning, setAssigning] = useState(false);

  const fetchAssets = async () => {
    setLoading(true);
    try {
      const data = await api.getAssets({
        category: categoryFilter || undefined,
        status: statusFilter || undefined,
        assigned_employee_id: employeeFilter || undefined,
        search: search || undefined,
        sort_by: sortBy,
        sort_order: sortOrder,
      });
      setAssets(data);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to load IT assets", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    api.getEmployees().then(setEmployees).catch(() => {});
  }, []);

  useEffect(() => {
    fetchAssets();
  }, [categoryFilter, statusFilter, employeeFilter, sortBy, sortOrder]);

  const activeEmployees = employees.filter((e) => e.employment_status === "Active");

  const handleAssignSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignModalAsset || !selectedEmployeeId) return;
    setAssigning(true);
    try {
      await api.assignAsset(assignModalAsset.id, Number(selectedEmployeeId));
      showToast(`Assigned ${assignModalAsset.asset_name} successfully.`, "success");
      setAssignModalAsset(null);
      setSelectedEmployeeId("");
      await fetchAssets();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Assignment failed", "error");
    } finally {
      setAssigning(false);
    }
  };

  const handleQuickUnassign = async (asset: Asset) => {
    try {
      await api.unassignAsset(asset.id);
      showToast(`Unassigned ${asset.asset_name}. Status is now Available.`, "success");
      await fetchAssets();
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Unassign failed", "error");
    }
  };

  const handleExport = () => {
    exportToCsv(
      "it-assets.csv",
      [
        "Asset ID",
        "Asset Name",
        "Category",
        "Brand",
        "Model",
        "Serial Number",
        "Purchase Date",
        "Purchase Price (INR)",
        "Warranty Expiry",
        "Status",
        "Assigned Employee",
      ],
      assets.map((a) => [
        a.asset_code,
        a.asset_name,
        a.asset_category,
        a.brand,
        a.model,
        a.serial_number,
        a.purchase_date,
        a.purchase_price,
        a.warranty_expiry_date,
        a.asset_status,
        a.assigned_employee?.employee_name || "Unassigned",
      ])
    );
    showToast("Exported IT assets to CSV.", "success");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">IT Asset Inventory</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Track company-owned hardware, warranties, and employee assignments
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
            to="/assets/new"
            className="inline-flex items-center gap-2 rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-orange-700 shadow-sm"
          >
            <Plus className="h-4 w-4" />
            Register Asset
          </Link>
        </div>
      </div>

      {/* Filters & Sorting */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && fetchAssets()}
            placeholder="Search name, Asset ID, or serial..."
            className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-orange-500 focus:outline-none"
        >
          <option value="">All Categories</option>
          {ASSET_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-orange-500 focus:outline-none"
        >
          <option value="">All Statuses</option>
          {ASSET_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select
          value={employeeFilter}
          onChange={(e) => setEmployeeFilter(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-orange-500 focus:outline-none"
        >
          <option value="">All Employees</option>
          {employees.map((emp) => (
            <option key={emp.id} value={emp.id}>
              {emp.employee_name}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <select
            value={`${sortBy}:${sortOrder}`}
            onChange={(e) => {
              const [field, ord] = e.target.value.split(":") as [
                "created_at" | "purchase_price" | "purchase_date",
                "asc" | "desc",
              ];
              setSortBy(field);
              setSortOrder(ord);
            }}
            className="flex-1 rounded-lg border border-slate-300 px-2.5 py-2 text-sm bg-white focus:border-orange-500 focus:outline-none"
          >
            <option value="created_at:desc">Newest First</option>
            <option value="purchase_price:desc">Price: High → Low</option>
            <option value="purchase_price:asc">Price: Low → High</option>
            <option value="purchase_date:desc">Purchase: Newest</option>
            <option value="purchase_date:asc">Purchase: Oldest</option>
          </select>
          <button
            onClick={fetchAssets}
            className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800"
            title="Apply search"
          >
            <ArrowUpDown className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading IT assets...</div>
        ) : assets.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-700">No IT assets found</p>
            <p className="text-xs text-slate-500 mt-1">
              Adjust your filters or register a new IT asset.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Asset ID</th>
                  <th className="px-4 py-3">Asset Name</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Brand</th>
                  <th className="px-4 py-3">Purchase Price</th>
                  <th className="px-4 py-3">Assigned Employee</th>
                  <th className="px-4 py-3">Warranty Expiry</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {assets.map((asset) => (
                  <tr key={asset.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3 font-mono text-xs font-medium text-slate-700">
                      <Link to={`/assets/${asset.id}`} className="hover:text-orange-600">
                        {asset.asset_code}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        to={`/assets/${asset.id}`}
                        className="font-medium text-slate-900 hover:text-orange-600"
                      >
                        {asset.asset_name}
                      </Link>
                      <div className="text-xs text-slate-400">{asset.serial_number}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{asset.asset_category}</td>
                    <td className="px-4 py-3 text-slate-600">{asset.brand}</td>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {formatINR(asset.purchase_price)}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {asset.assigned_employee ? (
                        <span>{asset.assigned_employee.employee_name}</span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={
                          asset.warranty_expiring_soon ? "text-rose-600 font-medium" : "text-slate-600"
                        }
                      >
                        {formatDate(asset.warranty_expiry_date)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={asset.asset_status} />
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                      {asset.asset_status === "Available" && (
                        <button
                          onClick={() => {
                            setAssignModalAsset(asset);
                            setSelectedEmployeeId(
                              activeEmployees[0] ? String(activeEmployees[0].id) : ""
                            );
                          }}
                          className="inline-flex items-center gap-1 rounded-md bg-orange-50 px-2.5 py-1 text-xs font-medium text-orange-700 hover:bg-orange-100"
                        >
                          <UserPlus className="h-3.5 w-3.5" />
                          Assign
                        </button>
                      )}
                      {asset.asset_status === "Assigned" && (
                        <button
                          onClick={() => handleQuickUnassign(asset)}
                          className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 hover:bg-amber-100"
                        >
                          <UserMinus className="h-3.5 w-3.5" />
                          Unassign
                        </button>
                      )}
                      <Link
                        to={`/assets/${asset.id}`}
                        className="inline-flex items-center rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Assign Modal */}
      {assignModalAsset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white shadow-xl border border-slate-200 p-5">
            <h2 className="text-base font-semibold text-slate-900">
              Assign {assignModalAsset.asset_name}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Select an active employee to receive {assignModalAsset.asset_code}.
            </p>
            <form onSubmit={handleAssignSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Active Employee
                </label>
                <select
                  required
                  value={selectedEmployeeId}
                  onChange={(e) => setSelectedEmployeeId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:border-orange-500 focus:outline-none"
                >
                  <option value="">Select employee...</option>
                  {activeEmployees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.employee_name} ({emp.employee_id} • {emp.department})
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAssignModalAsset(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={assigning || !selectedEmployeeId}
                  className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 disabled:opacity-50"
                >
                  {assigning ? "Assigning..." : "Confirm Assignment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
