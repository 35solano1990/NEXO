/* NEXO — Google Maps opcional. El contenido de Google no se guarda ni se transfiere a otros mapas. */
(function(window,document){
'use strict';
const KEY='nexo_google_browser_key',DEFAULT={lat:13.70,lng:-89.20},SV={north:14.47,south:13.06,east:-87.68,west:-90.15},DEMO='https://developers.google.com/maps/demo-key?hl=es-419';
let loader=null,loadedKey='',sequence=0,authRejected=false;
const active=new Set(),panels=new Set();
const observer=new MutationObserver(()=>{for(const p of panels)if(!p.wrap.isConnected||!p.anchor.isConnected)p.destroy()});
function watchPanel(p){panels.add(p);if(panels.size===1)observer.observe(document.body,{childList:true,subtree:true})}
function unwatchPanel(p){panels.delete(p);if(!panels.size)observer.disconnect()}
function safeKey(k){return /^[A-Za-z0-9_-]{24,150}$/.test(k)}
function getSavedKey(){try{return localStorage.getItem(KEY)||''}catch{return ''}}
function getKey(){const saved=getSavedKey();if(saved)return saved;try{return sessionStorage.getItem(KEY)||''}catch{return ''}}
function rememberChoice(){try{return sessionStorage.getItem(KEY+'_remember')!=='0'}catch{return true}}
function setKey(k,remember=true){
 if(!k){try{localStorage.removeItem(KEY)}catch{}try{sessionStorage.removeItem(KEY);sessionStorage.removeItem(KEY+'_remember')}catch{}return false}
 if(remember){try{localStorage.setItem(KEY,k);try{sessionStorage.removeItem(KEY);sessionStorage.removeItem(KEY+'_remember')}catch{}return true}catch{}}
 else{try{localStorage.removeItem(KEY)}catch{}}
 try{sessionStorage.setItem(KEY,k);sessionStorage.setItem(KEY+'_remember',remember?'1':'0')}catch{}return false
}
function valid(p){return !!p&&p.lat!==null&&p.lat!==''&&p.lng!==null&&p.lng!==''&&Number.isFinite(Number(p.lat))&&Number.isFinite(Number(p.lng))&&Math.abs(Number(p.lat))<=90&&Math.abs(Number(p.lng))<=180}
function coords(p){return {lat:Number(p.lat),lng:Number(p.lng)}}
function load(key){
 if(!safeKey(key))return Promise.reject(Error('Introduce una clave de Google Maps válida.'));
 if(loader){if(authRejected)return Promise.reject(Error('Google rechazó la clave. Corrígela y recarga NEXO.'));if(key!==loadedKey)return Promise.reject(Error('Para utilizar otra clave, cierra esta vista y recarga NEXO.'));return loader}
 loadedKey=key;authRejected=false;
 loader=new Promise((resolve,reject)=>{
  const callback='__nexoGoogleReady'+(++sequence),script=document.createElement('script');
  let ready=false;
  const fail=()=>{clearTimeout(timer);delete window[callback];script.remove();loader=null;loadedKey='';reject(Error('No se pudo cargar Google Maps. Revisa la conexión y la clave.'))};
  const timer=setTimeout(()=>{if(!ready)fail()},20000);
  window[callback]=async()=>{ready=true;clearTimeout(timer);delete window[callback];try{const lib=await window.google.maps.importLibrary('maps');await window.google.maps.importLibrary('marker');resolve(lib)}catch(err){loader=null;loadedKey='';reject(err)}};
  const previous=window.gm_authFailure;
  window.gm_authFailure=()=>{authRejected=true;if(getKey()===key)setKey('');active.forEach(fn=>fn('Google no autorizó la clave. Comprueba sus restricciones, las API habilitadas y la cuota.'));if(typeof previous==='function')previous()};
  script.async=true;script.onerror=fail;
  const params=new URLSearchParams({key,v:'weekly',loading:'async',callback,language:'es',region:'SV'});
  script.src='https://maps.googleapis.com/maps/api/js?'+params;document.head.append(script);
 });
 return loader;
}
const css='.nexo-gm-wrap{margin:8px 0 12px;min-width:0}.nexo-gm-box{padding:12px;border:1px solid #49617b;border-radius:12px;background:#13283a;margin-top:8px}.nexo-gm-wrap [hidden]{display:none!important}.nexo-gm-box input{width:100%;box-sizing:border-box}.nexo-gm-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0}.nexo-gm-row button{font:inherit}.nexo-gm-canvas{width:100%;height:clamp(310px,56vh,530px);background:#1c3348;border-radius:10px;overflow:hidden;isolation:isolate;color:#202124}.nexo-gm-results{display:grid;gap:8px;margin:8px 0}.nexo-gm-results button{text-align:left;min-height:44px}.nexo-gm-results small{display:block}.nexo-gm-suppressed{display:none!important}.nexo-gm-status{white-space:pre-line;display:block;margin:8px 0;color:#b0c4d8}.nexo-gm-box label{margin:6px 0}.nexo-gm-box a{color:#9bd6ff}.nexo-gm-box .gm-style button{color:initial;background:initial;border:initial;padding:initial;min-height:initial}.nexo-gm-canvas .gm-style-iw{color:#202124}';
function style(){if(document.getElementById('nexo-google-style'))return;const el=document.createElement('style');el.id='nexo-google-style';el.textContent=css;document.head.append(el)}
function attach(anchor, options={}){
 if(!anchor?.parentNode||anchor._nexoGoogle)return null;style();const wrap=document.createElement('div');wrap.className='nexo-gm-wrap';
 wrap.innerHTML='<button type="button" data-gm="toggle" aria-expanded="false">Google Maps</button><div class="nexo-gm-box" hidden><div data-gm="setup"><label>Clave de Google Maps<input data-gm="key" type="password" placeholder="Pega aquí tu Maps Demo Key o clave web" autocomplete="off" spellcheck="false"></label><label style="display:flex;align-items:center;gap:8px"><input data-gm="remember" type="checkbox" checked style="width:auto;min-height:0;margin:0">Recordar clave en este dispositivo</label><div class="nexo-gm-row"><button type="button" class="primary" data-gm="activate">Activar y guardar Google Maps</button><button type="button" data-gm="forget">Olvidar clave</button></div><small><a href="'+DEMO+'" target="_blank" rel="noopener">Obtener clave de demostración gratuita</a> · Al recordar la clave, este navegador de NEXO la conserva tras cerrar o recargar la página. Puedes olvidarla desde Clave. No uses una clave web sin restricciones. Para producción se requiere una clave con facturación y restricciones. Con la clave de demostración utiliza únicamente datos ficticios de prueba. Al activar el mapa, las consultas y las coordenadas que utilices para calcular rutas se envían a Google.</small></div><p data-gm="status" class="nexo-gm-status" role="status" aria-live="polite">El mapa habitual sigue disponible.</p><div data-gm="controls" hidden><div class="nexo-gm-row"><input data-gm="query" type="search" maxlength="180" placeholder="Buscar negocio, lugar o dirección" autocomplete="off"><button type="button" class="primary" data-gm="search">Buscar en Google</button><button type="button" data-gm="gps">Mi ubicación</button><button type="button" data-gm="route">Cómo llegar</button><button type="button" data-gm="fit">Ver puntos</button><button type="button" data-gm="settings">Clave</button></div><div data-gm="map" class="nexo-gm-canvas" aria-label="Mapa de Google"></div><div data-gm="results" class="nexo-gm-results"></div><small>Google Maps · Las búsquedas y rutas de Google se consultan aquí; no se copian a la base de datos ni al mapa alternativo. Ubicaciones propias de NEXO se muestran solo al activar este mapa. <a href="https://policies.google.com/privacy?hl=es" target="_blank" rel="noopener">Privacidad de Google</a> · <a href="https://www.google.com/intl/es/help/terms_maps/" target="_blank" rel="noopener">Condiciones</a></small></div></div>';
 anchor.before(wrap);anchor._nexoGoogle=wrap;
 const googleButton=options.searchMode?'Buscar con Google Maps':'Google Maps';wrap.querySelector('[data-gm="toggle"]').textContent=googleButton;
 const f=k=>wrap.querySelector('[data-gm="'+k+'"]'),box=wrap.querySelector('.nexo-gm-box'),status=f('status'),controls=f('controls'),canvas=f('map'),result=f('results');
 let map=null,ownMarker=null,position=null,destination=null,searchMarkers=[],routeLines=[],ownPins=new Map(),timer=null,initialFit=false,searchNumber=0,routeNumber=0,open=false,activation=0,info=null;
 const say=t=>status.textContent=t;
 function restored(){anchor.classList.remove('nexo-gm-suppressed');try{options.onClose?.()}catch{}window.dispatchEvent(new Event('resize'))}
 function failed(t){if(open){say(t+' Puedes volver al mapa habitual.');controls.hidden=true;f('setup').hidden=false;restored()}}
 active.add(failed);
 function removeSearch(){for(const p of searchMarkers)p.setMap(null);searchMarkers=[];result.replaceChildren();destination=null;clearRoad()}
 function clearRoad(){for(const p of routeLines)p.setMap(null);routeLines=[]}
 function close(){open=false;activation++;searchNumber++;routeNumber++;box.hidden=true;controls.hidden=true;f('setup').hidden=false;f('toggle').setAttribute('aria-expanded','false');f('toggle').textContent=googleButton;clearInterval(timer);timer=null;restored();if(map){removeSearch();info?.close();if(ownMarker){ownMarker.setMap(null);ownMarker=null}position=null;for(const p of ownPins.values())p.marker.setMap(null);ownPins.clear();initialFit=false}}
 function destroy(){close();active.delete(failed);unwatchPanel(panel);if(anchor._nexoGoogle===wrap)delete anchor._nexoGoogle;wrap.remove()}
 const panel={wrap,anchor,destroy};watchPanel(panel);
 function pin(p,title,label,color='#1686cf'){return new window.google.maps.Marker({map,position:coords(p),title,label:label?{text:String(label).slice(0,4),color:'#fff',fontWeight:'bold'}:undefined,icon:{path:window.google.maps.SymbolPath.CIRCLE,scale:13,fillColor:color,fillOpacity:1,strokeColor:'#fff',strokeWeight:2},zIndex:100})}
 function showPoint(p,title,canRoute=true){if(canRoute){destination={point:coords(p),title};clearRoad();routeNumber++;say('Destino: '+title+'. Pulsa Cómo llegar para calcular la ruta.')}map.panTo(coords(p));map.setZoom(17)}
 function infoText(marker,title,detail=''){if(!info)info=new window.google.maps.InfoWindow();const d=document.createElement('div');d.style.color='#172d42';const b=document.createElement('strong');b.textContent=title;d.append(b);if(detail){d.append(document.createElement('br'),document.createTextNode(detail))}info.setContent(d);info.open({map,anchor:marker})}
 function pins(){return (options.getPins?.()||[]).filter(valid)}
 function syncPins(){
  if(!map||!open||controls.hidden)return;
  if(!wrap.isConnected){destroy();return}
  const entries=pins(),used=new Set();entries.forEach((p,i)=>{
   const id=String(p.id??i);if(used.has(id))return;used.add(id);let row=ownPins.get(id);const c=coords(p),title=String(p.title||'Punto de NEXO'),label=String(p.label||''),color=p.color||'#1686cf';
   if(!row||row.color!==color||row.label!==label){row?.marker.setMap(null);const marker=pin(c,title,label,color);row={marker,color,label,p,state:JSON.stringify(c)};ownPins.set(id,row);marker.addListener('click',()=>{const q=row.p;infoText(marker,String(q.title||'Punto de NEXO'));if(q.navigable!==false&&options.navigate!==false){destination={point:coords(q),title:String(q.title||'Punto de NEXO')};routeNumber++;clearRoad();say('Destino: '+destination.title+'. Pulsa Cómo llegar.')}})}
   else if(row.state!==JSON.stringify(c)){row.marker.setPosition(c);row.state=JSON.stringify(c)}
   row.p=p;
  });for(const [id,row] of ownPins)if(!used.has(id)){row.marker.setMap(null);ownPins.delete(id)}
  if(entries.length&&!initialFit){initialFit=true;fit(entries)}
 }
 function fit(items=pins()){const points=items.filter(valid);if(!points.length){map.setCenter(DEFAULT);map.setZoom(10);return}if(points.length===1){map.setCenter(coords(points[0]));map.setZoom(16);return}const bounds=new window.google.maps.LatLngBounds();for(const p of points)bounds.extend(coords(p));map.fitBounds(bounds,30)}
 function usePosition(pos,center=true){position=coords(pos);if(!ownMarker)ownMarker=pin(position,'Mi ubicación','●','#087dc3');else ownMarker.setPosition(position);if(center){map.panTo(position);map.setZoom(17)}}
 function gps(){return new Promise((resolve,reject)=>{if(!navigator.geolocation){reject(Error('GPS no disponible.'));return}navigator.geolocation.getCurrentPosition(p=>resolve({lat:p.coords.latitude,lng:p.coords.longitude,accuracy:p.coords.accuracy}),()=>reject(Error('No se pudo obtener tu ubicación. Comprueba los permisos GPS del navegador.')),{enableHighAccuracy:true,maximumAge:10000,timeout:15000})})}
 async function activate(){
  if(!open)return;const key=f('key').value.trim()||getKey();if(!safeKey(key)){say('Necesitas una clave de Google Maps. Puedes solicitar una de prueba sin tarjeta.');return}const request=++activation;f('activate').disabled=true;say('Conectando con Google Maps…');
  try{const lib=await load(key);if(!open||request!==activation)return;if(authRejected)throw Error('Google no autorizó la clave.');const remembered=setKey(key,f('remember').checked);controls.hidden=false;if(!map){map=new lib.Map(canvas,{center:DEFAULT,zoom:10,mapTypeControl:true,streetViewControl:true,fullscreenControl:true,gestureHandling:'cooperative',mapTypeId:'roadmap',keyboardShortcuts:true})}window.google.maps.event?.trigger(map,'resize');controls.hidden=false;anchor.classList.add('nexo-gm-suppressed');f('setup').hidden=true;f('query').value=String(options.getQuery?.()||'');syncPins();clearInterval(timer);timer=setInterval(syncPins,5000);say(remembered?'Google Maps activo. Clave recordada en este dispositivo.':'Google Maps activo. Clave disponible en esta sesión.');if(options.searchMode&&f('query').value.trim())await search()}
  catch(err){failed(err?.message||'Google Maps no disponible.')}finally{f('activate').disabled=false}
 }
 function toggle(){if(open){close();return}open=true;box.hidden=false;f('toggle').setAttribute('aria-expanded','true');f('toggle').textContent='Volver al mapa habitual';const key=getKey();f('key').value=key;f('remember').checked=!!getSavedKey()||rememberChoice();f('setup').hidden=false;if(!key){say('Activa Google Maps con tu clave de demostración o clave web.');return}activate()}
 async function search(){
  if(!map||!open)return;const q=f('query').value.trim();if(!q){say('Escribe un negocio, colonia o dirección.');return}
  const n=++searchNumber;removeSearch();say('Buscando en Google Maps…');f('search').disabled=true;
  try{
   const {Place}=await window.google.maps.importLibrary('places'),context=String(options.getContext?.()||''),world=options.isWorld?.()===true;
   const opt={region:world?'world':'sv',context,territory:options.getTerritory?.()};
   const query=window.NexoSearch?.queryPlan(q,opt)?.[0]||[q,context,world?'':'El Salvador'].filter(Boolean).join(', ');
   const req={textQuery:query,fields:['id','displayName','formattedAddress','location','addressComponents'],maxResultCount:12,language:'es'};if(!world)req.region='sv';
   if(!world)req.locationRestriction=SV;
   const {places}=await Place.searchByText(req);if(!open||n!==searchNumber)return;
   const parsed=(places||[]).filter(p=>p.location).map(p=>{const component=type=>p.addressComponents?.find(x=>x.types?.includes(type)),value=type=>component(type)?.longText||'';return {id:p.id,name:String(p.displayName||'Lugar'),address:String(p.formattedAddress||''),lat:p.location.lat(),lng:p.location.lng(),department:value('administrative_area_level_1'),municipality:value('locality')||value('administrative_area_level_2'),district:value('administrative_area_level_3')||value('sublocality_level_1'),country:value('country'),countrycode:component('country')?.shortText||'',source:'Google Maps',approx:false}}).filter(valid);
   const list=window.NexoSearch?NexoSearch.rankRows(parsed,q,{...opt,partial:true}):parsed;
   if(!list.length){say('No hay coincidencias de Google que confirmen ese nombre y zona. Revisa el nombre y el distrito; no se sustituirá por una sucursal de otra zona.');return}
   const hits=[];for(const [i,p] of list.entries()){
    const c=coords(p),title=p.name,address=p.address;if(!valid(c))continue;hits.push(c);
    const marker=pin(c,title,String(i+1),'#c64041');searchMarkers.push(marker);
    const select=()=>{showPoint(c,title,options.navigate!==false);infoText(marker,title,address)};
    marker.addListener('click',select);const b=document.createElement('button');b.type='button';const name=document.createElement('strong'),detail=document.createElement('small');name.textContent=(i+1)+'. '+title;detail.textContent=[address,p.matchLabel].filter(Boolean).join(' · ');b.append(name,detail);b.onclick=select;result.append(b);
   }fit(hits);say(hits.length+' resultados de Google compatibles con la búsqueda. Verifica la dirección y el acceso.');
  }catch(err){if(open&&n===searchNumber)say('Google no pudo buscar el lugar. Revisa la API Places (New), la clave o la cuota.')}finally{f('search').disabled=false}
 }
 async function directions(){if(!map||!open)return;const target=destination||(()=>{const p=options.getTarget?.();return valid(p)?{point:coords(p),title:p.title||'Próxima parada'}:null})();if(!target){say('Primero elige un destino en el mapa o busca un lugar.');return}
  const n=++routeNumber;clearRoad();f('route').disabled=true;say('Calculando desde tu ubicación…');
  try{const p=await gps();if(!open||n!==routeNumber)return;usePosition(p,false);const {Route}=await window.google.maps.importLibrary('routes');const {routes}=await Route.computeRoutes({origin:coords(p),destination:target.point,travelMode:'DRIVING',fields:['path','distanceMeters','durationMillis','warnings']});if(!open||n!==routeNumber)return;
   const r=routes?.[0];if(!r?.path?.length){say('No hay una ruta por calles disponible.');return}routeLines=[new window.google.maps.Polyline({map,path:r.path,strokeColor:'#1769dc',strokeWeight:6,strokeOpacity:.9})];const bounds=new window.google.maps.LatLngBounds();for(const point of r.path)bounds.extend(point);map.fitBounds(bounds,36);
   say('Ruta a '+target.title+' · '+(r.distanceMeters/1000).toFixed(1)+' km · '+Math.round(r.durationMillis/60000)+' min aprox.'+(r.warnings?.length?'\n'+r.warnings.join('\n'):'')+'\nConsulta la ruta antes de conducir.');
  }catch(err){if(open&&n===routeNumber)say('No se pudo calcular la ruta: '+(err?.message||'revisa Routes API y la conexión.'))}finally{f('route').disabled=false}
 }
 f('toggle').onclick=toggle;f('activate').onclick=activate;f('settings').onclick=()=>{f('setup').hidden=!f('setup').hidden};f('forget').onclick=()=>{setKey('');f('key').value='';close();say('Clave olvidada en este dispositivo. Si ya cargaste Google, recarga NEXO para usar otra clave.')};
 f('search').onclick=search;f('query').onkeydown=ev=>{if(ev.key==='Enter'){ev.preventDefault();search()}};
 f('gps').onclick=async()=>{try{say('Obteniendo ubicación…');const p=await gps();if(open&&map){usePosition(p);say('Tu ubicación actual · precisión aproximada '+Math.round(p.accuracy)+' m.')}}catch(err){say(err.message)}};
 f('route').onclick=directions;f('route').hidden=options.navigate===false;
 f('fit').onclick=()=>{if(map)fit([...pins(),...(position?[position]:[])])};
 return {close,destroy};
}
window.NexoGoogle={attach,hasRememberedKey:()=>!!getSavedKey()};
})(window,document);
