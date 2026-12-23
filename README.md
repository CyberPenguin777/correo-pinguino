# Correo Pingüino

[Abrir Correo Pingüino en Vercel](https://correo-pinguino.vercel.app/)

Escribe una carta de Navidad, revisa la postal y comparte su enlace. Quien la recibe puede abrir el sobre con música o en silencio. El editor funciona aunque el navegador no pueda mostrar el pingüino en 3D.

## Desarrollo local

Usa Node.js 24 y ejecuta `npm ci` y `npm run dev`. Sin variables de Supabase, el servidor de desarrollo guarda cada carta en un archivo dentro de `.local/`. Los enlaces de localhost funcionan únicamente en el equipo que ejecuta la aplicación.

Para comprobar el proyecto, ejecuta `npm run check` y `npm run build`. Las pruebas de `npm test` requieren Chrome y usan el puerto 3100. Ejecuta las pruebas sin credenciales de producción porque crean cartas de ejemplo.

## Despliegue en Vercel

1. Crea un proyecto en Supabase y ejecuta [las migraciones](supabase/migrations) en orden numérico en el editor SQL.
2. Importa el repositorio en Vercel como proyecto Next.js desde la raíz. Mantén el comando de compilación de package.json.
3. Configura `SUPABASE_URL` y `SUPABASE_SECRET_KEY` en el entorno de producción. La clave es exclusiva del servidor. Para probar cambios en Preview, usa una base de pruebas independiente.
4. Despliega y prueba un enlace desde otro dispositivo.

La aplicación requiere un servidor. En producción, si faltan las variables, el guardado devuelve un error y no usa archivos temporales.

## Privacidad

Cada enlace contiene un identificador aleatorio. Sin contraseña puede leerlo cualquier persona que lo tenga. Si eliges una fecha, el servidor retiene el mensaje hasta ese momento. Las contraseñas se verifican con scrypt y una sal por carta. El texto se guarda sin cifrado de extremo a extremo y se elimina automáticamente en producción. La vigencia es de 168 horas desde la creación o la apertura programada. La limpieza se ejecuta cada cinco minutos con [Supabase Cron](supabase/migrations/002_vigencia.sql). Esta versión no incluye cuentas ni gestión de cartas.

## Diseño

El editor utiliza Nunito y una paleta menta con acentos dorados. Las imágenes de temporada están en `public/img/`. El modelo optimizado usa Meshopt. La música se sintetiza con Web Audio al abrir el sobre. El modo de movimiento reducido conserva la imagen del pingüino y permite leer sin transiciones.

## Control de envíos

El editor genera una clave por envío. Si la conexión falla, vuelve a pulsar el botón sin modificar los datos ni recargar la página. El servidor devuelve el enlace existente. Una clave usada con contenido distinto se rechaza con HTTP 409. Las solicitudes repetidas cuentan para el límite de tráfico, pero consumen una sola plaza de creación dentro de la ventana de cuota.

| Operación por IP | Límite |
|---|---|
| Solicitudes al generador | 60 por minuto |
| Creaciones distintas | 5 por minuto y 30 por hora |
| Lecturas de cartas | 60 por minuto |
| Solicitudes de apertura con contraseña | 30 por minuto |
| Intentos sobre una misma carta | 5 en 15 minutos |

Las cuotas de producción usan PostgreSQL y un identificador derivado de la IP mediante HMAC. La limpieza se ejecuta cada cinco minutos y elimina los registros de más de una hora. Los dispositivos de una misma red pueden compartir cuota. El servidor devuelve HTTP 429 con el tiempo de espera en `Retry-After`. Las cuotas se aplican dentro de la aplicación, por lo que las solicitudes aún consumen recursos de infraestructura.

Los formularios aceptan hasta 24 KiB de JSON del mismo origen. Un campo señuelo descarta automatizaciones sencillas. Los registros propios de rechazo incluyen la operación y el estado HTTP. El contenido se presenta como texto.
