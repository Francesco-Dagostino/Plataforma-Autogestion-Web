import { apiClient } from '../../services/apiClient'

// Empleado
export function getMyLicencias() { return apiClient('/Licencia/mis-licencias') }
export function getMyVacationBalance() { return apiClient('/Licencia/mi-saldo') }
export function requestLicencia(data) {
  return apiClient('/Licencia', { method: 'POST', body: JSON.stringify({ tipo: data.tipo, desde: data.desde, hasta: data.hasta, motivo: data.motivo?.trim() || null }) })
}
export function cancelLicencia(id) { return apiClient(`/Licencia/${id}/cancelar`, { method: 'PUT' }) }

// Admin: estado e idUser son opcionales.
export function getCompanyLicencias({ estado, idUser } = {}) {
  const params = new URLSearchParams()
  if (estado) params.set('estado', estado)
  if (idUser) params.set('idUser', idUser)
  const query = params.toString()
  return apiClient(`/Licencia${query ? `?${query}` : ''}`)
}
export function approveLicencia(id) { return apiClient(`/Licencia/${id}/aprobar`, { method: 'PUT' }) }
export function rejectLicencia(id, motivoRechazo) { return apiClient(`/Licencia/${id}/rechazar`, { method: 'PUT', body: JSON.stringify({ motivoRechazo }) }) }
export function getCompanyVacationBalances() { return apiClient('/Licencia/saldos') }
