import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { ToastProvider } from "./components/Toast";
import { DashboardPage } from "./pages/DashboardPage";
import { EmployeesPage } from "./pages/EmployeesPage";
import { AssetsListPage } from "./pages/AssetsListPage";
import { AssetCreatePage } from "./pages/AssetCreatePage";
import { AssetDetailPage } from "./pages/AssetDetailPage";
import { SubscriptionsListPage } from "./pages/SubscriptionsListPage";
import { SubscriptionCreatePage } from "./pages/SubscriptionCreatePage";
import { SubscriptionDetailPage } from "./pages/SubscriptionDetailPage";

export const App: React.FC = () => {
  return (
    <ToastProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<DashboardPage />} />
            <Route path="employees" element={<EmployeesPage />} />
            <Route path="assets" element={<AssetsListPage />} />
            <Route path="assets/new" element={<AssetCreatePage />} />
            <Route path="assets/:id" element={<AssetDetailPage />} />
            <Route path="subscriptions" element={<SubscriptionsListPage />} />
            <Route path="subscriptions/new" element={<SubscriptionCreatePage />} />
            <Route path="subscriptions/:id" element={<SubscriptionDetailPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ToastProvider>
  );
};

export default App;
