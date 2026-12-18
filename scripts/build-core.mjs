import { readFile, writeFile, mkdir, readdir, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const origin = 'https://uzbienesraices.com';
const read = p => readFile(path.join(root, p), 'utf8');
const save = async (p, value) => {
  await mkdir(path.dirname(path.join(root, p)), { recursive: true });
  await writeFile(path.join(root, p), value);
};
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const raw = await read('catalogo-publico.js');
const match = raw.match(/^\s*window\.catalogoUZ\s*=\s*([\s\S]*?);?\s*$/);
if (!match) throw new Error('Formato de catálogo no reconocido');
const catalog = JSON.parse(match[1].replace(/;\s*$/, ''));
const properties = catalog.filter(p => p.activa && !p.ejemplo);
const ids = new Set();
for (const p of properties) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.id) || ids.has(p.id)) throw new Error('ID inválido o duplicado: ' + p.id);
  ids.add(p.id);
}
const url = p => '/propiedades/' + p.id + '/';
const photo = f => `<img src="/${escape(f.src.replace(/^\//, ''))}" alt="${escape(f.alt)}" width="${f.width}" height="${f.height}" srcset="${escape(f.srcset)}" sizes="(max-width:900px) 100vw, 900px" decoding="async" loading="lazy" draggable="false">`;
const whatsapp = p => 'https://wa.me/5493516133282?text=' + encodeURIComponent(p.mensajeConsulta || ('Hola, quiero consultar por ' + p.titulo + '.'));
const card = p => `<article class="card" data-property-id="${p.id}">${p.fotos[0] ? photo(p.fotos[0]) : ''}<div class="card-body"><p class="label">${escape(p.operacion)}</p><h3>${escape(p.titulo)}</h3><p>${escape(p.tipo)} · ${escape(p.barrio)}</p><p class="price">${escape(p.precio)}</p><a href="${url(p)}" aria-label="Ver propiedad: ${escape(p.titulo)}">Ver propiedad</a></div></article>`;
let index = await read('templates/index.html');
index = index.replace('<!-- CATALOGO_HTML -->', properties.map(card).join('\n'))
  .replace('<!-- CONTADOR_HTML -->', properties.length + (properties.length === 1 ? ' propiedad' : ' propiedades'));
if (/\bnoindex\b/i.test(index)) throw new Error('La portada bloquea la indexación');
await save('index.html', index);
const header = index.match(/<header[\s\S]*?<\/header>/)[0].replaceAll('href="./"', 'href="/"').replace(/href="#/g, 'href="/#').replace('src="logo.svg"', 'src="/logo.svg"');
const footer = index.match(/<footer[\s\S]*?<\/footer>/)[0];
const detailTemplate = await read('templates/propiedad.html');
const generated = {};
for (const p of properties) {
  const first = p.fotos[0];
  const gallery = first ? `<section class="gallery photo-carousel" id="property-gallery" aria-label="Fotos de la propiedad"><div class="photo-viewport">${photo(first).replace('loading="lazy"', 'fetchpriority="high"')}</div><noscript><div class="gallery">${p.fotos.slice(1).map(photo).join('')}</div></noscript></section>` : '<p>Consultanos por las fotos de esta propiedad.</p>';
  const content = `<p><a href="/#propiedades">Volver a propiedades</a></p><article class="property-detail"><p class="label">${escape(p.operacion)} · ${escape(p.tipo)}</p><h1>${escape(p.titulo)}</h1><p>${escape(p.ubicacion || p.barrio + ' · Córdoba Capital')}</p>${gallery}<p class="price">${escape(p.precio)}</p><p>${escape(p.descripcion)}</p><h2>Características</h2><ul class="facts">${p.detalles.map(d => '<li>' + escape(d) + '</li>').join('')}</ul><a class="button" href="${escape(whatsapp(p))}" target="_blank" rel="noopener noreferrer">${escape(p.textoConsulta || 'Consultar por WhatsApp')}</a></article>`;
  const data = JSON.stringify(p.fotos.map(f => ({...f, src:'/' + f.src.replace(/^\//, '')}))).replace(/</g, '\\u003c');
  const replacements = {TITLE:escape(p.titulo + ' | UZ Bienes Raíces'),DESCRIPTION:escape(p.descripcion),CANONICAL:origin + url(p),HEADER:header,FOOTER:footer,CONTENT:content,PHOTOS:data};
  let html = detailTemplate.replace(/\{\{([A-Z]+)\}\}/g, (_, key) => replacements[key]);
  if (/\bnoindex\b/i.test(html)) throw new Error('Ficha bloqueada: ' + p.id);
  const destination = 'propiedades/' + p.id + '/index.html';
  generated[p.id] = destination;
  await save(destination, html);
}
// Retirar únicamente páginas creadas por este generador que ya no están activas.
let old = {};
try { old = JSON.parse(await read('scripts/seo-pages.json')); } catch (e) { if (e.code !== 'ENOENT') throw e; }
for (const [id, file] of Object.entries(old)) {
  if (!ids.has(id) && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) && file === 'propiedades/' + id + '/index.html') {
    await rm(path.join(root, file), {force:true});
  }
}
await save('scripts/seo-pages.json', JSON.stringify(generated, null, 2) + '\n');
await save('robots.txt', 'User-agent: *\nAllow: /\n\nSitemap: ' + origin + '/sitemap.xml\n');
await save('sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + [origin + '/', ...properties.map(p => origin + url(p))].map(u => '  <url><loc>' + escape(u) + '</loc></url>').join('\n') + '\n</urlset>\n');
console.log('HTML generado: portada, ' + properties.length + ' fichas, robots.txt y sitemap.xml.');
