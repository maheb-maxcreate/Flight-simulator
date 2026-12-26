const fs=require('fs'),vm=require('vm'),assert=require('assert');const html=fs.readFileSync(require('path').join(__dirname,'../index.html'),'utf8'), source=html.split('<script>')[1].split('</script>')[0];
const noop=()=>{};const g=new Proxy({canvas:null,measureText:t=>({width:t.length*8}),createLinearGradient:()=>({addColorStop:noop})},{get:(o,k)=>k in o?o[k]:noop,set:(o,k,v)=>(o[k]=v,true)});
const els={};const el=id=>els[id]??=( {id,value:'',textContent:'',style:{},classList:{toggle:noop},dataset:{},append:noop,addEventListener:noop,querySelector:()=>({textContent:''}),getBoundingClientRect:()=>({width:900,height:500,left:0,top:0}),getContext:()=>new Proxy({...g,canvas:els[id]},{get:(o,k)=>k in o?o[k]:noop,set:(o,k,v)=>(o[k]=v,true)})});
const sandbox={console,Math,performance:{now:()=>0},devicePixelRatio:1,document:{getElementById:el,createElement:()=>el('option'+Math.random()),querySelectorAll:()=>[],addEventListener:noop},window:{addEventListener:noop},requestAnimationFrame:noop};vm.createContext(sandbox);
vm.runInContext(source,sandbox);
let run=code=>vm.runInContext(code,sandbox);
let requests=0
sandbox.document.createElement=()=>({getContext:()=>g});g.getImageData=()=>({data:new Uint8Array(256*256*4)})
sandbox.setTimeout=(f,n)=>n>3000?0:setImmediate(f)
sandbox.clearTimeout=clearImmediate
sandbox.Image=class{set src(url){this.width=this.height=256;requests++;this.onload()}}
sandbox.fetch=async()=>{requests++;return {ok:true,json:async()=>({elements:[{geometry:[{lat:0,lon:0},{lat:0,lon:0}],tags:{highway:'primary'}}]})}}
sandbox.gl=new Proxy({getExtension:()=>null,bufferData:(t,data)=>assert(data.every(Number.isFinite))},{get:(o,k)=>o[k]||(()=>true)})
for(let f of ['geo','world','runways'])vm.runInContext(fs.readFileSync(__dirname+'/../'+f+'.js','utf8'),sandbox)
run("geo=window.SkylineGeo;webgl=window.SkylineWorld.create({getContext:()=>gl,clientWidth:900,clientHeight:500});function select(dep,arr,aircraft){setup({dep,arr,aircraft,start:'ground',weather:'sunset',quick:true});endRamp();return webgl.preflight(route)}")
async function check(){
 const p=run("select('JFK','BOS','trainer')")
 while(p.status==='loading')await new Promise(r=>setTimeout(r,25))
 assert.equal(p.status,'ready')
 run("routeStatus();camera=0;centerHead();render()")
 assert(run("route.landmarks.some(l=>l.code==='JFK')&&!route.landmarks.some(l=>l.code==='BOS')"))
console.log(run("route.landmarks.map(p=>p.label)"))
run("function tap(id){let h=panelHits.find(t=>t.id===id);let e={clientX:h.x,clientY:h.y};if(panelHit(e)?.id!==id)throw Error(id);panelTap={id,x:h.x,y:h.y};releasePanel(e)};tap('engine');tap('brake');tap('lights');tap('pitot')" .replace(";tap('pitot')",""))
assert(run('s.engine&&!s.brake&&!s.lights'))
run("s.lookX=.34;s.lookY=-.35;renderCockpit();tap('brake');tap('lights');seeLandmark();renderCockpit()")
assert(run("s.brake&&s.lights&&s.lookX!==0&&note.includes('Empire State')"))
run("seeLandmark();renderCockpit()")
assert(run("note.includes('Statue of Liberty')"))
console.log('Clickable panels and landmarks passed')
}
check().catch(e=>{console.error(e);process.exitCode=1})
