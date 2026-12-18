const test=require('node:test');
const assert=require('node:assert/strict');
require('./nexo-maps-v2.js');
const n=global.NexoMaps;
test('coordinates and pasted map URLs; reject invalid coordinates',()=>{
 assert.equal(n.pair('13.7000,-89.2000').lat,13.7);
 assert.equal(n.pair('https://www.google.com/maps/@13.7,-89.2,17z').lng,-89.2);
 assert.equal(n.pair('https://www.openstreetmap.org/#map=15/13.7/-89.2').lat,13.7);
 assert.equal(n.pair('95,-89'),null);
 assert.equal(n.pair('not coordinates'),null);
 assert.equal(n.norm('San Salvádor / Col. Centro'),'san salvador col centro');assert.equal(n.distanceKm([13.7,-89.2],[13.7,-89.2]),0);assert.ok(n.distanceKm([0,0],[1,0])>111&&n.distanceKm([0,0],[1,0])<112);
});
test('Geoapify primary, Photon fallback, country preference and result validation',async()=>{
 const calls=[];global.NEXO_GEO_CONFIG={geoapifyKey:'fixture'};
 global.fetch=async(url)=>{calls.push(new URL(url));if(url.includes('geoapify'))return {ok:false,status:429};return {ok:true,json:async()=>({features:[
  {geometry:{type:'Point',coordinates:[-89.21,13.71]},properties:{name:'Avenida prueba',countrycode:'SV',city:'San Salvador',type:'street'}},
  {geometry:{type:'Point',coordinates:[-89.21,13.71]},properties:{countrycode:'GT',name:'Fuera'}},
  {geometry:{type:'Point',coordinates:[1000,13.71]},properties:{name:'Incorrecto'}}
 ]})}};
 const res=await n.search('Av. prueba',{context:'San Salvador'});
 assert.equal(res.rows.length,1);assert.equal(res.rows[0].approx,true);
 assert.equal(res.provider,'photon');assert.equal(calls[0].searchParams.get('filter'),'countrycode:sv');
 assert.match(calls[0].searchParams.get('text'),/avenida prueba, San Salvador, El Salvador/i);
 assert.ok(calls[1].searchParams.get('bbox'));
 assert.deepEqual(res.errors,['geoapify']);
});
test('without configured key uses Photon, direct coordinates do not use network',async()=>{
 global.NEXO_GEO_CONFIG={geoapifyKey:''};let urls=[];
 global.fetch=async url=>{urls.push(url);return {ok:true,json:async()=>({features:[]})}};
 const direct=await n.search('13.71,-89.21');assert.equal(direct.rows.length,1);assert.equal(urls.length,0);
 const found=await n.search('prueba sin resultados',{region:'world'});assert.deepEqual(found.rows,[]);assert.ok(urls.every(u=>u.includes('photon.komoot.io')&&!u.includes('bbox=')));
});
test('aborted searches never call a provider',async()=>{
 const ctrl=new AbortController();ctrl.abort();let count=0;global.fetch=async()=>{count++;throw Error('unexpected')};
 await assert.rejects(n.search('cancelada',{signal:ctrl.signal}),{name:'AbortError'});assert.equal(count,0);
});
test('map controls change only base layer, Track independent and gap separated',async()=>{
 const elements=[];const layers=new Set(),events={};
 function element(){return {children:[],attrs:{},classList:{names:new Set(),add(x){this.names.add(x)},remove(x){this.names.delete(x)},toggle(x,on){if(on)this.add(x);else this.remove(x)}},append(...xs){this.children.push(...xs)},setAttribute(k,v){this.attrs[k]=v},addEventListener(){},removeEventListener(){}}}
 global.document={createElement:()=>{const e=element();elements.push(e);return e}};
 global.requestAnimationFrame=f=>f();
 const container=element();const map={getContainer:()=>container,hasLayer:x=>layers.has(x),removeLayer:x=>layers.delete(x),invalidateSize(){},once:(k,v)=>events[k]=v,fitBounds(){}};
 const drawn=[];
 const layer=()=>({on(){return this},addTo(m){if(m===map)layers.add(this);else drawn.push(this);return this},clearLayers(){drawn.length=0}});
 global.L={control:()=>({addTo(){this.onAdd()}}),DomUtil:{create:element},DomEvent:{disableClickPropagation(){},disableScrollPropagation(){}},tileLayer:(url)=>Object.assign(layer(),{url}),layerGroup:layer,polyline:points=>Object.assign(layer(),{points}),circleMarker:points=>Object.assign(layer(),{points})};
 const c=n.controls(map,{track:async()=>[
 {lat:13.7,lng:-89.2,session_id:'a',recorded_at:'2026-12-17T10:00:00Z'},
 {lat:13.71,lng:-89.21,session_id:'a',recorded_at:'2026-12-17T10:00:20Z'},
 {lat:13.72,lng:-89.22,session_id:'b',recorded_at:'2026-12-17T10:20:00Z'}
 ]});
 assert.equal(layers.size,1);const sat=elements.find(e=>e.textContent==='Satélite');sat.onclick();assert.equal(sat.attrs['aria-pressed'],'true');assert.equal(layers.size,1);
 const track=elements.find(e=>e.textContent==='Track');track.onclick();await new Promise(r=>setImmediate(r));assert.equal(drawn.length,2);assert.equal(drawn[0].points.length,2);assert.equal(layers.size,2);
 elements.find(e=>e.textContent==='Calles').onclick();assert.equal(layers.size,2);assert.equal(track.attrs['aria-pressed'],'true');
 const expand=elements.find(e=>e.textContent==='Ampliar');expand.onclick();assert.ok(container.classList.names.has('nexo-map-expanded'));expand.onclick();assert.ok(!container.classList.names.has('nexo-map-expanded'));
 track.onclick();assert.equal(layers.size,1);events.unload();assert.ok(c);
});
