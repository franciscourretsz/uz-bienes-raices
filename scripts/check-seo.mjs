import assert from 'node:assert/strict';
import {readFile, readdir} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read=p=>readFile(path.join(root,p),'utf8');
const raw=await read('propiedades.js');
const catalog=JSON.parse(raw.replace(/^\s*window\.catalogoUZ\s*=\s*/, '').replace(/;\s*$/, ''));
const properties=catalog.filter(p=>p.activa&&!p.ejemplo);
const home=await read('index.html');
assert.ok(!home.includes('\uFFFD'),'UTF-8 de portada');
const map=await read('sitemap.xml');
const robots=await read('robots.txt');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
assert.match(robots,/User-agent: \*\nAllow: \/\n/);
assert.match(robots,/Sitemap: https:\/\/uzbienesraices.com\/sitemap.xml/);
assert.doesNotMatch(robots,/^Disallow:\s*\//mi);
assert.equal((map.match(/<loc>/g)||[]).length,properties.length+1);
assert.match(home,/<link rel="canonical" href="https:\/\/uzbienesraices.com\/">/);
const cards=home.match(/<div class="cards" id="cards">([\s\S]*?)<\/div>\s*<noscript>/)?.[1];
assert.ok(cards,'Listado HTML inicial');
assert.equal((cards.match(/<article class="card"/g)||[]).length,properties.length);
for(const p of properties){
  const url='/propiedades/'+p.id+'/';
  assert.ok(cards.includes('href="'+url+'"'),'Enlace rastreable: '+p.id);
  assert.ok(cards.includes(esc(p.precio)),'Precio en HTML: '+p.id);
  assert.ok(map.includes('<loc>https://uzbienesraices.com'+url+'</loc>'));
  const html=await read(url.slice(1)+'index.html');
  assert.ok(!html.includes('\uFFFD'),'UTF-8 de ficha');
  const main=html.match(/<main[\s\S]*?<\/main>/)?.[0];
  assert.ok(main?.includes('<h1>'+esc(p.titulo)+'</h1>'));
  assert.ok(main.includes(esc(p.descripcion)),'Descripción sin JavaScript');
  assert.ok(main.includes(esc(p.precio)),'Precio sin JavaScript');
  assert.ok(html.includes('rel="canonical" href="https://uzbienesraices.com'+url+'"'));
  for(const d of p.detalles)assert.ok(main.includes('<li>'+esc(d)+'</li>'));
  for(const f of p.fotos)assert.ok(main.includes('src="/'+esc(f.src)+'"'),'Fotos sin JavaScript');
  const data=JSON.parse(html.match(/<script type="application\/json" id="property-photos">([\s\S]*?)<\/script>/)[1]);
  assert.equal(data.length,p.fotos.length);
  assert.doesNotMatch(html,/<meta\b[^>]*\bnoindex\b/i);
  for(const m of html.matchAll(/(?:src|href)="(\/(?!\/)[^"#?]*)(?:[?#][^"]*)?"/g)){
    if(m[1].startsWith('/fotos/'))continue; // Fotos existentes conservadas en el repositorio.
    await read(m[1].slice(1)+(m[1].endsWith('/')?'index.html':''));
  }
}
assert.doesNotMatch(home,/<meta\b[^>]*\bnoindex\b/i);
assert.doesNotMatch(home,/<!-- (?:CATALOGO|CONTADOR)_HTML -->/);
assert.doesNotMatch(await read('sitio.js'),/showModal|#detail/);
console.log('OK: HTML sin JavaScript, '+properties.length+' URLs, precios, descripciones, fotos, canonicals, robots y sitemap.');
