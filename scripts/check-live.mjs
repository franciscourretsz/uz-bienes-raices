import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const origin='https://uzbienesraices.com';
const expectedMap=await readFile(new URL('../sitemap.xml',import.meta.url),'utf8');
const urls=[...expectedMap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);
const manifest=JSON.parse(await readFile(new URL('images.json',import.meta.url),'utf8'));
async function request(url,agent='UZ-SEO-check'){
 for(let i=0;i<8;i++){
  const r=await fetch(url,{redirect:'manual',headers:{'User-Agent':agent,'Cache-Control':'no-cache'},signal:AbortSignal.timeout(20000)});
  assert.ok(!/noindex|\bnone\b/i.test(r.headers.get('x-robots-tag')||''),'X-Robots-Tag: '+url);
  if([301,302,303,307,308].includes(r.status)){url=new URL(r.headers.get('location'),url).href;await r.body?.cancel();continue;}
  assert.equal(r.status,200,url+' HTTP');return {html:await r.text(),url};
 }
 throw Error('Redirects: '+url);
}
async function verify(){
 const map=await request(origin+'/sitemap.xml');assert.equal(map.html.trim(),expectedMap.trim(),'Sitemap público aún desactualizado');
 for(const url of urls){
  const r=await request(url);assert.ok(!r.html.includes('\uFFFD'),'UTF-8: '+url);
  assert.doesNotMatch(r.html,/<meta\b[^>]*(?:noindex|content=["']none["'])/i);
  assert.ok(r.html.includes('rel="canonical" href="'+url+'"'));assert.match(r.html,/<h1(?:\s[^>]*)?>[\s\S]+?<\/h1>/);
  assert.ok(r.html.includes('property="og:image"'));
  const schema=JSON.parse(r.html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);assert.ok(schema['@type']);
  if(schema['@type']==='CollectionPage' && schema.mainEntity.numberOfItems===0) assert.ok(r.html.includes('inmobiliarias asociadas') && r.html.includes('Recibir opciones por WhatsApp') && !r.html.includes('La Colmena'),'Mensaje de búsqueda de opciones pendiente de publicación: '+url);
  const bot=await request(url,'Googlebot');assert.doesNotMatch(bot.html,/<meta\b[^>]*(?:noindex|content=["']none["'])/i);
  if(url===origin+'/')assert.ok(r.html.includes('data-property-id='));
  console.log('HTTP_HTML_OK '+url);
 }
 for(const alias of ['http://uzbienesraices.com/','https://www.uzbienesraices.com/'])assert.equal((await request(alias)).url,origin+'/');
 const robots=await request(origin+'/robots.txt');assert.match(robots.html,/Allow: \//);assert.doesNotMatch(robots.html,/^Disallow:\s*\//mi);assert.ok(robots.html.includes('Sitemap: '+origin+'/sitemap.xml'));
 for(const img of Object.values(manifest)){const r=await fetch(origin+img.src,{method:'HEAD',signal:AbortSignal.timeout(20000)});assert.equal(r.status,200,img.src);assert.match(r.headers.get('content-type')||'',/image\/webp/);}
 console.log('LIVE_SEO_OK '+JSON.stringify({pages:urls.length,webpPhotos:Object.keys(manifest).length,headers:'no blocking X-Robots-Tag',googlebot:'passed'}));
}
for(let n=1;n<=20;n++){try{await verify();process.exit(0);}catch(e){console.error('Intento '+n+': '+e.message);if(n===20)throw e;await new Promise(r=>setTimeout(r,15000));}}
