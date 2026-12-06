import { apiClient } from '../../services/apiClient'

export function getPendingWorkdays() { return apiClient('/Workday/PendientesDeAprobacion') }
export function getResolvedWorkdays() { return apiClient('/Workday/Historial') }
// Jornadas fichadas con QR a las que les falta la salida: no se aprueban, el Admin solo las puede rechazar.
export function getIncompleteWorkdays() { return apiClient('/Workday/Incompletas') }
// QR vigente del fichador: { url, expiraEn }.
export function getFichajeQr() { return apiClient('/Fichaje/qr') }
export function approveWorkday(id) { return apiClient(`/Workday/aprobar/${id}`, { method: 'PUT' }) }
export function rejectWorkday(id, motivoRechazo) { return apiClient(`/Workday/rechazar/${id}`, { method: 'PUT', body: JSON.stringify({ motivoRechazo }) }) }
export function getCompanyUsers() { return apiClient('/User/Mi%20Empresa') }
export function createEmployee(employee) { return apiClient('/User/CrearEmpleado', { method: 'POST', body: JSON.stringify(employee) }) }
// Datos del cierre: los vacíos van como null (el backend exige fecha y período del último depósito solo al cerrar).
function liquidationPayload({ month, year, fechaPago, fechaUltimoDeposito, periodoUltimoDeposito, bancoUltimoDeposito }) {
  return JSON.stringify({
    month: Number(month),
    year: Number(year),
    fechaPago: fechaPago || null,
    fechaUltimoDeposito: fechaUltimoDeposito || null,
    periodoUltimoDeposito: periodoUltimoDeposito || null,
    bancoUltimoDeposito: bancoUltimoDeposito?.trim() || null,
  })
}
// La simulación devuelve la vista previa con un recibo por empleado (no guarda nada).
export function simulateLiquidation(data) { return apiClient('/Liquidation/simular', { method: 'POST', body: liquidationPayload(data) }) }
export function closeLiquidationMonth(data) { return apiClient('/Liquidation/cerrar-mes', { method: 'POST', body: liquidationPayload(data) }) }
// Aguinaldo (SAC): año y semestre (1 = enero a junio, 2 = julio a diciembre) en lugar del mes.
function sacPayload({ year, semester, fechaPago, fechaUltimoDeposito, periodoUltimoDeposito, bancoUltimoDeposito }) {
  return JSON.stringify({
    anio: Number(year),
    semestre: Number(semester),
    fechaPago: fechaPago || null,
    fechaUltimoDeposito: fechaUltimoDeposito || null,
    periodoUltimoDeposito: periodoUltimoDeposito || null,
    bancoUltimoDeposito: bancoUltimoDeposito?.trim() || null,
  })
}
export function simulateSac(data) { return apiClient('/Liquidation/sac/simular', { method: 'POST', body: sacPayload(data) }) }
export function closeSac(data) { return apiClient('/Liquidation/sac/cerrar', { method: 'POST', body: sacPayload(data) }) }
export function getSacClosure({ year, semester }) { return apiClient(`/Liquidation/sac?anio=${Number(year)}&semestre=${Number(semester)}`) }
export function getMonthlyClosure({ month, year }) { return apiClient(`/Liquidation/cierre-mes?month=${Number(month)}&year=${Number(year)}`) }
export function downloadLiquidationReceipts(id) { return apiClient(`/reports/recibos/${id}`, { responseType: 'blob' }) }
export function downloadBankBatch(id) { return apiClient(`/reports/banco/${id}`, { responseType: 'blob' }) }
export function getMyCompany() { return apiClient('/Company/mi-empresa') }
// Cambios de valor hora de los cargos (normal y de feriado)
export function getRateHistory() { return apiClient('/Company/historial-valores') }
export function updateMyCompany(company) { return apiClient('/Company/mi-empresa', { method: 'PUT', body: JSON.stringify({ ...company, cuit: Number(company.cuit), horasOrdinariasDia: company.horasOrdinariasDia === '' ? null : Number(company.horasOrdinariasDia) }) }) }

// Cargos de la empresa: el valor hora de cada empleado sale de su cargo
export function getCargos() { return apiClient('/Cargo') }
export function createCargo(cargo) { return apiClient('/Cargo', { method: 'POST', body: JSON.stringify(cargo) }) }
export function updateCargo(id, cargo) { return apiClient(`/Cargo/${id}`, { method: 'PUT', body: JSON.stringify(cargo) }) }
export function setCargoActive(id, isActive) { return apiClient(`/Cargo/${id}/estado`, { method: 'PUT', body: JSON.stringify({ isActive }) }) }
export function updateEmployee(id, employee) { return apiClient(`/User/empleado/${id}`, { method: 'PUT', body: JSON.stringify(employee) }) }
export function deleteEmployee(id) { return apiClient(`/User/${id}`, { method: 'DELETE' }) }

// Tope diario de horas de la empresa
export function updateDailyLimit(dailyHoursLimit) { return apiClient('/Company/tope-horas', { method: 'PUT', body: JSON.stringify({ dailyHoursLimit: Number(dailyHoursLimit) }) }) }

// Conceptos de liquidación (haberes, descuentos y contribuciones)
export function getConceptos() { return apiClient('/Concepto') }
export function createConcepto(concepto) { return apiClient('/Concepto', { method: 'POST', body: JSON.stringify(concepto) }) }
export function updateConcepto(id, concepto) { return apiClient(`/Concepto/${id}`, { method: 'PUT', body: JSON.stringify(concepto) }) }
export function setConceptoActive(id, isActive) { return apiClient(`/Concepto/${id}/estado`, { method: 'PUT', body: JSON.stringify({ isActive }) }) }

// Avisos internos del Admin
export function getNotifications() { return apiClient('/Notification') }
export function markNotificationRead(id) { return apiClient(`/Notification/${id}/leer`, { method: 'PUT' }) }
export function markAllNotificationsRead() { return apiClient('/Notification/leer-todas', { method: 'PUT' }) }

// Estadísticas de horas y costos de un mes
export function getStatistics({ month, year }) { return apiClient(`/estadisticas?month=${Number(month)}&year=${Number(year)}`) }
