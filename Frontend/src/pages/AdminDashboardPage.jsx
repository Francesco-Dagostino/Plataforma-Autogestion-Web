import { useEffect, useState } from 'react'
import { Sidebar } from '../components/layout/Sidebar'
import { adminNavigation } from '../components/layout/adminNavigation'
import { NotificationBell } from '../components/NotificationBell'
import { CargosPanel } from '../components/admin/CargosPanel'
import { ConceptosPanel } from '../components/admin/ConceptosPanel'
import { LicenciasPanel } from '../components/admin/LicenciasPanel'
import { LiquidationSummaryTable } from '../components/admin/LiquidationSummaryTable'
import { Pagination } from '../components/ui/Pagination'
import { StatusSortSelect } from '../components/ui/StatusSortSelect'
import { paginate } from '../features/pagination/paginate'
import { sortByStatus } from '../features/pagination/sortByStatus'
import { StatisticsPanel } from '../components/admin/StatisticsPanel'
import { useToast } from '../context/ToastContext'
import { formatArgentinaTime, formatWorkdayDate } from '../features/workdays/workdayDate'
import {
  approveWorkday,
  closeLiquidationMonth,
  closeSac,
  createEmployee,
  deleteEmployee,
  downloadBankBatch,
  downloadLiquidationReceipts,
  getCargos,
  getCompanyUsers,
  getMyCompany,
  getMonthlyClosure,
  getSacClosure,
  getIncompleteWorkdays,
  getPendingWorkdays,
  getResolvedWorkdays,
  rejectWorkday,
  simulateLiquidation,
  simulateSac,
  updateDailyLimit,
  updateEmployee,
  updateMyCompany,
} from '../features/admin/adminService'

const now = new Date()
const emptyEmployee = { name: '', email: '', userName: '', password: '', cuil: '', fechaIngreso: '', idCargo: '', legajo: '', obraSocial: '' }
const emptyCompany = { name: '', cuit: '', domicilio: '', actividadPrincipal: '', convenioColectivo: '', tipoEmpleador: '', lugarDePago: '', horasOrdinariasDia: '' }
const emptyClosing = { fechaPago: '', fechaUltimoDeposito: '', periodoUltimoDeposito: '', bancoUltimoDeposito: '' }
const companyLegalFields = {
  domicilio: ['Domicilio', 200],
  actividadPrincipal: ['Actividad principal', 150],
  convenioColectivo: ['Convenio colectivo (ej. CCT 130/75 Comercio)', 150],
  tipoEmpleador: ['Tipo de empleador', 100],
  lugarDePago: ['Lugar de pago', 200],
}
const fieldClass = 'mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-normal normal-case text-slate-900'
const date = (value) => formatWorkdayDate(value, { day: '2-digit', month: 'short' })
const historyDate = (value) => formatWorkdayDate(value, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
const statusStyles = {
  Aprobada: 'bg-emerald-100 text-emerald-700',
  Desaprobada: 'bg-red-100 text-red-700',
}

// Entrada y salida fichadas con QR (hora de Argentina); las cargas manuales no tienen horario.
const scheduleLabel = (item) => (item.horaEntrada ? `${formatArgentinaTime(item.horaEntrada)} a ${item.horaSalida ? formatArgentinaTime(item.horaSalida) : '...'}` : '—')

// Origen de la jornada y, si hay, el motivo de la corrección que escribió el empleado.
function OriginCell({ item }) {
  return (
    <>
      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${item.origen === 'Qr' ? 'bg-sky-100 text-sky-700' : 'bg-slate-100 text-slate-600'}`}>{item.origen === 'Qr' ? 'Fichaje QR' : 'Carga manual'}</span>
      {item.motivoCorreccion && <p className="mt-1 max-w-xs text-xs text-slate-500">Motivo: {item.motivoCorreccion}</p>}
    </>
  )
}

// Convierte los campos del formulario al formato que espera la API (número y vacíos como null).
function employeePayload(form) {
  return { ...form, cuil: Number(form.cuil), idCargo: Number(form.idCargo), legajo: form.legajo.trim() || null, obraSocial: form.obraSocial.trim() || null }
}

// Datos laborales del empleado para el recibo: CUIL, ingreso, cargo, legajo y obra social.
function EmployeeLaborFields({ form, setForm, cargos, inputClass, labelClass }) {
  const set = (key, value) => setForm({ ...form, [key]: value })
  return (
    <>
      <label className={labelClass}>CUIL<input required inputMode="numeric" pattern="[0-9]{11}" title="Ingresá los 11 dígitos del CUIL, sin guiones" value={form.cuil} onChange={(event) => set('cuil', event.target.value.replace(/\D/g, '').slice(0, 11))} className={inputClass} /></label>
      <label className={labelClass}>Fecha de ingreso<input required type="date" value={form.fechaIngreso} onChange={(event) => set('fechaIngreso', event.target.value)} className={inputClass} /></label>
      <label className={labelClass}>Cargo<select required value={form.idCargo} onChange={(event) => set('idCargo', event.target.value)} className={inputClass}><option value="">Elegí un cargo</option>{cargos.filter((cargo) => cargo.isActive || String(cargo.id) === String(form.idCargo)).map((cargo) => <option key={cargo.id} value={cargo.id}>{cargo.nombre}{cargo.categoria ? ` (${cargo.categoria})` : ''}</option>)}</select></label>
      <label className={labelClass}>Legajo (opcional)<input maxLength={30} value={form.legajo} onChange={(event) => set('legajo', event.target.value)} className={inputClass} /></label>
      <label className={labelClass}>Obra social (opcional)<input maxLength={100} value={form.obraSocial} onChange={(event) => set('obraSocial', event.target.value)} className={inputClass} /></label>
    </>
  )
}

function saveDownload(blob, filename) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const sections = {
  aprobaciones: { label: 'Aprobaciones', title: 'Monitor de aprobación' },
  empleados: { label: 'Empleados', title: 'Gestión de empleados' },
  liquidaciones: { label: 'Liquidaciones', title: 'Liquidaciones de haberes' },
  licencias: { label: 'Licencias', title: 'Licencias y vacaciones' },
  estadisticas: { label: 'Estadísticas', title: 'Estadísticas de horas y costos' },
  cargos: { label: 'Cargos', title: 'Cargos y valor hora' },
  conceptos: { label: 'Conceptos', title: 'Conceptos de liquidación' },
  miEmpresa: { label: 'Mi empresa', title: 'Datos de la empresa' },
}

export function AdminDashboardPage({ section = 'aprobaciones' }) {
  const current = sections[section] ?? sections.aprobaciones
  const [pending, setPending] = useState([])
  const [resolved, setResolved] = useState([])
  const [incomplete, setIncomplete] = useState([])
  const [historyPage, setHistoryPage] = useState(1)
  const [historySort, setHistorySort] = useState('recientes')
  const [dailyLimit, setDailyLimit] = useState('')
  const [companyForm, setCompanyForm] = useState(emptyCompany)
  const [employees, setEmployees] = useState([])
  const [cargos, setCargos] = useState([])
  const [employee, setEmployee] = useState(emptyEmployee)
  const [editingEmployee, setEditingEmployee] = useState(null)
  const [editForm, setEditForm] = useState(emptyEmployee)
  const [employeeToDelete, setEmployeeToDelete] = useState(null)
  const [period, setPeriod] = useState({ month: now.getMonth() + 1, year: now.getFullYear() })
  const { toast } = useToast()
  const [rejecting, setRejecting] = useState(null)
  const [motivoRechazo, setMotivoRechazo] = useState('')
  const [busy, setBusy] = useState(false)
  const [loadingData, setLoadingData] = useState(false)
  const [showEmployeePassword, setShowEmployeePassword] = useState(false)
  const [total, setTotal] = useState(null)
  const [closedLiquidation, setClosedLiquidation] = useState(null)
  const [closing, setClosing] = useState(emptyClosing)
  // Mensual o aguinaldo (SAC): el SAC se elige por año y semestre en lugar de por mes.
  const [liqMode, setLiqMode] = useState('mensual')
  const [sacPeriod, setSacPeriod] = useState({ year: now.getFullYear(), semester: now.getMonth() < 6 ? 1 : 2 })
  const isSac = liqMode === 'sac'
  const [downloadedReports, setDownloadedReports] = useState({ pdf: false, txt: false })

  async function load() {
    setLoadingData(true)
    try {
      if (section === 'aprobaciones') {
        const [pendingWorkdays, resolvedWorkdays, incompleteWorkdays] = await Promise.all([getPendingWorkdays(), getResolvedWorkdays(), getIncompleteWorkdays()])
        setPending(pendingWorkdays ?? [])
        setResolved(resolvedWorkdays ?? [])
        setIncomplete(incompleteWorkdays ?? [])
      }
      if (section === 'empleados') {
        const [users, availableCargos] = await Promise.all([getCompanyUsers(), getCargos()])
        setEmployees(users ?? [])
        setCargos(availableCargos ?? [])
      }
      if (section === 'miEmpresa') {
        const company = await getMyCompany()
        setCompanyForm({
          name: company.name ?? '',
          cuit: String(company.cuit ?? ''),
          domicilio: company.domicilio ?? '',
          actividadPrincipal: company.actividadPrincipal ?? '',
          convenioColectivo: company.convenioColectivo ?? '',
          tipoEmpleador: company.tipoEmpleador ?? '',
          lugarDePago: company.lugarDePago ?? '',
          horasOrdinariasDia: String(company.horasOrdinariasDia ?? ''),
        })
        setDailyLimit(String(company.dailyHoursLimit ?? ''))
      }
    } catch (e) {
      toast.error(e.message)
    } finally {
      setLoadingData(false)
    }
  }

  async function refreshLiquidation() {
    setLoadingData(true)
    try {
      const closure = isSac ? await getSacClosure(sacPeriod) : await getMonthlyClosure(period)
      setClosedLiquidation(closure)
      setTotal(closure.total)
      setDownloadedReports({ pdf: false, txt: false })
    } catch (requestError) {
      if (requestError.status === 404) {
        setClosedLiquidation(null)
        setTotal(null)
        setDownloadedReports({ pdf: false, txt: false })
        toast.info(isSac ? 'No hay un SAC cerrado para este semestre.' : 'No hay una liquidación cerrada para este período.')
      } else {
        toast.error(requestError.message)
      }
    } finally {
      setLoadingData(false)
    }
  }

  function resetLiquidationView() {
    setClosedLiquidation(null)
    setTotal(null)
    setDownloadedReports({ pdf: false, txt: false })
  }

  useEffect(() => {
    if (section !== 'liquidaciones' && section !== 'estadisticas' && section !== 'cargos' && section !== 'conceptos' && section !== 'licencias') load()
  }, [section])

  useEffect(() => {
    if (section !== 'liquidaciones') return undefined

    setClosedLiquidation(null)
    setTotal(null)
    setDownloadedReports({ pdf: false, txt: false })
  }, [section, period.month, period.year, liqMode, sacPeriod.year, sacPeriod.semester])

  async function approve(item) {
    setBusy(true)
    try {
      await approveWorkday(item.id)
      setPending((items) => items.filter((pendingItem) => pendingItem.id !== item.id))
      getResolvedWorkdays().then((items) => setResolved(items ?? [])).catch(() => {})
      toast.success(`Jornada de ${item.userName} aprobada.`)
    } catch (e) {
      toast.error(e.message)
    } finally {
      setBusy(false)
    }
  }

  function closeRejectModal() {
    setRejecting(null)
    setMotivoRechazo('')
  }

  async function reject(event) {
    event.preventDefault()
    setBusy(true)
    try {
      await rejectWorkday(rejecting.id, motivoRechazo.trim())
      setPending((items) => items.filter((item) => item.id !== rejecting.id))
      setIncomplete((items) => items.filter((item) => item.id !== rejecting.id))
      getResolvedWorkdays().then((items) => setResolved(items ?? [])).catch(() => {})
      toast.success(`Jornada de ${rejecting.userName} rechazada.`)
      closeRejectModal()
    } catch (e) {
      toast.error(e.message)
    } finally {
      setBusy(false)
    }
  }

  async function add(event) {
    event.preventDefault()
    setBusy(true)
    try {
      const user = await createEmployee(employeePayload(employee))
      setEmployees((items) => [...items, user])
      setEmployee(emptyEmployee)
      setShowEmployeePassword(false)
      toast.success('Empleado creado correctamente.')
    } catch (e) {
      toast.error(e.message)
    } finally {
      setBusy(false)
    }
  }

  function openEditEmployee(user) {
    setEditingEmployee(user)
    setEditForm({
      name: user.name ?? '',
      email: user.email ?? '',
      userName: user.userName ?? '',
      password: '',
      cuil: user.cuil ? String(user.cuil) : '',
      fechaIngreso: user.fechaIngreso ? String(user.fechaIngreso).slice(0, 10) : '',
      idCargo: user.idCargo ? String(user.idCargo) : '',
      legajo: user.legajo ?? '',
      obraSocial: user.obraSocial ?? '',
    })
  }

  async function saveEmployee(event) {
    event.preventDefault()
    setBusy(true)
    try {
      await updateEmployee(editingEmployee.id, { ...employeePayload(editForm), password: editForm.password || null })
      setEmployees((await getCompanyUsers()) ?? [])
      setEditingEmployee(null)
      toast.success('Empleado actualizado correctamente.')
    } catch (e) {
      toast.error(e.message)
    } finally {
      setBusy(false)
    }
  }

  async function removeEmployee() {
    setBusy(true)
    try {
      const result = await deleteEmployee(employeeToDelete.id)
      setEmployees((items) => items.filter((item) => item.id !== employeeToDelete.id))
      toast.success(result?.dadoDeBaja ? 'Empleado dado de baja. Se conserva su historial de horas y liquidaciones.' : 'Empleado eliminado correctamente.')
    } catch (e) {
      toast.error(e.message)
    } finally {
      setEmployeeToDelete(null)
      setBusy(false)
    }
  }

  async function saveCompany(event) {
    event.preventDefault()
    setBusy(true)
    try {
      await updateMyCompany({ ...companyForm, name: companyForm.name.trim() })
      toast.success('Datos de la empresa actualizados.')
    } catch (e) {
      toast.error(e.message)
    } finally {
      setBusy(false)
    }
  }

  async function saveDailyLimit(event) {
    event.preventDefault()
    setBusy(true)
    try {
      await updateDailyLimit(dailyLimit)
      toast.success('Tope de horas diarias actualizado.')
    } catch (e) {
      toast.error(e.message)
    } finally {
      setBusy(false)
    }
  }

  async function liquidate(close) {
    // El recibo tiene que informar el último depósito de aportes: se valida antes de pedirle nada al servidor.
    if (close && (!closing.fechaPago || !closing.fechaUltimoDeposito || !closing.periodoUltimoDeposito)) {
      toast.error(`Para cerrar ${isSac ? 'el SAC' : 'el mes'} cargá la fecha de pago y la fecha y el período del último depósito de aportes.`)
      return
    }
    setBusy(true)
    try {
      const result = isSac
        ? (close ? await closeSac({ ...sacPeriod, ...closing }) : await simulateSac({ ...sacPeriod, ...closing }))
        : (close ? await closeLiquidationMonth({ ...period, ...closing }) : await simulateLiquidation({ ...period, ...closing }))
      setDownloadedReports({ pdf: false, txt: false })
      if (close) {
        setTotal(result.data?.total)
        try {
          // Se vuelve a leer el cierre para mostrar la misma tabla (con conformidad) que al consultarlo.
          setClosedLiquidation(isSac ? await getSacClosure(sacPeriod) : await getMonthlyClosure(period))
        } catch {
          setClosedLiquidation({ liquidationId: result.data?.liquidacionId, isClosed: true, total: result.data?.total, detalles: [] })
        }
      } else {
        // Vista previa: mismo cuadro que el cierre, sin id de liquidación (no hay descargas).
        setTotal(result.total)
        setClosedLiquidation(result)
      }
      toast.success(close ? (result.mensaje || (isSac ? 'SAC cerrado.' : 'Mes cerrado.')) : 'Simulación generada.')
    } catch (e) {
      toast.error(e.message)
    } finally {
      setBusy(false)
    }
  }

  async function downloadReport(kind) {
    if (!closedLiquidation?.liquidationId) return
    setBusy(true)
    try {
      const file = kind === 'pdf'
        ? await downloadLiquidationReceipts(closedLiquidation.liquidationId)
        : await downloadBankBatch(closedLiquidation.liquidationId)
      const periodName = isSac ? `sac_${sacPeriod.year}-S${sacPeriod.semester}` : `${period.year}-${String(period.month).padStart(2, '0')}`
      saveDownload(file, kind === 'pdf' ? `recibos_${periodName}.pdf` : `lote_bancario_${periodName}.txt`)
      setDownloadedReports((reports) => ({ ...reports, [kind]: true }))
      toast.success(kind === 'pdf' ? 'Recibos descargados.' : 'Lote bancario descargado.')
    } catch (requestError) {
      toast.error(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  const resolvedPaged = paginate(sortByStatus(resolved, historySort), historyPage)

  return (
    <main className="min-h-screen bg-slate-100 lg:flex">
      <Sidebar navigation={adminNavigation} homePath="/admin" subtitle="Panel de administración" />

      <div className="min-w-0 flex-1">
        <header className="flex items-center justify-between border-b bg-white px-5 py-4 sm:px-8">
          <div><h1 className="text-xl font-bold">{current.label}</h1></div>
          <div className="flex items-center gap-2"><NotificationBell onNew={section === 'aprobaciones' ? load : undefined} />{section !== 'estadisticas' && <button onClick={section === 'liquidaciones' ? resetLiquidationView : load} disabled={loadingData || busy} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-primary-600 hover:bg-primary-50 hover:text-primary-800 focus:outline-none focus:ring-2 focus:ring-primary-200 disabled:opacity-50">{loadingData ? 'Actualizando...' : 'Actualizar datos'}</button>}</div>
        </header>

        <div className="mx-auto max-w-7xl p-5 sm:p-8">
          {section === 'aprobaciones' && (
            <section className="rounded-2xl bg-white p-5 border border-slate-200">
                <h2 className="text-2xl font-bold">Monitor de aprobación</h2>
                <p className="text-sm text-slate-500">Jornadas pendientes de validación de tus empleados</p>
                <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm"><thead className="border-b text-xs text-slate-500"><tr><th className="pb-3 font-medium">Empleado</th><th className="pb-3 font-medium">Fecha</th><th className="pb-3 font-medium">Horas</th><th className="pb-3 font-medium">Entrada y salida</th><th className="pb-3 font-medium">Origen</th><th className="pb-3 text-right font-medium">Acciones</th></tr></thead>
                  <tbody>{pending.length ? pending.map((workday) => <tr key={workday.id} className="border-b border-slate-100"><td className="py-3">{workday.userName}</td><td>{date(workday.dateEntry)}</td><td>{workday.hoursWorked} h</td><td className="text-slate-600">{scheduleLabel(workday)}</td><td className="py-3"><OriginCell item={workday} /></td><td className="text-right"><button disabled={busy} onClick={() => approve(workday)} className="mr-2 rounded-lg bg-primary-600 px-3 py-2 text-xs text-white disabled:opacity-50">Aprobar</button><button disabled={busy} onClick={() => setRejecting(workday)} className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 disabled:opacity-50">Rechazar</button></td></tr>) : <tr><td colSpan={6} className="py-6 text-center text-slate-400">No hay jornadas pendientes.</td></tr>}</tbody>
                </table>
                </div>
            </section>
          )}

          {section === 'aprobaciones' && incomplete.length > 0 && (
            <section className="mt-5 rounded-2xl border border-orange-200 bg-white p-5">
              <h2 className="text-lg font-bold">Jornadas incompletas</h2>
              <p className="text-sm text-slate-500">Fichadas con QR a las que les falta la salida. No se pueden aprobar ni se liquidan: el empleado tiene que completarlas desde Mis jornadas. Si no corresponden, rechazalas. El cierre del mes se frena mientras haya incompletas en el período.</p>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[520px] text-left text-sm"><thead className="border-b text-xs text-slate-500"><tr><th className="pb-3 font-medium">Empleado</th><th className="pb-3 font-medium">Fecha</th><th className="pb-3 font-medium">Entrada</th><th className="pb-3 text-right font-medium">Acciones</th></tr></thead>
                  <tbody>{incomplete.map((workday) => <tr key={workday.id} className="border-b border-slate-100 last:border-0"><td className="py-3">{workday.userName}</td><td>{historyDate(workday.dateEntry)}</td><td>{formatArgentinaTime(workday.horaEntrada)}</td><td className="text-right"><button disabled={busy} onClick={() => setRejecting(workday)} className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700 disabled:opacity-50">Rechazar</button></td></tr>)}</tbody>
                </table>
              </div>
            </section>
          )}

          {section === 'aprobaciones' && (
            <section className="mt-5 rounded-2xl bg-white p-5 border border-slate-200">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold">Historial de jornadas</h2>
                  <p className="text-sm text-slate-500">Jornadas aprobadas y rechazadas.</p>
                </div>
                <StatusSortSelect value={historySort} onChange={(mode) => { setHistorySort(mode); setHistoryPage(1) }} options={['recientes', 'Aprobada', 'Desaprobada']} />
              </div>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[820px] text-left text-sm"><thead className="border-b text-xs text-slate-500"><tr><th className="pb-3 font-medium">Empleado</th><th className="pb-3 font-medium">Fecha</th><th className="pb-3 font-medium">Horas</th><th className="pb-3 font-medium">Entrada y salida</th><th className="pb-3 font-medium">Origen</th><th className="pb-3 font-medium">Estado</th></tr></thead>
                  <tbody>{loadingData && !resolved.length ? <tr><td colSpan={6} className="py-6 text-center text-slate-400">Cargando historial...</td></tr> : resolved.length ? resolvedPaged.items.map((item) => <tr key={item.id} className="border-b border-slate-100 last:border-0"><td className="py-4">{item.userName}</td><td className="py-4 font-medium">{historyDate(item.dateEntry)}</td><td className="py-4 font-semibold">{item.hoursWorked} h</td><td className="py-4 text-slate-600">{scheduleLabel(item)}</td><td className="py-4"><OriginCell item={item} /></td><td className="py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[item.estado] ?? 'bg-slate-100 text-slate-600'}`}>{item.estado}</span>{item.estado === 'Desaprobada' && item.motivoRechazo && <p className="mt-1 max-w-xs text-xs text-slate-500">Motivo: {item.motivoRechazo}</p>}</td></tr>) : <tr><td colSpan={6} className="py-6 text-center text-slate-400">Todavía no hay jornadas aprobadas o rechazadas.</td></tr>}</tbody>
                </table>
              </div>
              <Pagination paged={resolvedPaged} onChange={setHistoryPage} label="Paginación del historial de jornadas" />
            </section>
          )}

          {section === 'estadisticas' && <StatisticsPanel />}

          {section === 'licencias' && <LicenciasPanel />}
          {section === 'cargos' && <CargosPanel />}

          {section === 'conceptos' && <ConceptosPanel />}

          {section === 'miEmpresa' && (
            <section className="max-w-2xl rounded-2xl bg-white p-5 border border-slate-200">
              <h2 className="text-2xl font-bold">Datos de la empresa</h2>
              <p className="mt-1 text-sm text-slate-500">Editá el nombre, el CUIT y los datos legales de tu empresa.</p>
              <form onSubmit={saveCompany} className="mt-5 space-y-4">
                <label className="block text-xs font-semibold text-slate-500">Nombre<input required maxLength={150} value={companyForm.name} onChange={(event) => setCompanyForm({ ...companyForm, name: event.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-normal normal-case text-slate-900" /></label>
                <label className="block text-xs font-semibold text-slate-500">CUIT<input required inputMode="numeric" pattern="[0-9]{11}" title="Ingresá los 11 dígitos del CUIT, sin guiones" value={companyForm.cuit} onChange={(event) => setCompanyForm({ ...companyForm, cuit: event.target.value.replace(/\D/g, '').slice(0, 11) })} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-normal normal-case text-slate-900" /></label>
                <div className="border-t border-slate-100 pt-4"><h3 className="text-lg font-bold">Datos legales para el recibo de sueldo</h3><p className="mt-1 text-sm text-slate-500">Aparecen en el recibo de cada empleado.</p></div>
                <label className="block text-xs font-semibold text-slate-500">Horas ordinarias por día (lo que excede se liquida como hora extra)<input required type="number" min="1" max="24" step="0.5" value={companyForm.horasOrdinariasDia} onChange={(event) => setCompanyForm({ ...companyForm, horasOrdinariasDia: event.target.value })} className={fieldClass} /></label>
                {Object.entries(companyLegalFields).map(([key, [label, max]]) => <label key={key} className="block text-xs font-semibold text-slate-500">{label}<input maxLength={max} value={companyForm[key]} onChange={(event) => setCompanyForm({ ...companyForm, [key]: event.target.value })} className={fieldClass} /></label>)}
                <button disabled={busy || loadingData} className="rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-50">{busy ? 'Guardando...' : 'Guardar cambios'}</button>
              </form>

              <form onSubmit={saveDailyLimit} className="mt-8 space-y-4 border-t border-slate-100 pt-6">
                <div><h3 className="text-lg font-bold">Tope de horas diarias</h3><p className="mt-1 text-sm text-slate-500">Máximo de horas que un empleado puede declarar en un solo día. Si carga más, el sistema lo rechaza.</p></div>
                <label className="block text-xs font-semibold text-slate-500">Horas por día<input required type="number" step="0.5" min="0.5" max="24" value={dailyLimit} onChange={(event) => setDailyLimit(event.target.value)} className={fieldClass} /></label>
                <button disabled={busy || loadingData} className="rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-50">{busy ? 'Guardando...' : 'Guardar tope'}</button>
              </form>
            </section>
          )}

          {section === 'empleados' && (
            <section className="grid gap-5 xl:grid-cols-5">
              <div className="overflow-x-auto rounded-2xl bg-white p-5 border border-slate-200 xl:col-span-3"><h2 className="text-2xl font-bold">Empleados de la empresa</h2>
                <table className="mt-4 w-full text-left text-sm"><thead className="border-b text-xs text-slate-500"><tr><th className="pb-3 font-medium">Nombre</th><th className="pb-3 font-medium">Usuario</th><th className="pb-3 font-medium">Correo</th><th className="pb-3 font-medium">Cargo</th><th className="pb-3 text-right font-medium">Acciones</th></tr></thead><tbody>{employees.length ? employees.map((user) => <tr key={user.id} className="border-b border-slate-100"><td className="py-3">{user.name}</td><td>{user.userName}</td><td>{user.email}</td><td>{user.role === 'Empleado' ? (user.cargoNombre ?? <span className="text-amber-700">Sin cargo</span>) : ''}</td><td className="py-3 text-right">{user.role === 'Empleado' && <><button type="button" disabled={busy} onClick={() => openEditEmployee(user)} className="mr-2 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">Editar</button><button type="button" disabled={busy} onClick={() => setEmployeeToDelete(user)} className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50">Eliminar</button></>}</td></tr>) : <tr><td colSpan={5} className="py-6 text-center text-slate-400">Todavía no hay empleados para mostrar.</td></tr>}</tbody></table>
              </div>
              <form onSubmit={add} className="rounded-2xl bg-white p-5 border border-slate-200 xl:col-span-2"><h2 className="text-xl font-bold">Dar de alta empleado</h2>
                {Object.entries({ name: ['Nombre', 'text'], email: ['Correo', 'email'], userName: ['Usuario', 'text'], password: ['Contraseña', 'password'] }).map(([key, [label, type]]) => <label key={key} className="mt-3 block text-xs font-semibold">{label}{key === 'password' ? <div className="relative mt-1"><input required minLength={6} type={showEmployeePassword ? 'text' : type} value={employee[key]} onChange={(event) => setEmployee({ ...employee, [key]: event.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 pr-20" /><button type="button" onClick={() => setShowEmployeePassword((visible) => !visible)} aria-label={showEmployeePassword ? 'Ocultar contraseña' : 'Mostrar contraseña'} aria-pressed={showEmployeePassword} className="absolute inset-y-0 right-3 text-xs font-semibold text-primary-700 focus:outline-none focus-visible:underline focus-visible:underline-offset-4">{showEmployeePassword ? 'Ocultar' : 'Mostrar'}</button></div> : <input required type={type} value={employee[key]} onChange={(event) => setEmployee({ ...employee, [key]: event.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2" />}</label>)}
                <EmployeeLaborFields form={employee} setForm={setEmployee} cargos={cargos} inputClass="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2" labelClass="mt-3 block text-xs font-semibold" />
                {cargos.length === 0 && <p className="mt-3 text-xs text-amber-700">Primero creá al menos un cargo en la sección Cargos.</p>}
                <button disabled={busy || cargos.length === 0} className="mt-4 w-full rounded-xl bg-primary-600 py-3 text-sm font-semibold text-white disabled:opacity-50">Crear empleado</button>
              </form>
            </section>
          )}

          {section === 'liquidaciones' && (
            <section className="rounded-2xl bg-white p-5 border border-slate-200">
              <h2 className="text-2xl font-bold">Liquidaciones de haberes</h2><p className="text-sm text-slate-500">Simulá o cerrá el mes con jornadas aprobadas: la simulación muestra un recibo por empleado sin guardar nada. El aguinaldo (SAC) es el 50% de la mejor remuneración mensual del semestre y se calcula sobre las mensuales ya cerradas. Cada jornada se paga con el valor hora del cargo del empleado vigente el día que la cargó (se configura en Cargos).</p>
              <div className="mt-4 flex flex-wrap gap-3">
                <select aria-label="Tipo de liquidación" disabled={loadingData || busy} value={liqMode} onChange={(event) => setLiqMode(event.target.value)} className="rounded-xl border p-2 disabled:opacity-50"><option value="mensual">Mensual</option><option value="sac">Aguinaldo (SAC)</option></select>
                {isSac ? (
                  <>
                    <select aria-label="Semestre" disabled={loadingData || busy} value={sacPeriod.semester} onChange={(event) => setSacPeriod({ ...sacPeriod, semester: Number(event.target.value) })} className="rounded-xl border p-2 disabled:opacity-50"><option value={1}>1er semestre (ene a jun)</option><option value={2}>2do semestre (jul a dic)</option></select>
                    <input aria-label="Año" type="number" disabled={loadingData || busy} value={sacPeriod.year} onChange={(event) => setSacPeriod({ ...sacPeriod, year: Number(event.target.value) })} className="w-24 rounded-xl border p-2 disabled:opacity-50" />
                  </>
                ) : (
                  <>
                    <select aria-label="Mes" disabled={loadingData || busy} value={period.month} onChange={(event) => setPeriod({ ...period, month: Number(event.target.value) })} className="rounded-xl border p-2 disabled:opacity-50">{Array.from({ length: 12 }, (_, index) => <option key={index + 1} value={index + 1}>{new Date(now.getFullYear(), index).toLocaleDateString('es-AR', { month: 'long' })}</option>)}</select>
                    <input aria-label="Año" type="number" disabled={loadingData || busy} value={period.year} onChange={(event) => setPeriod({ ...period, year: Number(event.target.value) })} className="w-24 rounded-xl border p-2 disabled:opacity-50" />
                  </>
                )}
                <button disabled={busy || loadingData} onClick={() => liquidate(false)} className="rounded-xl border border-primary-600 px-4 text-sm text-primary-700 disabled:opacity-50">{isSac ? 'Simular SAC' : 'Simular liquidación'}</button>
                <button disabled={busy || loadingData} onClick={() => liquidate(true)} className="rounded-xl bg-primary-600 px-4 text-sm text-white disabled:opacity-50">{isSac ? 'Cerrar SAC' : 'Cerrar mes'}</button>
                <button disabled={busy || loadingData} onClick={refreshLiquidation} className="rounded-xl border border-slate-300 px-4 text-sm text-slate-700 disabled:opacity-50">{loadingData ? 'Consultando...' : 'Consultar'}</button>
              </div>
              <fieldset disabled={busy || loadingData} className="mt-4 rounded-xl border border-slate-200 p-4">
                <legend className="px-1 text-xs font-semibold text-slate-500">Datos para el recibo</legend>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <label className="block text-xs font-semibold text-slate-500">Fecha de pago<input type="date" value={closing.fechaPago} onChange={(event) => setClosing({ ...closing, fechaPago: event.target.value })} className={fieldClass} /></label>
                  <label className="block text-xs font-semibold text-slate-500">Último depósito de aportes: fecha<input type="date" value={closing.fechaUltimoDeposito} onChange={(event) => setClosing({ ...closing, fechaUltimoDeposito: event.target.value })} className={fieldClass} /></label>
                  <label className="block text-xs font-semibold text-slate-500">Período depositado<input type="month" value={closing.periodoUltimoDeposito} onChange={(event) => setClosing({ ...closing, periodoUltimoDeposito: event.target.value })} className={fieldClass} /></label>
                  <label className="block text-xs font-semibold text-slate-500">Banco (opcional)<input maxLength={100} value={closing.bancoUltimoDeposito} onChange={(event) => setClosing({ ...closing, bancoUltimoDeposito: event.target.value })} className={fieldClass} /></label>
                </div>
                <p className="mt-2 text-xs text-slate-500">La fecha de pago y la fecha y el período del último depósito son obligatorios para cerrar el mes: se imprimen en cada recibo (art. 12 Decreto-Ley 17.250/67).</p>
              </fieldset>
              {closedLiquidation?.detalles?.length > 0 && <LiquidationSummaryTable liquidation={closedLiquidation} />}
              {total !== null && !downloadedReports.pdf && !downloadedReports.txt && <p className="mt-4 rounded-xl bg-slate-50 p-4 font-bold">Total calculado: ${total}</p>}
              {closedLiquidation?.liquidationId && (!downloadedReports.pdf || !downloadedReports.txt) && (
                <div className="mt-5 rounded-xl border border-primary-100 bg-primary-50 p-4">
                  <p className="font-semibold text-primary-900">Liquidación cerrada para este período</p>
                  <p className="mt-1 text-sm text-primary-800">Ya podés descargar los recibos individuales en un PDF o el archivo para el banco.</p>
                  <div className="mt-3 flex flex-wrap gap-3">
                    {!downloadedReports.pdf && <button disabled={busy} onClick={() => downloadReport('pdf')} className="rounded-xl border border-primary-700 bg-white px-4 py-2.5 text-sm font-semibold text-primary-800 hover:bg-primary-100 disabled:opacity-50">{busy ? 'Preparando archivo...' : 'Descargar recibos PDF'}</button>}
                    {!downloadedReports.txt && <button disabled={busy} onClick={() => downloadReport('txt')} className="rounded-xl bg-primary-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-800 disabled:opacity-50">{busy ? 'Preparando archivo...' : 'Descargar lote bancario TXT'}</button>}
                  </div>
                </div>
              )}
            </section>
          )}
        </div>
      </div>

      {editingEmployee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={saveEmployee} role="dialog" aria-modal="true" aria-labelledby="edit-employee-title" className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <h2 id="edit-employee-title" className="text-lg font-bold">Editar empleado</h2>
            <label className="mt-5 block text-xs font-semibold text-slate-500">Nombre<input required maxLength={100} value={editForm.name} onChange={(event) => setEditForm({ ...editForm, name: event.target.value })} className={fieldClass} /></label>
            <label className="mt-3 block text-xs font-semibold text-slate-500">Correo<input required type="email" maxLength={150} value={editForm.email} onChange={(event) => setEditForm({ ...editForm, email: event.target.value })} className={fieldClass} /></label>
            <label className="mt-3 block text-xs font-semibold text-slate-500">Usuario<input required maxLength={50} value={editForm.userName} onChange={(event) => setEditForm({ ...editForm, userName: event.target.value })} className={fieldClass} /></label>
            <EmployeeLaborFields form={editForm} setForm={setEditForm} cargos={cargos} inputClass={fieldClass} labelClass="mt-3 block text-xs font-semibold text-slate-500" />
            <label className="mt-3 block text-xs font-semibold text-slate-500">Nueva contraseña (opcional)<input type="password" minLength={6} maxLength={100} autoComplete="new-password" placeholder="Dejala vacía para no cambiarla" value={editForm.password} onChange={(event) => setEditForm({ ...editForm, password: event.target.value })} className={fieldClass} /></label>
            <div className="mt-5 flex justify-end gap-3">
              <button type="button" disabled={busy} onClick={() => setEditingEmployee(null)} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50">Cancelar</button>
              <button type="submit" disabled={busy} className="rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-50">{busy ? 'Guardando...' : 'Guardar cambios'}</button>
            </div>
          </form>
        </div>
      )}

      {employeeToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <section role="alertdialog" aria-modal="true" aria-labelledby="delete-employee-title" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 id="delete-employee-title" className="text-lg font-bold">Eliminar empleado</h2>
            <p className="mt-1 text-sm text-slate-500">¿Eliminar a {employeeToDelete.name}? Si ya tiene horas o liquidaciones, se lo da de baja y se conserva su historial.</p>
            <div className="mt-5 flex justify-end gap-3">
              <button type="button" disabled={busy} onClick={() => setEmployeeToDelete(null)} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50">Cancelar</button>
              <button type="button" disabled={busy} onClick={removeEmployee} className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50">{busy ? 'Eliminando...' : 'Eliminar'}</button>
            </div>
          </section>
        </div>
      )}

      {rejecting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={reject} role="dialog" aria-modal="true" aria-labelledby="reject-title" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 id="reject-title" className="text-lg font-bold">Rechazar jornada</h2>
            <p className="mt-1 text-sm text-slate-500">{rejecting.userName} · {date(rejecting.dateEntry)} · {rejecting.estado === 'Incompleta' ? `Entrada ${formatArgentinaTime(rejecting.horaEntrada)} · sin salida` : `${rejecting.hoursWorked} h`}</p>
            <label className="mt-5 block text-xs font-semibold text-slate-500">Motivo del rechazo
              <textarea required autoFocus minLength={3} maxLength={250} rows={4} value={motivoRechazo} onChange={(event) => setMotivoRechazo(event.target.value)} placeholder="Explicá por qué se rechaza esta jornada" className="mt-1.5 w-full resize-none rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm normal-case font-normal text-slate-900 outline-none focus:border-primary-600 focus:ring-2 focus:ring-primary-100" />
            </label>
            <p className="mt-1 text-right text-xs text-slate-400">{motivoRechazo.length}/250</p>
            <div className="mt-4 flex justify-end gap-3">
              <button type="button" disabled={busy} onClick={closeRejectModal} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50">Cancelar</button>
              <button type="submit" disabled={busy || motivoRechazo.trim().length < 3} className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50">{busy ? 'Rechazando...' : 'Rechazar jornada'}</button>
            </div>
          </form>
        </div>
      )}
    </main>
  )
}
