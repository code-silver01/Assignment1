import React from "react";

const BADGE_STYLES: Record<string, string> = {
  Active: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  Available: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  Assigned: "bg-blue-50 text-blue-700 ring-blue-600/20",
  "Under Maintenance": "bg-amber-50 text-amber-700 ring-amber-600/20",
  Expired: "bg-amber-50 text-amber-700 ring-amber-600/20",
  Inactive: "bg-slate-100 text-slate-600 ring-slate-500/20",
  Retired: "bg-slate-100 text-slate-600 ring-slate-500/20",
  Cancelled: "bg-rose-50 text-rose-700 ring-rose-600/20",
};

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const style = BADGE_STYLES[status] || "bg-slate-100 text-slate-700 ring-slate-500/20";
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${style}`}
    >
      {status}
    </span>
  );
};
