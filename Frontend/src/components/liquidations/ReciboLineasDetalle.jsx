const formatMoney = (value) => Number(value ?? 0).toLocaleString('es-AR', { style: 'currency', currency: 'ARS' })
const formatNumber = (value) => Number(value).toLocaleString('es-AR', { maximumFractionDigits: 2 })

// Los tipos llegan como texto (el backend serializa los enums como string).
const groups = [
  { title: 'Haberes', types: ['Remunerativo', 'NoRemunerativo'], tone: 'text-slate-900' },
  { title: 'Descuentos', types: ['Descuento'], tone: 'text-red-700' },
  { title: 'Contribuciones patronales (informativas, no se descuentan)', types: ['ContribucionPatronal'], tone: 'text-slate-500' },
]

// Renglones del recibo agrupados en haberes, descuentos y contribuciones. Lo usan el empleado y el admin.
export function ReciboLineasDetalle({ lineas }) {
  if (!lineas?.length) {
    return <p className="text-sm text-slate-500">Este recibo es anterior al detalle por renglones: solo tiene el total liquidado.</p>
  }

  return (
    <div className="space-y-4">
      {groups.map((group) => {
        const rows = lineas.filter((linea) => group.types.includes(linea.tipo))
        if (rows.length === 0) return null
        return (
          <div key={group.title}>
            <h4 className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{group.title}</h4>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[420px] text-left text-sm">
                <tbody>
                  {rows.map((linea) => (
                    <tr key={`${linea.codigo}-${linea.orden}`} className="border-b border-slate-100 last:border-0">
                      <td className="w-12 py-1.5 pr-2 text-xs text-slate-400">{linea.codigo}</td>
                      <td className="py-1.5 pr-2">
                        {linea.descripcion}
                        {linea.tipo === 'NoRemunerativo' && <span className="ml-1 text-xs text-slate-400">(no remunerativo)</span>}
                      </td>
                      <td className="py-1.5 pr-2 text-xs text-slate-500">
                        {linea.cantidad != null && <>{formatNumber(linea.cantidad)}{linea.base != null ? ' x ' : ''}</>}
                        {linea.base != null && formatMoney(linea.base)}
                        {linea.porcentaje != null && <> · {formatNumber(linea.porcentaje)}%</>}
                      </td>
                      <td className={`py-1.5 text-right font-medium ${group.tone}`}>{formatMoney(linea.importe)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      })}
    </div>
  )
}
