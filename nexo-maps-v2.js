/* NEXO MAPS 2.0 – shared map controls and public geocoding. */
(function(global){
'use strict';
const valid=(lat,lng)=>Number.isFinite(lat)&&Number.isFinite(lng)&&Math.abs(lat)<=90&&Math.abs(lng)<=180;
const norm=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const simplify=x=>x.replace(/\bav\.?\s+/gi,'avenida ').replace(/\bcol\.?\s+/gi,'colonia ').replace(/\bblvd\.?\s+/gi,'bulevar ').replace(/[#;,]+/g,' ').replace(/\s+/g,' ').trim();
const svBounds='-90.25,13.12,-87.65,14.48';
const cache=new Map(), controls=new WeakMap();
let photonQueue=Promise.resolve(),lastPhoton=0;
function pair(text){
 let t=String(text).trim();try{t=decodeURIComponent(t.replace(/\+/g,' '))}catch{}
 const num='(-?\\d+(?:\\.\\d+)?)';
 let m=t.match(new RegExp('^'+num+'\\s*[,; ]\\s*'+num+'$'));
 if(!m&&/^https?:\/\//i.test(t))m=t.match(new RegExp('(?:[?&](?:q|query|ll)=|@)'+num+'\\s*,\\s*'+num+'(?:[,&#/]|$)'))||t.match(new RegExp('#map=\\d+/'+num+'/'+num+'(?:&|$)'));
 if(!m)return null;
 const lat=Number(m[1]),lng=Number(m[2]);return valid(lat,lng)?{lat,lng,name:'Ubicación por coordenadas',address:lat.toFixed(7)+', '+lng.toFixed(7),source:'Coordenadas',approx:false}:null;
}
function place(provider,row){
 const p=provider==='geoapify'?row:row.properties||{}, coords=provider==='geoapify'?[p.lon,p.lat]:row.geometry?.coordinates;
 if(!Array.isArray(coords)||!valid(coords[1],coords[0])||(provider==='photon'&&row.geometry?.type!=='Point'))return null;
 const street=[p.street,p.housenumber].filter(Boolean).join(' '),name=p.name||street||p.city||p.district||p.county||p.state||'Ubicación';
 const address=p.formatted||[street,p.district||p.suburb,p.city,p.county,p.state,p.country].filter((x,i,a)=>x&&a.indexOf(x)===i).join(', ')||name;
 const type=p.result_type||p.type;
 return {name,address,lat:coords[1],lng:coords[0],department:p.state||'',municipality:p.city||p.county||'',district:p.district||p.suburb||'',countrycode:String(p.country_code||p.countrycode||'').toLowerCase(),source:provider==='geoapify'?'Geoapify':'Photon · OSM',approx:!p.housenumber&&!['building','amenity','house'].includes(type)};
}
async function request(provider,query,region,signal,autocomplete=false){
 if(signal?.aborted)throw new DOMException('Cancelado','AbortError');
 const key=provider+'|'+region+'|'+(autocomplete?'suggest|':'')+norm(query),hit=cache.get(key);if(hit&&Date.now()-hit.time<600000)return hit.rows;
 const p=new URLSearchParams(provider==='geoapify'?{text:query,limit:'8',format:'json',lang:'es',apiKey:global.NEXO_GEO_CONFIG?.geoapifyKey||''}:{q:query,limit:'8',lang:'es'});
 if(region==='sv'){if(provider==='geoapify')p.set('filter','countrycode:sv');else{p.set('bbox',svBounds);p.set('lat','13.70');p.set('lon','-89.20')}}
 const endpoint=provider==='geoapify'?(autocomplete?'https://api.geoapify.com/v1/geocode/autocomplete':'https://api.geoapify.com/v1/geocode/search'):'https://photon.komoot.io/api/';
 const fetchIt=async()=>{
  if(signal?.aborted)throw new DOMException('Cancelado','AbortError');
  const controller=new AbortController(),abort=()=>controller.abort(),timer=setTimeout(abort,7000);
  signal?.addEventListener('abort',abort,{once:true});
  try{const res=await fetch(endpoint+'?'+p,{signal:controller.signal,credentials:'omit',referrerPolicy:'strict-origin-when-cross-origin'});if(!res.ok)throw Error('HTTP '+res.status);const j=await res.json(),raw=provider==='geoapify'?j.results:j.features;if(!Array.isArray(raw))throw Error('Respuesta inválida');const rows=raw.map(r=>place(provider,r)).filter(Boolean).filter(r=>region!=='sv'||(r.countrycode?r.countrycode==='sv':r.lng>=-90.25&&r.lng<=-87.65&&r.lat>=13.12&&r.lat<=14.48));if(rows.length){if(cache.size>=75)cache.delete(cache.keys().next().value);cache.set(key,{rows,time:Date.now()})}return rows}
  finally{clearTimeout(timer);signal?.removeEventListener('abort',abort)}
 };
 if(provider==='geoapify')return fetchIt();
 const next=photonQueue.then(async()=>{const wait=Math.max(0,1350-Date.now()+lastPhoton);if(wait)await new Promise(r=>setTimeout(r,wait));if(signal?.aborted)throw new DOMException('Cancelado','AbortError');lastPhoton=Date.now();return fetchIt()});photonQueue=next.catch(()=>{});return next;
}
async function search(query,{region='sv',context='',signal}={}){
 const direct=pair(query);if(direct)return {rows:[direct],errors:[],provider:'Coordenadas'};
 const q=String(query).trim();if(q.length<3)return {rows:[],errors:[]};
 const clean=simplify(q),base=clean.replace(/,?\s*el salvador\s*$/i,'').trim()||clean;
 const extra=String(context).trim();const qualified=[base,extra,region==='sv'?'El Salvador':''].filter(Boolean).join(', ');
 const variants=[qualified,clean].filter((v,i,a)=>v&&a.findIndex(x=>norm(x)===norm(v))===i);
 const providers=global.NEXO_GEO_CONFIG?.geoapifyKey?['geoapify','photon']:['photon'];
 const errors=[];
 for(const provider of providers){for(const term of variants){try{const rows=await request(provider,term,region,signal);if(rows.length)return {rows,errors,provider}}catch(err){if(signal?.aborted)throw err;errors.push(provider);break}}}
 return {rows:[],errors,provider:''};
}
async function autocomplete(query,{region='sv',signal}={}){
 if(!global.NEXO_GEO_CONFIG?.geoapifyKey||String(query).trim().length<3||pair(query))return [];
 return request('geoapify',simplify(String(query).trim()),region,signal,true);
}
const tileDefs={
 street:['https://tile.openstreetmap.org/{z}/{x}/{y}.png','&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',19],
 satellite:['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}','Tiles &copy; Esri, Maxar, Earthstar Geographics, GIS User Community',19],
 topo:['https://tile.opentopomap.org/{z}/{x}/{y}.png','Map data &copy; OpenStreetMap, SRTM | Style &copy; <a href="https://opentopomap.org">OpenTopoMap</a> (CC BY-SA)',17]
};
function distanceKm(a,b){const rad=x=>x*Math.PI/180,dlat=rad(b[0]-a[0]),dlng=rad(b[1]-a[1]),u=Math.sin(dlat/2)**2+Math.cos(rad(a[0]))*Math.cos(rad(b[0]))*Math.sin(dlng/2)**2;return 6371*2*Math.asin(Math.sqrt(Math.min(1,Math.max(0,u))))}
function controlsFor(map,options={}){
 if(controls.has(map))return controls.get(map);
 const L=global.L,container=map.getContainer();container.classList.add('nexo-map-v2');
 let base=null,active='',expanded=false,trackOn=false,trackToken=0,trackLayer=L.layerGroup(),lastTrack=[],dead=false,observer=null;
 const control=L.control({position:'topright'});
 let bar,notice,trackBtn,expandBtn;
 function say(t){if(notice){notice.textContent=t;notice.hidden=!t}}
 function button(text,title,cb){const b=document.createElement('button');b.type='button';b.textContent=text;b.title=title;b.setAttribute('aria-label',title);b.onclick=cb;return b}
 const btns={};
 function setLayer(type){
  if(!tileDefs[type]||active===type)return;
  if(base)map.removeLayer(base);active=type;
  const [url,attribution,maxNativeZoom]=tileDefs[type];base=L.tileLayer(url,{attribution,maxZoom:19,maxNativeZoom});
  let bad=0;const self=base;base.on('tileerror',()=>{if(self===base&&++bad>=3)say('No se cargó el mapa base. Cambia de vista o revisa internet.')});base.on('tileload',()=>{if(self===base&&bad<3&&!trackOn)say('')});base.addTo(map);
  Object.entries(btns).forEach(([k,b])=>b.setAttribute('aria-pressed',String(k===type)));options.onLayer?.(type);
 }
 function clearTrack(){trackLayer.clearLayers();if(map.hasLayer(trackLayer))map.removeLayer(trackLayer);lastTrack=[]}
 async function redrawTrack(){
  if(!trackOn||!options.track)return;
  const token=++trackToken;try{const result=await options.track();if(dead||token!==trackToken||!trackOn)return;
   const points=(Array.isArray(result)?result:[]).filter(p=>valid(p.lat,p.lng));lastTrack=points;trackLayer.clearLayers();
   const segments=[];let segment=[],previous=null;
   for(const p of points){if(previous&&(p.session_id!==previous.session_id||Date.parse(p.recorded_at)-Date.parse(previous.recorded_at)>120000)){segments.push(segment);segment=[]}segment.push([p.lat,p.lng]);previous=p}if(segment.length)segments.push(segment);
   for(const s of segments){if(s.length>1)L.polyline(s,{color:'#0d9564',weight:5,opacity:.9}).addTo(trackLayer);else L.circleMarker(s[0],{radius:5,color:'#0d9564'}).addTo(trackLayer)}
   if(!map.hasLayer(trackLayer))trackLayer.addTo(map);
   const km=segments.reduce((total,s)=>total+s.slice(1).reduce((sum,p,i)=>sum+distanceKm(s[i],p),0),0);
   say(points.length?'Track GPS registrado · '+points.length+' muestras · '+km.toFixed(2)+' km aprox.':'Sin recorrido registrado para esta ruta.');
  }catch(err){if(!dead&&token===trackToken&&trackOn){clearTrack();say('Track no disponible. Revisa la conexión o la instalación de Supabase.')}} 
 }
 function toggleTrack(){trackOn=!trackOn;trackBtn.setAttribute('aria-pressed',String(trackOn));if(trackOn){say('Consultando Track GPS…');redrawTrack()}else{++trackToken;clearTrack();say('')}}
 function resize(){requestAnimationFrame(()=>{if(!dead)map.invalidateSize({pan:false})})}
 function expand(){expanded=!expanded;container.classList.toggle('nexo-map-expanded',expanded);expandBtn.textContent=expanded?'Reducir':'Ampliar';expandBtn.setAttribute('aria-pressed',String(expanded));resize()}
 control.onAdd=()=>{bar=L.DomUtil.create('div','nexo-map-controls');L.DomEvent.disableClickPropagation(bar);L.DomEvent.disableScrollPropagation(bar);
  const buttons=document.createElement('div');buttons.className='nexo-map-buttons';
  for(const [k,t] of [['street','Calles'],['satellite','Satélite'],['topo','Relieve']]){btns[k]=button(t,'Vista '+t,()=>setLayer(k));buttons.append(btns[k])}
  if(options.track){trackBtn=button('Track','Mostrar u ocultar recorrido GPS',toggleTrack);trackBtn.setAttribute('aria-pressed','false');buttons.append(trackBtn)}
  if(options.center)buttons.append(button(options.centerLabel||'Centrar','Centrar mapa',()=>options.center(map)));if(options.navigate)buttons.append(button('Cómo llegar','Calcular ruta al próximo destino',()=>options.navigate(map)));
  expandBtn=button('Ampliar','Ampliar o reducir solamente el mapa',expand);expandBtn.setAttribute('aria-pressed','false');buttons.append(expandBtn);
  notice=document.createElement('div');notice.className='nexo-map-notice';notice.setAttribute('role','status');notice.hidden=true;bar.append(buttons,notice);return bar};
 control.addTo(map);setLayer(options.layer||'street');
 const keydown=ev=>{if(ev.key==='Escape'&&expanded){ev.stopPropagation();expand()}};
 container.addEventListener('keydown',keydown,true);
 if(global.ResizeObserver){observer=new ResizeObserver(resize);observer.observe(container)}
 map.once('unload',()=>{dead=true;trackToken++;observer?.disconnect();container.removeEventListener('keydown',keydown,true);container.classList.remove('nexo-map-expanded');controls.delete(map)});
 const api={setLayer,redrawTrack,say,fitTrack:()=>{if(lastTrack.length)map.fitBounds(lastTrack.map(p=>[p.lat,p.lng]),{padding:[35,35],maxZoom:16})}};
 controls.set(map,api);resize();return api;
}
function geolocate(map,status=()=>{}){if(!navigator.geolocation){status('GPS no disponible');return}navigator.geolocation.getCurrentPosition(p=>{if(!map.getContainer().isConnected)return;map.setView([p.coords.latitude,p.coords.longitude],17);status('Ubicación centrada')},()=>status('Autoriza el GPS en tu navegador.'),{enableHighAccuracy:true,timeout:15000,maximumAge:5000})}
global.NexoMaps=Object.freeze({valid,norm,pair,search,autocomplete,distanceKm,controls:controlsFor,geolocate});
})(globalThis);
