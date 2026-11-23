# L'élégant chat noir

Sistema web de gestión de compras y ventas para la tienda departamental **L'élégant chat noir**.

## Tecnologías

| Capa | Tecnologías |
|------|-------------|
| Backend | Node.js, Express 5, mysql2, bcrypt, jsonwebtoken, dotenv, cors |
| Frontend | React 19, Vite 8, Tailwind CSS 4, React Router 7, lucide-react, vite-plugin-pwa |
| Base de datos | MySQL / MariaDB |

Arquitectura **MVC** en el backend (`config/`, `routes/`, `controllers/`, `middlewares/`) y una SPA en React que consume la API REST bajo `/api`.

## Instalación

1. Tener MySQL corriendo y configurar `backend/.env` (ver `backend/.env.example`).
2. Instalar dependencias:

   ```bash
   npm run install:all
   ```

3. Levantar backend y frontend en modo desarrollo:

   ```bash
   npm run dev
   ```

   - Frontend: http://localhost:5173
   - API: http://localhost:5000/api

La base de datos `chat_noir`, sus tablas y los datos iniciales se crean solos al arrancar el servidor.

### Producción

```bash
npm run build
npm start
```

El backend sirve el frontend compilado en http://localhost:5000.

## Acceso inicial

| Usuario | Contraseña | Rol |
|---------|------------|-----|
| Administrador | Administrador | ADMC |

Al dar de alta un empleado, su usuario y contraseña inicial son su **código de empleado** (AAMM + consecutivo de 4 dígitos, p. ej. `15060011`).

## Roles

| Rol | Descripción | Módulos |
|-----|-------------|---------|
| ADMC | Administrador general | Todos |
| ADMS | Administrador de sucursal | Todos |
| EMPS | Empleado de sucursal | Ventas (registrar y consultar) y Productos (solo consulta) |

## Módulos

| Requerimiento | Pantalla |
|---------------|----------|
| RNF01-02 Pantalla inicial (empresa, misión/visión/valores, login) | `/` |
| RF01 / RF06 Login y cambio de contraseña | `/login`, `/perfil` |
| RF02 / RF05 Productos, stock y reporte de existencias | `/productos`, `/productos/existencias` |
| RF03 Pedidos de compra y reporte | `/compras`, `/compras/reporte` |
| RF04 Ventas | `/ventas` |
| RF07 Empleados | `/empleados` |

Formatos de fecha: nacimiento `DD/MM/YYYY`; ventas y compras `YYYY-MM-DD HH-mm-ss`. IVA de compras: 16 %.
