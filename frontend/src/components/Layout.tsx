import React, { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Laptop,
  CreditCard,
  Menu,
  X,
  Cpu,
} from "lucide-react";

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/employees", label: "Employees", icon: Users },
  { to: "/assets", label: "IT Assets", icon: Laptop },
  { to: "/subscriptions", label: "Subscriptions", icon: CreditCard },
];

export const Layout: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navContent = (
    <div className="flex h-full flex-col bg-stone-100 border-r border-stone-200 text-stone-900">
      <div className="flex items-center gap-3 px-6 py-5 border-b border-stone-200">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-600 text-white shadow-sm">
          <Cpu className="h-5 w-5" />
        </div>
        <div>
          <div className="text-sm font-bold tracking-tight text-stone-900">TechOps Hub</div>
          <div className="text-[11px] text-stone-500">IT & SaaS Governance</div>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-4">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-orange-600 text-white shadow-sm"
                  : "text-stone-600 hover:bg-stone-200/70 hover:text-stone-900"
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-stone-200 px-5 py-4 text-xs text-stone-500">
        <div>Currency: INR (₹)</div>
        <div>Timezone: IST (UTC+5:30)</div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-stone-50">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-64 lg:shrink-0">{navContent}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-stone-900/50"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-50 w-64 max-w-xs">{navContent}</div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-stone-200 bg-white px-4 py-3 lg:hidden">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-600 text-white">
              <Cpu className="h-4 w-4" />
            </div>
            <span className="font-bold text-stone-900 text-sm">TechOps Hub</span>
          </div>
          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
