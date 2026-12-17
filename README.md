# UZ Bienes Ra�ces

Sitio est�tico publicado desde `main` en GitHub Pages, con dominio `https://uzbienesraices.com`.

## Actualizar propiedades

1. Editar `propiedades.js`: usar un ID estable, operaci�n, tipo, barrio, t�tulo, precio, descripci�n, detalles y fotos reales.
2. Completar `monto` y `moneda` con valores confirmados. En `caracteristicas`, usar `true` o `false` para cochera, balc�n y jard�n; omitir los datos pendientes.
3. Para retirar una ficha, cambiar `activa` a `false`. Las fichas de muestra no se publican en el HTML ni en el sitemap.
4. Ejecutar con Node 24 o superior:

```sh
node scripts/build-seo.mjs
node scripts/check-seo.mjs
```

5. Incluir en el mismo commit el cat�logo y los archivos generados: `index.html`, `propiedades/`, `robots.txt`, `sitemap.xml` y `scripts/seo-pages.json`.

Cada propiedad tiene una URL `/propiedades/<id>/` y su contenido est� en HTML desde la respuesta inicial. El filtro y la galer�a son mejoras con JavaScript. Los enlaces anteriores `/#ficha-<id>` siguen dirigiendo a la p�gina correspondiente con JavaScript.

## Editar la portada y las fichas

La portada se edita en `templates/index.html`; la estructura de las fichas en `templates/propiedad.html`. Despu�s se ejecuta el generador y se publican sus resultados. El generador retira solamente archivos de fichas que �l mismo haya registrado y que ya no est�n activas.

## Indexaci�n y verificaci�n

`robots.txt` permite el rastreo y declara `https://uzbienesraices.com/sitemap.xml`. El sitemap incluye la portada y las fichas activas reales, con URLs can�nicas HTTPS. No se declaran fechas de actualizaci�n ficticias.

El workflow `Verificar indexaci�n` comprueba el HTML y detecta si los archivos generados quedaron desactualizados. Luego revisa las URLs p�blicas, redirecciones, respuestas para Googlebot y encabezados `X-Robots-Tag`. Tambi�n puede ejecutarse manualmente desde Actions. Para repetir la comprobaci�n p�blica desde una computadora con acceso a Internet:

```sh
node scripts/check-live.mjs
```

El hosting se mantiene en GitHub Pages, rama `main`, carpeta ra�z. Los cambios se publican con el mecanismo existente de Pages. La imagen de portada es ilustrativa, servida desde Unsplash.

