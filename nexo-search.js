/* NEXO · búsqueda geográfica en El Salvador. Sin claves privadas ni consultas automáticas. */
window.NexoSearch=(()=>{
'use strict';
const SV_BOX=[-90.2,12.9,-87.55,14.5];
const known=[
 {name:'Plaza Mundo Apopa',address:'Km 12, carretera Troncal del Norte, Apopa, San Salvador, El Salvador',lat:13.79034,lng:-89.17632,department:'San Salvador',municipality:'San Salvador Oeste',district:'Apopa',country:'El Salvador',countrycode:'SV',approx:true,source:'Referencia del centro comercial · OpenStreetMap (way 1113762914)',sourceUrl:'https://mapcarta.com/es/W1113762914',aliases:'plazamundo apopa centro comercial plaza mundo apopa',local:true},
 {name:'Banco Promerica · Plaza Mundo Apopa',address:'Local 43, nivel 1, Plaza Mundo Apopa, Km 12 carretera Troncal del Norte, Apopa, San Salvador, El Salvador',lat:13.79034,lng:-89.17632,department:'San Salvador',municipality:'San Salvador Oeste',district:'Apopa',country:'El Salvador',countrycode:'SV',approx:true,source:'Agencia documentada por Banco Promerica · punto de referencia del centro comercial',sourceUrl:'https://promerica.com.sv/media/591284/apertura-de-agencia-plaza-mundo-apopa.pdf',aliases:'banco promerica agencia plaza mundo apopa promerica apopa',local:true}
];

function normalize(v){return String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\bplaza\s*mundo\b/g,'plaza mundo').replace(/\bbanco\s*promerica\b/g,'banco promerica').replace(/\bplasa\s+mundo\b/g,'plaza mundo').replace(/\bpromerika\b/g,'promerica').replace(/\bav\.?\s+/g,'avenida ').replace(/\bcol\.?\s+/g,'colonia ').replace(/\bblvd\.?\s+/g,'bulevar ').replace(/[^\p{L}\p{N}]+/gu,' ').replace(/\s+/g,' ').trim()}
const tokens=s=>[...new Set(normalize(s).replace(/\bel salvador\b/g,'').split(' ').filter(x=>x&&!['de','del','la','el','los','las','en','y','al'].includes(x)))];
const hasPhrase=(s,p)=>!!p&&(' '+s+' ').includes(' '+p+' ');
const valid=(lat,lng)=>Number.isFinite(lat)&&Number.isFinite(lng)&&Math.abs(lat)<=90&&Math.abs(lng)<=180;
const inBox=(p,b)=>!b||(p.lng>=b[0]&&p.lat>=b[1]&&p.lng<=b[2]&&p.lat<=b[3]);
function isSV(p){const code=String(p.countrycode||'').toUpperCase(),country=normalize(p.country);return inBox(p,SV_BOX)&&(code==='SV'||(!code&&(country==='el salvador'||hasPhrase(normalize(p.address),'el salvador'))))}
function normalizeSaved(p){const lat=Number(p.lat),lng=Number(p.lng);if(p.lat==null||p.lng==null||p.lat===''||p.lng===''||!valid(lat,lng))return null;const department=p.department||p.dept||'',district=p.district||'',municipality=p.municipality||p.mun||'';return {name:String(p.name||'Lugar guardado'),address:p.address||[district,municipality,department].filter(Boolean).join(', '),lat,lng,department,municipality,district,country:department==='Fuera de El Salvador'?'':'El Salvador',countrycode:department==='Fuera de El Salvador'?'':'SV',source:'Lugar guardado en NEXO',local:true,approx:false}}
const territorialRecords=window.NexoTerritory?.records||[],records=()=>territorialRecords;
const territoryAliases={'delgado':'ciudad delgado','lourdes':'colon','san salvador y capital de la republica':'san salvador'};
function locNorm(v){const n=normalize(v).replace(/^(departamento|municipio|distrito) de /,'');return territoryAliases[n]||n}
const departmentNames=new Set(records().map(x=>locNorm(x.department))),districtIndex=new Map();for(const r of records()){const n=locNorm(r.district);if(!districtIndex.has(n))districtIndex.set(n,[]);districtIndex.get(n).push(r)}
const nameIndex=[...new Set(records().flatMap(x=>[x.department,x.municipality,x.district]).map(locNorm).concat(Object.keys(territoryAliases),['apopa','soyapango','ilopango','tonacatepeque','san salvador','santa tecla']))].filter(Boolean).sort((a,b)=>b.length-a.length),names=()=>nameIndex;
function locationSuffix(raw){let q=normalize(raw).replace(/\bel salvador\b$/,'').trim();const got=[];for(let pass=0;pass<2;pass++){const n=names().find(x=>q===x||q.endsWith(' '+x));if(!n)break;got.unshift(locNorm(n));q=q.slice(0,-n.length).trim()}return {places:[...new Set(got)],business:q}}
function locationEvidence(row){
 const T=window.NexoTerritory,raw=[row.department,row.municipality,row.district,row.address].filter(Boolean).map(normalize).join(' ');
 const all=new Set();
 for(const value of [row.department,row.municipality,row.district]){const n=locNorm(value);if(n)all.add(n)}
 for(const name of names())if(hasPhrase(raw,name))all.add(locNorm(name));
 const r=T?.resolve({department:row.department,municipality:row.municipality,district:row.district});
 if(r){for(const x of [r.department,r.municipality,r.district])if(x)all.add(locNorm(x))}
 // Si el proveedor sólo trae texto de dirección, una coincidencia con distrito y
 // departamento permite incorporar el municipio actual sin inferir coordenadas.
 for(const x of records()){
  const district=locNorm(x.district),same=districtIndex.get(district)||[];if(!departmentNames.has(district)&&all.has(district)&&(all.has(locNorm(x.department))||same.length===1)){all.add(locNorm(x.department));all.add(locNorm(x.municipality))}
 }
 return all;
}
function wantedLocation(query,opt={}){
 if(opt.region==='world')return {wanted:[],explicit:[],business:normalize(query)};
 const explicit=locationSuffix(query),t=opt.territory||{};
 const selected=[t.department,t.municipality,t.district].filter(x=>x&&x!=='Fuera de El Salvador').map(locNorm);
 // El municipio contiene departamentos y nombres de distritos en ocasiones.
 // Se verifica la jerarquía completa cuando el formulario la proporciona.
 const wanted=[...new Set([...selected,...explicit.places])];
 return {wanted,explicit:explicit.places,business:explicit.business};
}
function matchLocation(row,query,opt={}){
 const {wanted}=wantedLocation(query,opt);
 if(!wanted.length)return {matches:true,uncertain:false,matched:0,wanted};
 const ev=locationEvidence(row),absent=wanted.filter(n=>!ev.has(n));const canonical=window.NexoTerritory?.resolve({department:row.department,municipality:row.municipality,district:row.district});if(canonical?.department){const chosen=opt.territory||{};if(chosen.district&&canonical.district&&locNorm(chosen.district)!==locNorm(canonical.district)&&!absent.includes(locNorm(chosen.district)))absent.push(locNorm(chosen.district));for(const n of wanted){if(departmentNames.has(n)&&n!==locNorm(canonical.department)&&!absent.includes(n))absent.push(n);if(canonical.municipality&&records().some(x=>locNorm(x.municipality)===n)&&n!==locNorm(canonical.municipality)&&!absent.includes(n))absent.push(n);if(!canonical.district)continue;const rec=districtIndex.get(n)||[];const departmentName=departmentNames.has(n);if(rec.length&&!departmentName&&!rec.some(x=>x.department===canonical.department&&x.municipality===canonical.municipality&&x.district===canonical.district)&&!absent.includes(n))absent.push(n)}}
 return {matches:!absent.length,uncertain:!!absent.length,matched:wanted.length-absent.length,wanted};
}
function distanceOne(a,b){
 if(a===b)return true;if(Math.abs(a.length-b.length)>1)return false;let i=0,j=0,edit=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue}if(++edit>1)return false;if(a.length>=b.length)i++;if(b.length>=a.length)j++}return edit+(a.length-i)+(b.length-j)<=1;
}
function matchToken(word,hay,allowFuzzy=true,suggest=false){
 if(hasPhrase(hay,word))return 2;if(suggest&&word.length>=3&&hay.split(' ').some(x=>x.startsWith(word)))return 1;if(!allowFuzzy||word.length<5||/^\d+$/.test(word))return 0;
 return hay.split(' ').some(x=>x.length>=5&&distanceOne(word,x))?1:0;
}
function rankRows(rows,query,opt={}){
 const {region='sv',area=null,partial=false}=opt,queryNorm=normalize(query),spec=wantedLocation(query,opt),t=tokens(spec.business||queryNorm);
 if(!t.length)return [];
 const ranked=[];
 for(const row of rows){
  if(!row||!valid(row.lat,row.lng)||!inBox(row,area)||(region==='sv'&&!isSV(row)))continue;
  const loc=matchLocation(row,query,opt);
  // Never substitute a place in another district. Postal or location metadata,
  // rather than the name of the business, must support the requested region.
  if(!loc.matches)continue;
  const title=normalize(row.name),hay=normalize([row.name,row.address,row.department,row.municipality,row.district,row.country,row.aliases].filter(Boolean).join(' '));
  const m=t.map(x=>matchToken(x,hay,true,opt.suggest)),nameHits=t.map(x=>matchToken(x,title,true,opt.suggest)),matched=m.filter(Boolean).length,similar=m.filter(x=>x===1).length;
  if(!matched||matched/t.length<(partial?0.7:1))continue;
  // Business names and names of roads must carry meaningful query terms.
  // Address coincidence by itself does not prove that a business exists.
  const nameMatches=nameHits.filter(Boolean).length,queryIsLocation=!spec.business&&spec.explicit.length>0;
  const addrQuery=/\b(avenida|calle|bulevar|carretera|colonia|pasaje|residencial|urbanizacion|kilometro|km|lote)\b/.test(queryNorm);
  if(!queryIsLocation&&!addrQuery&&!nameMatches)continue;
  const full=matched===t.length,confirmedName=nameMatches===t.length,exact=title===queryNorm,phrase=hasPhrase(title,queryNorm),sourceKnown=row.local&&row.approx;
  const score=(full?130:0)+(confirmedName?55:0)+(exact?70:phrase?35:0)+nameHits.reduce((a,b)=>a+b*8,0)+loc.matched*20+(row.local?5:0)-(similar*16);
  ranked.push({...row,partial:!full||(!confirmedName&&!addrQuery&&!queryIsLocation),approx:!!row.approx||!full||similar>0,corrected:similar>0,locationConfirmed:loc.wanted.length>0,score,matchLabel:sourceKnown?'Dirección documentada · marcador aproximado':!full||(!confirmedName&&!addrQuery&&!queryIsLocation)?'Coincidencia parcial · comprueba el nombre':similar?'Posible variante ortográfica · confirma el lugar':row.approx?'Nombre y dirección coinciden · confirma el acceso':row.source==='Google Maps'?'Coincidencia de Google · verifica la dirección':'Punto registrado por NEXO'});
 }
 const seen=new Set();
 return ranked.sort((a,b)=>b.score-a.score).filter(p=>{const key=normalize(p.name)+'|'+p.lat.toFixed(4)+'|'+p.lng.toFixed(4);if(seen.has(key))return false;seen.add(key);return true}).slice(0,10);
}
function localRows(query,options={}){return rankRows([...known,...(options.saved||[]).map(normalizeSaved).filter(Boolean)],query,{...options,partial:true})}
function queryPlan(raw,opt={}){
 const spec=wantedLocation(raw,opt),norm=normalize(raw).replace(/\bel salvador\b/g,'').trim(),t=opt.territory||{},world=opt.region==='world',context=world?String(opt.context||''):[t.district||t.municipality,t.department].filter(Boolean).join(', ')||String(opt.context||'');
 const add=normalize(context).split(' ').filter(Boolean).length&&tokens(context).some(x=>!hasPhrase(norm,x))?context:'';
 const preferred=[norm,add,world?'':'El Salvador'].filter(Boolean).join(', ');
 const fallback=norm;
 return [...new Set([preferred,fallback].filter(Boolean))];
}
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
 const query=String(raw||'').trim(),direct=parseCoordinates(query);
 if(direct)return {rows:[direct],direct:true};
 if(/^https?:\/\//i.test(query))return {rows:[],link:true};
 const local=localRows(query,opt);
 const spec=wantedLocation(query,opt);if(spec.business&&spec.wanted.length&&local.some(p=>!p.partial&&!p.corrected&&(normalize(p.name)===normalize(query)||p.score>=180)))return {rows:local,localOnly:true};
 let found=[],failed=false;
 for(const q of queryPlan(query,opt).slice(0,2)){try{found=found.concat(await request(q,opt))}catch{failed=true;break}if(rankRows(found,query,opt).some(p=>!p.partial))break}
 const together=rankRows([...known,...(opt.saved||[]).map(normalizeSaved).filter(Boolean),...found],query,{...opt,partial:true});
 return {rows:together,failed,localOnly:!found.length};
}
return Object.freeze({normalize,localRows,rankRows,parseCoordinates,search,matchLocation,queryPlan,wantedLocation});
})();
