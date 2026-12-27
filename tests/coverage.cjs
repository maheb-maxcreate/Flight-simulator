const fs=require('fs'),vm=require('vm'),assert=require('assert');const html=fs.readFileSync(require('path').join(__dirname,'../index.html'),'utf8'), source=html.split('<script>')[1].split('</script>')[0];
const noop=()=>{};const g=new Proxy({canvas:null,measureText:t=>({width:t.length*8}),createLinearGradient:()=>({addColorStop:noop})},{get:(o,k)=>k in o?o[k]:noop,set:(o,k,v)=>(o[k]=v,true)});
const els={};const el=id=>els[id]??=( {id,value:'',textContent:'',style:{},classList:{toggle:noop},dataset:{},append:noop,addEventListener:noop,querySelector:()=>({textContent:''}),getBoundingClientRect:()=>({width:900,height:500,left:0,top:0}),getContext:()=>new Proxy({...g,canvas:els[id]},{get:(o,k)=>k in o?o[k]:noop,set:(o,k,v)=>(o[k]=v,true)})});
const sandbox={console,Math,performance:{now:()=>0},devicePixelRatio:1,document:{getElementById:el,createElement:()=>el('option'+Math.random()),querySelectorAll:()=>[],addEventListener:noop},window:{addEventListener:noop},requestAnimationFrame:noop};vm.createContext(sandbox);
vm.runInContext(source,sandbox);
let run=code=>vm.runInContext(code,sandbox);
let requests=0
sandbox.setTimeout=(f,n)=>n>3000?0:setImmediate(f)
sandbox.clearTimeout=clearImmediate
sandbox.window.fetch=noop
sandbox.Image=class{set src(url){this.width=this.height=url.includes('bbox=')?1024:256;requests++;this.onload()}}
sandbox.fetch=async()=>{requests++;return {ok:true,json:async()=>({elements:[{geometry:[{lat:0,lon:0},{lat:0,lon:0}],tags:{highway:'primary'}}]})}}
const sectors=new Set()
let total=0,calls=0,frameStats=[]
sandbox.document.createElement=()=>({style:{},setAttribute:noop,getContext:()=>g})
g.getImageData=(x,y,w,h)=>({data:new Uint8Array(w*h*4).fill(120)});g.createImageData=(w,h)=>({data:new Uint8Array(w*h*4)})

let active=false,batches=0,prev
sandbox.gl=new Proxy({
 drawArrays(mode,start,count){total+=count;calls++},getUniformLocation:(program,name)=>name,
 uniform3fv(name,value){if(name==='sector'&&value[2])sectors.add(value[0])},
 STENCIL_TEST:856,GEQUAL:818,
 enable(id){if(id===856){assert(!active);active=true;prev=99}},
 disable(id){if(id===856){assert(active);active=false;batches++}},
 stencilFunc(op,zoom){assert(active&&op===818&&zoom<prev);prev=zoom},
 getContextAttributes:()=>({stencil:true}),getExtension:()=>({}),getParameter:()=> 'SwiftShader',bufferData:(t,data)=>assert(data.every(Number.isFinite))},{get:(o,k)=>o[k]||(()=>true)})
for(let f of ['geo','world','runways'])new Function(...Object.keys(sandbox),fs.readFileSync(__dirname+'/../'+f+'.js','utf8').replace('loadPack(job).catch','Promise.resolve().catch'))(...Object.values(sandbox))
run("geo=window.SkylineGeo;webgl=window.SkylineWorld.create({after:()=>{},getContext:()=>gl,clientWidth:900,clientHeight:500});function select(dep,arr,aircraft){setup({dep,arr,aircraft,start:'ground',weather:'clear',quick:true});endRamp();return webgl.preflight(route)}")
sandbox.window.SkylineGeo.mappedFeatures=async(lat,lon)=>Array.from({length:380},(_,id)=>{
 const x=lon+(id%20-10)*.00085,y=lat+((id/20|0)-10)*.00059
 return {id,tags:{height:10+id%22},geometry:[[0,0],[1,0],[1,1],[0,1],[0,0]].map(([u,v])=>({lat:y+u*.00034,lon:x+v*.00048}))}
})

const list=run('airports.map(a=>a[0])')
const geo=sandbox.window.SkylineGeo
const regionalStops=new Set(['Brussels','Antwerp','Toronto','Amsterdam','Rotterdam','Barcelona','Tokyo','Osaka','Nagoya','Zurich','Amiens','Lille','Calais','Lyon','Strasbourg'])
const testedStops=new Set(),regionalRoutes=new Set()
let count=0,checks=0,bad=0,ocean=0
for(const type of run("Object.keys(aircrafts)"))for(const dep of list)for(const arr of list)if(dep!==arr){
const p=run("select('"+dep+"','"+arr+"','"+type+"')")
const q=p.route.short
for(const z of p.zones){
 if(z.stop?.water)continue
 if(['Toronto','Vancouver','YYZ','YVR'].includes(z.name)){
 assert(!z.tiles.some(t=>t.id==='USGS'||t.detailURL),z.name+' requested US imagery')
 }
 if(!z.stop||!regionalStops.has(z.name))continue
 testedStops.add(z.name)
 regionalRoutes.add(dep+'-'+arr)
 assert(z.tiles.some(t=>t.zoom===16&&t.regional&&t.optional),z.name+' lacks a regional photo layer')
 assert(z.tiles.some(t=>t.zoom===14&&!t.optional&&t.id==='SENTINEL'),z.name+' lacks fallback imagery')
}
let gap=0
for(let j=0;j<=400;j++){
const d=q.length*j/400,x=q.ox+q.ux*d,z=q.oz+q.uz*d
const v=sandbox.window.SkylineWorld.locationAt(p.route,{x,z})
const zone=p.byId.get(v.stop?'stop'+v.stop.index:v.arrival?'in':'out')
assert(zone)
if(v.stop?.water){assert(zone.tiles.some(t=>t.water));ocean++}
else{
const [a,b]=geo.mercator(v.lat,v.lon,zone.top)
if(!zone.tiles.some(t=>t.zoom===zone.top&&t.rawX===Math.floor(a)&&t.y===Math.floor(b)))gap++
}
checks++
}
if(gap){if(bad<15)console.log(dep,arr,gap);bad++}
count++
}
assert.deepEqual(testedStops,regionalStops)
console.log({count,checks,bad,ocean,regionalStops:testedStops.size,regionalRoutes:regionalRoutes.size})
assert.equal(bad,0)
