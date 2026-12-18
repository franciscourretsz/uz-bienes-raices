import {readFile, writeFile, mkdir, rm} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const origin='https://uzbienesraices.com';
const read=p=>readFile(path.join(root,p),'utf8');
const save=async(p,s)=>{await mkdir(path.dirname(path.join(root,p)),{recursive:true});await writeFile(path.join(root,p),s);};
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const json=v=>JSON.stringify(v).replace(/</g,'\\u003c');
const slug=v=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const raw=await read('propiedades.js');
const catalog=JSON.parse(raw.replace(/^\s*window\.catalogoUZ\s*=\s*/,'').replace(/;\s*$/,''));
const images=JSON.parse(await read('scripts/images.json'));
const properties=catalog.filter(p=>p.activa&&!p.ejemplo).map(p=>({...p,fotos:p.fotos.map(f=>{
  const m=images[f.src.replace(/^\//,'')];
  if(!m)throw Error('Falta optimizar '+f.src);
  return {src:m.src,alt:f.alt,width:m.width,height:m.height,srcset:m.srcset};
})}));
let old={};try{old=JSON.parse(await read('scripts/seo-pages.json'));}catch(e){if(e.code!=='ENOENT')throw e;}
await save('catalogo-publico.js','window.catalogoUZ = '+JSON.stringify(properties,null,2)+';\n');
await import('./build-core.mjs');
const manifest=JSON.parse(await read('scripts/seo-pages.json'));
const template=await read('templates/index.html');
const zones=[...new Set([...template.matchAll(/name="zonas"\s+value="([^"]+)"/g)].map(m=>m[1]).concat(properties.map(p=>p.barrio)))].sort((a,b)=>a.localeCompare(b,'es'));
if(!zones.length||new Set(zones.map(slug)).size!==zones.length)throw Error('Barrios inválidos o duplicados');
const detail=p=>'/propiedades/'+p.id+'/';
const wa=message=>'https://wa.me/5493516133282?text='+encodeURIComponent(message);
const cta=(message,label='Consultar por WhatsApp')=>'<a class="button" href="'+esc(wa(message))+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>';
const image=f=>'<img src="'+esc(f.src)+'" alt="'+esc(f.alt)+'" width="'+f.width+'" height="'+f.height+'" srcset="'+esc(f.srcset)+'" sizes="(max-width:480px) 100vw, (max-width:760px) 50vw, 430px" loading="lazy" decoding="async" draggable="false">';
const card=p=>'<article class="card" data-property-id="'+p.id+'">'+(p.fotos[0]?image(p.fotos[0]):'')+'<div class="card-body"><p class="label">'+esc(p.operacion)+'</p><h3>'+esc(p.titulo)+'</h3><p>'+esc(p.tipo)+' · '+esc(p.barrio)+'</p><p class="price">'+esc(p.precio)+'</p><a href="'+detail(p)+'">Ver propiedad</a></div></article>';
const agent={'@type':'RealEstateAgent','@id':origin+'/#inmobiliaria',name:'UZ Bienes Raíces',url:origin+'/',logo:origin+'/logo.svg',telephone:'+5493516133282',foundingDate:'2006',address:{'@type':'PostalAddress',streetAddress:'Vieytes 1313, PB local 2',addressLocality:'Córdoba',addressRegion:'Córdoba',addressCountry:'AR'},areaServed:{'@type':'City',name:'Córdoba Capital'},sameAs:['https://www.instagram.com/uzbienesraices/']};
const defaultImage=properties[0]?.fotos[0];
function metadata(title,description,url,picture=defaultImage,schema){
  const absolute=origin+url;
  const tags=['<title>'+esc(title)+'</title>','<meta name="description" content="'+esc(description)+'">','<link rel="canonical" href="'+absolute+'">'];
  const fields={'og:type':'website','og:locale':'es_AR','og:site_name':'UZ Bienes Raíces','og:title':title,'og:description':description,'og:url':absolute};
  if(picture){fields['og:image']=new URL(picture.src,origin).href;fields['og:image:alt']=picture.alt;fields['og:image:width']=picture.width;fields['og:image:height']=picture.height;}
  for(const [key,value]of Object.entries(fields))tags.push('<meta property="'+key+'" content="'+esc(value)+'">');
  if(schema)tags.push('<script type="application/ld+json">'+json({'@context':'https://schema.org',...schema})+'</script>');
  return tags.join('\n  ');
}
function head(html,title,description,url,picture,schema){
  return html.replace(/<title>[\s\S]*?<\/title>\s*/i,'').replace(/<meta name="description"[^>]*>\s*/i,'').replace(/<link rel="canonical"[^>]*>\s*/i,'').replace('</head>',metadata(title,description,url,picture,schema)+'\n</head>');
}
const directory=operation=>'<section class="zone-directory"><h2>'+(operation==='Venta'?'Venta':'Alquiler')+' por barrio</h2><nav aria-label="'+operation+' por barrio">'+zones.map(z=>'<a href="/'+operation.toLowerCase()+'/'+slug(z)+'/">'+esc(z)+'</a>').join('')+'</nav></section>';
const services=[
{slug:'tasaciones',title:'Tasaciones de propiedades en Córdoba',description:'Tasaciones de casas y departamentos en Córdoba Capital. Consultá con UZ Bienes Raíces para evaluar el valor de tu propiedad.',intro:'Si estás pensando en vender o alquilar, el primer paso es definir un precio con datos de la propiedad y del mercado.',heading:'Qué necesitamos para empezar',items:['Dirección y tipo de propiedad.','Superficie, distribución y estado de conservación.','Fotos y la documentación que tengas disponible.','Si querés vender, alquilar o conocer su valor actual.'],closing:'Pasarnos estos datos nos permite hacer una primera evaluación. Después coordinamos una visita si hace falta.',message:'Hola, quisiera pedir una tasación de mi propiedad en Córdoba.',label:'Pedir una tasación'},
{slug:'administracion-de-alquileres',title:'Administración de alquileres en Córdoba',description:'Administración de contratos de alquiler en Córdoba Capital. Seguimiento de cobros y vencimientos con UZ Bienes Raíces.',intro:'Administramos contratos de alquiler y llevamos el seguimiento de cobros y vencimientos. Si tenés una propiedad alquilada o estás por ponerla en alquiler, podemos conversar sobre su administración.',heading:'Sobre tu alquiler',items:['Contanos dónde está la propiedad.','Si ya está alquilada, pasanos el estado del contrato y sus vencimientos.','Comentanos qué tareas necesitás delegar y qué seguimiento querés tener.'],closing:'Escribinos y vemos cómo organizar la administración de tu propiedad.',message:'Hola, quiero consultar por la administración de un alquiler en Córdoba.',label:'Consultar por mi alquiler'},
{slug:'administracion-de-consorcios',title:'Administración de consorcios en Córdoba',description:'Administración de edificios y consorcios en Córdoba Capital. Contanos qué necesita tu edificio y consultá con UZ Bienes Raíces.',intro:'Nos ocupamos de la administración de consorcios en Córdoba. Cada edificio tiene sus propios gastos, prioridades y temas por resolver.',heading:'Contanos sobre tu edificio',items:['Ubicación y cantidad de unidades.','Cómo se está administrando hoy.','Qué necesitan mejorar en el seguimiento de expensas, pagos o documentación.','Qué temas requieren atención y quién es la persona de contacto.'],closing:'Con esa información podemos conversar sobre el alcance de la administración y preparar una propuesta.',message:'Hola, quiero consultar por la administración de un consorcio en Córdoba.',label:'Consultar por mi consorcio'}
];
const serviceLinks='<div class="actions">'+services.map(s=>'<a class="button outline" href="/'+s.slug+'/">'+esc(s.slug==='tasaciones'?'Tasaciones':s.slug==='administracion-de-alquileres'?'Administración de alquileres':'Administración de consorcios')+'</a>').join('')+'</div>';
let home=await read('index.html');
home=home.replace('<!-- BARRIOS_HTML -->',directory('Venta')+directory('Alquiler')).replace('<!-- SERVICIOS_HTML -->',serviceLinks);
const header=home.match(/<header[\s\S]*?<\/header>/)[0].replaceAll('href="./"','href="/"').replace(/href="#/g,'href="/#').replaceAll('src="logo.svg"','src="/logo.svg"');
const footer=home.match(/<footer[\s\S]*?<\/footer>/)[0];
const pageTemplate=await read('templates/propiedad.html');
const crumbs=items=>'<nav class="breadcrumbs" aria-label="Ubicación"><a href="/">Inicio</a>'+items.map(x=>'<span aria-hidden="true">/</span>'+(x.url?'<a href="'+x.url+'">'+esc(x.name)+'</a>':'<span>'+esc(x.name)+'</span>')).join('')+'</nav>';
async function savePage(url,title,description,content,picture,schema){
  const replacements={TITLE:esc(title+' | UZ Bienes Raíces'),DESCRIPTION:esc(description),CANONICAL:origin+url,HEADER:header,FOOTER:footer,CONTENT:content,PHOTOS:'[]'};
  let html=pageTemplate.replace(/\{\{([A-Z]+)\}\}/g,(_,key)=>replacements[key]).replace(/  <script src="\/(?:galeria|ficha)\.js[^"]*" defer><\/script>\n/g,'').replace(/  <script type="application\/json" id="property-photos">[\s\S]*?<\/script>\n/,'');
  html=head(html,title+' | UZ Bienes Raíces',description,url,picture,schema);
  const file=url.slice(1)+'index.html';
  manifest[url]=file;await save(file,html);
}
for(const p of properties){
  const url=detail(p),file='propiedades/'+p.id+'/index.html';
  let html=await read(file);
  html=html.replace('<p><a href="/#propiedades">Volver a propiedades</a></p>',crumbs([{name:p.operacion+' en '+p.barrio,url:'/'+p.operacion.toLowerCase()+'/'+slug(p.barrio)+'/'},{name:p.titulo}]));
  const schema={'@type':'RealEstateListing','@id':origin+url+'#ficha',url:origin+url,name:p.titulo,description:p.descripcion,inLanguage:'es-AR',image:p.fotos.map(f=>origin+f.src),publisher:{'@type':'RealEstateAgent','@id':agent['@id'],name:agent.name},offers:{'@type':'Offer',price:p.monto,priceCurrency:p.moneda,url:origin+url,businessFunction:p.operacion==='Venta'?'http://purl.org/goodrelations/v1#Sell':'http://purl.org/goodrelations/v1#LeaseOut',itemOffered:{'@type':p.tipo==='Casa'?'House':'Apartment',name:p.titulo,description:p.descripcion,address:{'@type':'PostalAddress',addressLocality:'Córdoba',addressRegion:'Córdoba',addressCountry:'AR'}}}};
  await save(file,head(html,p.titulo+' | UZ Bienes Raíces',p.descripcion,url,p.fotos[0],schema));
}
for(const operation of ['Venta','Alquiler'])for(const zone of zones){
  const url='/'+operation.toLowerCase()+'/'+slug(zone)+'/';
  const matching=properties.filter(p=>p.operacion===operation&&p.barrio===zone);
  const title='Propiedades en '+operation.toLowerCase()+' en '+zone+', Córdoba';
  const description='Casas y departamentos en '+operation.toLowerCase()+' en '+zone+', Córdoba Capital. '+(matching.length?(matching.length===1?'Consultá la propiedad publicada de UZ Bienes Raíces.':'Consultá las '+matching.length+' propiedades publicadas de UZ Bienes Raíces.'):'Consultá también por propiedades de inmobiliarias asociadas que no aparecen en esta web. Recibí opciones por WhatsApp.');
  const intro=matching.length?'Estas son las propiedades publicadas en esta zona. Abrí una ficha para ver las fotos, el precio y sus características.':'No todas las propiedades que podemos ofrecerte en '+zone+' están publicadas acá. También trabajamos con inmobiliarias asociadas. Contanos qué buscás y cuál es tu presupuesto: te acercamos opciones por WhatsApp.';
  const body=crumbs([{name:operation+' en '+zone}])+'<h1>'+esc(title)+'</h1><p>'+esc(intro)+'</p>'+(matching.length?'<div class="cards">'+matching.map(card).join('')+'</div>':'')+'<div class="actions">'+cta('Hola, estoy buscando una propiedad para '+(operation==='Venta'?'comprar':'alquilar')+' en '+zone+', Córdoba. Quisiera recibir opciones y contarles lo que necesito.',(matching.length?'Consultar por esta zona':'Recibir opciones por WhatsApp'))+'<a href="/'+(operation==='Venta'?'alquiler':'venta')+'/'+slug(zone)+'/">Ver '+(operation==='Venta'?'alquileres':'ventas')+' en '+esc(zone)+'</a></div>'+directory(operation);
  await savePage(url,title,description,body,matching[0]?.fotos[0]||defaultImage,{'@type':'CollectionPage',url:origin+url,name:title,description,mainEntity:{'@type':'ItemList',numberOfItems:matching.length,itemListElement:matching.map((p,i)=>({'@type':'ListItem',position:i+1,url:origin+detail(p),name:p.titulo}))}});
}
for(const s of services){
  const url='/'+s.slug+'/';
  const body=crumbs([{name:s.title}])+'<article class="property-detail"><h1>'+esc(s.title)+'</h1><p>'+esc(s.intro)+'</p><h2>'+esc(s.heading)+'</h2><ul class="facts">'+s.items.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul><p>'+esc(s.closing)+'</p>'+cta(s.message,s.label)+'<h2>Otros servicios</h2>'+serviceLinks+'</article>';
  await savePage(url,s.title,s.description,body,defaultImage,{'@type':'Service',name:s.title,description:s.description,url:origin+url,areaServed:{'@type':'City',name:'Córdoba Capital'},provider:{'@id':agent['@id'],'@type':'RealEstateAgent',name:agent.name}});
}
await save('index.html',head(home,'UZ Bienes Raíces | Propiedades en Córdoba Capital','Venta, alquiler, tasaciones y administración inmobiliaria en Córdoba Capital. Inmobiliaria familiar desde 2006.','/',defaultImage,agent));
const validFile=file=>/^(?:(?:propiedades|venta|alquiler)\/[a-z0-9]+(?:-[a-z0-9]+)*|tasaciones|administracion-de-alquileres|administracion-de-consorcios)\/index\.html$/.test(file);
for(const file of Object.values(old))if(!Object.values(manifest).includes(file)&&validFile(file))await rm(path.join(root,file),{force:true});
await save('scripts/seo-pages.json',JSON.stringify(manifest,null,2)+'\n');
const urls=['/',...Object.values(manifest).map(file=>'/'+file.replace(/index\.html$/,''))];
await save('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls.map(url=>'  <url><loc>'+origin+url+'</loc></url>').join('\n')+'\n</urlset>\n');
console.log(JSON.stringify({properties:properties.length,zones:zones.length,zonePages:zones.length*2,services:services.length,totalPages:urls.length,optimizedPhotos:Object.keys(images).length}));
