'use strict'
const el=id=>document.getElementById(id)
const node=(tag,text='',parent)=>{
 const n=document.createElement(tag)
 n.textContent=text
 if(parent)parent.append(n)
 return n
}
const colors=['#4dd7b7','#519bc6','#ffc166','#ff817a','#708399']
const categories={
 fps:['50+','35–49.99','30–34.99','Under 30'],
 slow:['Under 1%','1–4.99%','5–14.99%','15% or more'],
 tiles:['Full coverage','Coarser replacements','Missing tiles or feature sets','Gaps or failed captures'],
 loads:['No downloads','','New downloads','']
}
function grade(r,mode){
 if(!r?.landed)return 4
 if(mode==='fps')return r.fps>=50?0:r.fps>=35?1:r.fps>=30?2:3
 if(mode==='slow')return r.slowPercent<1?0:r.slowPercent<5?1:r.slowPercent<15?2:3
 if(mode==='loads')return r.requests?2:0
 return r.gaps||r.blank||r.unseen.length?3:r.missing||r.features?2:r.substitutions?1:0
}
function show(data){
 const {version,run,airports,rows,date}=data
 const codes=Object.keys(airports)
 const records=new Map(rows.map(r=>[r.id,r]))
 const count=f=>rows.filter(f).length
 const complete=rows.filter(r=>r.landed)
 const url='https://github.com/maheb-maxcreate/Flight-simulator/actions/runs/'
 el('run').href=url+run
 el('edition').textContent='Build '+version+' · '+date
 el('intro').textContent=codes.length+' airports · '+rows.length+' routes · Chrome tablet profile. Select a route to see its timing and scenery checks, or replay it on your device.'
 el('landed').textContent=complete.length+' / '+rows.length
 el('fps').textContent=count(r=>r.landed&&r.fps>=35)+' / '+rows.length
 el('coverage').textContent=count(r=>r.landed&&!r.missing&&!r.gaps)+' / '+rows.length
 el('lowest').textContent=complete.length?Math.min(...complete.map(r=>r.fps)).toFixed(2)+' FPS':'—'
 const head=node('tr','',el('columns'))
 node('th','↓ →',head)
 const cells=new Map(),heads=new Map(),labels=new Map()
 for(const code of codes){
 const title=node('th','',head)
 title.scope='col';title.title=airports[code];heads.set(code,title)
 node('span',code,title)
 for(const id of ['dep','arr'])el(id).add(new Option(code,code))
 }
 let current
 for(const a of codes){
 const row=node('tr','',el('matrix'))
 const name=node('th',a,row)
 name.scope='row';name.title=airports[a];labels.set(a,name)
 for(const b of codes){
 const cell=node('td','',row)
 if(a===b){cell.textContent='·';cell.className='same';continue}
 const id=a+'-'+b
 const button=node('button','',cell)
 button.tabIndex=-1
 button.onclick=()=>choose(id)
 button.onkeydown=e=>{
 const di={ArrowUp:-1,ArrowDown:1}[e.key]||0
 const dj={ArrowLeft:-1,ArrowRight:1}[e.key]||0
 if(!di&&!dj)return
 e.preventDefault()
 let i=codes.indexOf(a)+di,j=codes.indexOf(b)+dj
 if(i===j){i+=di;j+=dj}
 const next=codes[i]+'-'+codes[j]
 if(cells.has(next)){choose(next);cells.get(next).focus()}
 }
 cells.set(id,button)
 }
 }
 function paint(){
 const mode=el('mode').value
 const box=el('attention')
 box.replaceChildren()
 const priority=r=>mode==='fps'?-r.fps:mode==='slow'?r.slowPercent:mode==='loads'?r.requests:grade(r,mode)*100000+r.gaps+r.blank+r.missing+r.features+r.substitutions
 const focus=complete.filter(r=>mode==='fps'||priority(r)>0).sort((a,b)=>priority(b)-priority(a)).slice(0,5)
 if(focus.length)node('span',mode==='fps'?'Lowest averages':mode==='slow'?'Most slow frames':'Inspect',box)
 for(const r of focus){
 const btn=node('button',r.id,box)
 btn.onclick=()=>{choose(r.id);cells.get(r.id).scrollIntoView({block:'nearest',inline:'nearest'})}
 }
 el('legend').replaceChildren()
 const scale=categories[mode].concat('No landing')
 scale.forEach((t,i)=>{
 if(t&&(i!==4||complete.length<rows.length)){
 const span=node('span','',el('legend'))
 node('i','',span).style.background=colors[i]
 span.append(t)
 }
 })
 for(const [id,b] of cells){
 const r=records.get(id),k=grade(r,mode)
 b.style.background=colors[k]
 b.title=id+' · '+(r?.landed?r.fps+' FPS · '+r.slowPercent+'% slow · '+r.gaps+' gaps · '+r.requests+' new requests':'Did not finish')
 b.setAttribute('aria-label',b.title)
 }
 }
 function metric(parent,key,v){
 const row=node('div','',parent);row.className='metric'
 node('span',key,row);node('b',String(v),row)
 }
 function choose(id){
 if(!records.has(id))return
 const [a,b]=id.split('-'),r=records.get(id)
 if(current){
 const old=cells.get(current);old.tabIndex=-1;old.setAttribute('aria-pressed','false')
 }
 current=id
 const button=cells.get(id);button.tabIndex=0;button.setAttribute('aria-pressed','true')
 for(const code of codes){
 heads.get(code).classList.toggle('active',code===b)
 labels.get(code).classList.toggle('active',code===a)
 }
 el('dep').value=a;el('arr').value=b
 el('cities').textContent=airports[a]+' → '+airports[b]
 el('notice').hidden=!data.belgium.includes(id)
 el('check').href='../?flightcheck='+id
 el('check').textContent='Test '+a+' → '+b+' on this device'
 el('outcome').textContent=r.landed?'Landed · '+r.flightTime+' s · '+r.rate+' ft/min':'No completed landing'
 el('outcome').style.color=r.landed?colors[0]:colors[3]
 const t=el('timing'),s=el('scenery')
 t.replaceChildren();s.replaceChildren()
 if(!r.landed){node('p',r.error||'Replay interrupted',t);return}
 t.className='bars'
 metric(t,'Average',r.fps.toFixed(2)+' FPS')
 metric(t,'Slow frames',r.slowPercent+'%')
 for(const [name,fps] of Object.entries(r.phases)){
 const row=node('div','',t);row.className='bar'
 node('span',name,row)
 const bar=node('i','',node('div','',row))
 bar.style.width=Math.min(100,fps/60*100)+'%'
 bar.style.background=fps>=35?colors[0]:colors[2]
 node('b',fps.toFixed(2),row)
 }
 metric(s,'Tiles loaded',r.tiles)
 metric(s,'Lower-res replacements',r.substitutions||0)
 metric(s,'Missing tiles',r.missing)
 metric(s,'Missing feature sets',r.features)
 metric(s,'Frames with gaps',r.gaps)
 metric(s,'New downloads',r.requests)
 metric(s,'Failed captures',r.blank)
 if(r.unseen.length)metric(s,'Missed areas',r.unseen.join(', '))
 if(r.errors.length)metric(s,'Browser errors',r.errors.length)
 const src=node('p',r.sources,s);src.id='imagery'
 history.replaceState(null,'','#'+id)
 }
 el('mode').onchange=paint
 el('swap').onclick=()=>choose(current.split('-').reverse().join('-'))
 for(const field of ['dep','arr'])el(field).onchange=()=>{
 const a=el('dep').value,b=el('arr').value
 choose(a===b?current.split('-').reverse().join('-'):a+'-'+b)
 }
 paint()
 choose(records.has(location.hash.slice(1))?location.hash.slice(1):'JFK-BOS')
 el('content').hidden=false
}
fetch('results.json').then(r=>{if(!r.ok)throw Error();return r.json()}).then(show).catch(()=>{
 el('intro').textContent='Results unavailable. Open the GitHub run above to check the logs.'
})
