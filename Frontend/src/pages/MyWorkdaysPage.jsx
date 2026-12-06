import { useCallback, useEffect, useState } from 'react'
import { Sidebar } from '../components/layout/Sidebar'
import { Card } from '../components/ui/Card'
import { Pagination } from '../components/ui/Pagination'
import { StatusSortSelect } from '../components/ui/StatusSortSelect'
import { paginate } from '../features/pagination/paginate'
import { sortByStatus } from '../features/pagination/sortByStatus'
import { useToast } from '../context/ToastContext'
import { getCurrentUser } from '../features/auth/authService'
import { completeWorkday, createWorkday, getDailyLimit, getMyWorkdays, updateWorkday } from '../features/workdays/workdayService'
import { formatArgentinaTime, formatWorkdayDate, getArgentinaToday, getWorkdayDate, getWorkdayDateString } from '../features/workdays/workdayDate'

const weekDays = ['L', 'M', 'M', 'J', 'V', 'S', 'D']
const statusStyles = {
  Pendiente: 'bg-amber-100 text-amber-700',
  Aprobada: 'bg-emerald-100 text-emerald-700',
  Desaprobada: 'bg-red-100 text-red-700',
  Incompleta: 'bg-orange-100 text-orange-700',
}

const emptyForm = () => ({ hoursWorked: 8, dateEntry: getArgentinaToday(), motivoCorreccion: '' })

// Entrada y salida fichadas con QR (hora de Argentina); las cargas manuales no tienen horario.
function scheduleLabel(item) {
  if (!item.horaEntrada) return '—'
  return `${formatArgentinaTime(item.horaEntrada)} a ${item.horaSalida ? formatArgentinaTime(item.horaSalida) : '...'}`
}

function formatDate(value) {
  return formatWorkdayDate(value, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
}

function getWeekRange(date = new Date()) {
  const monday = new Date(date)
  const offset = monday.getUTCDay() === 0 ? -6 : 1 - monday.getUTCDay()
  monday.setUTCDate(monday.getUTCDate() + offset)
  monday.setUTCHours(0, 0, 0, 0)
  const sunday = new Date(monday)
  sunday.setUTCDate(monday.getUTCDate() + 7)
  return { monday, sunday }
}

function WorkdayChart({ workdays }) {
  const [period, setPeriod] = useState('week')
  const today = getWorkdayDate(getArgentinaToday())
  const { monday, sunday } = getWeekRange(today)
  const weekly = Array.from({ length: 7 }, (_, index) => ({ label: weekDays[index], approved: 0, pending: 0, rejected: 0 }))

  workdays.forEach((workday) => {
    if (workday.estado === 'Incompleta') return
    const date = getWorkdayDate(workday.dateEntry)
    if (date < monday || date >= sunday) return
    const index = (date.getUTCDay() + 6) % 7
    const status = workday.estado === 'Aprobada' ? 'approved' : workday.estado === 'Pendiente' ? 'pending' : 'rejected'
    weekly[index][status] += Number(workday.hoursWorked ?? 0)
  })

  const daysInMonth = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 1, 0)).getUTCDate()
  const monthly = Array.from({ length: Math.ceil(daysInMonth / 7) }, (_, index) => ({
    label: `${index * 7 + 1}–${Math.min((index + 1) * 7, daysInMonth)}`,
    approved: 0,
    pending: 0,
    rejected: 0,
  }))

  workdays.forEach((workday) => {
    if (workday.estado === 'Incompleta') return
    const date = getWorkdayDate(workday.dateEntry)
    if (date.getUTCFullYear() !== today.getUTCFullYear() || date.getUTCMonth() !== today.getUTCMonth()) return
    const index = Math.floor((date.getUTCDate() - 1) / 7)
    const status = workday.estado === 'Aprobada' ? 'approved' : workday.estado === 'Pendiente' ? 'pending' : 'rejected'
    monthly[index][status] += Number(workday.hoursWorked ?? 0)
  })

  const data = period === 'week' ? weekly : monthly
  const approvedTotal = data.reduce((total, item) => total + item.approved, 0)
  const pendingTotal = data.reduce((total, item) => total + item.pending, 0)
  const rejectedTotal = data.reduce((total, item) => total + item.rejected, 0)
  const maxHours = Math.max(9, ...data.map((item) => item.approved + item.pending + item.rejected))

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">Actividad {period === 'week' ? 'semanal' : 'mensual'}</h2>
          <p className="text-sm text-slate-500">{period === 'week' ? 'Horas por día' : 'Horas por bloque de siete días'}</p>
        </div>
        <div className="flex rounded-lg bg-slate-100 p-1" aria-label="Período de la gráfica">
          <button type="button" aria-pressed={period === 'week'} onClick={() => setPeriod('week')} className={`rounded-md px-3 py-1.5 text-xs font-semibold ${period === 'week' ? 'bg-white text-primary-700 border border-slate-200' : 'text-slate-500'}`}>Semana</button>
          <button type="button" aria-pressed={period === 'month'} onClick={() => setPeriod('month')} className={`rounded-md px-3 py-1.5 text-xs font-semibold ${period === 'month' ? 'bg-white text-primary-700 border border-slate-200' : 'text-slate-500'}`}>Mes</button>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-emerald-500" />Aprobadas: {approvedTotal} h</span>
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-amber-400" />Pendientes: {pendingTotal} h</span>
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-red-500" />Rechazadas: {rejectedTotal} h</span>
      </div>
      <div className="mt-7 flex h-48 items-end justify-between gap-2 border-b border-slate-200 px-1 sm:gap-3">
        {data.map((item, index) => {
          const hours = item.approved + item.pending + item.rejected
          return (
            <div key={`${period}-${index}`} className="flex h-full min-w-0 flex-1 flex-col justify-end gap-2 text-center">
              <div className="flex w-full flex-col justify-end overflow-hidden rounded-t-md" style={{ height: `${(hours / maxHours) * 100}%`, minHeight: hours > 0 ? '12px' : '2px' }} title={`${item.approved} h aprobadas, ${item.pending} h pendientes, ${item.rejected} h rechazadas`}>
                {item.rejected > 0 && <div className="w-full bg-red-500" style={{ height: `${(item.rejected / hours) * 100}%`, minHeight: '3px' }} />}
                {item.pending > 0 && <div className="w-full bg-amber-400" style={{ height: `${(item.pending / hours) * 100}%`, minHeight: '3px' }} />}
                {item.approved > 0 && <div className="w-full bg-emerald-500" style={{ height: `${(item.approved / hours) * 100}%`, minHeight: '3px' }} />}
              </div>
              <span className="truncate text-[10px] font-medium text-slate-500 sm:text-xs">{period === 'week' ? item.label : `días ${item.label}`}</span>
            </div>
          )
        })}
      </div>
      <p className="mt-3 text-right text-sm font-semibold text-slate-700">Total registrado: {approvedTotal + pendingTotal + rejectedTotal} h</p>
    </Card>
  )
}

export function MyWorkdaysPage() {
  const [user, setUser] = useState(null)
  const [workdays, setWorkdays] = useState([])
  const [dailyLimit, setDailyLimit] = useState(null)
  const [historyPage, setHistoryPage] = useState(1)
  const [historySort, setHistorySort] = useState('recientes')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [formData, setFormData] = useState(emptyForm)
  const [completing, setCompleting] = useState(null)
  const [completeForm, setCompleteForm] = useState({ horaSalida: '', motivoCorreccion: '' })
  const [submitting, setSubmitting] = useState(false)
  const [loading, setLoading] = useState(true)
  const { toast } = useToast()

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [currentUser, myWorkdays, limit] = await Promise.all([getCurrentUser(), getMyWorkdays(), getDailyLimit().catch(() => null)])
      setUser(currentUser)
      setDailyLimit(limit?.dailyHoursLimit ?? null)
      setWorkdays(myWorkdays ?? [])
    } catch (loadError) {
      toast.error(loadError.message || 'No se pudieron cargar tus jornadas.')
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => { loadData() }, [loadData])

  const sortedWorkdays = [...workdays].sort((a, b) => new Date(b.dateEntry) - new Date(a.dateEntry))
  const workdaysPaged = paginate(sortByStatus(sortedWorkdays, historySort), historyPage)

  function openCreate() {
    setEditingId(null)
    setFormData(emptyForm())
    setIsModalOpen(true)
  }

  function openEdit(item) {
    setEditingId(item.id)
    setFormData({ hoursWorked: item.hoursWorked, dateEntry: getWorkdayDateString(item.dateEntry), motivoCorreccion: item.motivoCorreccion ?? '' })
    setIsModalOpen(true)
  }

  async function handleRegister(event) {
    event.preventDefault()
    setSubmitting(true)
    try {
      if (editingId) await updateWorkday(editingId, formData)
      else await createWorkday(formData)
      setIsModalOpen(false)
      setEditingId(null)
      setFormData(emptyForm())
      toast.success(editingId ? 'Solicitud actualizada.' : 'Corrección enviada para aprobación.')
      setHistoryPage(1)
      await loadData()
    } catch (submitError) {
      toast.error(submitError.message || 'Error al registrar jornada.')
    } finally {
      setSubmitting(false)
    }
  }

  function openComplete(item) {
    setCompleting(item)
    setCompleteForm({ horaSalida: '', motivoCorreccion: '' })
  }

  async function handleComplete(event) {
    event.preventDefault()
    setSubmitting(true)
    try {
      await completeWorkday(completing.id, completeForm)
      setCompleting(null)
      toast.success('Jornada completada y enviada para aprobación.')
      await loadData()
    } catch (submitError) {
      toast.error(submitError.message || 'No se pudo completar la jornada.')
    } finally {
      setSubmitting(false)
    }
  }

  const incompleteCount = workdays.filter((item) => item.estado === 'Incompleta').length

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900 lg:flex">
      <Sidebar />
      <div className="min-w-0 flex-1">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 sm:px-8">
          <div><h1 className="text-xl font-bold">Mis jornadas</h1></div>
          <div className="hidden text-right sm:block"><p className="text-sm font-semibold">{user?.name ?? 'Cargando...'}</p><p className="text-xs text-slate-500">{user?.role ?? ''}</p></div>
        </header>

        <div className="mx-auto max-w-7xl p-5 sm:p-8">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div><h2 className="text-2xl font-bold">Horas registradas</h2><p className="mt-1 text-slate-500">Tus horas se registran fichando con el QR del local. Si te olvidaste de fichar, podés pedir una corrección.</p></div>
            <div className="flex gap-2">
              <button onClick={loadData} disabled={loading} className="rounded-xl border border-slate-300 px-4 py-3 text-sm font-medium text-slate-700 hover:bg-white disabled:opacity-50">{loading ? 'Actualizando...' : 'Actualizar'}</button>
              <button onClick={openCreate} className="rounded-xl bg-primary-600 px-5 py-3 text-sm font-semibold text-white hover:bg-primary-700">+ Solicitar corrección</button>
            </div>
          </div>

          {incompleteCount > 0 && (
            <p role="status" className="mb-5 rounded-xl border border-orange-200 bg-orange-50 p-4 text-sm text-orange-800">
              Tenés {incompleteCount === 1 ? 'una jornada incompleta' : `${incompleteCount} jornadas incompletas`}: te falta fichar la salida. Completala con la hora de salida y un motivo para que tu administrador pueda aprobarla. No se liquida hasta entonces.
            </p>
          )}

          <WorkdayChart workdays={workdays} />

          <Card className="mt-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><h2 className="text-lg font-bold">Historial de jornadas</h2><p className="text-sm text-slate-500">Tus horas y su estado de aprobación.</p></div>
              <StatusSortSelect value={historySort} onChange={(mode) => { setHistorySort(mode); setHistoryPage(1) }} options={['recientes', 'Incompleta', 'Pendiente', 'Aprobada', 'Desaprobada']} />
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b border-slate-200 text-xs text-slate-500"><tr><th className="pb-3 font-medium">Fecha</th><th className="pb-3 font-medium">Horas</th><th className="pb-3 font-medium">Entrada y salida</th><th className="pb-3 font-medium">Origen</th><th className="pb-3 font-medium">Estado</th><th className="pb-3"></th></tr></thead>
                <tbody>
                  {loading ? <tr><td colSpan={6} className="py-6 text-center text-slate-400">Cargando jornadas...</td></tr>
                    : workdays.length === 0 ? <tr><td colSpan={6} className="py-6 text-center text-slate-400">Todavía no registraste jornadas.</td></tr>
                      : workdaysPaged.items.map((item) => (
                        <tr key={item.id} className="border-b border-slate-100 last:border-0">
                          <td className="py-4 font-medium">{formatDate(item.dateEntry)}</td>
                          <td className="py-4 font-semibold">{item.estado === 'Incompleta' ? '—' : `${item.hoursWorked} h`}</td>
                          <td className="py-4 text-slate-600">{scheduleLabel(item)}</td>
                          <td className="py-4 text-slate-600">{item.origen === 'Qr' ? 'Fichaje QR' : 'Manual'}{item.motivoCorreccion && <p className="mt-1 max-w-xs text-xs text-slate-500">Motivo: {item.motivoCorreccion}</p>}</td>
                          <td className="py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[item.estado] ?? 'bg-slate-100 text-slate-600'}`}>{item.estado}</span>{item.estado === 'Desaprobada' && item.motivoRechazo && <p className="mt-1 max-w-xs text-xs text-slate-500">Motivo: {item.motivoRechazo}</p>}{item.estado === 'Incompleta' && <p className="mt-1 max-w-xs text-xs text-slate-500">Falta la hora de salida.</p>}</td>
                          <td className="py-4 text-right">
                            {item.estado === 'Pendiente' && item.origen !== 'Qr' && <button type="button" onClick={() => openEdit(item)} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">Editar</button>}
                            {item.estado === 'Incompleta' && <button type="button" onClick={() => openComplete(item)} className="rounded-lg bg-primary-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-700">Completar</button>}
                          </td>
                        </tr>
                      ))}
                </tbody>
              </table>
            </div>
            <Pagination paged={workdaysPaged} onChange={setHistoryPage} label="Paginación del historial de jornadas" />
          </Card>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold">{editingId ? 'Editar solicitud de corrección' : 'Solicitar corrección de horas'}</h2><p className="mt-1 text-sm text-slate-500">{editingId ? 'Podés modificarla mientras esté pendiente de aprobación.' : 'Usalo si no pudiste fichar. Tu administrador revisa la solicitud y el motivo antes de aprobarla.'}</p>
            <form onSubmit={handleRegister} className="mt-5 space-y-4">
              <label className="block text-xs font-semibold text-slate-500">Fecha de jornada<input type="date" required value={formData.dateEntry} onChange={(event) => setFormData({ ...formData, dateEntry: event.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" /></label>
              <label className="block text-xs font-semibold text-slate-500">Horas trabajadas{dailyLimit ? ` (máx. ${String(dailyLimit).replace('.', ',')} h por día)` : ''}<input type="number" step="0.5" min="0.5" max={dailyLimit ?? 24} required value={formData.hoursWorked} onChange={(event) => setFormData({ ...formData, hoursWorked: event.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" /></label>
              <label className="block text-xs font-semibold text-slate-500">Motivo de la corrección<textarea required minLength={3} maxLength={250} rows={3} value={formData.motivoCorreccion} onChange={(event) => setFormData({ ...formData, motivoCorreccion: event.target.value })} placeholder="Ej.: se cayó el fichador / me olvidé de fichar" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" /></label>
              <div className="flex justify-end gap-3 pt-2"><button type="button" onClick={() => { setIsModalOpen(false); setEditingId(null) }} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100">Cancelar</button><button type="submit" disabled={submitting} className="rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-50">{submitting ? 'Guardando...' : editingId ? 'Guardar cambios' : 'Enviar solicitud'}</button></div>
            </form>
          </div>
        </div>
      )}
      {completing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold">Completar jornada</h2>
            <p className="mt-1 text-sm text-slate-500">Entraste el {formatDate(completing.dateEntry)} a las {formatArgentinaTime(completing.horaEntrada)}. Indicá a qué hora saliste y por qué no fichaste: tu administrador lo revisa antes de aprobarla.</p>
            <form onSubmit={handleComplete} className="mt-5 space-y-4">
              <label className="block text-xs font-semibold text-slate-500">Hora de salida (hora de Argentina)<input type="time" required value={completeForm.horaSalida} onChange={(event) => setCompleteForm({ ...completeForm, horaSalida: event.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" /></label>
              <label className="block text-xs font-semibold text-slate-500">Motivo<textarea required minLength={3} maxLength={250} rows={3} value={completeForm.motivoCorreccion} onChange={(event) => setCompleteForm({ ...completeForm, motivoCorreccion: event.target.value })} placeholder="Ej.: me olvidé de fichar la salida" className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm" /></label>
              <div className="flex justify-end gap-3 pt-2"><button type="button" onClick={() => setCompleting(null)} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100">Cancelar</button><button type="submit" disabled={submitting} className="rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-50">{submitting ? 'Guardando...' : 'Enviar'}</button></div>
            </form>
          </div>
        </div>
      )}
    </main>
  )
}
