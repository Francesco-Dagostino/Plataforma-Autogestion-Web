# Plataforma de Autogestión — Frontend

Portal web de la **Plataforma de Autogestión de Horas y Nómina** (TPI de Programación IV). Cada rol tiene su propio panel para cargar jornadas, aprobarlas y consultar o cerrar liquidaciones.

**Demo:** https://plataforma-autogestion-web.vercel.app/login

> La API está en Render (plan gratuito): si estuvo inactiva, el primer login puede demorar unos segundos.

## Qué hace cada rol

| Rol | Pantallas |
|---|---|
| **Empleado** | Inicio (resumen), Mis horas (cargar y editar jornadas), Mis liquidaciones (con descarga de recibo), Perfil |
| **Admin** | Panel de empresa: empleados, aprobación de horas, liquidaciones, estadísticas, datos de la empresa, historial, notificaciones |
| **SuperAdmin** | Gestión de empresas y usuarios |

Además: login con **MFA (TOTP) para el SuperAdmin**, recuperación de contraseña por mail (`/forgot-password`, `/reset-password`) y tema claro/oscuro.

## Stack

| Tecnología | Uso |
|---|---|
| React 19 | Interfaz |
| React Router 7 | Rutas y protección por rol |
| Vite 8 | Desarrollo y build |
| Tailwind CSS 4 | Estilos |
| ESLint | Calidad de código |

## Arquitectura

```
Vercel (este repo)  ──►  Render (API .NET 10)  ──►  Supabase (PostgreSQL)
```

Repo del backend: `Plataforma-Autogestion` (incluye la lista completa de endpoints).

## Estructura

```
Frontend/
├── public/
├── src/
│   ├── components/      layout (Sidebar) y ui (Card)
│   ├── features/        servicios por módulo: auth, admin, companies, workdays, liquidations, theme, pagination
│   ├── pages/           Login, Home, MyWorkdays, MyLiquidations, Profile,
│   │                    AdminDashboard, AdminHistoryOnly, SuperAdmin,
│   │                    ForgotPassword, ResetPassword
│   ├── routes/          AppRoutes, ProtectedRoute (por rol), PublicRoute
│   ├── services/        apiClient.js (fetch + token + manejo de 401)
│   ├── App.jsx · main.jsx · index.css
├── vercel.json          rewrite a index.html (SPA)
└── .env.development     VITE_API_URL
```

## Variables de entorno

| Variable | Ejemplo | Dónde |
|---|---|---|
| `VITE_API_URL` | `https://localhost:7262/api` (local) · `https://NOMBRE.onrender.com/api` (producción) | `.env.development` / panel de Vercel |

El valor **incluye `/api` y no lleva barra final**.

## Ejecución local

Requisitos: Node.js 20+ y la API corriendo (ver README del backend).

```bash
cd Frontend
npm install
npm run dev        # http://localhost:5173
```

La API solo acepta CORS desde `http://localhost:5173` y desde la URL configurada en `FrontendUrl`.

| Script | Acción |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Build de producción (`dist/`) |
| `npm run preview` | Sirve el build localmente |
| `npm run lint` | ESLint |

## Despliegue en Vercel

1. Importar el repo y poner **Root Directory** = `Frontend`.
2. Framework: Vite (build `npm run build`, salida `dist`).
3. Definir `VITE_API_URL` apuntando a la API de Render.
4. En Render, setear `FrontendUrl` con la URL de Vercel para habilitar CORS.

## Autores

Danilo Mercado · Francesco D'agostino · Facundo Nieva
