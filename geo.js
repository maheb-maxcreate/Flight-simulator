(() => {
'use strict';
const R=Math.PI/180,ER=20902231,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),wrap=n=>(n%360+360)%360,diff=(a,b)=>((a-b+540)%360)-180;
function project(lat,lon,origin){let p=origin[2]*R,q=lat*R,d=diff(lon,origin[3])*R,cosd=clamp(Math.sin(p)*Math.sin(q)+Math.cos(p)*Math.cos(q)*Math.cos(d),-1,1),c=Math.acos(cosd),k=c<1e-7?1:c/Math.max(1e-10,Math.sin(c));return [ER*k*Math.cos(q)*Math.sin(d),ER*k*(Math.cos(p)*Math.sin(q)-Math.sin(p)*Math.cos(q)*Math.cos(d))]}
function unproject(x,z,origin){let p=origin[2]*R,l=origin[3]*R,r=Math.hypot(x,z),c=r/ER;if(r<1e-7)return [origin[2],origin[3]];const lat=Math.asin(clamp(Math.cos(c)*Math.sin(p)+z*Math.sin(c)*Math.cos(p)/r,-1,1)),lon=l+Math.atan2(x*Math.sin(c),r*Math.cos(p)*Math.cos(c)-z*Math.sin(p)*Math.sin(c));return [lat/R,((lon/R+540)%360)-180]}
function mercator(lat,lon,zoom){let n=2**zoom,p=clamp(lat,-85.05112878,85.05112878)*R;return[(lon+180)/360*n,(1-Math.asinh(Math.tan(p))/Math.PI)/2*n]}
function tileGeo(x,y,z){let n=2**z;return[Math.atan(Math.sinh(Math.PI*(1-2*y/n)))/R,x/n*360-180]}
function runwayData(origin,airport,routeBearing){let all=(window.SkylineRunways?.[airport[0]]||[]).map(v=>{let p=project(v.lat,v.lon,origin),q=project(v.lat2,v.lon2,origin),bearing=wrap(Math.atan2(q[0]-p[0],q[1]-p[1])/R);return {...v,x1:p[0],z1:p[1],x2:q[0],z2:q[1],bearing,groundLength:Math.hypot(q[0]-p[0],q[1]-p[1])}});let choices=all.flatMap(v=>[{...v,head:v.a,heading:v.bearing,tx:v.x1,tz:v.z1},{...v,head:v.b,heading:wrap(v.bearing+180),tx:v.x2,tz:v.z2}]);choices.sort((a,b)=>(Math.abs(diff(a.heading,routeBearing))+Math.max(0,10000-a.length)/190)-(Math.abs(diff(b.heading,routeBearing))+Math.max(0,10000-b.length)/190));return {all,selected:choices[0]||null}}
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
fetchFeatures(q,20000).then(data=>{state.features=(data.elements||[]).filter(e=>e.type==='way'&&e.geometry?.length>=2).slice(0,1200);state.status='ready';osmRevision++}).catch(()=>{state.status='unavailable'});return state}
function featuresRevision(){return osmRevision}
window.SkylineGeo={fetchFeatures,warmElevation,airportFeatures,featuresRevision,project,unproject,mercator,tileGeo,runwayData,contains,tileSource,updateElevation,elevation,elevationRevision};
})();
