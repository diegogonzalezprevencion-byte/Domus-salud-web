# DS76 – Asistencia de profesionales (base DS74)

No incorpora DS75. No requiere SQL nuevo ni variables de entorno adicionales. Utiliza los registros de evolución existentes de `domus_app_state`.

1. Conservar respaldo del proyecto DS74 y de la base de datos.
2. Probar primero en un entorno de pruebas con datos ficticios. Reemplazar los archivos del proyecto y desplegar en Vercel.
3. Iniciar sesión con una cuenta de administración, seleccionar Asistencia y verificar registros históricos y nuevos. Actualizar registros vuelve a consultar Supabase.
4. Probar ambos botones de documentos. El generador existente abre una vista imprimible; seleccionar Guardar como PDF. Si el navegador bloquea la ventana, se descarga HTML imprimible.
5. Probar filtros, ausencia de resultados, fechas diferentes de visita y registro, y cierre de sesión.

Una fila representa un formulario de atención guardado, no una comprobación independiente de asistencia física. El formulario inicial del paciente no se considera visita. Las fechas faltantes no se inventan. Las atenciones eliminadas desaparecen del listado; no es una bitácora inmutable. Los nombres de nuevos registros se conservan como snapshot, y los antiguos se resuelven desde los datos existentes. Los formularios aún no implementados en DS74 no generan registros hasta que se puedan guardar.

**Seguridad:** DS74 conserva un modelo legado de estado central con políticas que pueden permitir acceso anónimo a datos clínicos y credenciales. Esta fase añade control de sesión en la interfaz, pero no modifica las políticas de base de datos ni corrige ese problema. Auditar y restringir el acceso a datos reales antes de desplegar en producción; se necesita migración de autenticación y acceso clínico por paciente/profesional. La comprobación de acceso en el navegador no reemplaza RLS. El historial reutiliza los mecanismos existentes de recuperación de antecedentes; si falla la consulta de formularios iniciales, el generador legado puede usar la copia disponible en caché. 

Validación local: `node --check js/app.js` y `npm test` (135 pruebas aprobadas). No se ha conectado a la instancia de producción.
