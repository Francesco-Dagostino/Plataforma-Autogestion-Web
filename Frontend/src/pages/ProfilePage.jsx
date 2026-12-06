import { useEffect, useState } from 'react'
import { Sidebar } from '../components/layout/Sidebar'
import { useToast } from '../context/ToastContext'
import { getCurrentUser } from '../features/auth/authService'
import { getUserRole } from '../features/auth/authStorage'

const superAdminNavigation = [{ label: 'Empresas', icon: 'building', path: '/super-admin' }]
const adminNavigation = [
  { label: 'Aprobaciones', icon: 'home', path: '/admin' },
  { label: 'Empleados', icon: 'clock', path: '/admin/empleados' },
  { label: 'Liquidaciones', icon: 'receipt', path: '/admin/liquidaciones' },
  { label: 'Licencias', icon: 'calendar', path: '/admin/licencias' },
  { label: 'Estadísticas', icon: 'chart', path: '/admin/estadisticas' },
  { label: 'Mi empresa', icon: 'building', path: '/admin/mi-empresa' },
]

export function ProfilePage() {
  const role = getUserRole()
  const isSuperAdmin = role === 'SuperAdmin'
  const isAdmin = role === 'Admin'
  const [user, setUser] = useState(null)
  const { toast } = useToast()
  const [error, setError] = useState(false)

  useEffect(() => {
    async function loadUser() {
      try {
        const currentUser = await getCurrentUser()
        setUser(currentUser)
      } catch (requestError) {
        setError(true)
        toast.error(requestError.message)
      }
    }

    loadUser()
  }, [toast])

  const initials = user?.name
    ? user.name
        .split(' ')
        .map((word) => word[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : '--'

  const creationDate = user?.creationDate
    ? new Date(user.creationDate).toLocaleDateString('es-AR')
    : ''

  return (
    <main className="min-h-screen bg-slate-100 lg:flex">
      <Sidebar
        navigation={isSuperAdmin ? superAdminNavigation : isAdmin ? adminNavigation : undefined}
        homePath={isSuperAdmin ? '/super-admin' : isAdmin ? '/admin' : undefined}
        subtitle={isSuperAdmin ? 'Administración global' : isAdmin ? 'Panel de administración' : undefined}
      />

      <section className="flex-1 p-5 sm:p-8">
        <div className="mx-auto max-w-3xl">
          <div className="mb-7">
            <h1 className="text-2xl font-bold text-slate-900">
              Mi perfil
            </h1>
            <p className="mt-1 text-slate-500">
              Consultá los datos de tu cuenta.
            </p>
          </div>

          {!user && !error && (
            <p className="text-slate-500">Cargando datos...</p>
          )}

          {user && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <div className="flex items-center gap-4 border-b border-slate-200 pb-6">
                <div className="grid size-16 place-items-center rounded-full bg-primary-100 text-lg font-bold text-primary-800">
                  {initials}
                </div>

                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    {user.name}
                  </h2>
                  <p className="text-sm text-slate-500">{user.role}</p>
                </div>
              </div>

              <dl className="mt-6 grid gap-5 sm:grid-cols-2">
                <div>
                  <dt className="text-sm font-medium text-slate-500">
                    Nombre completo
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-900">
                    {user.name}
                  </dd>
                </div>

                <div>
                  <dt className="text-sm font-medium text-slate-500">
                    Correo electrónico
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-900">
                    {user.email}
                  </dd>
                </div>

                <div>
                  <dt className="text-sm font-medium text-slate-500">
                    Usuario
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-900">
                    {user.userName}
                  </dd>
                </div>

                <div>
                  <dt className="text-sm font-medium text-slate-500">
                    Fecha de alta
                  </dt>
                  <dd className="mt-1 font-semibold text-slate-900">
                    {creationDate}
                  </dd>
                </div>
              </dl>
            </section>
          )}
        </div>
      </section>
    </main>
  )
}
