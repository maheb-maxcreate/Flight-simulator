const fs=require('fs'),vm=require('vm'),assert=require('assert');const html=fs.readFileSync(require('path').join(__dirname,'../index.html'),'utf8'), source=html.split('<script>')[1].split('</script>')[0];
const noop=()=>{};const g=new Proxy({canvas:null,measureText:t=>({width:t.length*8}),createLinearGradient:()=>({addColorStop:noop})},{get:(o,k)=>k in o?o[k]:noop,set:(o,k,v)=>(o[k]=v,true)});
const els={};const el=id=>els[id]??=( {id,value:'',textContent:'',style:{},classList:{toggle:noop},dataset:{},append:noop,addEventListener:noop,querySelector:()=>({textContent:''}),getBoundingClientRect:()=>({width:900,height:500,left:0,top:0}),getContext:()=>new Proxy({...g,canvas:els[id]},{get:(o,k)=>k in o?o[k]:noop,set:(o,k,v)=>(o[k]=v,true)})});
const sandbox={console,Math,performance:{now:()=>0},devicePixelRatio:1,document:{getElementById:el,createElement:()=>el('option'+Math.random()),querySelectorAll:()=>[],addEventListener:noop},window:{addEventListener:noop},requestAnimationFrame:noop};vm.createContext(sandbox);
vm.runInContext(source,sandbox);
let run=code=>vm.runInContext(code,sandbox);
let requests=0
sandbox.document.createElement=()=>({getContext:()=>({drawImage:noop,getImageData:()=>({data:new Uint8Array(256*256*4)})})})
sandbox.setTimeout=(f,n)=>n>3000?0:setImmediate(f)
sandbox.clearTimeout=clearImmediate
sandbox.Image=class{set src(url){this.width=this.height=256;requests++;this.onload()}}
sandbox.fetch=async()=>{requests++;return {ok:true,json:async()=>({elements:[{geometry:[{lat:0,lon:0},{lat:0,lon:0}],tags:{highway:'primary'}}]})}}
sandbox.gl=new Proxy({getExtension:()=>null,bufferData:(t,data)=>assert(data.every(Number.isFinite))},{get:(o,k)=>o[k]||(()=>true)})
for(let f of ['geo','world','runways'])vm.runInContext(fs.readFileSync(__dirname+'/../'+f+'.js','utf8'),sandbox)
run("geo=window.SkylineGeo;webgl=window.SkylineWorld.create({getContext:()=>gl,clientWidth:900,clientHeight:500});function select(dep,arr,aircraft){setup({dep,arr,aircraft,start:'ground',weather:'clear',quick:true});endRamp();return webgl.preflight(route)}")
async function ready(job,expected){
 const until=Date.now()+90000
 while(job.status==='loading'){
 assert(Date.now()<until,'Preflight did not finish')
 await new Promise(resolve=>setTimeout(resolve,20))
 }
 assert.equal(job.status,expected)
}
async function checks(){
 let stored='',boots=0
 function reload(){
 const namespace=String(++boots)+"-";const context=vm.createContext({...sandbox,document:{...sandbox.document,getElementById:id=>el(namespace+id)},window:{addEventListener:noop},localStorage:{getItem:()=>stored,setItem:(k,v)=>stored=v}})
 vm.runInContext(source,context)
 return code=>vm.runInContext(code,context)
 }
 const first=reload()
 assert.equal(first('enroll(12)'),false)
 first("enroll(9);$('reportGo').onclick();toggle('engine');toggle('brake');keys.add('Digit0');for(let j=0;j<250&&s.spd<9;j++)step(.04);keys.clear();s.throttle=0;toggle('brake');for(let j=0;j<80;j++)step(.04)")
 const second=reload()
 assert(second('records[9].score===100&&unlocked(0)&&!unlocked(1)'))
 assert(second("enroll(9);$('reportGo').onclick();s.spd=23;step(.04);records[9].score===100&&attempt.phase==='done'&&!unlocked(1)"))
 console.log('Academy persistence, replay, and locks passed')
 let outage='all'
 sandbox.Image=class{
 set src(url){
 requests++
 this.width=this.height=256
 if(outage==='all'||(outage==='detail'&&(url.includes('/16/')||url.includes('exportImage?')||url.includes('wms-r?'))))this.onerror()
 else this.onload()
 }
 }
 const failed=run("select('LHR','CDG','b737')")
 run("routeStatus();s.engine=true;s.brake=false;s.throttle=1;step(.25)")
 assert.equal(run('s.time'),0)
 await ready(failed,'retry')
 assert(requests<=18,'Unavailable base imagery triggered detail downloads')
 assert(run("routeStatus()==='preflight'&&$('packFly').hidden"))
 outage='detail'
 const partial=run("select('JFK','BOS','trainer')")
 await ready(partial,'partial')
 assert(run("routeStatus()==='preflight'&&!$('packFly').hidden"))
 outage='none'
 const before=requests
 const loaded=run("$('packRetry').onclick();prepared")
 await ready(loaded,'ready')
 assert(requests-before<loaded.queue.length)
 assert(loaded.queue.length<loaded.tasks.length)
 assert.equal(loaded.done,loaded.total)
 assert.equal(loaded.zones.length,15)
 console.log('Base outage, missing imagery, and retry passed')
 const start=requests
 run("Object.assign($('routeBackup'),{clientWidth:244,clientHeight:160,hidden:false});s.throttle=1;s.brake=false;routeStatus()")
 assert(run('s.brake&&s.throttle===0'))
 run("let host='';$('miniMap').append=()=>host='full';$('map').append=()=>host='side';document.fullscreenElement=$('stage');fitMap()")
 assert(run("stageFull&&host==='full'&&!$('miniMap').hidden"))
 run("document.fullscreenElement=null;fitMap()")
 assert(run("!stageFull&&host==='side'"))
 run("function fly(f){let q=route.short;s.x=q.ox+q.ux*q.length*f;s.z=q.oz+q.uz*q.length*f;frame(250+f*120000);if(!webgl)throw Error('Renderer failed')}")
 for(let i=0;i<=100;i++)run('fly('+i+'/100)')
 assert.equal(requests,start)
 assert(run("route.landmarks.some(p=>p.code==='BOS')"))
 console.log('Fullscreen, all 13 intermediate cities and no in-flight tile requests passed')
}
checks().catch(e=>{console.error(e);process.exitCode=1})
