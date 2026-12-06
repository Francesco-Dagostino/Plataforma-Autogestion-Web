import { useEffect, useState } from 'react'
import { useToast } from '../../context/ToastContext'
import { createConcepto, getConceptos, setConceptoActive, updateConcepto } from '../../features/admin/adminService'

const money = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' })
const tipos = { Remunerativo: 'Remunerativo', NoRemunerativo: 'No remunerativo', Descuento: 'Descuento', ContribucionPatronal: 'Contribución patronal' }
const bases = {
  Horas: 'Horas trabajadas',
  RemuneracionHoras: 'Remuneración por horas',
  BrutoRemunerativo: 'Bruto remunerativo',
  TotalHaberes: 'Remunerativo + no remunerativo',
  Fijo: 'Monto fijo',
}
const basesPorTipo = {
  Remunerativo: ['Horas', 'RemuneracionHoras', 'Fijo'],
  NoRemunerativo: ['RemuneracionHoras', 'Fijo'],
  Descuento: ['BrutoRemunerativo', 'TotalHaberes', 'Fijo'],
  ContribucionPatronal: ['BrutoRemunerativo', 'TotalHaberes', 'Fijo'],
}
// Códigos que interpreta el motor: no se puede cambiar su tipo ni el código.
const codigosDeSistema = [100, 110, 120, 121, 130]
const emptyForm = { codigo: '', descripcion: '', tipo: 'Descuento', baseCalculo: 'BrutoRemunerativo', porcentaje: '', montoFijo: '', baseMinima: '', baseMaxima: '' }
const fieldClass = 'mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-normal normal-case text-slate-900'
const num = (value) => (value === '' || value == null ? null : Number(value))

function valueLabel(c) {
  if (c.montoFijo != null) return money.format(c.montoFijo)
  if (c.porcentaje != null) return `${c.porcentaje}%`
  return 'Sin valor'
}

// ABM de conceptos de liquidación: haberes, descuentos y contribuciones patronales de la empresa.
export function ConceptosPanel() {
  const { toast } = useToast()
  const [items, setItems] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [editing, setEditing] = useState(null)
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(true)

  async function load() {
    try {
      setItems((await getConceptos()) ?? [])
    } catch (e) {
      toast.error(e.message)
    }
  }

  useEffect(() => {
    let active = true
    getConceptos()
      .then((result) => { if (active) setItems(result ?? []) })
      .catch((e) => toast.error(e.message))
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [toast])

  function startEdit(c) {
    setEditing(c)
    setForm({
      codigo: String(c.codigo),
      descripcion: c.descripcion,
      tipo: c.tipo,
      baseCalculo: c.baseCalculo,
      porcentaje: c.porcentaje == null ? '' : String(c.porcentaje),
      montoFijo: c.montoFijo == null ? '' : String(c.montoFijo),
      baseMinima: c.baseMinima == null ? '' : String(c.baseMinima),
      baseMaxima: c.baseMaxima == null ? '' : String(c.baseMaxima),
    })
  }

  function cancelEdit() {
    setEditing(null)
    setForm(emptyForm)
  }

  function changeTipo(tipo) {
    setForm({ ...form, tipo, baseCalculo: basesPorTipo[tipo][0] })
  }

  async function save(event) {
    event.preventDefault()
    setBusy(true)
    try {
      const payload = {
        codigo: Number(form.codigo),
        descripcion: form.descripcion.trim(),
        tipo: form.tipo,
        baseCalculo: form.baseCalculo,
        porcentaje: num(form.porcentaje),
        montoFijo: num(form.montoFijo),
        baseMinima: num(form.baseMinima),
        baseMaxima: num(form.baseMaxima),
      }
      if (editing) await updateConcepto(editing.id, payload)
      else await createConcepto(payload)
      toast.success(editing ? 'Concepto actualizado.' : 'Concepto creado.')
      cancelEdit()
      await load()
    } catch (e) {
      toast.error(e.message)
    } finally {
      setBusy(false)
    }
  }

  async function toggle(c) {
    setBusy(true)
    try {
      await setConceptoActive(c.id, !c.isActive)
      await load()
    } catch (e) {
      toast.error(e.message)
    } finally {
      setBusy(false)
    }
  }

  const isSystem = editing && codigosDeSistema.includes(editing.codigo)
  const limitsApply = form.tipo === 'Descuento' || form.tipo === 'ContribucionPatronal'

  return (
    <section className="grid gap-5 xl:grid-cols-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 xl:col-span-3">
        <h2 className="text-2xl font-bold">Conceptos de liquidación</h2>
        <p className="mt-1 text-sm text-slate-500">Haberes, descuentos y contribuciones patronales que usa el cálculo del recibo. Los porcentajes de las contribuciones vienen vacíos: confirmalos con tu contador o tu convenio antes de activarlos. Los cambios rigen para las próximas liquidaciones; los recibos ya cerrados no se modifican.</p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b text-xs text-slate-500"><tr><th className="pb-3 font-medium">Código</th><th className="pb-3 font-medium">Concepto</th><th className="pb-3 font-medium">Tipo</th><th className="pb-3 font-medium">Valor</th><th className="pb-3 font-medium">Base</th><th className="pb-3 text-right font-medium">Acciones</th></tr></thead>
            <tbody>
              {loading && !items.length && <tr><td colSpan={6} className="py-6 text-center text-slate-400">Cargando conceptos...</td></tr>}
              {items.map((c) => (
                <tr key={c.id} className={`border-b border-slate-100 last:border-0 ${c.isActive ? '' : 'text-slate-400'}`}>
                  <td className="py-3 font-mono">{c.codigo}</td>
                  <td>{c.descripcion}{!c.isActive && <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-500">Inactivo</span>}</td>
                  <td>{tipos[c.tipo] ?? c.tipo}</td>
                  <td>{valueLabel(c)}{(c.baseMinima != null || c.baseMaxima != null) && <span className="ml-1 text-xs text-slate-400">({c.baseMinima != null ? `mín. ${money.format(c.baseMinima)}` : ''}{c.baseMinima != null && c.baseMaxima != null ? ' · ' : ''}{c.baseMaxima != null ? `tope ${money.format(c.baseMaxima)}` : ''})</span>}</td>
                  <td>{bases[c.baseCalculo] ?? c.baseCalculo}</td>
                  <td className="py-3 text-right">
                    <button type="button" disabled={busy} onClick={() => startEdit(c)} className="mr-2 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">Editar</button>
                    <button type="button" disabled={busy} onClick={() => toggle(c)} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">{c.isActive ? 'Desactivar' : 'Activar'}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <form onSubmit={save} className="h-fit rounded-2xl border border-slate-200 bg-white p-5 xl:col-span-2">
        <h2 className="text-xl font-bold">{editing ? `Editar concepto ${editing.codigo}` : 'Nuevo concepto'}</h2>
        <label className="mt-3 block text-xs font-semibold text-slate-500">Código<input required type="number" min="1" max="9999" disabled={!!editing} value={form.codigo} onChange={(event) => setForm({ ...form, codigo: event.target.value })} className={fieldClass} /></label>
        <label className="mt-3 block text-xs font-semibold text-slate-500">Descripción<input required maxLength={150} value={form.descripcion} onChange={(event) => setForm({ ...form, descripcion: event.target.value })} className={fieldClass} /></label>
        <label className="mt-3 block text-xs font-semibold text-slate-500">Tipo<select disabled={isSystem} value={form.tipo} onChange={(event) => changeTipo(event.target.value)} className={fieldClass}>{Object.entries(tipos).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
        <label className="mt-3 block text-xs font-semibold text-slate-500">Se calcula sobre<select value={form.baseCalculo} onChange={(event) => setForm({ ...form, baseCalculo: event.target.value })} className={fieldClass}>{[...new Set([...basesPorTipo[form.tipo], form.baseCalculo])].map((key) => <option key={key} value={key}>{bases[key]}</option>)}</select></label>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <label className="block text-xs font-semibold text-slate-500">Porcentaje (%)<input type="number" min="0" max="100" step="0.01" disabled={form.montoFijo !== ''} value={form.porcentaje} onChange={(event) => setForm({ ...form, porcentaje: event.target.value })} className={fieldClass} /></label>
          <label className="block text-xs font-semibold text-slate-500">o monto fijo (ARS)<input type="number" min="0" step="0.01" disabled={form.porcentaje !== ''} value={form.montoFijo} onChange={(event) => setForm({ ...form, montoFijo: event.target.value })} className={fieldClass} /></label>
        </div>
        {limitsApply && (
          <div className="mt-3 grid grid-cols-2 gap-3">
            <label className="block text-xs font-semibold text-slate-500">Base mínima (opcional)<input type="number" min="0" step="0.01" value={form.baseMinima} onChange={(event) => setForm({ ...form, baseMinima: event.target.value })} className={fieldClass} /></label>
            <label className="block text-xs font-semibold text-slate-500">Tope de base (opcional)<input type="number" min="0" step="0.01" value={form.baseMaxima} onChange={(event) => setForm({ ...form, baseMaxima: event.target.value })} className={fieldClass} /></label>
          </div>
        )}
        {isSystem && <p className="mt-3 text-xs text-slate-500">Este código lo interpreta el motor (horas y antigüedad). En 120 el porcentaje es el recargo sobre el valor hora (día hábil); el 121 (horas extra en feriado) se paga al valor de feriado sin recargo adicional; en 130 es el porcentaje por año de antigüedad.</p>}
        <div className="mt-4 flex gap-3">
          <button disabled={busy} className="flex-1 rounded-xl bg-primary-600 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy ? 'Guardando...' : editing ? 'Guardar cambios' : 'Crear concepto'}</button>
          {editing && <button type="button" disabled={busy} onClick={cancelEdit} className="rounded-xl px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-100 disabled:opacity-50">Cancelar</button>}
        </div>
      </form>
    </section>
  )
}
