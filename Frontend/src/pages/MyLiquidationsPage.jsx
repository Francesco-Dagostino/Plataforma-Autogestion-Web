import { Fragment, useCallback, useEffect, useState } from 'react'
import { Sidebar } from '../components/layout/Sidebar'
import { Card } from '../components/ui/Card'
import { ReciboLineasDetalle } from '../components/liquidations/ReciboLineasDetalle'
import { useToast } from '../context/ToastContext'
import { downloadMyPayslip, getMyLiquidations, giveConformity } from '../features/liquidations/liquidationService'

// "2026-10" -> octubre de 2026. Los recibos viejos sin período usan la fecha de la liquidación.
function formatPeriod(item) {
  if (item.periodoLegible) return item.periodoLegible
  const match = /^(\d{4})-(\d{2})$/.exec(item.periodo ?? '')
  const date = match ? new Date(Number(match[1]), Number(match[2]) - 1, 1) : new Date(item.liquidationDate)
  return date.toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })
}
const formatAmount = (value) => Number(value ?? 0).toLocaleString('es-AR', { style: 'currency', currency: 'ARS' })
const formatDateTime = (value) => new Date(value).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' })
// La fecha de pago se guarda como día (medianoche UTC): se muestra en UTC para que no retroceda un día.
const formatDay = (value) => new Date(value).toLocaleDateString('es-AR', { timeZone: 'UTC' })
// Recibos anteriores al motor de liquidación solo tienen el monto total.
const netoDe = (item) => (item.neto > 0 ? item.neto : item.amount)

export function MyLiquidationsPage() {
  const [liquidations, setLiquidations] = useState([])
  const [loading, setLoading] = useState(true)
  const [downloadingId, setDownloadingId] = useState(null)
  const [expandedId, setExpandedId] = useState(null)
  const [conformityTarget, setConformityTarget] = useState(null)
  const [confirming, setConfirming] = useState(false)
  const { toast } = useToast()

  const loadLiquidations = useCallback(async () => {
    setLoading(true)
    try {
      setLiquidations((await getMyLiquidations()) ?? [])
    } catch (loadError) {
      toast.error(loadError.message || 'No se pudieron cargar tus recibos.')
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => { loadLiquidations() }, [loadLiquidations])

  async function handleDownload(item) {
    setDownloadingId(item.id)
    try {
      const pdf = await downloadMyPayslip(item.id)
      const url = URL.createObjectURL(pdf)
      const link = document.createElement('a')
      link.href = url
      link.download = `recibo_${item.periodo ?? item.id}.pdf`
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (downloadError) {
      toast.error(downloadError.message || 'No se pudo descargar el recibo.')
    } finally {
      setDownloadingId(null)
    }
  }

  async function handleConfirmConformity() {
    if (!conformityTarget) return
    setConfirming(true)
    try {
      const result = await giveConformity(conformityTarget.id)
      setLiquidations((items) => items.map((item) => (item.id === conformityTarget.id ? { ...item, conformidadEmpleado: result.conformidadEmpleado } : item)))
      toast.success('Registramos tu conformidad con el recibo.')
      setConformityTarget(null)
    } catch (conformityError) {
      toast.error(conformityError.message || 'No se pudo registrar la conformidad.')
    } finally {
      setConfirming(false)
    }
  }

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900 lg:flex">
      <Sidebar />
      <div className="min-w-0 flex-1">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 sm:px-8">
          <div><h1 className="text-xl font-bold">Mis recibos</h1></div>
          <button onClick={loadLiquidations} disabled={loading} className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50">{loading ? 'Actualizando...' : 'Actualizar'}</button>
        </header>

        <div className="mx-auto max-w-7xl p-5 sm:p-8">
          <div className="mb-6"><h2 className="text-2xl font-bold">Recibos de sueldo</h2><p className="mt-1 text-slate-500">Acá ves tus recibos de los períodos ya cerrados. Podés revisar el detalle, descargarlos y dar tu conformidad.</p></div>

          <Card>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="border-b border-slate-200 text-xs text-slate-500"><tr><th className="pb-3 font-medium">Período</th><th className="pb-3 font-medium">Bruto</th><th className="pb-3 font-medium">No remun.</th><th className="pb-3 font-medium">Descuentos</th><th className="pb-3 font-medium">Neto</th><th className="pb-3 font-medium">Conformidad</th><th className="pb-3 text-right font-medium">Acciones</th></tr></thead>
                <tbody>
                  {loading ? <tr><td colSpan={7} className="py-8 text-center text-slate-400">Cargando tus recibos...</td></tr>
                    : liquidations.length === 0 ? <tr><td colSpan={7} className="py-8 text-center text-slate-500">Todavía no hay recibos de períodos cerrados para mostrar.</td></tr>
                      : liquidations.map((item) => {
                        const expanded = expandedId === item.id
                        return (
                          <Fragment key={item.id}>
                            <tr className="border-b border-slate-100">
                              <td className="py-4">
                                <button type="button" aria-expanded={expanded} onClick={() => setExpandedId(expanded ? null : item.id)} className="flex items-center gap-2 font-semibold first-letter:uppercase hover:text-primary-700">
                                  <span aria-hidden="true" className={`inline-block text-xs text-slate-400 transition-transform ${expanded ? 'rotate-90' : ''}`}>▶</span>
                                  {formatPeriod(item)}{item.tipo === 'Sac' && <span className="rounded-full bg-primary-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-primary-800">Aguinaldo</span>}
                                </button>
                              </td>
                              <td className="py-4">{formatAmount(item.bruto > 0 ? item.bruto : item.amount)}</td>
                              <td className="py-4">{item.totalNoRemunerativo > 0 ? formatAmount(item.totalNoRemunerativo) : '-'}</td>
                              <td className="py-4 text-red-700">{item.totalDescuentos > 0 ? formatAmount(item.totalDescuentos) : '-'}</td>
                              <td className="py-4 font-semibold">{formatAmount(netoDe(item))}</td>
                              <td className="py-4">{item.conformidadEmpleado
                                ? <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700">Conforme el {formatDateTime(item.conformidadEmpleado)}</span>
                                : <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-700">Pendiente</span>}</td>
                              <td className="py-4 text-right">
                                <div className="flex flex-wrap justify-end gap-2">
                                  <button type="button" onClick={() => handleDownload(item)} disabled={downloadingId !== null} className="rounded-lg border border-primary-700 px-3 py-2 text-xs font-semibold text-primary-700 transition hover:bg-primary-50 disabled:opacity-50">{downloadingId === item.id ? 'Descargando...' : 'Descargar PDF'}</button>
                                  {!item.conformidadEmpleado && <button type="button" onClick={() => setConformityTarget(item)} className="rounded-lg bg-primary-700 px-3 py-2 text-xs font-semibold text-white transition hover:bg-primary-800">Dar conformidad</button>}
                                </div>
                              </td>
                            </tr>
                            {expanded && (
                              <tr className="border-b border-slate-100 bg-slate-50">
                                <td colSpan={7} className="px-4 py-4">
                                  <ReciboLineasDetalle lineas={item.lineas} />
                                  <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-1 text-xs text-slate-500">
                                    <div><dt className="inline font-semibold">Horas: </dt><dd className="inline">{Number(item.totalHours ?? 0).toLocaleString('es-AR')} h</dd></div>
                                    <div><dt className="inline font-semibold">Fecha de pago: </dt><dd className="inline">{item.fechaPago ? formatDay(item.fechaPago) : 'No informada'}</dd></div>
                                    {item.totalContribuciones > 0 && <div><dt className="inline font-semibold">Contribuciones patronales: </dt><dd className="inline">{formatAmount(item.totalContribuciones)}</dd></div>}
                                  </dl>
                                </td>
                              </tr>
                            )}
                          </Fragment>
                        )
                      })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>

      {conformityTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <section role="alertdialog" aria-modal="true" aria-labelledby="conformity-title" className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 id="conformity-title" className="text-lg font-bold">Dar conformidad</h2>
            <p className="mt-1 text-sm text-slate-500">Vas a confirmar que revisaste tu recibo de <span className="font-semibold first-letter:uppercase">{formatPeriod(conformityTarget)}</span> por {formatAmount(netoDe(conformityTarget))}. Queda registrada la fecha y hora y no se puede deshacer.</p>
            <div className="mt-5 flex justify-end gap-3">
              <button type="button" disabled={confirming} onClick={() => setConformityTarget(null)} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50">Cancelar</button>
              <button type="button" disabled={confirming} onClick={handleConfirmConformity} className="rounded-xl bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 disabled:opacity-50">{confirming ? 'Registrando...' : 'Confirmar'}</button>
            </div>
          </section>
        </div>
      )}
    </main>
  )
}
