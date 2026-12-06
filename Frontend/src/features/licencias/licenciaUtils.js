export const tipoLabels = { Vacaciones: 'Vacaciones', Enfermedad: 'Enfermedad', Estudio: 'Estudio', Otra: 'Otra (no paga)' }

export const estadoStyles = {
  Pendiente: 'bg-amber-100 text-amber-700',
  Aprobada: 'bg-emerald-100 text-emerald-700',
  Rechazada: 'bg-red-100 text-red-700',
  Cancelada: 'bg-slate-200 text-slate-600',
}

// Las fechas de licencia son días calendario guardados a medianoche UTC: se muestra la parte de fecha tal cual,
// sin pasarla a la hora local (que retrocedería un día).
export function formatDay(value) {
  const [year, month, day] = String(value).slice(0, 10).split('-')
  return `${day}/${month}/${year}`
}

export const formatDateTime = (value) => new Date(value).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' })
