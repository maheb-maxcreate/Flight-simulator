(() => {
'use strict';
const R=Math.PI/180,ER=20902231,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),wrap=n=>(n%360+360)%360,diff=(a,b)=>((a-b+540)%360)-180;
function project(lat,lon,origin){let p=origin[2]*R,q=lat*R,d=diff(lon,origin[3])*R,cosd=clamp(Math.sin(p)*Math.sin(q)+Math.cos(p)*Math.cos(q)*Math.cos(d),-1,1),c=Math.acos(cosd),k=c<1e-7?1:c/Math.max(1e-10,Math.sin(c));return [ER*k*Math.cos(q)*Math.sin(d),ER*k*(Math.cos(p)*Math.sin(q)-Math.sin(p)*Math.cos(q)*Math.cos(d))]}
function unproject(x,z,origin){let p=origin[2]*R,l=origin[3]*R,r=Math.hypot(x,z),c=r/ER;if(r<1e-7)return [origin[2],origin[3]];const lat=Math.asin(clamp(Math.cos(c)*Math.sin(p)+z*Math.sin(c)*Math.cos(p)/r,-1,1)),lon=l+Math.atan2(x*Math.sin(c),r*Math.cos(p)*Math.cos(c)-z*Math.sin(p)*Math.sin(c));return [lat/R,((lon/R+540)%360)-180]}
function mercator(lat,lon,zoom){let n=2**zoom,p=clamp(lat,-85.05112878,85.05112878)*R;return[(lon+180)/360*n,(1-Math.asinh(Math.tan(p))/Math.PI)/2*n]}
function tileGeo(x,y,z){let n=2**z;return[Math.atan(Math.sinh(Math.PI*(1-2*y/n)))/R,x/n*360-180]}
function runwayData(origin,airport,routeBearing,model){let all=(window.SkylineRunways?.[airport[0]]||[]).map(v=>{let p=project(v.lat,v.lon,origin),q=project(v.lat2,v.lon2,origin),bearing=wrap(Math.atan2(q[0]-p[0],q[1]-p[1])/R);return {...v,x1:p[0],z1:p[1],x2:q[0],z2:q[1],bearing,groundLength:Math.hypot(q[0]-p[0],q[1]-p[1])}});let choices=all.flatMap(v=>[{...v,head:v.a,heading:v.bearing,tx:v.x1,tz:v.z1},{...v,head:v.b,heading:wrap(v.bearing+180),tx:v.x2,tz:v.z2}]);const preferred=model?Math.min(10000,Math.max(3000,model.rotate*model.rotate*.41)):0
 const usable=Math.min(preferred,Math.max(0,...all.map(r=>r.length)))
 choices=choices.filter(v=>v.length>=usable)
 choices.sort((a,b)=>(Math.abs(diff(a.heading,routeBearing))+Math.max(0,10000-a.length)/190)-(Math.abs(diff(b.heading,routeBearing))+Math.max(0,10000-b.length)/190));return {all,selected:choices[0]||null}}
function contains(r,x,z,margin=0){let dx=r.x2-r.x1,dz=r.z2-r.z1,len=Math.hypot(dx,dz);if(len<1)return false;let a=((x-r.x1)*dx+(z-r.z1)*dz)/len,b=((x-r.x1)*dz-(z-r.z1)*dx)/len;return a>=-margin&&a<=len+margin&&Math.abs(b)<=r.width/2+margin}
function tileSource(lat,lon,z,x,y){let us=lat>=24&&lat<=50&&lon>=-125&&lon<=-66;if(us&&z<=16)return {id:'USGS',url:'https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/'+z+'/'+y+'/'+x};return {id:'SENTINEL',url:'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/'+z+'/'+y+'/'+x+'.jpg'}}
let demCache=new Map(),demQueue=[],demLoads=0,demKey='',revision=0,lastRevision=0;
function warmElevation(points){
 const required=new Map()
 demKey=''
 for(const p of points)for(const z of [9,12]){
 const [u,v]=mercator(p.lat,p.lon,z),n=2**z,margin=z===12?.16:0
 for(let i=Math.floor(u-margin);i<=Math.floor(u+margin);i++)for(let y=Math.floor(v-margin);y<=Math.floor(v+margin);y++){
 const x=((i%n)+n)%n,key=z+':'+x+':'+y
 let e=demCache.get(key)
 if(!e||e.error){e={z,x,y,key};demCache.set(key,e);demQueue.push(e)}
 e.used=performance.now();required.set(key,e)
 }
 }
 demQueue=demQueue.filter(e=>{if(required.has(e.key))return true;demCache.delete(e.key);return false})
 for(const [key,e] of demCache)if(!required.has(key))demCache.delete(key)
 loadDem()
 return Array.from(required.values())
}
function loadDem(){while(demLoads<2&&demQueue.length){let e=demQueue.shift();demLoads++;let im=new Image(),timer,finished=false
 function finish(){
 if(finished)return false
 finished=true;demLoads--
 im.onload=im.onerror=null
 if(timer)clearTimeout(timer)
 return true
 }
 im.crossOrigin='anonymous';im.onload=()=>{if(!finish())return;try{let c=document.createElement('canvas');c.width=im.width;c.height=im.height;let g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);let pix=g.getImageData(0,0,c.width,c.height).data,heights=new Float32Array(c.width*c.height);for(let i=0;i<heights.length;i++)heights[i]=(pix[i*4]*256+pix[i*4+1]+pix[i*4+2]/256-32768)*3.28084;e.heights=heights;e.w=c.width;e.h=c.height;revision++}catch(err){e.error=true}loadDem()};im.onerror=()=>{if(!finish())return;e.error=true;loadDem()};if(typeof setTimeout==='function')timer=setTimeout(im.onerror,9500);im.src='https://s3.amazonaws.com/elevation-tiles-prod/terrarium/'+e.z+'/'+e.x+'/'+e.y+'.png'}}
function updateElevation(lat,lon){if(typeof Image==='undefined')return;let levels=[9,12],key=levels.map(z=>mercator(lat,lon,z).map(Math.floor).join(',')).join(':');if(key===demKey)return;demKey=key;let wanted=new Set();for(let z of levels){let [px,py]=mercator(lat,lon,z),n=2**z;for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){let x=((Math.floor(px)+dx)%n+n)%n,y=Math.floor(py)+dy;if(y<0||y>=n)continue;let k=z+':'+x+':'+y;wanted.add(k);let e=demCache.get(k);if(!e){e={z,x,y,key:k,used:performance.now()};demCache.set(k,e);demQueue.push(e)}e.used=performance.now()}}demQueue=demQueue.filter(e=>{if(wanted.has(e.key))return true;demCache.delete(e.key);return false});let old=[...demCache.values()].filter(e=>!wanted.has(e.key)&&e.heights).sort((a,b)=>a.used-b.used);while(demCache.size>65&&old.length)demCache.delete(old.shift().key);loadDem()}
function elevation(x,z,origin){if(!revision)return null;let [lat,lon]=unproject(x,z,origin);for(let zoom of [12,9]){let [tx,ty]=mercator(lat,lon,zoom),n=2**zoom,ix=((Math.floor(tx)%n)+n)%n,iy=Math.floor(ty),e=demCache.get(zoom+':'+ix+':'+iy);if(!e?.heights)continue;let px=(tx-Math.floor(tx))*(e.w-1),py=(ty-iy)*(e.h-1),xx=Math.floor(px),yy=Math.floor(py),xx2=Math.min(e.w-1,xx+1),yy2=Math.min(e.h-1,yy+1),a=px-xx,b=py-yy;let h=e.heights;return (h[yy*e.w+xx]*(1-a)+h[yy*e.w+xx2]*a)*(1-b)+(h[yy2*e.w+xx]*(1-a)+h[yy2*e.w+xx2]*a)*b}return null}
function elevationRevision(){if(performance.now()-lastRevision>700){lastRevision=performance.now();return revision}return null}
const vectorCache=new Map()
let tilePattern
async function readMap(url,format){
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),8500)
 try{
 const response=await fetch(url,{credentials:'omit',signal:ctrl.signal})
 if(!response.ok)throw Error('Map unavailable')
 return await response[format]()
 }finally{clearTimeout(timer)}
}
function decodeMap(buffer,x,y){
 const data=new Uint8Array(buffer),decoder=new TextDecoder()
 if(data.length>12000000)throw Error('Large map tile')
 const read=(a,b)=>{
 let p=a
 function number(){
 let v=0,k=1
 while(p<b&&k<=2**63){
 const c=data[p++]
 v+=(c&127)*k
 if(c<128)return v
 k*=128
 }
 throw Error('Invalid map value')
 }
 function fields(fn){
 while(p<b){
 const key=number(),wire=key&7,id=key>>>3
 if(wire===0)fn(id,number(),0)
 else if(wire===2||wire===1||wire===5){
 const n=wire===2?number():wire===1?8:4
 if(n>b-p)throw Error('Invalid map length')
 fn(id,[p,p+n],wire);p+=n
 }else throw Error('Unsupported field')
 }
 }
 return {fields,number,more:()=>p<b}
 }
 const string=range=>decoder.decode(data.subarray(...range))
 const signed=n=>n%2?-(n+1)/2:n/2
 const features=[]
 read(0,data.length).fields((field,range)=>{
 if(field!==3)return
 let layer,extent=4096
 const names=[],values=[],items=[]
 read(...range).fields((id,v)=>{
 if(id===1)layer=string(v)
 if(id===5)extent=v
 if(id===2)items.push(v)
 if(id===3)names.push(string(v))
 if(id===4)values.push(v)
 })
 if(!['building','transportation','aeroway'].includes(layer)||!extent)return
 const labels=values.map(range=>{
 let value
 read(...range).fields((i,v)=>{
 if(i===1)value=string(v)
 else if(i===2)value=new DataView(buffer,v[0],4).getFloat32(0,true)
 else if(i===3)value=new DataView(buffer,v[0],8).getFloat64(0,true)
 else value=i===6?signed(v):v
 })
 return value
 })
 for(const item of items){
 let type,geometry,tags,id
 read(...item).fields((i,v)=>{
 if(i===1)id=v
 if(i===2)tags=v
 if(i===3)type=v
 if(i===4)geometry=v
 })
 if(!geometry||!tags||type<2)continue
 let category='',h=0,base=0
 const props=read(...tags)
 while(props.more()){
 const k=names[props.number()],v=labels[props.number()]
 if(k==='class')category=v
 if(k==='render_height')h=Number(v)
 if(k==='render_min_height')base=Number(v)
 }
 if(layer==='transportation'&&!['motorway','trunk','primary','secondary','tertiary','minor'].includes(category))continue
 if(layer==='aeroway'&&category!=='taxiway')continue
 const stream=read(...geometry)
 let u=0,v=0,ring=[]
 function finish(){
 if(ring.length<2||ring.length>125)return
 let mx=0,my=0,area=0
 for(let i=0;i<ring.length;i++){
 const p=ring[i],q=ring[(i+1)%ring.length]
 mx+=p[0];my+=p[1];area+=p[0]*q[1]-p[1]*q[0]
 }
 mx/=ring.length;my/=ring.length
 if(type===3&&(area<=0||mx<0||my<0||mx>=extent||my>=extent))return
 if(type===3)ring.push(ring[0])
 const coords=ring.map(([a,b])=>{
 const [lat,lon]=tileGeo(x+a/extent,y+b/extent,14)
 return {lat,lon}
 })
 const mid=tileGeo(x+mx/extent,y+my/extent,14)
 const size=area*.5*(2445.98*Math.cos(mid[0]*R)/extent)**2
 if(layer==='building'&&size<22)return
 const t=layer==='building'?{height:h||6,base:base||0}:layer==='aeroway'?{aeroway:'taxiway'}:{highway:category}
 features.push({id:id||features.length+1,type:'way',geometry:coords,tags:t,mid,size})
 }
 while(stream.more()){
 const command=stream.number(),op=command&7,count=command>>>3
 if(!count||count>32768)throw Error('Invalid geometry')
 if(op===7){finish();ring=[];continue}
 if(op!==1&&op!==2)throw Error('Invalid path')
 for(let n=0;n<count;n++){
 if(op===1&&ring.length){finish();ring=[]}
 u+=signed(stream.number());v+=signed(stream.number())
 ring.push([u,v])
 }
 }
 finish()
 }
 })
 return features
}
async function mappedFeatures(lat,lon,airport=false){
 if(typeof TextDecoder==='undefined'||typeof AbortController==='undefined')return []
 if(!tilePattern)tilePattern=readMap('https://tiles.openfreemap.org/planet','json').then(v=>v.tiles[0]).catch(()=>{tilePattern=null;return null})
 const pattern=await tilePattern
 if(!pattern||!pattern.startsWith('https://tiles.openfreemap.org/'))return []
 const [x,y]=mercator(lat,lon,14),m=2445.98*Math.cos(lat*R)
 const reach=airport?Math.min(.88,1480/m):Math.min(.49,560/m)
 const jobs=[]
 for(let i=Math.floor(x-reach);i<=Math.floor(x+reach);i++)for(let j=Math.floor(y-reach);j<=Math.floor(y+reach);j++){
 const url=pattern.replace('{z}',14).replace('{x}',i).replace('{y}',j)
 if(!vectorCache.has(url)){
 const job=readMap(url,'arrayBuffer').then(bytes=>decodeMap(bytes,i,j)).catch(()=>{vectorCache.delete(url);return []})
 vectorCache.set(url,job)
 if(vectorCache.size>10)vectorCache.delete(vectorCache.keys().next().value)
 }
 jobs.push(vectorCache.get(url))
 }
 const buildings=[],roads=[]
 for(const tile of await Promise.all(jobs))for(const f of tile){
 const distance=Math.hypot((f.mid[0]-lat)*111320,(f.mid[1]-lon)*111320*Math.cos(lat*R))
 if(distance>(airport?2050:1050))continue
 if(f.tags.aeroway){if(airport)roads.push(f);continue}
 if(f.tags.highway){if(!airport)roads.push(f);continue}
 if(airport&&f.size<850)continue
 const rank=distance-.65*Math.min(f.tags.height,300)-Math.min(180,Math.sqrt(f.size))
 buildings.push({rank,f})
 }
 buildings.sort((a,b)=>a.rank-b.rank)
 return [...roads.slice(0,airport?900:100),...buildings.slice(0,airport?90:380).map(({f})=>f)]
}

async function fetchFeatures(q,ms){
 const controller=typeof AbortController==='function'?new AbortController():null
 let timer
 try{
 const request=fetch('https://overpass.private.coffee/api/interpreter?data='+encodeURIComponent(q),{credentials:'omit',signal:controller?.signal}).then(response=>{
 if(!response.ok)throw Error('Map service '+response.status)
 return response.json()
 })
 if(typeof setTimeout!=='function')return await request
 const deadline=new Promise((_,reject)=>{
 timer=setTimeout(()=>{controller?.abort();reject(Error('Map service timeout'))},ms)
 })
 return await Promise.race([request,deadline])
 }finally{if(timer)clearTimeout(timer)}
}
const osmCache=new Map();let osmRevision=0;
function airportFeatures(airport){let id=airport[0];if(osmCache.has(id)&&osmCache.get(id).status!=='unavailable')return osmCache.get(id);let state={status:'loading',features:[]};osmCache.set(id,state);if(typeof fetch==='undefined'){state.status='unavailable';return state}let rs=window.SkylineRunways?.[id]||[],lats=[airport[2],...rs.flatMap(r=>[r.lat,r.lat2])],lons=[airport[3],...rs.flatMap(r=>[r.lon,r.lon2])],box=[Math.min(...lats)-.013,Math.min(...lons)-.013,Math.max(...lats)+.013,Math.max(...lons)+.013].join(','),q='[out:json][timeout:20];(way["aeroway"~"^(taxiway|terminal|apron|hangar)$"]('+box+');way["building"="hangar"]('+box+'););out geom;';
mappedFeatures(airport[2],airport[3],true).then(elements=>elements.some(e=>e.tags.aeroway)&&elements.some(e=>e.tags.height)?{elements}:fetchFeatures(q,15000).catch(error=>{if(elements.length)return {elements};throw error})).then(data=>{state.features=(data.elements||[]).filter(e=>e.type==='way'&&e.geometry?.length>=2).slice(0,1200);state.status='ready';osmRevision++}).catch(()=>{state.status='unavailable'});return state}
function featuresRevision(){return osmRevision}
window.SkylineGeo={mappedFeatures,fetchFeatures,warmElevation,airportFeatures,featuresRevision,project,unproject,mercator,tileGeo,runwayData,contains,tileSource,updateElevation,elevation,elevationRevision};
})();
