# DS83 — Encuestas de satisfacción

1. Respalda el proyecto y base de datos. Ejecuta `supabase/FASE83-ENCUESTAS.sql` en Supabase SQL Editor (requiere DS73 y las tablas existentes de DS82).
2. Despliega este ZIP completo en Vercel. No requiere nuevas variables de entorno.
3. En Administración → Encuestas de Satisfacción, selecciona Pacientes o Profesionales, busca una persona y pulsa WhatsApp o Correo. Confirma el contacto (si falta, introdúcelo manualmente). Se genera un enlace; pulsa Abrir WhatsApp/correo y envía el mensaje en la aplicación correspondiente. El botón copiar enlace permite compartirlo manualmente. No hay envío SMTP ni confirmación de entrega.
4. Abre el enlace desde un navegador privado, contesta el formulario y comprueba Historial desde Administración. Verifica que el mismo enlace no acepte una segunda respuesta. Cada nueva invitación crea un registro independiente. Los enlaces vencen en 30 días.
5. Las encuestas de profesionales no son anónimas. No compartir enlaces con personas distintas al destinatario. La posesión del enlace autoriza responder, no permite consultar datos personales ni respuestas anteriores. La identidad del paciente declarada en el formulario no se autentica independientemente. Los estados de historial describen invitaciones generadas, no entregas confirmadas.

La migración no altera tablas clínicas existentes. Las pruebas de código no sustituyen pruebas reales de Supabase y Vercel. Reforzar políticas de acceso clínico heredadas antes de usar datos reales.
