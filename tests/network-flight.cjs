const {chromium}=require('playwright-core')
const fs=require('node:fs')
const html=fs.readFileSync('index.html','utf8')
const version=html.match(/FLIGHT SIMULATOR · ([\d.]+)/)[1]
const codes=Array.from(html.split('const airports=[')[1].split('];')[0].matchAll(/\['([A-Z]{3})',/g),m=>m[1])
const routes=codes.flatMap(dep=>codes.filter(arr=>arr!==dep).map(arr=>dep+'-'+arr))
if(new Set(routes).size!==756)throw Error('Unexpected route count')
const single=process.env.ROUTE
if(single&&!routes.includes(single))throw Error('Unknown route')
const shard=single?0:Number(process.env.SHARD)
let root
const file='flights-'+shard+'.jsonl'
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
async function fly(page,id){
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('dialog',d=>d.dismiss())
 await page.goto(root+'?flightcheck='+id+'&build='+version,{waitUntil:'domcontentloaded',timeout:55000})
 if(await page.locator('.brand small').textContent()!=='FLIGHT SIMULATOR · '+version)throw Error('Waiting for updated build')
 if(!await page.evaluate(id=>audit&&route.a[0]+'-'+route.b[0]===id,id))throw Error('Incorrect route')
 for(let i=0;;i++){
 await page.waitForFunction(()=>audit.start!=null||prepared&&['retry','partial'].includes(prepared.status)||!webgl,null,{timeout:180000})
 const action=await page.evaluate(i=>{
 if(!webgl)return 'no WebGL'
 if(audit.start!=null)return 'started'
 if(i===0){$('packRetry').click();return 'retry'}
 if(prepared.status==='partial'){$('packFly').click();return 'started'}
 return 'base imagery unavailable'
 },i)
 if(action==='started')break
 if(action!=='retry')throw Error(action)
 }
 await page.waitForFunction(()=>audit.finished,null,{timeout:250000})
 const data=await page.evaluate(()=>{
 const a=audit,p=prepared,ms=a.lastFrame-a.start
 const phases=Object.fromEntries(Object.entries(a.phases).map(([name,t])=>[name,+(1000*t.frames/t.ms).toFixed(2)]))
 return {scenery:p.zones.map(z=>[z.name,z.buildings||0,z.roads||0,z.trees||0]),build:document.querySelector(".brand small").textContent,touch:navigator.maxTouchPoints,pixelRatio:devicePixelRatio,warmup:p.warmFrames,min60:+a.minimum60.toFixed(2),recoveries:p.recoveries||0,substitutions:p.substitutions||0,regional:p.queue.filter(t=>t.e.regional&&t.e.texture).length,landed:!!s.landed&&!s.crash,flightTime:+s.time.toFixed(2),elapsed:+(ms/1000).toFixed(2),frames:a.frames,fps:+(a.frames*1000/ms).toFixed(2),slowPercent:+(100*a.intervals.filter(t=>t>1000/35).length/a.intervals.length).toFixed(2),phases,rate:s.contact?.rate,missing:p.miss,features:p.featureMiss,gaps:a.gaps,requests:a.requests,blank:a.blank||0,unseen:p.zones.filter(z=>!a.seen.has(z.key)).map(z=>z.name),sources:a.sources,renderer:webgl.frameSource()?.id,tiles:p.queue.filter(t=>t.e.texture).length}
 })
 return {...data,errors}
}
async function main(){
 const files=new Map(['index.html','world.js','runways.js','geo.js'].map(name=>['/'+name,fs.readFileSync(name)]))
 const server=require('node:http').createServer((req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname
 const file=files.get(path==='/'?'/index.html':path)
 if(!file){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',path.endsWith('.js')?'application/javascript':'text/html; charset=utf-8')
 res.end(file)
 })
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 root='http://127.0.0.1:'+server.address().port+'/'
 try{if(single)await worker(0);else await Promise.all([worker(0),worker(1)])}finally{server.closeAllConnections();server.close()}
}
async function plannerCheck(context,warm){
 const tab=await context.newPage()
 try{
 await tab.goto(root+'?academy=1',{waitUntil:'domcontentloaded'})
 await tab.click('[data-page=planner]')
 await tab.selectOption('#arrival','LHR')
 await tab.locator('#planRate').fill('2')
 if(warm){
 await tab.waitForFunction(()=>$('preloadStatus').textContent.includes('Checked'),null,{timeout:180000})
 console.log(await tab.locator('#preloadStatus').innerText())
 }
 let downloads=0
 tab.on('request',r=>{if(r.resourceType()==='image'&&r.url().startsWith('https:'))downloads++})
 const t=Date.now()
 await tab.click('#launch')
 await tab.waitForFunction(()=>prepared&&prepared.status!=='loading',null,{timeout:180000})
 const result=await tab.evaluate(()=>({ready:prepared.status,features:prepared.featureMiss,miss:prepared.miss,tiles:prepared.queue.length,rate:cruiseRate,dep:route.a[0],arr:route.b[0]}))
 console.log('PLANNER',JSON.stringify({warm,ms:Date.now()-t,downloads,...result}))
 if(result.ready==='retry'||result.arr!=='LHR'||result.rate!==2||result.miss)throw Error('Planner validation failed')
 }finally{await tab.close()}
}
async function worker(lane){
 const batch=single?[single]:routes.filter((id,i)=>i%40===shard*2+lane)
 if(!single&&(batch.length<18||batch.length>19))throw Error('Invalid batch')
 await sleep(600*shard+18000*lane)
 const browser=process.env.BROWSER==='webkit'?await require('playwright-core').webkit.launch({headless:false}):await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const context=await browser.newContext({viewport:{width:1024,height:768},deviceScaleFactor:2,hasTouch:true,isMobile:true})
 try{
 for(const id of batch){
 let record
 for(let n=0;n<2;n++){
 const page=await context.newPage()
 try{
 record={id,...await fly(page,id)}
 if(single)await page.locator('#shots').screenshot({path:'checkpoints.png',timeout:8000}).catch(e=>record.errors.push(e.message))
 break
 }
 catch(e){record={id,error:e.message.slice(0,200)};if(!n)await sleep(6000)}
 finally{await page.close().catch(()=>{})}
 }
 fs.appendFileSync(file,JSON.stringify(record)+'\n')
 console.log(JSON.stringify(record))
 if(single&&(!record.landed||record.errors.length||record.gaps||record.blank||record.missing||record.substitutions||record.requests||record.unseen.length||record.fps<35||record.min60<35))process.exitCode=1
 }
 if(single==='JFK-CDG'&&process.env.BROWSER==='chrome'){
 for(const warm of [false,true]){
 const isolated=await browser.newContext({viewport:{width:1024,height:768},deviceScaleFactor:2,hasTouch:true,isMobile:true})
 try{await plannerCheck(isolated,warm)}finally{await isolated.close()}
 }
 }
 }finally{await browser.close()}
}
async function report(){
 const rows=fs.readdirSync('.').filter(f=>/^flights-\d+.jsonl$/.test(f)).flatMap(f=>fs.readFileSync(f,'utf8').trim().split('\n').map(s=>JSON.parse(s)))
 const byId=new Map(rows.map(r=>[r.id,r]))
 const all=routes.map(id=>byId.get(id)||{id,error:'No result'})
 const ok=r=>r.landed&&!r.errors.length&&!r.blank&&!r.gaps&&!r.missing&&!r.requests&&!r.unseen.length
 const total=f=>all.filter(f).length
 const msg=['## Skyline Flight '+version+' · Chrome tablet profile','',total(r=>r.landed)+' / 756 stopped safely · '+total(ok)+' clean replays · '+total(r=>r.fps>=35)+' averaged at least 35 FPS.','','Two simultaneous Chromium sessions per runner, 1024 × 768 at 2×, serving the checked-out site on loopback with live external imagery. SF-172, clear weather, short flights. Slow frames took over 28.57 ms. Coverage measures tile availability, not image sharpness.','','| Route | Landed | FPS | Slow % | Lower-res replacements | Missing tiles | Missing feature sets | Gaps | New requests |','|---|---|---:|---:|---:|---:|---:|---:|---:|',...all.map(r=>'| '+[r.id,r.landed?'Yes':'No',r.fps,r.slowPercent,r.substitutions,r.missing,r.features,r.gaps,r.requests].join(' | ')+' |')]
 fs.writeFileSync('results.json',JSON.stringify(all,null,2))
 fs.writeFileSync(process.env.GITHUB_STEP_SUMMARY,msg.join('\n')+'\n')
 console.log(msg[2])
 if(total(ok)!==756||total(r=>r.fps>=35)!==756)process.exitCode=1
}
;(process.env.REPORT?report():main()).catch(e=>{console.error(e);process.exitCode=1})
