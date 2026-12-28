const fs=require('fs'),vm=require('vm'),assert=require('assert');const html=fs.readFileSync(require('path').join(__dirname,'../index.html'),'utf8'), source=html.split('<script>')[1].split('</script>')[0];
const noop=()=>{};const g=new Proxy({canvas:null,measureText:t=>({width:t.length*8}),createLinearGradient:()=>({addColorStop:noop})},{get:(o,k)=>k in o?o[k]:noop,set:(o,k,v)=>(o[k]=v,true)});
const els={};const el=id=>els[id]??=( {id,value:'',textContent:'',style:{},classList:{toggle:noop},dataset:{},append:noop,addEventListener:noop,querySelector:()=>({textContent:''}),getBoundingClientRect:()=>({width:900,height:500,left:0,top:0}),getContext:()=>new Proxy({...g,canvas:els[id]},{get:(o,k)=>k in o?o[k]:noop,set:(o,k,v)=>(o[k]=v,true)})});
const sandbox={console,Math,performance:{now:()=>0},devicePixelRatio:1,document:{getElementById:el,createElement:()=>el('option'+Math.random()),querySelectorAll:()=>[],addEventListener:noop},window:{addEventListener:noop},requestAnimationFrame:noop};vm.createContext(sandbox);
vm.runInContext(source,sandbox);
let run=code=>vm.runInContext(code,sandbox);
let requests=0
sandbox.document.createElement=()=>({getContext:()=>({drawImage:noop,getImageData:()=>({data:new Uint8Array(256*256*4)})})})
let now=0
sandbox.performance.now=()=>now
sandbox.setTimeout=(f,n)=>{if(n>3000)return 0;const end=now+n;return setImmediate(()=>{now=Math.max(now,end);f()})}
sandbox.clearTimeout=clearImmediate
sandbox.Image=class{set src(url){this.width=this.height=256;requests++;this.onload()}}
sandbox.fetch=async()=>{requests++;return {ok:true,json:async()=>({elements:[{geometry:[{lat:0,lon:0},{lat:0,lon:0}],tags:{highway:'primary'}}]})}}
sandbox.gl=new Proxy({getExtension:()=>null,bufferData:(t,data)=>assert(data.every(Number.isFinite))},{get:(o,k)=>o[k]||(()=>true)})
for(let f of ['geo','world','runways'])vm.runInContext(fs.readFileSync(__dirname+'/../'+f+'.js','utf8'),sandbox)
run("geo=window.SkylineGeo;webgl=window.SkylineWorld.create({getContext:()=>gl,clientWidth:900,clientHeight:500});function select(dep,arr,aircraft){setup({dep,arr,aircraft,start:'ground',weather:'clear',quick:true});endRamp();return webgl.preflight(route)}")
async function test(){
let outage='all'
sandbox.Image=class{set src(url){requests++;this.width=this.height=256;if(outage==='primary'&&(url.includes('/16/')||url.includes('TILEMATRIX=16&'))||outage==='all'||outage==='part'&&(url.includes('/16/')||url.includes('exportImage?')||url.includes('wms-r?')))this.onerror();else this.onload()}}
const wait=async(p)=>{const until=Date.now()+60000;while(p.status==="loading"){assert(Date.now()<until,"Scenery load timed out");await new Promise(r=>setTimeout(r,40))};console.log(outage,p.status,p.miss,p.featureMiss)}
let p=run("select('LHR','CDG','b737')")
run("routeStatus();s.engine=true;s.throttle=1;s.brake=false;step(.3)")
assert.equal(run("s.time"),0)
await wait(p);assert.equal(p.status,'retry')
assert(run("routeStatus()==='preflight'&&$('packFly').hidden"))
outage='primary'
p=run("select('ORD','CDG','trainer')")
await wait(p)
assert.equal(p.status,'ready')
assert(p.recoveries>0)
assert(!p.substitutions)
assert(p.queue.some(t=>t.e.id==='NAIP'&&t.e.texture))
assert(p.queue.some(t=>t.e.id==='IGN'&&t.e.texture))
outage='part'
p=run("select('BOS','JFK','b737')")
await wait(p);assert.equal(p.status,'partial')
assert(run("routeStatus()==='preflight'&&!$('packFly').hidden"))
outage='none'
const begin=requests
p=run("$('packRetry').onclick();prepared")
await wait(p)
assert.equal(p.status,'ready')
assert(requests-begin<p.tasks.length)
run('frame(240)')
assert(run("webgl&&routeStatus()==='ready'"))
outage='none'
const prev=run("select('JFK','BOS','trainer')")
p=run("select('SYD','HND','trainer')")
assert(prev.cancelled)
await wait(p);assert.equal(p.status,'ready')
console.log('Preflight lock, total and partial outage, route change passed')
}
test().catch(e=>{console.error(e);process.exitCode=1})
