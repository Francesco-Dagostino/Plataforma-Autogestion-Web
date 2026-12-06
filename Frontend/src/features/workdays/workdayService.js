import { apiClient } from '../../services/apiClient'
import { getWorkdayDateString } from './workdayDate'

// Las jornadas son fechas de calendario: convertimos la medianoche
// argentina a UTC para conservar el día elegido al guardarlo.
function toWorkdayPayload({ hoursWorked, dateEntry, motivoCorreccion }) {
  return JSON.stringify({
    hoursWorked: Number(hoursWorked),
    motivoCorreccion: motivoCorreccion.trim(),
    dateEntry: new Date(`${getWorkdayDateString(dateEntry)}T00:00:00-03:00`).toISOString(),
  })
}

// Obtiene las jornadas del empleado autenticado
export function getMyWorkdays() {
  return apiClient('/Workday/mis-horas')
}

// Ficha con el QR del local: el servidor decide si es entrada o salida. Devuelve { idWorkday, tipo, hora, hoursWorked }.
export function ficharWorkday({ idCompany, codigo }) {
  return apiClient('/Workday/fichar', { method: 'POST', body: JSON.stringify({ idCompany, codigo }) })
}

// Completa una jornada incompleta con la hora de salida (HH:mm, hora de Argentina) y el motivo.
export function completeWorkday(id, { horaSalida, motivoCorreccion }) {
  return apiClient(`/Workday/${id}/completar`, { method: 'PUT', body: JSON.stringify({ horaSalida, motivoCorreccion: motivoCorreccion.trim() }) })
}

// Registra una nueva jornada laboral (carga manual = solicitud de corrección, con motivo)
export function createWorkday(workday) {
  return apiClient('/Workday/cargar', { method: 'POST', body: toWorkdayPayload(workday) })
}

// Modifica una jornada que todavía está pendiente
export function updateWorkday(id, workday) {
  return apiClient(`/Workday/${id}`, { method: 'PUT', body: toWorkdayPayload(workday) })
}

// Máximo de horas que la empresa permite declarar por día
export function getDailyLimit() {
  return apiClient('/Company/tope-horas')
}
