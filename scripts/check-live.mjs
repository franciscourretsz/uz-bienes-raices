import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const origin='https://uzbienesraices.com';
const pages=JSON.parse(await readFile(new URL('seo-pages.json',import.meta.url),'utf8'));
async function request(url, agent='UZ-SEO-check') {
  for(let i=0;i<8;i++){
    const r=await fetch(url,{redirect:'manual',headers:{'User-Agent':agent,'Cache-Control':'no-cache'},signal:AbortSignal.timeout(20000)});
    const robot=r.headers.get('x-robots-tag')||'';
    assert.ok(!/noindex|\bnone\b/i.test(robot),'X-Robots-Tag bloquea '+url+': '+robot);
    console.log(JSON.stringify({url,status:r.status,server:r.headers.get('server'),xRobotsTag:robot||null,location:r.headers.get('location')}));
    if([301,302,303,307,308].includes(r.status)){
      const location=r.headers.get('location');
      assert.ok(location,'Redirect sin destino');
      url=new URL(location,url).href;
      await r.body?.cancel();
      continue;
    }
    assert.equal(r.status,200,'Estado de '+url);
    return {html:await r.text(),url};
  }
  throw new Error('Demasiadas redirecciones');
}
async function verify(){
  for(const alias of ['http://uzbienesraices.com/','https://www.uzbienesraices.com/']){
    const r=await request(alias);
    assert.equal(r.url,origin+'/','El dominio alternativo debe redirigir al canónico');
  }
  const home=await request(origin+'/');
  assert.ok(!home.html.includes('\uFFFD'),'Codificación UTF-8 de la portada pendiente de publicación');
  assert.doesNotMatch(home.html,/<meta\b[^>]*(?:noindex|content=["']none["'])/i);
  assert.ok(home.html.includes('data-property-id='),'La versión pública aún no tiene catálogo HTML');
  for(const id of Object.keys(pages)){
    const path='/propiedades/'+id+'/';
    assert.ok(home.html.includes('href="'+path+'"'));
    const r=await request(origin+path);
    assert.ok(!r.html.includes('\uFFFD'),'Codificación UTF-8 de la ficha pendiente de publicación');
    assert.doesNotMatch(r.html,/<meta\b[^>]*(?:noindex|content=["']none["'])/i);
    assert.ok(r.html.includes('rel="canonical" href="'+origin+path+'"'));
    assert.match(r.html,/<h1>[\s\S]+?<\/h1>/);
    const bot=await request(origin+path,'Googlebot');
    assert.doesNotMatch(bot.html,/<meta\b[^>]*(?:noindex|content=["']none["'])/i);
  }
  const robot=await request(origin+'/robots.txt');
  assert.match(robot.html,/Allow: \//);
  assert.doesNotMatch(robot.html,/^Disallow:\s*\//mi);
  assert.ok(robot.html.includes('Sitemap: '+origin+'/sitemap.xml'));
  const sitemap=await request(origin+'/sitemap.xml');
  const expected=await readFile(new URL('../sitemap.xml',import.meta.url),'utf8');
  assert.equal(sitemap.html.trim(),expected.trim());
  console.log('LIVE_SEO_OK: public HTML, redirects, Googlebot, HTTP headers, robots.txt and sitemap.xml verified.');
}
for(let attempt=1;attempt<=12;attempt++){
  try{await verify();process.exit(0);}catch(e){
    console.error('Intento '+attempt+': '+e.message);
    if(attempt===12)throw e;
    await new Promise(resolve=>setTimeout(resolve,15000));
  }
}
