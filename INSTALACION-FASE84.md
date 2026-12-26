# DS84 — Staff Domus

1. Respaldar la base de datos y el despliegue actual DS83.
2. Ejecutar `supabase/FASE84-STAFF.sql` en Supabase SQL Editor. Requiere las estructuras de DS73 y DS83 ya instaladas.
3. Desplegar este ZIP completo en Vercel, sin cambiar variables de entorno.
4. Ingresar a Administración > Staff Domus, seleccionar un profesional activo, revisar nombre y profesión, completar categoría y formación, adjuntar fotografía, confirmar autorización y publicar. Guardar.
5. Abrir `/staff-domus` en una sesión privada y comprobar filtros, datos y fotografía. Desmarcar publicación y guardar para verificar que desaparece; repetir con una cuenta no administrativa y confirmar que las RPC de edición rechazan el acceso.

El perfil público está separado del registro interno y no modifica credenciales ni asignaciones. Solo se publican perfiles de profesionales activos con autorización y fotografía. La fotografía se convierte a JPEG de hasta 640 píxeles en su lado mayor y se guarda en una tabla privada; la RPC pública devuelve solo los campos de publicación. Las imágenes públicas pueden ser copiadas por visitantes. El consentimiento debe documentarse fuera de la casilla. No se incluyen fotos ni perfiles ficticios. Los perfiles ocultos se conservan; si un profesional vuelve a activarse, un perfil previamente publicado puede reaparecer, por lo que conviene desmarcar publicación al desvincularlo.

Pruebas: 162 comprobaciones Node aprobadas (incluidas comprobaciones estáticas de SQL y enlaces); la ejecución real de SQL y las pruebas con Supabase/Vercel siguen pendientes. No modifica los permisos heredados de fichas clínicas ni credenciales.
