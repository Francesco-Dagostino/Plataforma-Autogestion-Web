import { apiClient } from '../../services/apiClient'

export function getMyLiquidations() {
  return apiClient('/DetailLiquidation/mis-liquidaciones')
}

export function downloadMyPayslip(detailId) {
  return apiClient(`/reports/mi-recibo/${detailId}`, { responseType: 'blob' })
}

// Conformidad digital: idempotente, devuelve { conformidadEmpleado } con la fecha registrada.
export function giveConformity(detailId) {
  return apiClient(`/DetailLiquidation/${detailId}/conformidad`, { method: 'POST' })
}
