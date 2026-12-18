# UZ Bienes Raíces

Sitio estático en GitHub Pages: https://uzbienesraices.com.

## Actualizar propiedades
Editar propiedades.js y subir las fotos originales a fotos/. Mantener IDs estables; usar activa: false para retirar una publicación. No completar datos pendientes con valores inventados. Las fichas de muestra no se publican.

Al guardar en main, el workflow Generar y verificar sitio convierte las fotos a WebP, crea versiones de hasta 480, 960 y 1600 píxeles y genera el HTML. Conserva los originales y registra dimensiones y huellas SHA-256 en scripts/images.json. Los archivos generados se guardan automáticamente en el mismo repositorio y se solicita la publicación de Pages si hubo cambios.

## Generación local
Requisitos: Node 24, Python 3.12 y Pillow (>=11,<13).

    python scripts/optimize-images.py
    node scripts/build-seo.mjs
    node scripts/check-seo.mjs

La portada se edita en templates/index.html, y el documento de las fichas y páginas en templates/propiedad.html. El contenido de barrios y servicios, los metadatos y JSON-LD se generan en scripts/build-seo.mjs. scripts/build-core.mjs genera las fichas y la portada inicial. catalogo-publico.js contiene los datos de las propiedades activas con las fotos optimizadas; propiedades.js sigue siendo la fuente de edición.

El buscador y sus fichas funcionan sobre HTML ya renderizado. Cada propiedad tiene una URL estable /propiedades/<id>/. Los enlaces antiguos /#ficha-<id> se conservan mediante redirección JavaScript. Cada barrio real del buscador tiene páginas /venta/<barrio>/ y /alquiler/<barrio>/. Las zonas sin propiedades publicadas lo indican y ofrecen contacto; no se inventa disponibilidad.

Las páginas /tasaciones/, /administracion-de-alquileres/ y /administracion-de-consorcios/ describen los servicios. Todas incluyen title, descripción, h1, canonical y Open Graph. La home declara RealEstateAgent, las fichas RealEstateListing, los barrios CollectionPage y los servicios Service. No se declaran opiniones, calificaciones ni datos de la inmobiliaria no confirmados.

sitemap.xml y robots.txt se regeneran en cada publicación. Para comprobar URLs públicas, redirecciones, encabezados, Googlebot e imágenes WebP:

    node scripts/check-live.mjs

Los archivos generados se validan antes de guardarse. La rama codex/seo-expansion permite probar la generación sin modificar el sitio público.
