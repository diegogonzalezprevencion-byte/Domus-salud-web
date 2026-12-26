# DS81 — páginas públicas de servicios y SEO
Base: DS80. No requiere migración SQL ni nuevas variables de entorno.
- Ocho páginas HTML estáticas bajo `/servicios/`, enlazadas desde las tarjetas, el carrusel y el pie de página de la web pública. Vercel conserva `cleanUrls: true`.
- Se reutilizan las fotografías, el logotipo y el número WhatsApp de DS80. El formulario existente recibe el servicio preseleccionado por parámetro URL.
- Sitemap XML, robots.txt, URL canónica, títulos y descripciones individuales, Open Graph y datos estructurados Service. Se utiliza https://www.domusalud.cl como dominio canónico: verificar que sea el dominio principal en Vercel y ajustar si corresponde.
- Desplegar el ZIP completo, incluyendo la carpeta servicios. Probar los enlaces directos y el envío del contacto con datos de prueba. En Search Console enviar `sitemap.xml` y solicitar indexación de las páginas nuevas. La indexación y el posicionamiento dependen de Google.
- El contenido se ha ampliado editorialmente a partir de los servicios publicados en DS80; validar con Dirección Clínica antes de publicar. No se han añadido garantías de resultados ni prestaciones distintas a las categorías existentes.
- No se modifica la agenda, fichas, accesos, API ni Supabase. Continúan pendientes las mejoras de seguridad preexistentes de DS80.
