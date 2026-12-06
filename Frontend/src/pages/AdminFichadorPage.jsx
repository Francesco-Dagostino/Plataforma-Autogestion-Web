import { useEffect, useRef, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { Sidebar } from '../components/layout/Sidebar'
import { adminNavigation } from '../components/layout/adminNavigation'
import { getFichajeQr } from '../features/admin/adminService'

// El código del QR rota cada 30 s y el servidor acepta uno más antes y uno más después. El vencimiento se calcula con
// los segundos que informa el servidor (no con el reloj de la tablet, que puede estar corrido) y el siguiente se pide
// apenas vence; si no hay red, se sigue mostrando el último unos segundos más.
const REFRESH_AFTER_MS = 500
const RETRY_MS = 4000
const GRACE_MS = 15000
const MAX_FAILURES_VISIBLE = 3

export function AdminFichadorPage() {
  const [qr, setQr] = useState(null)
  const [now, setNow] = useState(() => Date.now())
  const [failures, setFailures] = useState(0)
  const [errorMessage, setErrorMessage] = useState('')
  const timer = useRef(null)

  useEffect(() => {
    let stopped = false

    async function refresh() {
      window.clearTimeout(timer.current)
      let delay = RETRY_MS
      try {
        const next = await getFichajeQr()
        if (stopped) return
        const expiresAtLocal = Date.now() + Number(next.segundosRestantes) * 1000
        setQr({ ...next, expiresAtLocal })
        setFailures(0)
        setErrorMessage('')
        delay = Math.max(REFRESH_AFTER_MS, expiresAtLocal + REFRESH_AFTER_MS - Date.now())
      } catch (error) {
        if (stopped) return
        setFailures((count) => count + 1)
        setErrorMessage(error.message || 'No se pudo actualizar el QR.')
      }
      timer.current = window.setTimeout(refresh, delay)
    }

    // El primer pedido sale del cuerpo del efecto: el setState ocurre cuando responde la API.
    timer.current = window.setTimeout(refresh, 0)
    const tick = window.setInterval(() => setNow(Date.now()), 250)
    // Al volver a la pestaña (o despertar la tablet) los timers pueden haberse demorado: se pide un código nuevo ya.
    const onVisible = () => {
      if (document.visibilityState !== 'visible') return
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(refresh, 0)
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      stopped = true
      window.clearTimeout(timer.current)
      window.clearInterval(tick)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  const expiresAt = qr ? qr.expiresAtLocal : 0
  const secondsLeft = Math.max(0, Math.ceil((expiresAt - now) / 1000))
  // El servidor acepta el código hasta un paso después de que vence: pasado eso, mostrarlo solo confunde.
  const qrUsable = Boolean(qr) && now < expiresAt + GRACE_MS
  const offline = failures > 0
  const progress = Math.min(100, Math.max(0, ((expiresAt - now) / 30000) * 100))

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900 lg:flex">
      <Sidebar navigation={adminNavigation} homePath="/admin" subtitle="Panel de administración" />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 sm:px-8">
          <h1 className="text-xl font-bold">Fichador</h1>
          <p className="text-sm text-slate-500">Pantalla para tablet o monitor en la entrada</p>
        </header>

        <div className="grid flex-1 place-items-center p-5 sm:p-8">
          <section className="w-full max-w-xl text-center">
            <h2 className="text-3xl font-bold sm:text-4xl">Fichá tu entrada o salida</h2>
            <p className="mt-2 text-base text-slate-500 sm:text-lg">
              Escaneá el código con la cámara de tu celular e ingresá a tu cuenta. El código cambia cada 30 segundos.
            </p>

            <div className="mx-auto mt-8 aspect-square w-full max-w-md rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              {qrUsable ? (
                <QRCodeSVG
                  value={qr.url}
                  level="M"
                  marginSize={2}
                  bgColor="#ffffff"
                  fgColor="#000000"
                  className="h-full w-full"
                  role="img"
                  aria-label="Código QR para fichar"
                />
              ) : (
                <div className="grid h-full place-items-center text-lg text-slate-400">
                  {offline ? 'Sin conexión con el servidor. Reintentando...' : 'Generando código...'}
                </div>
              )}
            </div>

            <div className="mx-auto mt-6 w-full max-w-md">
              <div className="h-2 overflow-hidden rounded-full bg-slate-200" aria-hidden="true">
                <div className="h-full rounded-full bg-primary-600 transition-[width] duration-200 ease-linear" style={{ width: `${qrUsable ? progress : 0}%` }} />
              </div>
              <p className="mt-2 text-lg font-semibold tabular-nums text-slate-700" aria-live="off">
                {qrUsable ? `Se renueva en ${secondsLeft} s` : 'Esperando un código nuevo'}
              </p>
            </div>

            {offline && (
              <p role="alert" className="mx-auto mt-4 max-w-md rounded-xl bg-amber-50 p-3 text-sm font-medium text-amber-800">
                {failures >= MAX_FAILURES_VISIBLE || !qrUsable
                  ? `No se pudo actualizar el código (${errorMessage}). Reintentando...`
                  : 'Problema de conexión: se sigue mostrando el último código mientras reintenta.'}
              </p>
            )}
          </section>
        </div>
      </div>
    </main>
  )
}
