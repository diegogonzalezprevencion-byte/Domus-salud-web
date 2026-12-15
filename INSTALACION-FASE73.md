# Domus Salud · DS73 — Entrevistas y CV

Base: DS72_Descripcion_Opcional. Se conservan los módulos existentes.

## Instalación (en este orden)
1. Realizar un respaldo del proyecto y de la base de datos.
2. En Supabase → SQL Editor → New query, pegar y ejecutar completo `supabase/FASE73-ENTREVISTAS.sql`. Requiere las migraciones previas de videollamadas y actas de DS72. No ejecutar nuevamente las migraciones antiguas. La migración es aditiva, conserva reuniones existentes como tipo equipo y crea un bucket privado para CV.
3. Reemplazar los archivos del proyecto por el contenido de este ZIP, manteniendo las variables de entorno y desplegar en Vercel. No se requieren variables nuevas.
4. Recargar el navegador y acceder con un administrador autenticado.

## Prueba de aceptación
- Crear una reunión de equipo, verificar envío de invitaciones y que el acta habitual sigue disponible.
- Crear entrevista de trabajo, invitar a administradores y generar enlace externo para el candidato. Abrir el formulario desde el detalle o la videollamada; verificar fecha de cita, entrevistadores administrativos, límites y guardado. El candidato externo no puede leer ni escribir la evaluación.
- Reabrir la entrevista desde Profesionales → Entrevistas y candidatos; vincular un profesional existente, guardar y revisar desde su ficha. Se pueden conservar candidatos sin habilitar ni crearles credenciales.
- Abrir CV y entrevistas de un profesional, cargar PDF/DOCX hasta 10 MB, descargarlo, reemplazarlo, y registrar una entrevista histórica si corresponde.
- Exportar una entrevista, todas las entrevistas del profesional y exportación global. Cada fila es una entrevista, incluyendo no vinculadas.
- Verificar con una sesión no administrativa que las tablas y los archivos privados no son accesibles. No publicar el bucket ni agregar políticas públicas.

## Alcance y decisiones
- Se guarda un CV vigente por profesional; se intenta retirar el archivo reemplazado. El formulario es privado de los administradores activos verificados por Supabase Auth; los invitados no tienen acceso a evaluaciones. La preselección de entrevistadores incluye administradores citados y es editable. Los dos turnos son seleccionables simultáneamente.
- La fecha de una entrevista agendada se obtiene de la reunión, según su zona horaria. Para entrevistas históricas sin reunión asociada, se introduce manualmente.
- La exportación XLSX se genera localmente en el navegador sin CDN; no incluye los documentos CV, sino los datos de entrevistas.
- Pruebas automatizadas locales: 128/128 aprobadas (incluye comprobaciones de estructura y exportación). Se verificó lectura del XLSX generado con openpyxl. No se ejecutó la migración en el Supabase real ni se verificaron videollamadas, almacenamiento o envío de correo en producción; realizar las pruebas de aceptación después del despliegue.
