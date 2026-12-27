const assert=require('node:assert/strict')
const fs=require('node:fs')
module.exports=async function testWings(page){
 const data=await page.evaluate(()=>{
 const frames=[]
 const q=route.short,d=q.length*q.stops[1].at
 Object.assign(s,{x:q.ox+q.ux*d,z:q.oz+q.uz*d,alt:q.base+580,ground:false,touchdown:false,landed:false,roll:0,pitch:2,hdg:route.bearing,flaps:1})
 camera=1
 const button=document.getElementById('wingView')
 for(const type of ['trainer','b737']){
 config.aircraft=type
 model=aircrafts[type]
 s.spoiler=type==='b737'
 for(const side of [1,-1,0]){
 button.click()
 if(s.wing!==side||camera!==1)throw Error('Wing view cycle failed')
 render()
 const src=webgl.frameSource()
 if(side)frames.push(src.toDataURL('image/png'))
 }
 }
 return frames
 })
 assert.equal(new Set(data).size,4)
 for(const [i,img] of data.entries()){
 const frame=Buffer.from(img.split(',')[1],'base64')
 assert(frame.length>10000)
 fs.writeFileSync('wing'+i+'.png',frame)
 }
 console.log('Trainer and 737 wing views passed')
}
