# DS79 – Agenda y control de pagos
1. Ejecutar supabase/FASE79-AGENDA.sql en SQL Editor de Supabase (mantener DS78).
2. Publicar proyecto completo en Vercel. No cambiar variables de entorno.
3. Ingresar con una de las cuatro cuentas administrativas existentes, abrir Agenda y control de pagos y crear una visita con un profesional activo bajo su supervisión y un paciente asignado.
4. Probar cambios de monto, estado y pago, actualizar página y comprobar calendario compartido desde otra cuenta. Exportar Excel.

El calendario personal muestra las visitas registradas por el administrador; el compartido muestra todas. Solo el responsable puede modificar sus registros, incluso desde el compartido. La agenda inicia con el mes actual y los próximos dos, permite navegar a otros meses y exporta los registros filtrados de los tres meses visibles. Los pagos y estados son manuales e independientes. El listado de visitas clínicas conserva ambas fechas y la hora de cierre; se elimina el selector de comprobación sin borrar sus datos anteriores. No se verifica asistencia física ni se vincula automáticamente una visita agendada con un formulario clínico. El monto de visitas canceladas/fallidas se conserva para revisión manual; total registrado no equivale a deuda.

Los identificadores de los cuatro administradores y supervisores corresponden a los valores originales de DS78. La nueva tabla tiene RLS; las políticas preexistentes de domus_app_state siguen siendo permisivas, lo que requiere una revisión de seguridad antes del uso de datos reales. Las pruebas automatizadas son locales, no se ha ejecutado SQL en Supabase real.
