import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Logo } from '../components/Logo'
import { getUserRole } from '../features/auth/authStorage'
import { ficharWorkday } from '../features/workdays/workdayService'
import { formatArgentinaTime } from '../features/workdays/workdayDate'

// Un QR se puede usar una sola vez por empleado: si el efecto corre dos veces (StrictMode, un remonte), la segunda
// reutiliza la misma llamada en vez de mandar el código de nuevo y recibir "ya lo usaste".
const requests = new Map()

function ficharOnce(idCompany, codigo) {
  const key = `${idCompany}:${codigo}`
  if (!requests.has(key)) {
    requests.set(key, ficharWorkday({ idCompany, codigo }).then(
      (data) => ({ data }),
      (error) => ({ error: error.message || 'No se pudo registrar la fichada.' }),
    ))
  }
  return requests.get(key)
}

function readParams(searchParams) {
  const idCompany = Number(searchParams.get('c'))
  const codigo = (searchParams.get('t') ?? '').trim()
  const valid = Number.isInteger(idCompany) && idCompany > 0 && /^\d{6,10}$/.test(codigo)
  return { idCompany, codigo, valid }
}

function formatHours(value) {
  return Number(value).toLocaleString('es-AR', { maximumFractionDigits: 2 })
}

export function FicharPage() {
  const [searchParams] = useSearchParams()
  // Los parámetros se leen una sola vez: después se sacan de la URL para que recargar la página no reenvíe el código.
  const [params] = useState(() => readParams(searchParams))
  const isEmployee = getUserRole() === 'Empleado'
  const canFichar = params.valid && isEmployee
  const [result, setResult] = useState(null)

  useEffect(() => {
    if (!canFichar) return undefined
    let active = true
    // ficharOnce comparte la llamada entre los dos montajes de StrictMode: el código se manda una sola vez.
    ficharOnce(params.idCompany, params.codigo).then((outcome) => {
      if (!active) return
      // Se saca el código de la URL: recargar la página no tiene que reenviarlo.
      window.history.replaceState(window.history.state, '', '/fichar')
      setResult(outcome)
    })
    return () => { active = false }
  }, [canFichar, params])

  let content
  if (!params.valid) {
    content = <Message tone="error" title="QR no válido" text="Escaneá de nuevo el código que está en la pantalla del fichador." />
  } else if (!isEmployee) {
    content = <Message tone="error" title="Solo para empleados" text="El fichaje se hace con la cuenta de un empleado. Ingresá con tu usuario de empleado y escaneá el QR otra vez." />
  } else if (!result) {
    content = <Message tone="loading" title="Registrando tu fichada..." text="Un segundo." />
  } else if (result.error) {
    content = <Message tone="error" title="No se pudo fichar" text={result.error} hint="Si el código venció o ya lo usaste, escaneá de nuevo el QR de la pantalla." />
  } else {
    const { tipo, hora, hoursWorked } = result.data
    const isEntry = tipo === 'Entrada'
    content = (
      <Message
        tone="success"
        title={`${isEntry ? 'Entrada' : 'Salida'} registrada ${formatArgentinaTime(hora)}`}
        text={isEntry ? 'Que tengas buena jornada.' : `Trabajaste ${formatHours(hoursWorked)} h. Tu jornada quedó pendiente de aprobación.`}
      />
    )
  }

  return (
    <main className="grid min-h-screen place-items-center bg-slate-100 p-6 text-slate-900">
      <div className="w-full max-w-md">
        <Logo markHeight={32} />
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-8 text-center">
          {content}
          <div className="mt-8 flex flex-wrap justify-center gap-3 text-sm font-semibold">
            <Link to="/mis-horas" className="rounded-xl border border-slate-300 px-4 py-2.5 text-slate-700 hover:bg-slate-50">Ver mis horas</Link>
            <Link to="/inicio" className="rounded-xl px-4 py-2.5 text-primary-700 hover:bg-primary-50">Ir al inicio</Link>
          </div>
        </section>
      </div>
    </main>
  )
}

const toneStyles = {
  success: 'bg-emerald-100 text-emerald-700',
  error: 'bg-red-100 text-red-700',
  loading: 'bg-slate-100 text-slate-500',
}

function Message({ tone, title, text, hint }) {
  const symbol = tone === 'success' ? '✓' : tone === 'error' ? '!' : '…'
  return (
    <div role={tone === 'error' ? 'alert' : 'status'}>
      <div className={`mx-auto grid size-16 place-items-center rounded-full text-3xl font-bold ${toneStyles[tone]}`} aria-hidden="true">{symbol}</div>
      <h1 className="mt-5 text-2xl font-bold">{title}</h1>
      <p className="mt-2 text-slate-600">{text}</p>
      {hint && <p className="mt-3 text-sm text-slate-500">{hint}</p>}
    </div>
  )
}
