# DS82 — Portales separados
Base: DS81. No requiere SQL nuevo ni cambios de variables de entorno. Desplegar todos los archivos en el proyecto Vercel existente, incluidas las nuevas páginas administracion.html, profesionales.html y css/staff82.css. cleanUrls mantiene las rutas /administracion y /profesionales.

- Los accesos de la portada y de /web abren otra pestaña con noopener. Los enlaces anteriores /web?acceso=... redirigen; las invitaciones de reunión conservan el identificador. Los enlaces de ficha inicial se siguen generando hacia /web.
- Administrador: se conserva Supabase Auth y la validación de video_members. La recuperación de los datos operativos ocurre después de validar el rol. Se dibuja la pestaña administrativa seleccionada y se preparan las demás cuando se abren.
- Profesional: se conserva el acceso legado existente; no se cargan los módulos de agenda, entrevistas ni videollamadas, y la consulta inicial excluye claves comerciales y administrativas que no necesita.
- LiveKit se solicita al entrar a una llamada, no al abrir el portal.
- Los portales tienen meta y cabecera noindex y no se incluyen en sitemap.
- Se conserva la página comercial /web, su implementación legada y el formulario inicial. El código compartido app.js conserva ambas lógicas para compatibilidad; no es una división completa de bundles.

## Comprobación tras desplegar
1. Abrir ambas rutas desde la portada. Comprobar que la portada queda abierta.
2. Acceder con las credenciales actuales y recargar cada portal. Confirmar rol, cierre de sesión, pacientes y edición de fichas; revisar cada pestaña de administración.
3. Probar una invitación de reunión, entrar y salir de una videollamada, probar formulario inicial del paciente desde un enlace nuevo.
4. Comprobar agenda, entrevistas y descargas. Medir desde clic a formulario visible y desde envío de credenciales a contenido disponible (primera carga y segunda carga).

## Límites
No se garantiza un segundo. No se midió producción; Chromium no permitió navegación local en este entorno. 154 pruebas Node pasaron, incluidas comprobaciones nuevas de rutas, separación, carga diferida y noindex. Ocho comprobaciones de versiones/rutas antiguas se ajustaron a DS82.

No se modifica el esquema ni las políticas RLS de Supabase. La arquitectura anterior aún incluye acceso profesional legado con claves manejadas por el cliente, datos clínicos agrupados en JSON y políticas demasiado amplias. La separación visual y noindex no garantizan seguridad. Antes de utilizar datos reales se requiere migración profesional a Supabase Auth, rotación de claves expuestas y control de acceso por paciente en el servidor. El cambio de seguridad integral exige plan de migración y validación con las cuentas existentes.
