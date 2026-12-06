import { useEffect, useState } from 'react'
import { useToast } from '../../context/ToastContext'
import { approveLicencia, getCompanyLicencias, getCompanyVacationBalances, rejectLicencia } from '../../features/licencias/licenciaService'
import { estadoStyles, formatDay, tipoLabels } from '../../features/licencias/licenciaUtils'

const estados = ['Pendiente', 'Aprobada', 'Rechazada', 'Cancelada']

function EstadoBadge({ estado }) {
  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${estadoStyles[estado] ?? ''}`}>{estado}</span>
}

// Licencias y vacaciones de la empresa: pendientes para resolver, historial filtrable y saldo de vacaciones por empleado.
export function LicenciasPanel() {
  const { toast } = useToast()
  const [pendientes, setPendientes] = useState([])
  const [historial, setHistorial] = useState([])
  const [saldos, setSaldos] = useState([])
  const [filtroEstado, setFiltroEstado] = useState('')
  const [filtroEmpleado, setFiltroEmpleado] = useState('')
  const [rejecting, setRejecting] = useState(null)
  const [motivo, setMotivo] = useState('')
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(true)
  // Se cambia para volver a leer después de aprobar o rechazar.
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    Promise.all([
      getCompanyLicencias({ estado: 'Pendiente' }),
      getCompanyLicencias({ estado: filtroEstado, idUser: filtroEmpleado }),
      getCompanyVacationBalances(),
    ])
      .then(([pending, history, balances]) => {
        if (!active) return
        setPendientes(pending ?? [])
        setHistorial(history ?? [])
        setSaldos(balances ?? [])
      })
      .catch((e) => toast.error(e.message))
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [toast, filtroEstado, filtroEmpleado, reloadKey])

  async function resolve(action) {
    setBusy(true)
    try {
      await action()
      setReloadKey((key) => key + 1)
      return true
    } catch (e) {
      toast.error(e.message)
      return false
    } finally {
      setBusy(false)
    }
  }

  async function approve(item) {
    if (await resolve(() => approveLicencia(item.id))) toast.success('Licencia aprobada.')
  }

  async function confirmReject(event) {
    event.preventDefault()
    if (await resolve(() => rejectLicencia(rejecting.id, motivo.trim()))) {
      toast.success('Licencia rechazada.')
      setRejecting(null)
      setMotivo('')
    }
  }

  return (
    <section className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="text-2xl font-bold">Licencias pendientes</h2>
        <p className="mt-1 text-sm text-slate-500">Si el rango toca un mes ya liquidado no se puede aprobar. Las licencias pagas aprobadas (vacaciones, enfermedad y estudio) se liquidan en el recibo del mes.</p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b text-xs text-slate-500"><tr><th className="pb-3 font-medium">Empleado</th><th className="pb-3 font-medium">Tipo</th><th className="pb-3 font-medium">Período</th><th className="pb-3 font-medium">Días</th><th className="pb-3 text-right font-medium">Acciones</th></tr></thead>
            <tbody>
              {loading && <tr><td colSpan={5} className="py-6 text-center text-slate-400">Cargando licencias...</td></tr>}
              {!loading && !pendientes.length && <tr><td colSpan={5} className="py-6 text-center text-slate-400">No hay licencias pendientes.</td></tr>}
              {pendientes.map((item) => (
                <tr key={item.id} className="border-b border-slate-100 align-top last:border-0">
                  <td className="py-3 font-semibold">{item.nombreEmpleado}{item.motivo && <p className="text-xs font-normal text-slate-500">{item.motivo}</p>}</td>
                  <td className="py-3">{tipoLabels[item.tipo] ?? item.tipo}</td>
                  <td className="py-3">{formatDay(item.desde)} al {formatDay(item.hasta)}</td>
                  <td className="py-3">{item.dias}</td>
                  <td className="py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <button type="button" disabled={busy} onClick={() => approve(item)} className="rounded-lg bg-primary-600 px-3 py-2 text-xs font-semibold text-white hover:bg-primary-700 disabled:opacity-50">Aprobar</button>
                      <button type="button" disabled={busy} onClick={() => { setRejecting(item); setMotivo('') }} className="rounded-lg border border-red-300 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50">Rechazar</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-xl font-bold">Historial</h2>
          <div className="flex flex-wrap gap-3">
            <select aria-label="Filtrar por estado" value={filtroEstado} onChange={(event) => setFiltroEstado(event.target.value)} className="rounded-xl border p-2 text-sm">
              <option value="">Todos los estados</option>
              {estados.map((estado) => <option key={estado} value={estado}>{estado}</option>)}
            </select>
            <select aria-label="Filtrar por empleado" value={filtroEmpleado} onChange={(event) => setFiltroEmpleado(event.target.value)} className="rounded-xl border p-2 text-sm">
              <option value="">Todos los empleados</option>
              {saldos.map((saldo) => <option key={saldo.idUser} value={saldo.idUser}>{saldo.nombreEmpleado}</option>)}
            </select>
          </div>
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b text-xs text-slate-500"><tr><th className="pb-3 font-medium">Empleado</th><th className="pb-3 font-medium">Tipo</th><th className="pb-3 font-medium">Período</th><th className="pb-3 font-medium">Días</th><th className="pb-3 font-medium">Estado</th></tr></thead>
            <tbody>
              {!loading && !historial.length && <tr><td colSpan={5} className="py-6 text-center text-slate-400">No hay licencias para ese filtro.</td></tr>}
              {historial.map((item) => (
                <tr key={item.id} className="border-b border-slate-100 align-top last:border-0">
                  <td className="py-3 font-semibold">{item.nombreEmpleado}</td>
                  <td className="py-3">{tipoLabels[item.tipo] ?? item.tipo}</td>
                  <td className="py-3">{formatDay(item.desde)} al {formatDay(item.hasta)}</td>
                  <td className="py-3">{item.dias}</td>
                  <td className="py-3"><EstadoBadge estado={item.estado} />{item.estado === 'Rechazada' && item.motivoRechazo && <p className="mt-1 text-xs text-red-700">Motivo: {item.motivoRechazo}</p>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="text-xl font-bold">Saldo de vacaciones {saldos[0]?.anio ?? ''}</h2>
        <p className="mt-1 text-sm text-slate-500">Días corridos según la antigüedad al 31/12 (art. 150 LCT). Las pendientes ya se descuentan del disponible.</p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b text-xs text-slate-500"><tr><th className="pb-3 font-medium">Empleado</th><th className="pb-3 font-medium">Antigüedad</th><th className="pb-3 font-medium">Corresponden</th><th className="pb-3 font-medium">Tomados</th><th className="pb-3 font-medium">Pendientes</th><th className="pb-3 font-medium">Disponibles</th></tr></thead>
            <tbody>
              {!loading && !saldos.length && <tr><td colSpan={6} className="py-6 text-center text-slate-400">No hay empleados activos.</td></tr>}
              {saldos.map((saldo) => (
                <tr key={saldo.idUser} className="border-b border-slate-100 align-top last:border-0">
                  <td className="py-3 font-semibold">{saldo.nombreEmpleado}{saldo.mensaje && <p className="max-w-xs text-xs font-normal text-amber-700">{saldo.mensaje}</p>}</td>
                  <td className="py-3">{saldo.aniosAntiguedad == null ? '-' : `${saldo.aniosAntiguedad} ${saldo.aniosAntiguedad === 1 ? 'año' : 'años'}`}</td>
                  <td className="py-3">{saldo.corresponden}</td>
                  <td className="py-3">{saldo.tomados}</td>
                  <td className="py-3">{saldo.pendientes}</td>
                  <td className="py-3 font-semibold">{saldo.disponibles}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {rejecting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={confirmReject} role="dialog" aria-modal="true" aria-labelledby="reject-licencia-title" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 id="reject-licencia-title" className="text-lg font-bold">Rechazar licencia</h2>
            <p className="mt-1 text-sm text-slate-500">{rejecting.nombreEmpleado}: {formatDay(rejecting.desde)} al {formatDay(rejecting.hasta)}. El empleado va a ver el motivo.</p>
            <label className="mt-4 block text-xs font-semibold text-slate-500">Motivo del rechazo
              <textarea required minLength={3} maxLength={250} rows={3} value={motivo} onChange={(event) => setMotivo(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-normal text-slate-900" />
            </label>
            <div className="mt-5 flex justify-end gap-3">
              <button type="button" disabled={busy} onClick={() => setRejecting(null)} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50">Cancelar</button>
              <button type="submit" disabled={busy || motivo.trim().length < 3} className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50">{busy ? 'Rechazando...' : 'Rechazar'}</button>
            </div>
          </form>
        </div>
      )}
    </section>
  )
}
