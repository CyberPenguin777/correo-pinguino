# Correo Pingüino

Escribe una carta de Navidad, revisa la postal y comparte su enlace. Quien la recibe puede abrir el sobre con música o en silencio. El editor funciona aunque el navegador no pueda mostrar el pingüino en 3D.

## Desarrollo local

Usa Node.js 24 y ejecuta `npm ci` y `npm run dev`. Sin variables de Supabase, el servidor de desarrollo guarda cada carta en un archivo dentro de `.local/`. Los enlaces de localhost funcionan únicamente en el equipo que ejecuta la aplicación.

Para comprobar el proyecto, ejecuta `npm run check` y `npm run build`. Las pruebas de `npm test` requieren Chrome y usan el puerto 3100. Ejecuta las pruebas sin credenciales de producción porque crean cartas de ejemplo.

## Despliegue en Vercel

1. Crea un proyecto en Supabase y ejecuta [la migración de cartas](supabase/migrations/001_cartas.sql) en el editor SQL.
2. Importa el repositorio en Vercel como proyecto Next.js desde la raíz. Mantén el comando de compilación de package.json.
3. Configura `SUPABASE_URL` y `SUPABASE_SECRET_KEY` en el entorno de producción. La clave es exclusiva del servidor. Para probar cambios en Preview, usa una base de pruebas independiente.
4. Despliega y prueba un enlace desde otro dispositivo. Antes de abrir el servicio al público, configura límites de solicitudes para la creación de cartas y los intentos de contraseña.

La aplicación requiere un servidor. En producción, si faltan las variables, el guardado devuelve un error y no usa archivos temporales.

## Privacidad

Cada enlace contiene un identificador aleatorio. Sin contraseña puede leerlo cualquier persona que lo tenga. Si eliges una fecha, el servidor retiene el mensaje hasta ese momento. Las contraseñas se verifican con scrypt y una sal por carta. El texto se guarda sin cifrado de extremo a extremo y se elimina automáticamente en producción. La vigencia es de 168 horas desde la creación o la apertura programada. La limpieza se ejecuta cada cinco minutos con [Supabase Cron](supabase/migrations/002_vigencia.sql). Esta versión no incluye cuentas ni gestión de cartas.

## Diseño

El editor utiliza Nunito y una paleta menta con acentos dorados. Las imágenes de temporada están en `public/img/`. El modelo optimizado usa Meshopt. La música se sintetiza con Web Audio al abrir el sobre. El modo de movimiento reducido conserva la imagen del pingüino y permite leer sin transiciones.
