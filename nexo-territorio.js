/* Catálogo territorial de El Salvador — Decreto Legislativo 762 (2023) y reformas. */
(function (window) {
'use strict';
const data={
  "Ahuachapán": {
    "Ahuachapán Norte": [
      "Atiquizaya",
      "El Refugio",
      "San Lorenzo",
      "Turín"
    ],
    "Ahuachapán Centro": [
      "Ahuachapán",
      "Apaneca",
      "Concepción de Ataco",
      "Tacuba"
    ],
    "Ahuachapán Sur": [
      "Guaymango",
      "Jujutla",
      "San Francisco Menéndez",
      "San Pedro Puxtla"
    ]
  },
  "Santa Ana": {
    "Santa Ana Norte": [
      "Masahuat",
      "Metapán",
      "Santa Rosa Guachipilín",
      "Texistepeque"
    ],
    "Santa Ana Centro": [
      "Santa Ana"
    ],
    "Santa Ana Este": [
      "Coatepeque",
      "El Congo"
    ],
    "Santa Ana Oeste": [
      "Candelaria de la Frontera",
      "Chalchuapa",
      "El Porvenir",
      "San Antonio Pajonal",
      "San Sebastián Salitrillo",
      "Santiago de la Frontera"
    ]
  },
  "Sonsonate": {
    "Sonsonate Norte": [
      "Juayúa",
      "Nahuizalco",
      "Salcoatitán",
      "Santa Catarina Masahuat"
    ],
    "Sonsonate Centro": [
      "Sonsonate",
      "Sonzacate",
      "Nahulingo",
      "San Antonio del Monte",
      "Santo Domingo de Guzmán"
    ],
    "Sonsonate Este": [
      "Izalco",
      "Armenia",
      "Caluco",
      "San Julián",
      "Cuisnahuat",
      "Santa Isabel Ishuatán"
    ],
    "Sonsonate Oeste": [
      "Acajutla"
    ]
  },
  "Chalatenango": {
    "Chalatenango Norte": [
      "La Palma",
      "Citalá",
      "San Ignacio"
    ],
    "Chalatenango Centro": [
      "Nueva Concepción",
      "Tejutla",
      "La Reina",
      "Agua Caliente",
      "Dulce Nombre de María",
      "El Paraíso",
      "San Fernando",
      "San Francisco Morazán",
      "San Rafael",
      "Santa Rita"
    ],
    "Chalatenango Sur": [
      "Chalatenango",
      "Arcatao",
      "Azacualpa",
      "Comalapa",
      "Concepción Quezaltepeque",
      "El Carrizal",
      "La Laguna",
      "Las Vueltas",
      "Nombre de Jesús",
      "Nueva Trinidad",
      "Ojos de Agua",
      "Potonico",
      "San Antonio de la Cruz",
      "San Antonio Los Ranchos",
      "San Francisco Lempa",
      "San Isidro Labrador",
      "San José Cancasque",
      "San Miguel de Mercedes",
      "San José Las Flores",
      "San Luis del Carmen"
    ]
  },
  "La Libertad": {
    "La Libertad Norte": [
      "Quezaltepeque",
      "San Matías",
      "San Pablo Tacachico"
    ],
    "La Libertad Centro": [
      "San Juan Opico",
      "Ciudad Arce"
    ],
    "La Libertad Oeste": [
      "Colón",
      "Jayaque",
      "Sacacoyo",
      "Tepecoyo",
      "Talnique"
    ],
    "La Libertad Este": [
      "Antiguo Cuscatlán",
      "Huizúcar",
      "Nuevo Cuscatlán",
      "San José Villanueva",
      "Zaragoza"
    ],
    "La Libertad Costa": [
      "Chiltiupán",
      "Jicalapa",
      "La Libertad",
      "Tamanique",
      "Teotepeque"
    ],
    "La Libertad Sur": [
      "Comasagua",
      "Santa Tecla"
    ]
  },
  "San Salvador": {
    "San Salvador Norte": [
      "Aguilares",
      "El Paisnal",
      "Guazapa"
    ],
    "San Salvador Oeste": [
      "Apopa",
      "Nejapa"
    ],
    "San Salvador Este": [
      "Ilopango",
      "San Martín",
      "Soyapango",
      "Tonacatepeque"
    ],
    "San Salvador Centro": [
      "Ayutuxtepeque",
      "Mejicanos",
      "San Salvador",
      "Cuscatancingo",
      "Ciudad Delgado"
    ],
    "San Salvador Sur": [
      "Panchimalco",
      "Rosario de Mora",
      "San Marcos",
      "Santo Tomás",
      "Santiago Texacuangos"
    ]
  },
  "Cuscatlán": {
    "Cuscatlán Norte": [
      "Suchitoto",
      "San José Guayabal",
      "Oratorio de Concepción",
      "San Bartolomé Perulapía",
      "San Pedro Perulapán"
    ],
    "Cuscatlán Sur": [
      "Cojutepeque",
      "San Rafael Cedros",
      "Candelaria",
      "Monte San Juan",
      "El Carmen",
      "San Cristóbal",
      "Santa Cruz Michapa",
      "San Ramón",
      "El Rosario",
      "Santa Cruz Analquito",
      "Tenancingo"
    ]
  },
  "La Paz": {
    "La Paz Oeste": [
      "Cuyultitán",
      "Olocuilta",
      "San Juan Talpa",
      "San Luis Talpa",
      "San Pedro Masahuat",
      "Tapalhuaca",
      "San Francisco Chinameca"
    ],
    "La Paz Centro": [
      "El Rosario",
      "Jerusalén",
      "Mercedes La Ceiba",
      "Paraíso de Osorio",
      "San Antonio Masahuat",
      "San Emigdio",
      "San Juan Tepezontes",
      "San Luis La Herradura",
      "San Miguel Tepezontes",
      "San Pedro Nonualco",
      "Santa María Ostuma",
      "Santiago Nonualco"
    ],
    "La Paz Este": [
      "San Juan Nonualco",
      "San Rafael Obrajuelo",
      "Zacatecoluca"
    ]
  },
  "Cabañas": {
    "Cabañas Este": [
      "Sensuntepeque",
      "Victoria",
      "Dolores",
      "Guacotecti",
      "San Isidro"
    ],
    "Cabañas Oeste": [
      "Ilobasco",
      "Tejutepeque",
      "Jutiapa",
      "Cinquera"
    ]
  },
  "San Vicente": {
    "San Vicente Norte": [
      "Apastepeque",
      "Santa Clara",
      "San Ildefonso",
      "San Esteban Catarina",
      "San Sebastián",
      "San Lorenzo",
      "Santo Domingo"
    ],
    "San Vicente Sur": [
      "San Vicente",
      "Guadalupe",
      "Verapaz",
      "Tepetitán",
      "Tecoluca",
      "San Cayetano Istepeque"
    ]
  },
  "Usulután": {
    "Usulután Norte": [
      "Santiago de María",
      "Alegría",
      "Berlín",
      "Mercedes Umaña",
      "Jucuapa",
      "El Triunfo",
      "Estanzuelas",
      "San Buenaventura",
      "Nueva Granada"
    ],
    "Usulután Este": [
      "Usulután",
      "Jucuarán",
      "San Dionisio",
      "Concepción Batres",
      "Santa María",
      "Ozatlán",
      "Tecapán",
      "Santa Elena",
      "California",
      "Ereguayquín"
    ],
    "Usulután Oeste": [
      "Jiquilisco",
      "Puerto El Triunfo",
      "San Agustín",
      "San Francisco Javier"
    ]
  },
  "San Miguel": {
    "San Miguel Norte": [
      "Ciudad Barrios",
      "Sesori",
      "Nuevo Edén de San Juan",
      "San Gerardo",
      "San Luis de la Reina",
      "Carolina",
      "San Antonio del Mosco",
      "Chapeltique"
    ],
    "San Miguel Centro": [
      "San Miguel",
      "Comacarán",
      "Uluazapa",
      "Moncagua",
      "Quelepa",
      "Chirilagua"
    ],
    "San Miguel Oeste": [
      "Chinameca",
      "Nueva Guadalupe",
      "Lolotique",
      "San Jorge",
      "San Rafael Oriente",
      "El Tránsito"
    ]
  },
  "Morazán": {
    "Morazán Norte": [
      "Arambala",
      "Cacaopera",
      "Corinto",
      "El Rosario",
      "Joateca",
      "Jocoaitique",
      "Meanguera",
      "Perquín",
      "San Fernando",
      "San Isidro",
      "Torola"
    ],
    "Morazán Sur": [
      "Chilanga",
      "Delicias de Concepción",
      "El Divisadero",
      "Gualococti",
      "Guatajiagua",
      "Jocoro",
      "Lolotiquillo",
      "Osicala",
      "San Carlos",
      "San Francisco Gotera",
      "San Simón",
      "Sensembra",
      "Sociedad",
      "Yamabal",
      "Yoloaiquín"
    ]
  },
  "La Unión": {
    "La Unión Norte": [
      "Anamorós",
      "Bolívar",
      "Concepción de Oriente",
      "El Sauce",
      "Lislique",
      "Nueva Esparta",
      "Pasaquina",
      "Polorós",
      "San José La Fuente",
      "Santa Rosa de Lima"
    ],
    "La Unión Sur": [
      "Conchagua",
      "El Carmen",
      "Intipucá",
      "La Unión",
      "Meanguera del Golfo",
      "San Alejo",
      "Yayantique",
      "Yucuaiquín"
    ]
  }
};
const OUT='Fuera de El Salvador';
const departments=Object.keys(data);
const records=departments.flatMap(department=>Object.entries(data[department]).flatMap(([municipality,districts])=>districts.map(district=>({department,municipality,district}))));
function norm(v){let n=String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/^\s*(departamento|municipio|distrito) de\s+/,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();return ({'delgado':'ciudad delgado','san salvador y capital de la republica':'san salvador','chiltuipan':'chiltiupan'})[n]||n}
const equal=(a,b)=>!!norm(a)&&norm(a)===norm(b);
const municipalities=dep=>Object.keys(data[dep]||{});
const districts=(dep,mun)=>data[dep]?.[mun]||[];
function resolve(input={}){
 const dep=String(input.department||input.dept||''),mun=String(input.municipality||input.mun||''),dist=String(input.district||'');
 if(equal(dep,OUT)||(input.countrycode&&String(input.countrycode).toUpperCase()!=='SV'))return {department:OUT,municipality:mun,district:dist};
 const department=departments.find(x=>equal(x,dep))||'';
 let candidates=records.filter(r=>!department||r.department===department);
 const official=candidates.find(r=>equal(r.municipality,mun))?.municipality||'';
 if(official)candidates=candidates.filter(r=>r.municipality===official);
 const forName=name=>candidates.filter(r=>equal(r.district,name));
 let hits=forName(dist);if(!hits.length&&!official)hits=forName(mun);
 if(hits.length===1)return {...hits[0]};
 if(official){const first=candidates[0];return {department:first.department,municipality:official,district:candidates.length===1?first.district:''}}
 return {department,municipality:'',district:''};
}
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const opts=(items,value,placeholder)=>'<option value="">'+esc(placeholder)+'</option>'+items.map(x=>'<option value="'+esc(x)+'"'+(x===value?' selected':'')+'>'+esc(x)+'</option>').join('');
function html(initial={}){
 const r=resolve(initial);
 return '<div data-nexo-territory data-dept="'+esc(initial.department||initial.dept||'')+'" data-mun="'+esc(initial.municipality||initial.mun||'')+'" data-district="'+esc(initial.district||'')+'"><label>Departamento<select name="dept" required>'+opts([...departments,OUT],r.department,'Seleccionar departamento')+'</select></label><label>Municipio<select name="mun" required>'+opts(municipalities(r.department),r.municipality,'Seleccionar municipio')+'</select></label><label>Distrito<select name="district" required>'+opts(districts(r.department,r.municipality),r.district,'Seleccionar distrito')+'</select></label><small data-territory-status role="status" style="display:block;color:inherit"></small><small><a href="territorio.html" target="_blank" rel="noopener" style="color:inherit">Consultar división territorial de El Salvador</a></small></div>';
}
function bind(container){
 const root=container?.matches?.('[data-nexo-territory]')?container:container?.querySelector?.('[data-nexo-territory]');
 if(!root)return null;if(root._territory)return root._territory;
 const field=k=>root.querySelector('[name="'+k+'"]'),status=root.querySelector('[data-territory-status]');
 const read=()=>({department:field('dept').value,municipality:field('mun').value,district:field('district').value});
 function replace(k,kind){
  let el=field(k);if(el.tagName.toLowerCase()!==kind){const newEl=root.ownerDocument.createElement(kind);newEl.name=k;newEl.required=true;el.replaceWith(newEl);el=newEl}return el;
 }
 function apply(r){
  field('dept').value=r.department||'';
  if(r.department===OUT){replace('mun','input').value=r.municipality||'';replace('district','input').value=r.district||''}
  else {replace('mun','select').innerHTML=opts(municipalities(r.department),r.municipality,'Seleccionar municipio');replace('district','select').innerHTML=opts(districts(r.department,r.municipality),r.district,'Seleccionar distrito')}
 }
 const initial={department:root.dataset.dept,municipality:root.dataset.mun,district:root.dataset.district};
 const r=resolve(initial);apply(r);
 if((initial.municipality||initial.district)&&r.department!==OUT&&!r.district)status.textContent='Registro anterior: '+[initial.municipality,initial.district].filter(Boolean).join(' · ')+'. Confirma su división vigente.';
 root.addEventListener('change',ev=>{
  const r=read();if(ev.target.name==='dept'){apply({department:r.department,municipality:'',district:''});status.textContent=''}
  else if(ev.target.name==='mun'&&r.department!==OUT){apply({...r,district:''});status.textContent=''}
  else if(ev.target.name==='district')status.textContent='';
 });
 function setFromPlace(place={}){
  const current=read(),next=resolve(place);
  if(next.department===OUT||next.district){apply(next);status.textContent=next.department===OUT?'Ubicación fuera de El Salvador.':'División territorial identificada; verifica el punto.';return true}
  if(next.municipality&&!current.district){apply(next)}
  else if(next.department&&!current.department){apply(next)}
  if(place.department||place.municipality||place.district)status.textContent='Confirma el municipio y distrito correspondientes.';
  return false;
 }
 return root._territory={read,setFromPlace};
}
window.NexoTerritory={data,records,departments,municipalities,districts,resolve,html,bind};
})(window);
