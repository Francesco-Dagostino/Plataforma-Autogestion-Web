import { useEffect, useState } from 'react'
import { useToast } from '../../context/ToastContext'
import { createCargo, getCargos, getRateHistory, setCargoActive, updateCargo } from '../../features/admin/adminService'
import { RateHistory } from './RateHistory'

const money = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' })
const emptyForm = { nombre: '', categoria: '', valorHora: '', valorHoraFeriado: '' }
const fieldClass = 'mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-normal normal-case text-slate-900'

// ABM de cargos: cada cargo define el valor hora que se le paga a quien lo ocupa.
export function CargosPanel() {
  const { toast } = useToast()
  const [cargos, setCargos] = useState([])
  const [rateHistory, setRateHistory] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(true)

  // Vuelve a leer los datos después de guardar un cambio.
  async function load() {
    try {
      const [items, history] = await Promise.all([getCargos(), getRateHistory()])
      setCargos(items ?? [])
      setRateHistory(history ?? [])
    } catch (e) {
      toast.error(e.message)
    }
  }

  useEffect(() => {
    let active = true
    Promise.all([getCargos(), getRateHistory()])
      .then(([items, history]) => {
        if (!active) return
        setCargos(items ?? [])
        setRateHistory(history ?? [])
      })
      .catch((e) => toast.error(e.message))
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [toast])

  function startEdit(cargo) {
    setEditingId(cargo.id)
    setForm({
      nombre: cargo.nombre ?? '',
      categoria: cargo.categoria ?? '',
      valorHora: String(cargo.valorHora ?? ''),
      valorHoraFeriado: cargo.valorHoraFeriado == null ? '' : String(cargo.valorHoraFeriado),
    })
  }

  function cancelEdit() {
    setEditingId(null)
    setForm(emptyForm)
  }

  async function save(event) {
    event.preventDefault()
    setBusy(true)
    try {
      const payload = {
        nombre: form.nombre.trim(),
        categoria: form.categoria.trim() || null,
        valorHora: Number(form.valorHora),
        valorHoraFeriado: form.valorHoraFeriado === '' ? null : Number(form.valorHoraFeriado),
      }
      if (editingId) await updateCargo(editingId, payload)
      else await createCargo(payload)
      toast.success(editingId ? 'Cargo actualizado.' : 'Cargo creado.')
      cancelEdit()
      await load()
    } catch (e) {
      toast.error(e.message)
    } finally {
      setBusy(false)
    }
  }

  async function toggleActive(cargo) {
    setBusy(true)
    try {
      await setCargoActive(cargo.id, !cargo.isActive)
      toast.success(cargo.isActive ? 'Cargo dado de baja.' : 'Cargo reactivado.')
      await load()
    } catch (e) {
      toast.error(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="grid gap-5 xl:grid-cols-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 xl:col-span-3">
        <h2 className="text-2xl font-bold">Cargos de la empresa</h2>
        <p className="mt-1 text-sm text-slate-500">El valor hora de cada empleado sale de su cargo. Cada jornada guarda el valor del día en que se cargó: cambiar un cargo no modifica jornadas anteriores.</p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="border-b text-xs text-slate-500"><tr><th className="pb-3 font-medium">Cargo</th><th className="pb-3 font-medium">Categoría</th><th className="pb-3 font-medium">Valor hora</th><th className="pb-3 font-medium">Feriados y fines de semana</th><th className="pb-3 text-right font-medium">Acciones</th></tr></thead>
            <tbody>
              {loading && !cargos.length && <tr><td colSpan={5} className="py-6 text-center text-slate-400">Cargando cargos...</td></tr>}
              {!loading && !cargos.length && <tr><td colSpan={5} className="py-6 text-center text-slate-400">Todavía no hay cargos. Creá el primero para poder dar de alta empleados.</td></tr>}
              {cargos.map((cargo) => (
                <tr key={cargo.id} className="border-b border-slate-100 last:border-0">
                  <td className="py-3 font-medium">{cargo.nombre}{!cargo.isActive && <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-500">De baja</span>}</td>
                  <td>{cargo.categoria ?? '—'}</td>
                  <td>{money.format(cargo.valorHora)}</td>
                  <td>{money.format(cargo.valorHoraFeriadoEfectivo)}{cargo.valorHoraFeriado == null && <span className="ml-1 text-xs text-slate-400">(el doble)</span>}</td>
                  <td className="py-3 text-right">
                    <button type="button" disabled={busy} onClick={() => startEdit(cargo)} className="mr-2 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">Editar</button>
                    <button type="button" disabled={busy} onClick={() => toggleActive(cargo)} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">{cargo.isActive ? 'Dar de baja' : 'Reactivar'}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <RateHistory items={rateHistory} />
      </div>

      <form onSubmit={save} className="h-fit rounded-2xl border border-slate-200 bg-white p-5 xl:col-span-2">
        <h2 className="text-xl font-bold">{editingId ? 'Editar cargo' : 'Nuevo cargo'}</h2>
        <label className="mt-3 block text-xs font-semibold text-slate-500">Nombre<input required maxLength={100} value={form.nombre} onChange={(event) => setForm({ ...form, nombre: event.target.value })} className={fieldClass} /></label>
        <label className="mt-3 block text-xs font-semibold text-slate-500">Categoría (opcional)<input maxLength={100} value={form.categoria} onChange={(event) => setForm({ ...form, categoria: event.target.value })} className={fieldClass} /></label>
        <label className="mt-3 block text-xs font-semibold text-slate-500">Valor por hora (ARS)<input required type="number" min="0.01" max="999999" step="0.01" value={form.valorHora} onChange={(event) => setForm({ ...form, valorHora: event.target.value })} className={fieldClass} /></label>
        <label className="mt-3 block text-xs font-semibold text-slate-500">Valor por hora en feriados y fines de semana (ARS)<input type="number" min="0.01" max="999999" step="0.01" value={form.valorHoraFeriado} onChange={(event) => setForm({ ...form, valorHoraFeriado: event.target.value })} placeholder={form.valorHora ? `Vacío: el doble (${Number(form.valorHora) * 2})` : 'Vacío: el doble del valor hora'} className={fieldClass} /></label>
        <div className="mt-4 flex gap-3">
          <button disabled={busy} className="flex-1 rounded-xl bg-primary-600 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy ? 'Guardando...' : editingId ? 'Guardar cambios' : 'Crear cargo'}</button>
          {editingId && <button type="button" disabled={busy} onClick={cancelEdit} className="rounded-xl px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50">Cancelar</button>}
        </div>
      </form>
    </section>
  )
}
