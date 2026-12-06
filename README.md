# 🧑‍💼 Plataforma de Autogestión

> Portal web de autogestión para empleados, desarrollado como Trabajo Práctico Integrador de Programación IV.

<br />

> Qué cambió en el plan legal (recibo de sueldo, licencias, aguinaldo y fichaje con QR), cómo se probó y cómo desplegarlo: ver [`CAMBIOS-PLAN-LEGAL.md`](CAMBIOS-PLAN-LEGAL.md).

<br />

## ✨ Características

**Empleado**

- 🏠 Inicio con horas de hoy y de la semana, jornadas pendientes, aviso de jornadas incompletas y saldo de vacaciones.
- 📲 **Fichaje con QR** (`/fichar`): escanea el QR del local con la cámara del celular, ingresa a su cuenta y se registra la entrada o la salida.
- ⏱️ **Mis horas**: historial con entrada, salida, origen (fichaje QR o manual) y estado (Pendiente, Aprobada, Desaprobada, Incompleta); gráfico semanal y mensual. Si olvidó fichar, pide una **corrección** con motivo obligatorio, o **completa** una jornada Incompleta con la hora de salida y el motivo.
- 🧾 **Mis recibos**: recibos cerrados (mensuales y aguinaldo), descarga del PDF legal y conformidad digital.
- 🏖️ **Mis licencias**: solicitud, cancelación y saldo de vacaciones.

**Admin**

- ✅ **Aprobaciones**: jornadas pendientes con origen, horas de entrada y salida y motivo de la corrección; sección de jornadas Incompletas (se pueden rechazar, no aprobar); historial.
- 📲 **Fichador** (`/admin/fichador`): pantalla grande para una tablet con el QR que cambia cada 30 segundos y una cuenta regresiva.
- 👥 Empleados (CUIL, ingreso, cargo, legajo, obra social), 💼 Cargos con valor hora y valor de feriado, 🧮 Conceptos de liquidación, 🏢 Datos legales de la empresa.
- 💰 Liquidaciones mensuales y aguinaldo (SAC): simulación con advertencias, cierre con datos del último depósito de aportes, descarga de recibos PDF y del TXT bancario.
- 🏖️ Licencias de los empleados, 📊 estadísticas y 🔔 avisos de jornadas nuevas.

**Todos**: tema claro y oscuro, diseño adaptable a celular y escritorio.

<br />

## 🛠️ Tecnologías utilizadas

| Tecnología | Uso |
| :--- | :--- |
| ⚛️ React | Construcción de la interfaz |
| ⚡ Vite | Entorno de desarrollo y compilación |
| 🎨 Tailwind CSS | Estilos y diseño responsive |
| 🟨 JavaScript | Lógica de la aplicación |
| 🔎 ESLint | Análisis y calidad del código |
| 🔳 qrcode.react (versión fija 4.2.0) | QR del Fichador y del MFA del SuperAdmin |

<br />

## ⚙️ Cómo correrlo

```bash
cd Frontend
npm install
# variable obligatoria: URL de la API (con /api), por ejemplo en .env.local
#   VITE_API_URL=http://localhost:5201/api
npm run dev      # desarrollo (http://localhost:5173)
npm run build    # compilación de producción
npm run lint     # ESLint
```

En producción (Vercel) se configura `VITE_API_URL` con la URL de la API. El QR del Fichador apunta a `{FrontendUrl}/fichar`, así que la API necesita `FrontendUrl` con la URL pública de este front (ver `deploy/RENDER.md` del backend). `vercel.json` redirige todas las rutas a `index.html` para que `/fichar` funcione al abrirlo desde el celular.

<br />

## 🧭 Rutas principales

| Ruta | Rol | Pantalla |
| :--- | :--- | :--- |
| `/login`, `/forgot-password`, `/reset-password` | público | Acceso y recuperación de contraseña |
| `/inicio`, `/mis-horas`, `/mis-liquidaciones`, `/mis-licencias` | Empleado | Portal del empleado |
| `/fichar?c={empresa}&t={código}` | Empleado | Registra la entrada o la salida. Si no hay sesión, manda al login y vuelve a la misma URL |
| `/admin` y `/admin/{empleados,liquidaciones,licencias,estadisticas,cargos,conceptos,mi-empresa}` | Admin | Panel de administración |
| `/admin/fichador` | Admin | QR dinámico para la tablet |
| `/super-admin` | SuperAdmin | Gestión de empresas (con MFA) |

<br />

## 🗂️ Estructura del proyecto

```text
Plataforma-Autogestion-Web/
├── Frontend/
│   ├── src/
│   │   ├── components/      (layout, admin, licencias, liquidations, ui)
│   │   ├── context/         (ToastContext)
│   │   ├── features/        (servicios de API por módulo: auth, admin, workdays, licencias, liquidations)
│   │   ├── pages/           (una pantalla por ruta; AdminFichadorPage y FicharPage son las del fichaje)
│   │   ├── routes/          (AppRoutes, ProtectedRoute, PublicRoute)
│   │   └── services/        (apiClient: fetch con el JWT y manejo de 401)
│   ├── package.json
│   └── vite.config.js
└── README.md
```

<br />

## 🚫 Fuera de alcance

- Cámara propia dentro de la app: el QR se escanea con la cámara nativa del celular, que abre el link.
- Geolocalización al fichar (no se verifica que el celular esté en el local).
- Modo sin conexión / PWA instalable, y notificaciones push al empleado.

<br />

## 👨‍💻 Autores

Proyecto realizado por estudiantes de **Programación IV** como parte de un Trabajo Práctico Integrador y del TIF.

<br />

---

<p align="center">
  Hecho con ⚛️ React, ⚡ Vite y 🎨 Tailwind CSS
</p>
