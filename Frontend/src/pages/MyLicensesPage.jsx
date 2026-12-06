import { useEffect, useState } from 'react'
import { Sidebar } from '../components/layout/Sidebar'
import { Card } from '../components/ui/Card'
import { SaldoVacacionesCard } from '../components/licencias/SaldoVacacionesCard'
import { useToast } from '../context/ToastContext'
import { cancelLicencia, getMyLicencias, getMyVacationBalance, requestLicencia } from '../features/licencias/licenciaService'
import { estadoStyles, formatDateTime, formatDay, tipoLabels } from '../features/licencias/licenciaUtils'

const emptyForm = { tipo: 'Vacaciones', desde: '', hasta: '', motivo: '' }
const fieldClass = 'mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-normal text-slate-900'

export function MyLicensesPage() {
  const { toast } = useToast()
  const [licencias, setLicencias] = useState([])
  const [saldo, setSaldo] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)

  const fetchAll = () => Promise.all([getMyLicencias(), getMyVacationBalance()])

  // Primera carga: el setState ocurre en el callback de la promesa, no directo en el efecto.
  useEffect(() => {
    let active = true
    fetchAll()
      .then(([items, balance]) => {
        if (!active) return
        setLicencias(items ?? [])
        setSaldo(balance)
      })
      .catch((loadError) => toast.error(loadError.message || 'No se pudieron cargar tus licencias.'))
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [toast])

  // Vuelve a leer los datos después de un cambio o al tocar Actualizar.
  async function load() {
    try {
      const [items, balance] = await fetchAll()
      setLicencias(items ?? [])
      setSaldo(balance)
    } catch (loadError) {
      toast.error(loadError.message || 'No se pudieron cargar tus licencias.')
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (form.desde > form.hasta) {
      toast.error('La fecha desde no puede ser posterior a la fecha hasta.')
      return
    }
    setBusy(true)
    try {
      await requestLicencia(form)
      toast.success('Solicitud enviada. Tu empleador la va a revisar.')
      setForm(emptyForm)
      await load()
    } catch (submitError) {
      toast.error(submitError.message || 'No se pudo enviar la solicitud.')
    } finally {
      setBusy(false)
    }
  }

  async function handleCancel(item) {
    setBusy(true)
    try {
      await cancelLicencia(item.id)
      toast.success('Solicitud cancelada.')
      await load()
    } catch (cancelError) {
      toast.error(cancelError.message || 'No se pudo cancelar la solicitud.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900 lg:flex">
      <Sidebar />
      <div className="min-w-0 flex-1">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 sm:px-8">
          <h1 className="text-xl font-bold">Mis licencias</h1>
          <button onClick={load} disabled={loading || busy} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50">Actualizar</button>
        </header>

        <div className="mx-auto max-w-7xl space-y-5 p-5 sm:p-8">
          <SaldoVacacionesCard saldo={saldo} loading={loading} />

          <Card>
            <h2 className="text-lg font-bold">Solicitar licencia</h2>
            <p className="mt-1 text-sm text-slate-500">Las fechas son días corridos, desde y hasta inclusive. Las vacaciones no pueden superar tu saldo.</p>
            <form onSubmit={handleSubmit} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <label className="block text-xs font-semibold text-slate-500">Tipo
                <select value={form.tipo} onChange={(event) => setForm({ ...form, tipo: event.target.value })} className={fieldClass}>
                  {Object.entries(tipoLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
              <label className="block text-xs font-semibold text-slate-500">Desde<input required type="date" value={form.desde} onChange={(event) => setForm({ ...form, desde: event.target.value })} className={fieldClass} /></label>
              <label className="block text-xs font-semibold text-slate-500">Hasta<input required type="date" min={form.desde || undefined} value={form.hasta} onChange={(event) => setForm({ ...form, hasta: event.target.value })} className={fieldClass} /></label>
              <label className="block text-xs font-semibold text-slate-500">Motivo (opcional)<input maxLength={250} value={form.motivo} onChange={(event) => setForm({ ...form, motivo: event.target.value })} className={fieldClass} /></label>
              <div className="sm:col-span-2 lg:col-span-4"><button type="submit" disabled={busy} className="rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-700 disabled:opacity-50">{busy ? 'Enviando...' : 'Enviar solicitud'}</button></div>
            </form>
          </Card>

          <Card>
            <h2 className="text-lg font-bold">Mis solicitudes</h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="border-b border-slate-200 text-xs text-slate-500"><tr><th className="pb-3 font-medium">Tipo</th><th className="pb-3 font-medium">Período</th><th className="pb-3 font-medium">Días</th><th className="pb-3 font-medium">Estado</th><th className="pb-3 text-right font-medium">Acciones</th></tr></thead>
                <tbody>
                  {loading && !licencias.length && <tr><td colSpan={5} className="py-6 text-center text-slate-400">Cargando tus licencias...</td></tr>}
                  {!loading && !licencias.length && <tr><td colSpan={5} className="py-6 text-center text-slate-500">Todavía no pediste ninguna licencia.</td></tr>}
                  {licencias.map((item) => (
                    <tr key={item.id} className="border-b border-slate-100 align-top last:border-0">
                      <td className="py-3 font-semibold">{tipoLabels[item.tipo] ?? item.tipo}{item.motivo && <p className="text-xs font-normal text-slate-500">{item.motivo}</p>}</td>
                      <td className="py-3">{formatDay(item.desde)} al {formatDay(item.hasta)}</td>
                      <td className="py-3">{item.dias}</td>
                      <td className="py-3">
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${estadoStyles[item.estado] ?? ''}`}>{item.estado}</span>
                        {item.estado === 'Rechazada' && item.motivoRechazo && <p className="mt-1 text-xs text-red-700">Motivo: {item.motivoRechazo}</p>}
                        {item.fechaResolucion && <p className="mt-1 text-xs text-slate-400">{formatDateTime(item.fechaResolucion)}</p>}
                      </td>
                      <td className="py-3 text-right">{item.estado === 'Pendiente' && <button type="button" disabled={busy} onClick={() => handleCancel(item)} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50">Cancelar</button>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>
    </main>
  )
}
