import { Routes, Route, Navigate } from 'react-router-dom'
import MainLayout from './layouts/MainLayout'
import LoginPage from './pages/Login'
import RegisterPage from './pages/Register'
import DashboardPage from './pages/Dashboard'
import PigeonListPage from './pages/PigeonList'
import PigeonDetailPage from './pages/PigeonDetail'
import FarmManagePage from './pages/FarmManage'
import BreedingPage from './pages/Breeding'
import FeedingLogPage from './pages/FeedingLog'
import HealthRecordPage from './pages/HealthRecord'
import VaccinePage from './pages/Vaccine'
import SalePage from './pages/Sale'
import PurchasePage from './pages/Purchase'
import InventoryPage from './pages/Inventory'
import CustomerPage from './pages/Customer'
import SupplierPage from './pages/Supplier'
import ExportPage from './pages/Export'
import UserManagePage from './pages/UserManage'
import { useAuthStore } from './store/auth'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  if (!useAuthStore.getState().token) {
    return <Navigate to="/login" replace />
  }
  return <>{children}</>
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/" element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="pigeons" element={<PigeonListPage />} />
        <Route path="pigeons/:id" element={<PigeonDetailPage />} />
        <Route path="farm" element={<FarmManagePage />} />
        <Route path="breeding" element={<BreedingPage />} />
        <Route path="feeding" element={<FeedingLogPage />} />
        <Route path="health" element={<HealthRecordPage />} />
        <Route path="vaccines" element={<VaccinePage />} />
        <Route path="sales" element={<SalePage />} />
        <Route path="purchases" element={<PurchasePage />} />
        <Route path="inventory" element={<InventoryPage />} />
        <Route path="customers" element={<CustomerPage />} />
        <Route path="suppliers" element={<SupplierPage />} />
        <Route path="export" element={<ExportPage />} />
        <Route path="users" element={<UserManagePage />} />
      </Route>
    </Routes>
  )
}
