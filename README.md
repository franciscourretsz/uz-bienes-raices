# UZ Bienes Raíces

Sitio estático publicado desde `main` en GitHub Pages, con dominio `https://uzbienesraices.com`.

## Actualizar propiedades

1. Editar `propiedades.js`: usar un ID estable, operación, tipo, barrio, título, precio, descripción, detalles y fotos reales.
2. Completar `monto` y `moneda` con valores confirmados. En `caracteristicas`, usar `true` o `false` para cochera, balcón y jardín; omitir los datos pendientes.
3. Para retirar una ficha, cambiar `activa` a `false`. Las fichas de muestra no se publican en el HTML ni en el sitemap.
4. Ejecutar con Node 24 o superior:

```sh
node scripts/build-seo.mjs
node scripts/check-seo.mjs
```

5. Incluir en el mismo commit el catálogo y los archivos generados: `index.html`, `propiedades/`, `robots.txt`, `sitemap.xml` y `scripts/seo-pages.json`.

Cada propiedad tiene una URL `/propiedades/<id>/` y su contenido está en HTML desde la respuesta inicial. El filtro y la galería son mejoras con JavaScript. Los enlaces anteriores `/#ficha-<id>` siguen dirigiendo a la página correspondiente con JavaScript.

## Editar la portada y las fichas

La portada se edita en `templates/index.html`; la estructura de las fichas en `templates/propiedad.html`. Después se ejecuta el generador y se publican sus resultados. El generador retira solamente archivos de fichas que él mismo haya registrado y que ya no estén activas.

## Indexación y verificación

`robots.txt` permite el rastreo y declara `https://uzbienesraices.com/sitemap.xml`. El sitemap incluye la portada y las fichas activas reales, con URLs canónicas HTTPS. No se declaran fechas de actualización ficticias.

El workflow `Verificar indexación` comprueba el HTML y detecta si los archivos generados quedaron desactualizados. Luego revisa las URLs públicas, redirecciones, respuestas para Googlebot y encabezados `X-Robots-Tag`. También puede ejecutarse manualmente desde Actions. Para repetir la comprobación pública desde una computadora con acceso a Internet:

```sh
node scripts/check-live.mjs
```

El hosting se mantiene en GitHub Pages, rama `main`, carpeta raíz. Los cambios se publican con el mecanismo existente de Pages. La imagen de portada es ilustrativa, servida desde Unsplash.

