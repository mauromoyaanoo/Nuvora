# NÚVORA

NÚVORA es una plataforma web personal para un negocio de productos de limpieza para hogares y tiendas. La usa una sola persona. El dueño no es programador. Explícale las cosas en español mexicano casual y conciso. En los PR, describe los cambios en lenguaje simple.

## Alcance y seguridad

- Toca únicamente los archivos que pida la tarea.
- Nunca incluyas llaves ni contraseñas en el código.

## Tecnologías y navegación

- React 18 con Vite. GitHub Actions publica el sitio en GitHub Pages automáticamente con cada merge a `main`.
- Supabase con Postgres y Auth.
- Navegación por hash (`#ventas`, `#clientes`), sin router.
- Secciones disponibles en el menú: `inicio`, `ventas`, `costos`, `productos`, `clientes`, `proyectos`, `agenda` y `bitacora`.

## Estructura

- `src/App.jsx` maneja el login, el menú con íconos en fichas de cristal y el panel. Carga automáticamente las pantallas con `import.meta.glob`.
- `src/supabase.js` contiene el cliente de Supabase.
- `src/styles.css` define el diseño global y las variables CSS.
- El proyecto incluye `src/Productos.jsx` y los archivos de `src/pantallas/*.jsx`. Ya están hechas las pantallas de Productos, Clientes y Ventas.

## Base de datos

Las tablas tienen RLS activado y una política para `authenticated`.

- `productos(id, nombre, presentacion, precio, costo, stock)`. Los valores de `presentacion` son `'1 L'`, `'5 L'` o `'20 L'`.
- `clientes(id, nombre, tipo, telefono, direccion, notas)`. El `tipo` es `'hogar'` o `'tienda'`.
- `ventas(id, fecha, cliente_id, producto_id, cantidad, precio, total, forma_pago)`. La base genera `total` y un trigger ajusta el stock. Los valores de `forma_pago` son `'efectivo'`, `'transferencia'`, `'tarjeta'` o `'fiado'`.
- `costos(id, fecha, concepto, categoria, monto, notas)`. Los valores de `categoria` son `'materia prima'`, `'envases'`, `'transporte'`, `'servicios'` u `'otros'`.

No tienes acceso a Supabase. Si una función requiere tablas nuevas o cambios, no inventes el esquema ni des por hecho que los cambios ya se aplicaron. Escribe el SQL completo en la descripción del PR. Para cada tabla nueva, activa RLS, crea una política para `authenticated` e incluye `GRANT SELECT, INSERT, UPDATE, DELETE ON <tabla> TO authenticated;` con el nombre real de la tabla.

## Diseño

- Diseña primero para celular. Usa el estilo liquid glass con paneles translúcidos y desenfoque. Incluye tanto `backdrop-filter` como `-webkit-backdrop-filter` para Safari en iPhone.
- Usa gris grafito, acento `#7ea7b8`, tipografía Jost e íconos finos en fichas de cristal. Ajusta el tema claro u oscuro automáticamente con `prefers-color-scheme`.
- Reutiliza las clases `.prod-grupo`, `.prod-nuevo`, `.nota`, `.error`, `.vacio`, `.chip` y las variables `--texto`, `--suave`, `--acento` de `src/styles.css`.

## Pantallas nuevas

- Crea un solo archivo `src/pantallas/Nombre.jsx` con `export default`. Usa el id de la sección con la primera letra en mayúscula. Por ejemplo, a `costos` le corresponde `Costos.jsx`.
- Importa el cliente con `import { supabase } from '../supabase'`.
- Incluye estados de carga, error y vacío.
- Pide confirmación en dos clics para borrar, sin usar `window.confirm`.
- Para mostrar dinero, usa `monto.toLocaleString('es-MX', {style:'currency', currency:'MXN'})`.

## Cómo trabajamos

- Yo te pido cambios en lenguaje simple, uno a la vez. Tú los haces directo en `main`.
- Al terminar, resume en 3 líneas qué cambiaste y qué debo revisar en el sitio.
- Si el cambio necesita tablas o columnas nuevas, no inventes el esquema. Crea un archivo `sql/AAAA-MM-DD_descripcion.sql` con el SQL completo. Para cada tabla nueva, incluye `CREATE TABLE`, activa RLS, crea una política para `authenticated` y agrega `GRANT SELECT, INSERT, UPDATE, DELETE ON <tabla> TO authenticated;` con el nombre real de la tabla. En tu respuesta incluye el SQL completo y la instrucción exacta “Pega esto en Supabase → SQL Editor → New query → Run”.
- Antes de cambiar tablas existentes o borrar datos, avísame y espera mi confirmación.
- Si el despliegue en GitHub Actions falla, pídeme una captura del error y corrígelo.
- Crea siempre las pantallas nuevas en `src/pantallas/Nombre.jsx`.
- Nunca pidas ni guardes en el código contraseñas ni llaves `secret` o `service_role`.

## Ahorro de uso

- Abre solo los archivos que la tarea menciona o que sean estrictamente necesarios. No explores todo el repo.
- No hagas refactors, mejoras extra ni cambios que no pedí.
- No reescribas archivos completos si basta cambiar unas líneas.
- No pruebes ni verifiques de más. Haz el cambio, revisa lo mínimo y termina.
- Responde corto. Al terminar, resume en máximo 3 líneas.
- Si la petición es muy grande, divídela y hazme primero solo la primera parte.
