/* NEXO · búsqueda geográfica en El Salvador. Sin claves privadas ni consultas automáticas. */
window.NexoSearch=(()=>{
'use strict';
const SV_BOX=[-90.2,12.9,-87.55,14.5];
const known=[
 {name:'Plaza Mundo Apopa',address:'Km 12, carretera Troncal del Norte, Apopa, San Salvador, El Salvador',lat:13.79034,lng:-89.17632,department:'San Salvador',municipality:'San Salvador Oeste',district:'Apopa',country:'El Salvador',countrycode:'SV',approx:true,source:'Referencia del centro comercial · OpenStreetMap (way 1113762914)',sourceUrl:'https://mapcarta.com/es/W1113762914',aliases:'plazamundo apopa centro comercial plaza mundo apopa',local:true},
 {name:'Banco Promerica · Plaza Mundo Apopa',address:'Local 43, nivel 1, Plaza Mundo Apopa, Km 12 carretera Troncal del Norte, Apopa, San Salvador, El Salvador',lat:13.79034,lng:-89.17632,department:'San Salvador',municipality:'San Salvador Oeste',district:'Apopa',country:'El Salvador',countrycode:'SV',approx:true,source:'Agencia documentada por Banco Promerica · punto de referencia del centro comercial',sourceUrl:'https://promerica.com.sv/media/591284/apertura-de-agencia-plaza-mundo-apopa.pdf',aliases:'banco promerica agencia plaza mundo apopa promerica apopa',local:true}
];
const regionNames=['apopa','soyapango','ilopango','tonacatepeque','mejicanos','ayutuxtepeque','san martin','san marcos','delgado','ciudad delgado','cuscatancingo','santa tecla','antiguo cuscatlan','nejapa','aguilares','guazapa','quezaltepeque','san salvador','santa ana','san miguel','sonsonate','ahuachapan','la union','zacatecoluca','cojutepeque','chalatenango','usulutan','sensuntepeque','san vicente','san francisco gotera','la libertad','santiago texacuangos','panchimalco','santo tomas','comasagua','colon','lourdes','zaragoza','san jose villanueva','san juan opico','san luis talpa','oratorio de concepcion','san pedro perulapan'];
function normalize(v){return String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\bplaza\s*mundo\b/g,'plaza mundo').replace(/\bbanco\s*promerica\b/g,'banco promerica').replace(/\bav\.?\s+/g,'avenida ').replace(/\bcol\.?\s+/g,'colonia ').replace(/\bblvd\.?\s+/g,'bulevar ').replace(/[^\p{L}\p{N}]+/gu,' ').replace(/\s+/g,' ').trim()}
const tokens=s=>normalize(s).replace(/\bel salvador\b/g,'').split(' ').filter(x=>x&&!['de','del','la','el','los','las','en','y','al'].includes(x));
const hasPhrase=(s,p)=>(' '+s+' ').includes(' '+p+' ');
const valid=(lat,lng)=>Number.isFinite(lat)&&Number.isFinite(lng)&&Math.abs(lat)<=90&&Math.abs(lng)<=180;
const inBox=(p,b)=>!b||(p.lng>=b[0]&&p.lat>=b[1]&&p.lng<=b[2]&&p.lat<=b[3]);
function isSV(p){const code=String(p.countrycode||'').toUpperCase();return (code==='SV'||(!code&&normalize(p.country)==='el salvador'))&&inBox(p,SV_BOX)}
function normalizeSaved(p){const lat=Number(p.lat),lng=Number(p.lng);if(p.lat==null||p.lng==null||!valid(lat,lng))return null;const department=p.department||p.dept||'',district=p.district||'',municipality=p.municipality||p.mun||'';return {name:String(p.name||'Lugar guardado'),address:p.address||[district,municipality,department].filter(Boolean).join(', '),lat,lng,department,municipality,district,country:department==='Fuera de El Salvador'?'':'El Salvador',countrycode:department==='Fuera de El Salvador'?'':'SV',source:'Lugar guardado en NEXO',local:true,approx:false}}
function fields(row){return normalize([row.name,row.address,row.department,row.municipality,row.district,row.country,row.aliases].filter(Boolean).join(' '))}
function localityRequirements(query){const n=normalize(query),all=regionNames.filter(x=>hasPhrase(n,x));return all.filter(x=>!all.some(y=>y!==x&&hasPhrase(y,x)))}
function rankRows(rows,query,{region='sv',area=null,partial=false,context=''}={}){
 const n=normalize(query),t=tokens(query),localities=localityRequirements(query).length?localityRequirements(query):localityRequirements(context);
 if(!t.length)return [];
 const seen=new Set(),ranked=[];
 for(const row of rows){if(!row||!valid(row.lat,row.lng)||!inBox(row,area)||(region==='sv'&&!isSV(row)))continue;
  const text=fields(row),title=normalize(row.name);
  if(localities.some(x=>!hasPhrase(text,x)))continue;
  const missing=t.filter(x=>!hasPhrase(text,x)),matched=t.length-missing.length;
  if(missing.length&&(!partial||matched<2||matched/t.length<0.6))continue;
  const full=!missing.length,exact=title===n,phrase=hasPhrase(title,n);
  const score=(full?100:0)+(exact?80:phrase?40:0)+t.filter(x=>hasPhrase(title,x)).length*8+(row.local?4:0)+matched*3;
  const key=title+'|'+row.lat.toFixed(4)+'|'+row.lng.toFixed(4);if(seen.has(key))continue;seen.add(key);
  ranked.push({...row,approx:row.approx||!full,partial:!full,score});
 }
 return ranked.sort((a,b)=>b.score-a.score).slice(0,10)
}
function localRows(query,options={}){return rankRows([...known,...(options.saved||[]).map(normalizeSaved).filter(Boolean)],query,{...options,partial:true})}
function parseCoordinates(raw){
 let t=String(raw||'').trim(),m=t.match(/^(-?\d+(?:\.\d+)?)\s*[,; ]\s*(-?\d+(?:\.\d+)?)$/),approx=false;
 if(!m&&/^https?:\/\//i.test(t)){
  let u;try{u=decodeURIComponent(t.replace(/\+/g,' '))}catch{u=t}
  m=u.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/)||u.match(/[?&](?:q|query|ll|destination)=(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)(?:&|#|$)/);
  if(!m){m=u.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)(?:,|\/|$)/)||u.match(/#map=\d+\/(-?\d+(?:\.\d+)?)\/(-?\d+(?:\.\d+)?)/);approx=!!m}
 }
 if(!m)return null;const lat=Number(m[1]),lng=Number(m[2]);if(!valid(lat,lng))return null;
 return {name:'Ubicación por coordenadas',address:lat.toFixed(7)+', '+lng.toFixed(7),lat,lng,approx,source:approx?'Centro del mapa compartido · confirma el punto':'Coordenadas introducidas'};
}
function photonRows(j){if(!Array.isArray(j?.features))throw Error('Respuesta inesperada');return j.features.flatMap(f=>{const c=f?.geometry?.coordinates,p=f?.properties||{};if(f?.geometry?.type!=='Point'||!Array.isArray(c)||!valid(c[1],c[0]))return [];
 const street=[p.street,p.housenumber].filter(Boolean).join(' '),name=p.name||street||p.city||p.district||'Ubicación';
 return [{lat:c[1],lng:c[0],name,address:[street,p.district,p.city,p.county,p.state,p.country].filter((v,i,a)=>v&&a.indexOf(v)===i).join(', '),department:p.state||'',municipality:p.city||p.county||'',district:p.district||p.suburb||'',country:p.country||'',countrycode:p.countrycode||'',source:'Photon · OpenStreetMap',approx:true}]
})}
function geoapifyRows(j){if(!Array.isArray(j?.results))throw Error('Respuesta inesperada');return j.results.flatMap(p=>valid(p.lat,p.lon)?[{lat:p.lat,lng:p.lon,name:p.name||[p.street,p.housenumber].filter(Boolean).join(' ')||p.city||'Ubicación',address:p.formatted||'',department:p.state||'',municipality:p.city||p.county||'',district:p.district||p.suburb||'',country:p.country||'',countrycode:p.country_code||'',source:'Geoapify · OpenStreetMap',approx:true}]:[])}
let last=0,queue=Promise.resolve();const cache=new Map();
async function request(query,opt){
 const cfg=window.NEXO_GEO_CONFIG||{},geo=!!cfg.geoapifyKey,area=opt.area,region=opt.region||'sv',focus=area?[(area[0]+area[2])/2,(area[1]+area[3])/2]:[-89.20,13.70],key=JSON.stringify([geo,query,region,area]);if(cache.has(key))return cache.get(key);
 let url,parse;if(geo){
  const p=new URLSearchParams({text:query,limit:'12',format:'json',lang:'es',apiKey:cfg.geoapifyKey,bias:'proximity:'+focus.join(',')});const filters=[];if(region==='sv')filters.push('countrycode:sv');if(area)filters.push('rect:'+area.join(','));if(filters.length)p.set('filter',filters.join('|'));url='https://api.geoapify.com/v1/geocode/search?'+p;parse=geoapifyRows;
 }else{
  const p=new URLSearchParams({q:query,limit:'12',lat:String(focus[1]),lon:String(focus[0]),zoom:area?'14':'9'});if(region==='sv')p.set('countrycode','SV');if(area||region==='sv')p.set('bbox',(area||SV_BOX).join(','));url='https://photon.komoot.io/api/?'+p;parse=photonRows
 }
 const run=async()=>{const wait=Math.max(0,1300-(Date.now()-last));if(wait)await new Promise(ok=>setTimeout(ok,wait));last=Date.now();const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),10000);try{const res=await fetch(url,{signal:ctrl.signal,credentials:'omit',referrerPolicy:geo?'strict-origin-when-cross-origin':'no-referrer'});if(!res.ok)throw Error('HTTP '+res.status);const rows=parse(await res.json());if(cache.size>=100)cache.delete(cache.keys().next().value);cache.set(key,rows);return rows}finally{clearTimeout(timer)}};
 const pending=queue.then(run,run);queue=pending.catch(()=>{});return pending;
}
async function search(raw,opt={}){
 const query=String(raw||'').trim(),region=opt.region||'sv';
 const direct=parseCoordinates(query);if(direct)return {rows:[direct],direct:true};
 if(/^https?:\/\//i.test(query))return {rows:[],link:true};
 const local=localRows(query,opt),norm=normalize(query);
 // A verified local name is usable without accessing a public geocoder.
 if(local.some(p=>!p.partial&&(normalize(p.name)===norm||p.score>=125)))return {rows:local,localOnly:true};
 const ctx=String(opt.context||'').trim(),country=region==='sv'?'El Salvador':'',clean=norm.replace(/\bel salvador\b/g,'').trim();
 const placeQuery=ctx&&tokens(ctx).some(t=>!hasPhrase(clean,t))&&localityRequirements(clean).length===0?clean+', '+ctx:clean;
 const variants=[placeQuery+(country?', '+country:''),clean+(country?', '+country:''),clean].filter((x,i,a)=>x&&a.indexOf(x)===i);
 let found=[],failed=false;
 for(const q of variants.slice(0,2)){try{found=found.concat(await request(q,opt))}catch{failed=true;break}if(rankRows(found,query,opt).length)break}
 const together=rankRows([...local,...found],query,{...opt,partial:true});
 return {rows:together,failed,localOnly:!found.length};
}
return Object.freeze({normalize,localRows,rankRows,parseCoordinates,search});
})();
