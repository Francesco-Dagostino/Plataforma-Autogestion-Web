import { Navigate, Route, Routes } from 'react-router-dom'
import { AdminDashboardPage } from '../pages/AdminDashboardPage'
import { HomePage } from '../pages/HomePage'
import { LoginPage } from '../pages/LoginPage'
import { SuperAdminPage } from '../pages/SuperAdminPage'
import { ProtectedRoute } from './ProtectedRoute'
import { PublicRoute } from './PublicRoute'
import { ProfilePage } from '../pages/ProfilePage'
import { MyWorkdaysPage } from '../pages/MyWorkdaysPage'
import { MyLiquidationsPage } from '../pages/MyLiquidationsPage'
import { MyLicensesPage } from '../pages/MyLicensesPage'

import { ForgotPasswordPage } from '../pages/ForgotPasswordPage'
import { ResetPasswordPage } from '../pages/ResetPasswordPage'
import { AdminHistoryOnlyPage } from '../pages/AdminHistoryOnlyPage'
import { AdminFichadorPage } from '../pages/AdminFichadorPage'
import { FicharPage } from '../pages/FicharPage'

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
      <Route path="/forgot-password" element={<PublicRoute><ForgotPasswordPage /></PublicRoute>} />
      <Route path="/reset-password" element={<PublicRoute><ResetPasswordPage /></PublicRoute>} />
      <Route path="/inicio" element={<ProtectedRoute allowedRoles={['Empleado']}><HomePage /></ProtectedRoute>} />
      <Route path="/mis-horas" element={<ProtectedRoute allowedRoles={['Empleado']}><MyWorkdaysPage /></ProtectedRoute>} />
      <Route path="/mis-liquidaciones" element={<ProtectedRoute allowedRoles={['Empleado']}><MyLiquidationsPage /></ProtectedRoute>} />
      <Route path="/mis-licencias" element={<ProtectedRoute allowedRoles={['Empleado']}><MyLicensesPage /></ProtectedRoute>} />
      <Route path="/admin" element={<ProtectedRoute allowedRoles={['Admin']}><AdminDashboardPage /></ProtectedRoute>} />
      <Route path="/admin/empleados" element={<ProtectedRoute allowedRoles={['Admin']}><AdminDashboardPage section="empleados" /></ProtectedRoute>} />
      <Route path="/admin/liquidaciones" element={<ProtectedRoute allowedRoles={['Admin']}><AdminDashboardPage section="liquidaciones" /></ProtectedRoute>} />
      <Route path="/admin/licencias" element={<ProtectedRoute allowedRoles={['Admin']}><AdminDashboardPage section="licencias" /></ProtectedRoute>} />
      <Route path="/admin/estadisticas" element={<ProtectedRoute allowedRoles={['Admin']}><AdminDashboardPage section="estadisticas" /></ProtectedRoute>} />
      <Route path="/admin/cargos" element={<ProtectedRoute allowedRoles={['Admin']}><AdminDashboardPage section="cargos" /></ProtectedRoute>} />
      <Route path="/admin/conceptos" element={<ProtectedRoute allowedRoles={['Admin']}><AdminDashboardPage section="conceptos" /></ProtectedRoute>} />
      <Route path="/admin/mi-empresa" element={<ProtectedRoute allowedRoles={['Admin']}><AdminDashboardPage section="miEmpresa" /></ProtectedRoute>} />
      <Route path="/admin/fichador" element={<ProtectedRoute allowedRoles={['Admin']}><AdminFichadorPage /></ProtectedRoute>} />
      <Route path="/fichar" element={<ProtectedRoute allowedRoles={['Empleado', 'Admin', 'SuperAdmin']}><FicharPage /></ProtectedRoute>} />
      <Route path="/admin/historial" element={<ProtectedRoute allowedRoles={['Admin']}><AdminHistoryOnlyPage /></ProtectedRoute>} />
      <Route path="/super-admin" element={<ProtectedRoute allowedRoles={['SuperAdmin']}><SuperAdminPage /></ProtectedRoute>} />
      <Route path="/" element={<Navigate to="/inicio" replace />} />
      <Route path="*" element={<Navigate to="/inicio" replace />} />
      <Route path="/perfil" element={ <ProtectedRoute allowedRoles={['Empleado', 'Admin', 'SuperAdmin']}> <ProfilePage /></ProtectedRoute>}/>
    </Routes>
  )
}
