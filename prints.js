const work=document.querySelector('.work')
work.insertAdjacentHTML('beforeend','<div class="actions"><span id="hint">Drag to move, tap to open</span><button>Reset layout</button></div><div class="board"></div><dialog aria-labelledby="project-title"><button aria-label="Close project"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 5L19 19M19 5L5 19"/></svg></button><h3 id="project-title"></h3><p></p><a>View on GitHub</a></dialog>')
const board=work.querySelector('.board'), modal=work.querySelector('dialog'), narrow=matchMedia('(max-width:760px)')
modal.querySelector('button').onclick=()=>modal.close()
modal.onclick=e=>{if(e.target===modal && !modal.matches(':hover'))modal.close()}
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
 modal.querySelector('a').href=item.querySelector('a').href
 modal.showModal()
 }
})
layout()
