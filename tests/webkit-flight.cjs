const {webkit}=require('playwright-core')
const fs=require('node:fs')
const assert=require('node:assert/strict')
async function main(){
 const browser=await webkit.launch({headless:false})
 try{
 const page=await browser.newPage({viewport:{width:1024,height:768},deviceScaleFactor:2,isMobile:true,hasTouch:true})
 page.on('request',request=>{if(request.url().startsWith('https://maheb-maxcreate.github.io/'))console.log('Site request',request.resourceType(),new URL(request.url()).pathname)})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 const london=process.env.DEST==='LHR',count=london?7:16
 const version=fs.readFileSync('index.html','utf8').match(/FLIGHT SIMULATOR · ([\d.]+)/)[1]
 for(let i=0;i<10;i++){
 await page.goto('https://maheb-maxcreate.github.io/Flight-simulator/?flightcheck=JFK-'+(london?'LHR':'BOS')+'&build='+version+'&check='+Date.now(),{waitUntil:'domcontentloaded'})
 if(await page.getByText('FLIGHT SIMULATOR · '+version).isVisible())break
 await page.goto('about:blank')
 await new Promise(r=>setTimeout(r,15000))
 }
 await page.getByText('FLIGHT SIMULATOR · '+version).waitFor({timeout:10000})
 console.log('WebKit on Linux',version)
 await page.evaluate(()=>{
 const stats=window.measurements=[]
 let previous
 function poll(now){
 if(audit?.start!=null&&prepared?.status==='ready'){
 const src=webgl.frameSource()
 const point=window.SkylineWorld.locationAt(route,s)
 const area=point.stop?.name||(point.arrival?'arrival':'departure')
 if(previous!==undefined)stats.push([area,src.width,src.height,now-previous])
 previous=now
 if(audit.finished)return
 }
 requestAnimationFrame(poll)
 }
 requestAnimationFrame(poll)
 })
 let retries=0
 for(let i=0;i<48;i++){
 await new Promise(r=>setTimeout(r,12000))
 const result=await page.locator('#checkStats').innerText()
 console.log(result||await page.locator('#packPanel').innerText())
 if(await page.locator('#photoWait').isVisible()&&/WebGL/.test(await page.locator('#photoWait').innerText()))throw Error('WebGL unavailable')
 if(await page.locator('#packRetry').isVisible()){
 if(++retries>2)throw Error('Preflight failed')
 await page.locator('#packRetry').click()
 }
 if(await page.locator('#check.finished').isVisible()){
 assert.equal(await page.evaluate(()=>prepared.warmFrames),5)
 assert(await page.evaluate(()=>prepared.zones.every(z=>!z.trees||z.crowns.length===z.trees*5)))
 await page.locator('#shots').screenshot({path:'checkpoints.png'})
 const data=await page.evaluate(()=>{
 const groups={}
 for(const [area,w,h,dt] of window.measurements){
 const key=area+' '+w+'x'+h
 const g=groups[key]??={sum:0,n:0,late:0}
 g.n++;g.sum+=dt
 if(dt>1000/35)g.late++
 }
 return Object.entries(groups).map(([key,g])=>[key,g.n,+(1000*g.n/g.sum).toFixed(1),+(100*g.late/g.n).toFixed(1)])
 })
 console.log('Segment, dimensions, frames, average FPS, percent over budget',JSON.stringify(data))
 if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,['### WebKit on Linux · '+version,'',result,'','| Segment and resolution | Frames | FPS | Above 28.57 ms (%) |','|---|---:|---:|---:|',...data.map(row=>'| '+row.join(' | ')+' |'),''].join('\n'))
 const shots=page.locator('#shots button')
 assert(await page.evaluate(()=>audit.gaps===0&&s.landed&&!s.ap&&!s.nav))
 assert.equal(await shots.count(),count)
 assert.equal(await shots.locator('canvas').count(),count)
 await shots.first().click()
 await shots.first().locator('canvas').screenshot({path:'departure.png'})
 await shots.first().click()
 const city=shots.nth(london?5:2)
 await city.click()
 await city.locator('canvas').screenshot({path:'city.png'})
 await city.click()
 await shots.last().click()
 await shots.last().locator('canvas').screenshot({path:'arrival.png'})
 const metrics=await page.locator('#checkStats').innerText()
 for(const phase of ['Takeoff','Climb',london?'Ocean':'Cities','Approach','Rollout'])assert(metrics.includes(phase),phase)
 const sound=page.locator('#sound')
 await sound.click()
 await page.getByRole('button',{name:'Flight audio · On',exact:true}).waitFor({timeout:3000})
 await sound.click()
 await page.getByRole('button',{name:'Flight audio · Off',exact:true}).waitFor({timeout:3000})
 console.log('Audio on and off passed')
 assert.equal(await page.locator('.brand small').textContent(),'FLIGHT SIMULATOR · '+version)
 assert.deepEqual(errors,[])
 if(london){
 assert.match(metrics,/· 0 uncovered frames/)
 assert.deepEqual((await shots.allTextContents()).map(v=>v.split(' · ')[0]),['JFK','North Atlantic Ocean','Labrador Sea','North Atlantic Ocean','LHR','Heathrow final','Stopped'])
 assert(await page.evaluate(()=>audit.atlantic>0))
 }else assert.match(metrics,/· 0 frames without zoom 16/)
 assert.match(metrics,/· 0 failed captures/)
 assert(metrics.includes('0 elevation / 0 airport / 0 building'))
 console.log('Checkpoint sizes',await page.locator('#shots canvas').evaluateAll(nodes=>nodes.map(c=>[c.width,c.height])))
 assert.match(result,/Stopped .*landing/)
 assert.equal(await page.locator('#shots canvas').count(),count)
 assert.match(result,/· 0 missing tiles · 0 new resources/)
 assert.ok(Number(result.match(/([.\d]+) FPS/)?.[1])>=35)
 if(!london)await require('./wing-view.cjs')(page)
 assert.equal(await page.locator('.brand small').textContent(),'FLIGHT SIMULATOR · '+version)
 assert.deepEqual(errors,[])
 return
 }
 }
 throw Error('Flight did not finish')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
