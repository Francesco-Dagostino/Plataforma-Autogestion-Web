import { Card } from '../ui/Card'

// Saldo de vacaciones del año (días corridos): corresponden, tomados, pendientes y disponibles.
export function SaldoVacacionesCard({ saldo, loading }) {
  if (loading && !saldo) return <Card><p className="text-sm text-slate-400">Cargando saldo de vacaciones...</p></Card>
  if (!saldo) return null

  const items = [
    ['Corresponden', saldo.corresponden],
    ['Tomados', saldo.tomados],
    ['Pendientes', saldo.pendientes],
    ['Disponibles', saldo.disponibles],
  ]

  return (
    <Card>
      <p className="text-sm font-medium text-slate-500">Saldo de vacaciones {saldo.anio}</p>
      <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {items.map(([label, value]) => (
          <div key={label}>
            <p className={`text-3xl font-bold ${label === 'Disponibles' ? 'text-primary-700' : ''}`}>{value}<span className="ml-1 text-sm text-slate-400">días</span></p>
            <p className="text-xs text-slate-500">{label}</p>
          </div>
        ))}
      </div>
      {saldo.aniosAntiguedad != null && !saldo.proporcional && <p className="mt-3 text-xs text-slate-500">Según tu antigüedad al 31/12: {saldo.aniosAntiguedad} {saldo.aniosAntiguedad === 1 ? 'año' : 'años'}. Días corridos (art. 150 LCT).</p>}
      {saldo.mensaje && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">{saldo.mensaje}</p>}
    </Card>
  )
}
