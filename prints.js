const work=document.querySelector('.work')
work.insertAdjacentHTML('beforeend','<div class="actions"><span id="hint">Drag to move, tap to open</span><button>Reset layout</button></div><div class="board"></div><dialog aria-labelledby="project-title"><button aria-label="Close project"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 5L19 19M19 5L5 19"/></svg></button><div class="story"><div><small></small><h3 id="project-title"></h3><p></p><h4>Technology</h4><p></p></div><dl></dl></div><div class="dialog-links"><a class="repo-link" target="_blank" rel="noopener noreferrer">View Repository ↗</a><a class="demo-link" target="_blank" rel="noopener noreferrer" hidden>Live Demo ↗</a></div></dialog>')
const board=work.querySelector('.board'), modal=work.querySelector('dialog'), narrow=matchMedia('(max-width:760px)')
const touchLayout=matchMedia('(max-width:760px),(pointer:coarse)')
function updateHint(){work.querySelector('#hint').textContent=touchLayout.matches?'Tap photo, drag caption':'Drag to move, tap to open'}
touchLayout.addEventListener('change',updateHint)
updateHint()
modal.querySelector('button').onclick=()=>modal.close()
modal.onclick=e=>{
 const r=modal.getBoundingClientRect()
 if(e.target===modal && (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)) modal.close()
}
const studies=[
 ['Interview preparation','Next.js, React, TypeScript','Students can run a project and still struggle to explain its design in a viva.','I connected repository analysis to practice questions about the actual code.','Explore the structure, check README claims and rehearse project-specific questions.','A useful question points to a concrete decision in the code that the student can explain.'],
 ['Weather application','React, TypeScript, Python, Flask','A forecast table can make a simple question surprisingly hard to answer.','I connected a conversational interface to a Flask backend that retrieves forecast data for the requested location.','City lookup, browser location and natural-language questions.','Separating question interpretation from forecast retrieval keeps weather values grounded in data.'],
 ['Mental wellbeing','Java, Spring Boot, Thymeleaf, Docker','Finding reliable resources can be difficult when information is scattered across sites.','I contributed to a college project that brings learning materials and support resources together.','Server-rendered pages, curated references and a Docker deployment on Render.','Connecting Spring Boot to Thymeleaf taught me how server-side data shapes the page people read.'],
 ['Language design · In progress','Rust','How could a digital forensics task be expressed in a small, readable language?','I’m exploring that question by building a language in Rust, starting with its lexer.','Source tokenisation and a language design for forensic analysis.','Turning source text into tokens taught me why clear error locations matter before parsing begins.']
]

const demos={
 'WeatherGPT':'https://weathergpt-fh7e.onrender.com/',
 'Open Circle':'https://open-circle-cc2v.onrender.com/'
}
const repoLink=modal.querySelector('.repo-link'), demoLink=modal.querySelector('.demo-link')

const layout=()=>{Array.from(board.children).forEach((el,i)=>{
 const [x,y]= (narrow.matches?[[5,5],[51,10],[4,51],[51,55]]:[[3,16],[25,6],[48,22],[71,9]])[i]
 Object.assign(el.style,{left:x+'%',top:y+'%',zIndex:i+1})
})}
work.querySelector('.actions button').onclick=layout
narrow.addEventListener('change',layout)
function raise(el){
 const stack=Array.from(board.children).sort((a,b)=>a.style.zIndex-b.style.zIndex).filter(x=>x!==el)
 stack.concat(el).forEach((item,i)=>item.style.zIndex=i+1)
}
function move(el,x,y){
 const clamp=(n,max)=>Math.min(max,Math.max(0,n))
 el.style.left=100*clamp(x,board.clientWidth-el.offsetWidth)/board.clientWidth+'%'
 el.style.top=100*clamp(y,board.clientHeight-el.offsetHeight)/board.clientHeight+'%'
}
work.querySelectorAll('details').forEach((item,i)=>{
 const title=item.querySelector('summary').textContent
 const el=document.createElement('button')
 el.className='print'
 if(title==='Open Circle')el.classList.add('wellbeing')
 el.style.setProperty('--angle',[-10,6,-5,9][i]+'deg')
 el.style.setProperty('--corner',['left top','right top','left bottom','right bottom'][i])
 el.innerHTML='<span>'+title+'</span>'
 el.setAttribute('aria-describedby','hint')
 el.setAttribute('aria-haspopup','dialog')
 board.append(el)
 item.remove()
 let start=null,drag=false
 el.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return
 drag=false
 if(e.pointerType==="touch"&&touchLayout.matches&&!e.target.closest("span"))return
 start={x:e.clientX,y:e.clientY,l:el.offsetLeft,t:el.offsetTop,id:e.pointerId}
 el.setPointerCapture(e.pointerId)
 raise(el)
 }
 el.onpointermove=e=>{
 if(!start||start.id!==e.pointerId)return
 const dx=e.clientX-start.x,dy=e.clientY-start.y
 if(!drag&&Math.hypot(dx,dy)<6)return
 drag=true
 el.classList.add('moving')
 move(el,start.l+dx,start.t+dy)
 }
 el.onlostpointercapture=el.onpointercancel=el.onpointerup=()=>{start=null;el.classList.remove('moving')}
 el.onkeydown=e=>{
 const d={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,-12],ArrowDown:[0,12]}[e.key]
 if(d){e.preventDefault();raise(el);move(el,el.offsetLeft+d[0],el.offsetTop+d[1])}
 }
 el.onclick=e=>{
 if(drag&&e.detail){drag=false;return}
 modal.querySelector('h3').textContent=title
 modal.querySelector('p').textContent=item.querySelector('p').textContent
 const [category,stack,...notes]=studies[i]
 modal.querySelector('small').textContent=category
 modal.querySelectorAll('p')[1].textContent=stack
 const list=modal.querySelector('dl')
 list.replaceChildren()
 ;['Problem','Approach & contribution','Key features','Design lesson'].forEach((label,j)=>{
  const term=document.createElement('dt'), detail=document.createElement('dd')
  term.textContent=label
  detail.textContent=notes[j]
  list.append(term,detail)
 })
 repoLink.href=item.querySelector('a').href
 const demoUrl=demos[title]
 if(demoUrl){
  demoLink.href=demoUrl
  demoLink.hidden=false
 }else{
  demoLink.removeAttribute('href')
  demoLink.hidden=true
 }
 modal.showModal()
 modal.scrollTop=0
 }
})
layout()

;(()=>{
 const scores=document.querySelector('#scores'),heat=document.querySelector('#heat')
 const status=document.querySelector('#updated'), user='xOHbO8GQOO'
 const fields=['totalSolved','easySolved','mediumSolved','hardSolved']
 const valid=data=>data && fields.every(k=>Number.isInteger(data[k])&&data[k]>=0)
  && data.totalSolved===data.easySolved+data.mediumSolved+data.hardSolved
  && data.submissionCalendar && typeof data.submissionCalendar==='object'
  && Object.values(data.submissionCalendar).every(n=>Number.isInteger(n)&&n>=0)
 let record,rating
 const day=86400000
 function render(){
  const {data,date}=record
  scores.replaceChildren()
  const labels=['Solved','Easy','Medium','Hard']
  const values=fields.map(k=>data[k])
  if(rating){labels.push('Contest rating');values.push(rating)}
  labels.forEach((label,i)=>{
   const box=document.createElement('div'),num=document.createElement('strong')
   num.textContent=values[i]
   box.append(num,label);scores.append(box)
  })
  const end=Date.parse(date),first=end-(175+new Date(end).getUTCDay())*day
  const calendar=new Map()
  for(const [ts,n] of Object.entries(data.submissionCalendar))calendar.set(Math.floor(Number(ts)/86400)*day,n)
  heat.replaceChildren()
  let sum=0,active=0
  for(let t=first;t<=end;t+=day){
   const n=calendar.get(t)||0,cell=document.createElement('i')
   sum+=n;if(n)active++
   cell.title=new Date(t).toISOString().slice(0,10)+' · '+n+' submissions'
   cell.className='level'+(n>=6?3:n>=3?2:n?1:0)
   heat.append(cell)
  }
  heat.setAttribute('aria-label',sum+' submissions on '+active+' active days, 26 weeks ending '+date)
 }
 async function request(url){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000)
  try{
   const response=await fetch(url,{cache:'no-store',signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'})
   if(!response.ok)throw Error()
   return await response.json()
  }finally{clearTimeout(timer)}
 }
 const button=document.querySelector('#refresh-stats')
 const legend=document.querySelector('.practice .legend')
 const alt='https://alfa-leetcode-api.onrender.com/'+user+'/'
 const stamp=()=>new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit',second:'2-digit'})
 function showData(visible){
  for(const node of [legend,heat,scores])node.style.display=visible?'':'none'
 }
 showData(false)
 async function refresh(){
  if(button.disabled||document.hidden||!navigator.onLine)return
  button.disabled=true
  status.textContent='Checking LeetCode…'
  const contest=request(alt+'contest').catch(()=>null)
  try{
   let data,alternate=false
   try{
    data=await request('https://leetcode-api-faisalshohag.vercel.app/'+user)
    if(!valid(data))throw Error()
   }catch{
    alternate=true
    const [solved,activity]=await Promise.all([request(alt+'solved'),request(alt+'calendar')])
    const calendar=activity.submissionCalendar
    data={...solved,totalSolved:solved.solvedProblem,submissionCalendar:typeof calendar==='string'?JSON.parse(calendar):calendar}
    if(!valid(data))throw Error()
   }
   if(!navigator.onLine)throw Error()
   record={date:new Date().toISOString().slice(0,10),data}
   rating=null
   render()
   showData(true)
   status.textContent='Checked at '+stamp()+(alternate?' · Backup source, up to 5 min delay':'')
   const current=record
   contest.then(d=>{
    if(record===current && d?.contestAttend>0 && Number.isFinite(d.contestRating)){
     rating=Math.round(d.contestRating)
     render()
    }
   })
  }catch{
   unavailable()
  }finally{button.disabled=false}
 }
 function unavailable(){
  record=null
  scores.replaceChildren()
  heat.replaceChildren()
  showData(false)
  status.textContent=navigator.onLine?'Stats unavailable. Try again or view my profile.':'Offline. Stats will refresh when you reconnect.'
 }
 button.onclick=refresh
 document.addEventListener('visibilitychange',refresh)
 window.addEventListener('online',refresh)
 window.addEventListener('offline',unavailable)
 if(navigator.onLine)refresh()
 else unavailable()
 setInterval(refresh,60000)
})()
