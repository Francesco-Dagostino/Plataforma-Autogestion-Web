import { Fragment, useState } from 'react'
import { ReciboLineasDetalle } from '../liquidations/ReciboLineasDetalle'

const formatMoney = (value) => Number(value ?? 0).toLocaleString('es-AR', { style: 'currency', currency: 'ARS' })
const formatDateTime = (value) => new Date(value).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' })

// Mismo cuadro para la vista previa (simulación) y para el cierre consultado: un recibo por empleado.
// En la vista previa todavía no hay conformidad porque el recibo no existe.
export function LiquidationSummaryTable({ liquidation }) {
  const [expandedId, setExpandedId] = useState(null)
  const isClosed = liquidation.isClosed
  const isSac = liquidation.tipo === 'Sac'

  return (
    <div className="mt-4">
      <p className={`mb-2 text-sm font-semibold ${isClosed ? 'text-primary-800' : 'text-amber-700'}`}>
        {isSac ? `Aguinaldo (SAC) ${liquidation.periodoLegible ?? ''}: ` : ''}{isClosed ? 'Liquidación cerrada' : 'Vista previa de la simulación: todavía no se guardó nada'}
      </p>
      {liquidation.advertencias?.length > 0 && (
        <ul className="mb-3 space-y-1 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">
          {liquidation.advertencias.map((aviso) => <li key={aviso}>{aviso}</li>)}
        </ul>
      )}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b text-xs text-slate-500">
            <tr>
              <th className="pb-2 font-medium">Empleado</th>
              {!isSac && <th className="pb-2 font-medium">Horas</th>}
              <th className="pb-2 font-medium">Bruto</th>
              <th className="pb-2 font-medium">No remun.</th>
              <th className="pb-2 font-medium">Descuentos</th>
              <th className="pb-2 font-medium">Neto</th>
              <th className="pb-2 font-medium">Contribuciones</th>
              <th className="pb-2 font-medium">Conformidad</th>
            </tr>
          </thead>
          <tbody>
            {liquidation.detalles.map((item) => {
              const expanded = expandedId === item.idUser
              return (
                <Fragment key={item.idUser}>
                  <tr className="border-b border-slate-100">
                    <td className="py-2">
                      <button type="button" aria-expanded={expanded} onClick={() => setExpandedId(expanded ? null : item.idUser)} className="flex items-center gap-2 hover:text-primary-700">
                        <span aria-hidden="true" className={`inline-block text-xs text-slate-400 transition-transform ${expanded ? 'rotate-90' : ''}`}>▶</span>
                        {item.nombreEmpleado}
                      </button>
                    </td>
                    {!isSac && <td>{item.totalHoras}</td>}
                    <td>{formatMoney(item.bruto)}</td>
                    <td>{formatMoney(item.totalNoRemunerativo)}</td>
                    <td>{formatMoney(item.totalDescuentos)}</td>
                    <td className="font-semibold">{formatMoney(item.monto)}</td>
                    <td className="text-slate-500">{formatMoney(item.totalContribuciones)}</td>
                    <td>
                      {!isClosed ? <span className="text-slate-400">-</span>
                        : item.conformidadEmpleado
                          ? <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-700">Conforme el {formatDateTime(item.conformidadEmpleado)}</span>
                          : <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-700">Pendiente</span>}
                    </td>
                  </tr>
                  {expanded && (
                    <tr className="border-b border-slate-100 bg-slate-50">
                      <td colSpan={isSac ? 7 : 8} className="px-4 py-3"><ReciboLineasDetalle lineas={item.lineas} /></td>
                    </tr>
                  )}
                </Fragment>
              )
            })}
          </tbody>
        </table>
      </div>
      {isClosed && liquidation.periodoUltimoDeposito && (
        <p className="mt-3 text-xs text-slate-500">
          Último depósito de aportes: {new Date(liquidation.fechaUltimoDeposito).toLocaleDateString('es-AR', { timeZone: 'UTC' })}, período {liquidation.periodoUltimoDeposito}{liquidation.bancoUltimoDeposito ? `, ${liquidation.bancoUltimoDeposito}` : ''}.
        </p>
      )}
    </div>
  )
}
