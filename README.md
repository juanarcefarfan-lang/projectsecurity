# SecureTrack - Sistema de Mantenimiento de Seguridad Electrónica

Aplicación web para que técnicos registren mantenimiento preventivo y correctivo de equipos de seguridad electrónica (CCTV, control de acceso, alarmas, cercos eléctricos, etc.).

## Funcionalidades

- **Dashboard** con estadísticas de órdenes (pendientes, en progreso, completadas)
- **Órdenes de mantenimiento** preventivo y correctivo con prioridades y estados
- **Gestión de clientes** con datos de contacto
- **Inventario de equipos** por cliente (cámaras, DVR/NVR, paneles de alarma, etc.)
- **Gestión de técnicos** con especialidades
- Filtrado de órdenes por tipo, estado y técnico
- Registro de diagnóstico, trabajo realizado, partes utilizadas y observaciones

## Instalación

```bash
npm install
npm run init-db   # Crea la base de datos con datos de ejemplo
npm start          # Inicia el servidor en http://localhost:3000
```

## Tecnologías

- **Backend:** Node.js, Express
- **Base de datos:** SQLite (better-sqlite3)
- **Frontend:** HTML, CSS, JavaScript (sin frameworks)
