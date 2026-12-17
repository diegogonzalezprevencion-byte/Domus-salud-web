# DS74 — Registro de profesionales durante entrevistas
Base: DS73_Entrevistas_CV.

## Instalación
1. Respaldar los archivos y la base de datos. Verificar que la migración DS73 esté instalada.
2. En Supabase → SQL Editor → New query, ejecutar `supabase/FASE74-CANDIDATOS.sql` completo.
3. Reemplazar los archivos de la web por esta versión y desplegar en Vercel. Conservar las variables de entorno. Recargar el navegador.

## Uso
- En una entrevista, seleccionar «Crear nuevo profesional», completar antecedentes y pulsar «Crear profesional y continuar». Se guarda el perfil privado y se vincula el formulario en la misma transacción; luego se muestran las demás preguntas. Guardar el formulario nuevamente al finalizar.
- En Administración → Profesionales, el listado de pendientes permite acceder a CV, entrevistas, exportación Excel y habilitación. No se crea una cuenta ni se asignan pacientes hasta la habilitación. Al habilitar se conserva el ID para mantener CV e historial.
- Las entrevistas sin vincular anteriores pueden editarse y asociarse a un nuevo profesional. Las reuniones de equipo mantienen su acta. Los turnos diurno y nocturno se pueden seleccionar simultáneamente.

## Pruebas y limitaciones
131 pruebas automatizadas locales aprobadas; seis comprobaciones antiguas del número de versión se actualizaron. Prueba Chromium con Supabase simulado: creación, despliegue de preguntas, vínculo, guardado y casillas de 17 px. La migración y el flujo de habilitación deben probarse contra el Supabase real. Los registros pendientes se guardan en una tabla privada, con acceso exclusivo de administradores. La habilitación utiliza el registro legado `domus_app_state` de DS73, cuyas políticas históricas son permisivas; revisar y reforzar esas políticas y el almacenamiento de credenciales antes de manejar información real de profesionales o pacientes. No se modifican esas políticas en DS74, para evitar romper los accesos existentes.
