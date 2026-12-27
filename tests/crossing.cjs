const fs=require('node:fs'),assert=require('node:assert/strict')
module.exports=async function crossing(page,dep,arr,expected){
 await page.evaluate(([dep,arr])=>{
 setup({dep,arr,aircraft:'trainer',weather:'clear',start:'ground',quick:true})
 endRamp()
 },[dep,arr])
 await page.waitForFunction(()=>prepared&&prepared.status!=='loading',null,{timeout:195000})
 const frames=await page.evaluate(expected=>{
 if(prepared.status==='partial')prepared.status='ready'
 if(prepared.status!=='ready')throw Error('Route unavailable')
 const q=route.short,stop=q.stops.find(z=>z.name===expected&&z.water)
 const d=q.length*stop.at
 Object.assign(s,{x:q.ox+q.ux*d,z:q.oz+q.uz*d,alt:q.base+650,ground:false,hdg:route.bearing,orbit:-.31,tilt:.43,engine:true,brake:false})
 camera=1
 const result=[]
 for(const sharp of [false,true]){
 s.sharp=sharp
 render()
 dashboard()
 const tag=document.getElementById('placeTag')
 if(tag.hidden||!tag.textContent.includes(expected))throw Error('Missing '+expected)
 const surface=webgl.frameSource()
 result.push(surface.toDataURL('image/png'))
 }
 return result
 },expected)
 for(const [i,url] of frames.entries()){
 const data=Buffer.from(url.split(',')[1],'base64')
 assert(data.length>15000)
 fs.writeFileSync('water'+i+'.png',data)
 }
 console.log(dep,arr,expected,'crossing and label passed')
}
