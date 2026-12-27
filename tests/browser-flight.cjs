const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const fs=require('node:fs')
async function main(){
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
 try{
 const tablet=process.env.PROFILE==='tablet'
 const profile=tablet?'Chrome touch 1024 × 768 @2x':'Chrome desktop 1280 × 800'
 const page=await browser.newPage(tablet?{viewport:{width:1024,height:768},deviceScaleFactor:2,hasTouch:true,isMobile:true}:{viewport:{width:1280,height:800}})
 page.on('request',request=>{if(request.url().startsWith('https://maheb-maxcreate.github.io/'))console.log('Site request',request.resourceType(),new URL(request.url()).pathname)})
 console.log(profile)
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 const version=fs.readFileSync('index.html','utf8').match(/FLIGHT SIMULATOR · ([\d.]+)/)[1]
 const url='https://maheb-maxcreate.github.io/Flight-simulator/?flightcheck=JFK-BOS&build='+version
 for(let i=0;i<12;i++){
 await page.goto(url+'&check='+Date.now(),{waitUntil:'domcontentloaded'})
 if(await page.getByText('FLIGHT SIMULATOR · '+version).isVisible())break
 console.log('Waiting for Pages',await page.locator('.brand small').textContent({timeout:5000}))
 await page.goto('about:blank')
 await new Promise(r=>setTimeout(r,15000))
 }
 await page.getByText('FLIGHT SIMULATOR · '+version).waitFor({timeout:5000})
 const output=page.locator('#checkStats')
 const retry=page.locator('#packRetry')
 let retries=0
 for(;;){
 await page.locator('#check:not([hidden]), #packPanel:not([hidden]) #packRetry:not([hidden])').first().waitFor({timeout:260000})
 if(await output.isVisible())break
 if(retries++===2)throw Error(await page.locator('#packPanel').innerText())
 console.log(await page.locator('#packDetail').innerText())
 await retry.click()
 }
 console.log('Started',await output.innerText())
 assert.equal(await page.evaluate(()=>prepared.warmFrames),5)
 try{await page.locator('#check.finished').waitFor({timeout:550000})}
 finally{console.log((await page.locator('body').innerText()).slice(0,900))}
 const report=await output.innerText()
 console.log('Result',report)
 console.log('Checkpoints',await page.locator('#shots button').allTextContents())
 await page.locator('#shots').screenshot({path:'checkpoints.png'})
 const shots=page.locator('#shots button')
 assert.equal(await shots.count(),16)
 assert.equal(await shots.locator('canvas').count(),16)
 await shots.first().click()
 await shots.first().locator('canvas').screenshot({path:'departure.png'})
 await shots.first().click()
 const city=shots.nth(2)
 await city.click()
 await city.locator('canvas').screenshot({path:'city.png'})
 await city.click()
 await shots.last().click()
 await shots.last().locator('canvas').screenshot({path:'arrival.png'})
 const metrics=await page.locator('#checkStats').innerText()
 for(const phase of ['Takeoff','Climb','Cities','Approach','Rollout'])assert(metrics.includes(phase),phase)
 const sound=page.locator('#sound')
 await sound.click()
 await page.getByRole('button',{name:'Flight audio · On',exact:true}).waitFor({timeout:3000})
 await sound.click()
 await page.getByRole('button',{name:'Flight audio · Off',exact:true}).waitFor({timeout:3000})
 console.log('Audio on and off passed')
 assert.equal(await page.locator('.brand small').textContent(),'FLIGHT SIMULATOR · '+version)
 assert.deepEqual(errors,[])
 assert.match(metrics,/· 0 frames without zoom 16/)
 assert.match(metrics,/· 0 failed captures/)
 assert(metrics.includes('0 elevation / 0 airport / 0 building'))
 console.log('Checkpoint sizes',await page.locator('#shots canvas').evaluateAll(nodes=>nodes.map(c=>[c.width,c.height])))
 const fps=Number(report.match(/([.\d]+) FPS/)?.[1])
 const count=await page.locator('#shots button canvas').count()
 assert.match(report,/· 0 failed captures/)
 if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,'JFK to BOS · '+version+' · '+profile+'\n\n'+report+'\n\n'+count+' captures\n')
 assert.match(report,/Stopped .*landing/)
 assert.equal(count,16)
 assert.match(report,/· 0 missing tiles · 0 new resources/)
 assert.match(report,/· 0 frames without zoom 16/)
 assert.ok(fps>=35,'Measured '+fps+' FPS, target 35 FPS')
 await require('./wing-view.cjs')(page)
 await require('./crossing.cjs')(page,...(tablet?['SFO','HND','North Pacific Ocean']:['JFK','LHR','North Atlantic Ocean']))
 assert.equal(await page.locator('.brand small').textContent(),'FLIGHT SIMULATOR · '+version)
 assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
