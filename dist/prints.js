const work=document.querySelector('.work')
work.insertAdjacentHTML('beforeend','<div class="actions"><span id="hint">Drag to move, tap to open</span><button>Reset layout</button></div><div class="board"></div><dialog aria-labelledby="project-title"><button aria-label="Close project"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 5L19 19M19 5L5 19"/></svg></button><div class="story"><div><small></small><h3 id="project-title"></h3><p></p><h4>Technology</h4><p></p></div><dl></dl></div><div class="dialog-links"><a class="repo-link" target="_blank" rel="noopener noreferrer">View Repository ↗</a><a class="demo-link" target="_blank" rel="noopener noreferrer" hidden>Live Demo ↗</a></div></dialog>')
const board=work.querySelector('.board'), modal=work.querySelector('dialog'), narrow=matchMedia('(max-width:760px)')
const touchLayout=matchMedia('(max-width:760px),(pointer:coarse)')
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
const hoverCapable=matchMedia('(hover: hover) and (pointer: fine)')
const hasGsap=()=>typeof window.gsap!=='undefined'
const hasFlip=()=>typeof window.Flip!=='undefined'
modal.setAttribute('data-lenis-prevent','')
function updateHint(){work.querySelector('#hint').textContent=touchLayout.matches?'Tap photo, drag caption':'Drag to move, tap to open'}
touchLayout.addEventListener('change',updateHint)
updateHint()
let activeCard=null, modalClosing=false
function finishClose(){
 modalClosing=false
 modal.classList.remove('is-closing')
 if(modal.open)modal.close()
 if(hasGsap())window.gsap.set(modal,{clearProps:'transform,opacity'})
 if(activeCard){activeCard.style.opacity='';activeCard.focus();activeCard=null}
 window.__folioLenis?.start()
}
function closeModal(){
 if(!modal.open||modalClosing)return
 if(!activeCard||reducedMotion.matches||!hasGsap()||!hasFlip()){finishClose();return}
 modalClosing=true
 modal.classList.add('is-closing')
 window.gsap.killTweensOf(modal)
 const fitVars=window.Flip.fit(modal,activeCard,{scale:true,getVars:true})
 window.gsap.to(modal,{
  ...fitVars,
  opacity:0,
  duration:0.3,
  ease:'power2.in',
  onComplete:finishClose
 })
}
modal.querySelector('button').onclick=closeModal
modal.addEventListener('cancel',e=>{e.preventDefault();closeModal()})
modal.onclick=e=>{
 const r=modal.getBoundingClientRect()
 if(e.target===modal && (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)) closeModal()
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
 delete el.dataset.moved
 if(hasGsap())window.gsap.killTweensOf(el)
 Object.assign(el.style,{left:x+'%',top:y+'%',zIndex:i+1})
})}
work.querySelector('.actions button').onclick=()=>{
 const cards=Array.from(board.children)
 if(reducedMotion.matches||!hasGsap()||!hasFlip()){layout();return}
 const state=window.Flip.getState(cards)
 layout()
 window.Flip.from(state,{
  duration:0.55,
  ease:'power3.inOut',
  stagger:0.04,
  absolute:true
 })
}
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
 let start=null,drag=false,vel={x:0,y:0,lastX:0,lastY:0,lastT:0}
 const angles=[-10,6,-5,9]
 el.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return
 drag=false
 if(e.pointerType==="touch"&&touchLayout.matches&&!e.target.closest("span"))return
 if(hasGsap())window.gsap.killTweensOf(el)
 const now=performance.now()
 start={x:e.clientX,y:e.clientY,l:el.offsetLeft,t:el.offsetTop,id:e.pointerId}
 vel={x:0,y:0,lastX:e.clientX,lastY:e.clientY,lastT:now}
 el.setPointerCapture(e.pointerId)
 raise(el)
 }
 el.onpointermove=e=>{
 if(!start||start.id!==e.pointerId)return
 const dx=e.clientX-start.x,dy=e.clientY-start.y
 if(!drag&&Math.hypot(dx,dy)<6)return
 drag=true
 el.dataset.moved='1'
 el.classList.add('moving')
 const now=performance.now(), dt=Math.max(8,now-vel.lastT)
 const ivx=(e.clientX-vel.lastX)/dt, ivy=(e.clientY-vel.lastY)/dt
 vel.x=vel.x*0.45+ivx*0.55
 vel.y=vel.y*0.45+ivy*0.55
 vel.lastX=e.clientX; vel.lastY=e.clientY; vel.lastT=now
 move(el,start.l+dx,start.t+dy)
 }
 const finishDrag=()=>{
 const wasDrag=drag
 start=null;el.classList.remove('moving')
 if(!wasDrag||reducedMotion.matches||!hasGsap())return
 const speed=Math.hypot(vel.x,vel.y)
 if(speed<0.08||performance.now()-vel.lastT>80)return
 const bw=board.clientWidth, bh=board.clientHeight
 if(!bw||!bh)return
 const maxX=Math.max(1,bw-el.offsetWidth), maxY=Math.max(1,bh-el.offsetHeight)
 const curX=el.offsetLeft, curY=el.offsetTop
 const clamp=(n,max)=>Math.min(max,Math.max(0,n))
 const tx=clamp(curX+vel.x*110,maxX), ty=clamp(curY+vel.y*110,maxY)
 window.gsap.to(el,{
  left:(100*tx/bw)+'%',
  top:(100*ty/bh)+'%',
  duration:0.42,
  ease:'power3.out'
 })
 }
 el.onlostpointercapture=el.onpointercancel=el.onpointerup=finishDrag
 if(hoverCapable.matches){
  el.addEventListener('mouseenter',()=>{
   if(reducedMotion.matches||!hasGsap()||el.classList.contains('moving'))return
   window.gsap.to(el,{y:-7,rotation:angles[i]*0.15,duration:0.24,ease:'power2.out',overwrite:'auto'})
  })
  el.addEventListener('mouseleave',()=>{
   if(reducedMotion.matches||!hasGsap()||el.classList.contains('moving'))return
   window.gsap.to(el,{y:0,rotation:angles[i],duration:0.28,ease:'power2.out',overwrite:'auto',clearProps:'transform'})
  })
 }
 el.onkeydown=e=>{
 const d={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,-12],ArrowDown:[0,12]}[e.key]
 if(d){e.preventDefault();el.dataset.moved='1';raise(el);move(el,el.offsetLeft+d[0],el.offsetTop+d[1])}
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
 activeCard=el
 modalClosing=false
 modal.classList.remove('is-closing')
 window.__folioLenis?.stop()
 if(reducedMotion.matches||!hasGsap()||!hasFlip()){
  modal.showModal()
  modal.scrollTop=0
  return
 }
 modal.showModal()
 modal.scrollTop=0
 window.gsap.killTweensOf(modal)
 const fitVars=window.Flip.fit(modal,el,{scale:true,getVars:true})
 el.style.opacity='0'
 window.gsap.fromTo(
  modal,
  {...fitVars,opacity:0.35},
  {
   x:0,
   y:0,
   scaleX:1,
   scaleY:1,
   rotation:narrow.matches?0:-0.6,
   opacity:1,
   duration:0.44,
   ease:'power3.out',
   clearProps:'x,y,scaleX,scaleY,rotation,opacity'
  }
 )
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
 let record,rating,prevCounts={},heatRevealed=false,manualRefresh=false
 const day=86400000
 const practiceEl=document.querySelector('.practice')
 function animateStats(animateHeat){
  if(reducedMotion.matches||!hasGsap())return
  const nums=Array.from(scores.querySelectorAll('strong'))
  nums.forEach(num=>{
   const target=Number(num.dataset.target||0)
   const key=num.dataset.label||''
   const startVal=Number.isFinite(prevCounts[key])?prevCounts[key]:0
   prevCounts[key]=target
   if(startVal===target){num.textContent=target;return}
   const obj={v:startVal}
   window.gsap.to(obj,{
    v:target,
    duration:0.75,
    ease:'power2.out',
    onUpdate:()=>{num.textContent=Math.round(obj.v)}
   })
  })
  if(animateHeat){
   const cells=Array.from(heat.children)
   if(cells.length){
    window.gsap.killTweensOf(cells)
    window.gsap.fromTo(
     cells,
     {opacity:0,scale:0.62},
     {
      opacity:1,
      scale:1,
      duration:0.26,
      ease:'power2.out',
      stagger:{amount:0.65,from:'start'},
      clearProps:'transform,opacity'
     }
    )
   }
  }
 }
 function inViewport(el){
  if(!el)return false
  const r=el.getBoundingClientRect()
  return r.top<innerHeight*0.92 && r.bottom>0
 }
 function render(isRefresh){
  const {data,date}=record
  scores.replaceChildren()
  const labels=['Solved','Easy','Medium','Hard']
  const values=fields.map(k=>data[k])
  if(rating){labels.push('Contest rating');values.push(rating)}
  const canAnim=!reducedMotion.matches&&hasGsap()
  const shouldPlay=canAnim&&(heatRevealed||isRefresh||inViewport(practiceEl))
  labels.forEach((label,i)=>{
   const box=document.createElement('div'),num=document.createElement('strong')
   num.dataset.label=label
   num.dataset.target=String(values[i])
   num.textContent=shouldPlay?String(Number.isFinite(prevCounts[label])?prevCounts[label]:0):String(values[i])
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
  if(shouldPlay){
   const animateHeat=!heatRevealed||Boolean(isRefresh)
   heatRevealed=true
   animateStats(animateHeat)
  }else if(!canAnim){
   labels.forEach((label,i)=>{prevCounts[label]=values[i]})
  }
 }
 if(practiceEl){
  practiceEl.__animateStats=()=>{
   if(!record||heatRevealed)return
   heatRevealed=true
   animateStats(true)
  }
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
   const wasManual=manualRefresh
   manualRefresh=false
   render(wasManual)
   showData(true)
   status.textContent='Checked at '+stamp()+(alternate?' · Backup source, up to 5 min delay':'')
   const current=record
   contest.then(d=>{
    if(record===current && d?.contestAttend>0 && Number.isFinite(d.contestRating)){
     rating=Math.round(d.contestRating)
     render(false)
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
 button.onclick=()=>{manualRefresh=true;refresh()}
 document.addEventListener('visibilitychange',refresh)
 window.addEventListener('online',refresh)
 window.addEventListener('offline',unavailable)
 if(navigator.onLine)refresh()
 else unavailable()
 setInterval(refresh,60000)
})()
