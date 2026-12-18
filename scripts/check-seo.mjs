import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>readFile(path.join(root,p),'utf8');
const parse=s=>JSON.parse(s.replace(/^\s*window\.catalogoUZ\s*=\s*/,'').replace(/;\s*$/,''));
const properties=parse(await read('catalogo-publico.js'));
const source=parse(await read('propiedades.js')).filter(p=>p.activa&&!p.ejemplo);
assert.equal(properties.length,source.length);
const manifest=JSON.parse(await read('scripts/seo-pages.json'));
const paths=['index.html',...Object.values(manifest)];
assert.equal(new Set(paths).size,paths.length);
const sitemap=await read('sitemap.xml');
const locations=[...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);
assert.equal(locations.length,paths.length);
const titles=new Set(),descriptions=new Set();
for(const file of paths){
 const html=await read(file);
 assert.ok(!html.includes('\uFFFD'),file+' UTF-8');
 assert.doesNotMatch(html,/<meta\b[^>]*(?:noindex|content=["']none["'])/i,file+' indexable');
 assert.equal((html.match(/<h1(?:\s[^>]*)?>/g)||[]).length,1,file+' h1');
 const title=html.match(/<title>(.*?)<\/title>/s)?.[1];
 const description=html.match(/<meta name="description" content="([^"]+)">/)?.[1];
 assert.ok(title&&description,file+' metadata');
 assert.ok(!titles.has(title),'Título duplicado: '+title);titles.add(title);
 assert.ok(!descriptions.has(description),'Descripción duplicada: '+file);descriptions.add(description);
 const url=file==='index.html'?'/':'/'+file.replace(/index\.html$/,'');
 const absolute='https://uzbienesraices.com'+url;
 assert.equal((html.match(/rel="canonical"/g)||[]).length,1);
 assert.ok(html.includes('rel="canonical" href="'+absolute+'"'));assert.ok(locations.includes(absolute));
 for(const field of ['og:title','og:description','og:url','og:image','og:image:alt'])assert.ok(html.includes('property="'+field+'"'),file+' '+field);
 const schemas=[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m=>JSON.parse(m[1]));
 assert.equal(schemas.length,1,file+' JSON-LD');assert.equal(schemas[0]['@context'],'https://schema.org');
 assert.equal(schemas[0]['@type'],file==='index.html'?'RealEstateAgent':file.startsWith('propiedades/')?'RealEstateListing':/^(venta|alquiler)\//.test(file)?'CollectionPage':'Service');
 for(const m of html.matchAll(/<img\b([^>]+)>/g)){
  const attrs=m[1];assert.match(attrs,/\balt="[^"]+"/,file+' alt');
  assert.match(attrs,/\bwidth="[1-9]\d*"/,file+' width');assert.match(attrs,/\bheight="[1-9]\d*"/,file+' height');
  const src=attrs.match(/\bsrc="([^"]+)"/)[1];
  if(src.startsWith('/fotos/')){assert.ok(src.endsWith('.webp'));assert.match(attrs,/\bsrcset="/);await readFile(path.join(root,src.slice(1)));}
 }
 for(const m of html.matchAll(/href="(\/(?!\/)[^"#?]*)(?:[?#][^"]*)?"/g)){
  const target=m[1];if(target.startsWith('/fotos/'))continue;await read(target.slice(1)+(target.endsWith('/')?'index.html':''));
 }
}
const home=await read('index.html');
const cards=home.match(/<div class="cards" id="cards">([\s\S]*?)<\/div>\s*<noscript>/)?.[1];assert.ok(cards);
assert.equal((cards.match(/<article class="card"/g)||[]).length,properties.length);
for(let i=0;i<properties.length;i++){
 const p=properties[i];assert.equal(p.id,source[i].id);assert.equal(p.precio,source[i].precio);
 const html=await read('propiedades/'+p.id+'/index.html');assert.ok(cards.includes('href="/propiedades/'+p.id+'/"'));
 const photos=JSON.parse(html.match(/<script type="application\/json" id="property-photos">([\s\S]*?)<\/script>/)[1]);assert.equal(photos.length,p.fotos.length);
 for(const f of p.fotos)assert.ok(html.includes(f.src),'Fotos disponibles sin JS');
}
const zones=[...new Set([...((await read('templates/index.html')).matchAll(/name="zonas"\s+value="([^"]+)"/g))].map(m=>m[1]).concat(properties.map(p=>p.barrio)))];
const slug=v=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
for(const zone of zones)for(const operation of ['venta','alquiler']){
 const file=operation+'/'+slug(zone)+'/index.html';assert.ok(paths.includes(file));
 const html=await read(file);const schema=JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
 const matching=properties.filter(p=>p.operacion.toLowerCase()===operation&&p.barrio===zone);assert.equal(schema.mainEntity.numberOfItems,matching.length);
 if(!matching.length)assert.ok(html.includes('inmobiliarias asociadas') && html.includes('Recibir opciones por WhatsApp') && !html.includes('La Colmena'));
}
const robots=await read('robots.txt');assert.match(robots,/User-agent: \*\nAllow: \/\n/);
assert.match(robots,/Sitemap: https:\/\/uzbienesraices.com\/sitemap.xml/);assert.doesNotMatch(robots,/^Disallow:\s*\//mi);
console.log('SEO_CHECK_OK '+JSON.stringify({pages:paths.length,properties:properties.length,zones:zones.length,photos:properties.reduce((n,p)=>n+p.fotos.length,0)}));
