# DS88 — SEO local y zonas de atención
Base: DS87_Domus_Diseno_Contacto.zip.

## Qué incorpora
- Nueva sección pública /zonas, enlazada desde la portada, web, páginas de servicio, Staff Domus y pie de la web.
- Directorio de las 52 comunas confirmadas por Domus Salud, con buscador que acepta palabras sin tildes y selector por comuna.
- 52 landing pages estáticas en /zonas/<comuna>, con las 11 prestaciones, fotografías originales DS86, cobertura, horarios, consulta por WhatsApp y contacto con comuna/servicio preseleccionados.
- Títulos y metadescripciones propios por comuna, URL canónica, datos estructurados Organization, Service, CollectionPage y BreadcrumbList donde corresponde.
- Las 11 landing pages de servicio se vinculan al directorio y mantienen sus URL originales. No se multiplican por comuna para evitar 572 páginas de catálogo prácticamente iguales.
- sitemap.xml contiene 67 URL públicas: conserva las 14 previas y añade /zonas y las 52 nuevas páginas. Los portales privados se mantienen fuera del sitemap y conservan noindex.
- Sin migración, cambios de tablas ni configuraciones nuevas de Supabase. Se reutiliza el formulario existente.

## Instalación
1. Realiza una copia de respaldo de la versión desplegada.
2. Descomprime el ZIP y reemplaza el contenido del proyecto en GitHub conservando su estructura de archivos y carpetas.
3. Despliega en Vercel con las mismas variables de entorno y configuración de DS87.
4. Prueba https://www.domusalud.cl/zonas y https://www.domusalud.cl/zonas/las-condes, revisando el menú, buscador y enlaces.
5. Comprueba que solicitar atención desde una tarjeta preselecciona la comuna, región y servicio; verifica el contacto de WhatsApp. No se envió ninguna solicitud real durante las pruebas.
6. En Google Search Console, abre la propiedad correspondiente a domusalud.cl, entra a Sitemaps y envía o vuelve a enviar sitemap.xml. Inspecciona /zonas y las comunas prioritarias; solicita indexación si corresponde. Los títulos, datos estructurados y sitemap facilitan el descubrimiento, pero no garantizan indexación, ubicación ni aparición de resultados enriquecidos.

## Comprobaciones
- Ejecutar `npm test` desde la raíz: 228 pruebas aprobadas (172 previas + 56 nuevas).
- Verificadas las 52 páginas, los 11 servicios en cada una, 67 URL canónicas del sitemap, rutas y datos estructurados, filtro de búsqueda y preselección de contacto mediante pruebas unitarias.
- Las fotos originales y la implementación de los portales privados se conservan. No se verificó en un navegador visual de escritorio o móvil porque no había un ejecutable de navegador disponible en el entorno local; revisar ambos tamaños después del despliegue.
- El catálogo es común a todas las comunas, porque todos los servicios tienen cobertura regional. Las páginas incluyen información de coordinación y enlaces por provincia; conviene ampliarlas con información local real a medida que esté disponible, evitando textos artificiales o datos inventados.
