// Editor overlay and pointer gestures. Coordinates are always measured in slide pixels.
const canvasFrame=$('canvasFrame'),canvasWrap=$('wrap'),selectionBox=$('selectionBox')
let snapEnabled=true,gridEnabled=false,zoomFactor=1,panKey=false,pointerSession=null
const cornerDirections={nw:[-1,-1],ne:[1,-1],se:[1,1],sw:[-1,1]}
const handleDirections={...cornerDirections,n:[0,-1],s:[0,1],w:[-1,0],e:[1,0]}
const pctX=x=>x*100/a.w+'%',pctY=y=>y*100/a.h+'%'
const rawPosition=(x,y)=>({x:x*100/a.w,y:y*100/a.h})
function relativePoint(e,r=stage.getBoundingClientRect()){
 return {x:(e.clientX-r.left)*a.w/r.width,y:(e.clientY-r.top)*a.h/r.height}
}
function boxStyle(el,b){
 Object.assign(el.style,{left:pctX(b.cx),top:pctY(b.cy),width:pctX(b.w),height:pctY(b.h)})
 el.style.setProperty('--angle',b.angle+'deg')
}
function drawSelection(){
 const arts=chosen().filter(x=>!x.hidden&&geometry.has(x)),many=arts.length>1
 const b=many?unionBounds(arts):geometry.get(arts[0])
 const frames=$('outlines')
 selectionBox.hidden=!b
 while(frames.childElementCount>(many?arts.length:0))frames.lastChild.remove()
 if(many)arts.forEach((art,i)=>{
  if(!frames.children[i])frames.append(document.createElement('i'))
  boxStyle(frames.children[i],geometry.get(art))
 })
 if(!b)return
 boxStyle(selectionBox,b)
 const locked=arts.some(x=>x.lock),kind=many?'many':arts[0].kind||'image'
 selectionBox.classList.toggle('many',many)
 selectionBox.classList.toggle('pinned',locked)
 const mode=locked?'pinned':kind
 if(selectionBox.dataset.mode!==mode){
  selectionBox.replaceChildren();selectionBox.dataset.mode=mode
  if(!locked){
   let handles=Object.keys(cornerDirections)
   if(kind==='shape')handles=Object.keys(handleDirections)
   if(kind==='text')handles.push('e','w')
   if(!many)handles.push('rotate')
   for(const direction of handles){
    const h=document.createElement('i')
    h.dataset.handle=direction
    if(direction==='rotate')h.title='拖动旋转，按住 Shift 每次旋转 15°'
    else{
     const [dx,dy]=handleDirections[direction]
     h.style.left=(dx+1)*50+'%';h.style.top=(dy+1)*50+'%'
     h.title=kind==='text'&&dy===0?'调整文本框宽度':'拖动调整大小'
    }
    h.onpointerdown=e=>beginTransform(e,direction)
    selectionBox.append(h)
   }
  }
 }
 const scale=stage.getBoundingClientRect().width/a.w
 for(const h of selectionBox.children){
  const d=h.dataset.handle
  if(d==='rotate'){
   const side=turnVector(0,-b.h/2-26/scale,b.angle)
   const inside=(x,y)=>x>8/scale&&x<a.w-8/scale&&y>8/scale&&y<a.h-8/scale
   const outside=!inside(b.cx+side.x,b.cy+side.y)
   h.classList.toggle('inside',outside)
   h.hidden=outside&&!inside(b.cx-side.x,b.cy-side.y)
  }else{
   const [dx,dy]=handleDirections[d]
   const dir=Math.round((Math.atan2(dy,dx)*180/Math.PI+b.angle)/45)
   h.style.cursor=['ew-resize','nwse-resize','ns-resize','nesw-resize'][((dir%4)+4)%4]
   h.hidden=(!dx&&b.w*scale<35)||(!dy&&b.h*scale<30)
  }
 }
}
function clearGuides(){
 for(const id of ['guideX','guideY','marquee','dragReadout'])$(id).hidden=true
}
function readout(text){
 $('dragReadout').textContent=text;$('dragReadout').hidden=false
}
function turnVector(x,y,angle){
 const c=Math.cos(radians(angle)),s=Math.sin(radians(angle))
 return {x:x*c-y*s,y:x*s+y*c}
}
function candidates(exclude){
 const xs=[0,a.w/2,a.w],ys=[0,a.h/2,a.h]
 const add=b=>{if(b){xs.push(b.l,b.cx,b.r);ys.push(b.t,b.cy,b.b)}}
 for(const art of assetsHere())if(!art.hidden&&!exclude.includes(art))add(geometry.get(art))
 if(!isRealtime(item())){
  const st=stage.getBoundingClientRect()
  for(const el of layers)if(!el.hidden){
   const r=el.getBoundingClientRect()
   if(r.width&&r.height)add(boundsOf((r.left-st.left+r.width/2)*a.w/st.width,(r.top-st.top+r.height/2)*a.h/st.height,r.width*a.w/st.width,r.height*a.h/st.height))
  }
 }
 if(gridEnabled)for(let n=1;n<20;n++){xs.push(n*a.w/20);ys.push(n*a.h/20)}
 return {xs,ys}
}
function smartSnap(id,values,targets,limit){
 let delta=0,best=limit,guide
 for(const target of targets)for(const value of values){
  const diff=target-value
  if(Math.abs(diff)<best){delta=diff;best=Math.abs(diff);guide=target}
 }
 const node=$(id)
 node.hidden=guide===undefined
 if(!node.hidden){
  if(id==='guideX')node.style.left=pctX(guide)
  else node.style.top=pctY(guide)
 }
 return delta
}
function beginPointer(e,move,finish=()=>{},click=()=>{},undo=true){
 if(showing||pointerSession||e.button!==0&&e.button!==1)return
 e.preventDefault()
 const page=item(),startX=e.clientX,startY=e.clientY,id=e.pointerId,owner=e.currentTarget
 let moved=false
 const run=event=>{
  if(event.pointerId!==id)return
  if(page!==item()||showing){end(null,true);return}
  const dx=event.clientX-startX,dy=event.clientY-startY
  if(!moved&&Math.hypot(dx,dy)<2.5)return
  if(!moved){
   if(undo)remember()
   try{owner.setPointerCapture(id)}catch{}
   moved=true
  }
  move(event,dx,dy)
 }
 const end=(event,cancel=false)=>{
  if(event?.pointerId!==undefined&&event.pointerId!==id)return
  window.removeEventListener('pointermove',run)
  window.removeEventListener('pointerup',done)
  window.removeEventListener('pointercancel',abort)
  window.removeEventListener('blur',abort)
  pointerSession=null
  try{if(owner.hasPointerCapture(id))owner.releasePointerCapture(id)}catch{}
  clearGuides()
  if(page!==item()||showing)return
  if(moved){finish(cancel);if(undo)scheduleDraft()}
  else if(!cancel)click()
 }
 const done=event=>end(event),abort=()=>end(null,true)
 pointerSession={abort}
 window.addEventListener('pointermove',run)
 window.addEventListener('pointerup',done)
 window.addEventListener('pointercancel',abort)
 window.addEventListener('blur',abort)
}
function originalTransforms(arts){
 return arts.map(art=>({art,p:{...artPose(art)},box:geometry.get(art),size:art.size}))
}
function resetTransforms(entries){
 for(const {art,p,size} of entries){
  art.poses[a.w+'/'+a.h]={...p}
  if(art.kind==='text')art.size=size
 }
 arrangeArt()
}
function beginArtDrag(e,art){
 if(showing||document.fullscreenElement||art.lock||e.target.isContentEditable||e.button!==0||pointerSession)return
 e.preventDefault();document.activeElement?.blur()
 const additive=e.shiftKey||e.ctrlKey||e.metaKey
 if(additive){toggleMember(art);if(!chosen().includes(art))return}
 else if(!chosen().includes(art))chooseAssets([art])
 const arts=chosen()
 if(!arts.length||arts.some(x=>x.lock||x.hidden))return
 const origin=originalTransforms(arts),box=unionBounds(arts),r=stage.getBoundingClientRect()
 const {xs,ys}=candidates(arts)
 beginPointer(e,(m,dx,dy)=>{
  let x=dx*a.w/r.width,y=dy*a.h/r.height
  if(snapEnabled&&!m.altKey){
   const range=4*a.w/r.width
   x+=smartSnap('guideX',[box.cx+x,box.l+x,box.r+x],xs,range)
   y+=smartSnap('guideY',[box.cy+y,box.t+y,box.b+y],ys,range)
  }else clearGuides()
  const [mx,my]=moveDelta(arts,box,x,y)
  if(mx!==x)$('guideX').hidden=true
  if(my!==y)$('guideY').hidden=true
  for(const entry of origin)Object.assign(artPose(entry.art),{x:entry.p.x+mx*100/a.w,y:entry.p.y+my*100/a.h})
  arrangeArt();readout('X '+Math.round(box.l+mx)+'　Y '+Math.round(box.t+my))
 },cancel=>{if(cancel)resetTransforms(origin)},()=>{
  if(!additive&&arts.length>1&&splitUnits(arts).length>1)chooseAssets([art])
 })
}
function beginTransform(e,direction){
 const arts=chosen()
 if(e.button!==0||showing||!arts.length||arts.some(x=>x.lock||x.hidden))return
 document.activeElement?.blur()
 const entries=originalTransforms(arts),many=arts.length>1,first=entries[0]
 const b=many?unionBounds(arts):first.box,r=stage.getBoundingClientRect()
 const from=relativePoint(e,r),start=Math.atan2(from.y-b.cy,from.x-b.cx)
 beginPointer(e,(m,dx,dy)=>{
  if(direction==='rotate'){
   const pt=relativePoint(m,r)
   let angle=b.angle+(Math.atan2(pt.y-b.cy,pt.x-b.cx)-start)*180/Math.PI
   if(m.shiftKey)angle=Math.round(angle/15)*15
   else if(!m.altKey&&Math.abs(angle-Math.round(angle/90)*90)<2)angle=Math.round(angle/90)*90
   Object.assign(artPose(first.art),first.p,{angle:normAngle(angle)})
   arrangeArt();readout(angleOf(artPose(first.art))+'°');return
  }
  const [sx,sy]=handleDirections[direction],delta=turnVector(dx*a.w/r.width,dy*a.h/r.height,-b.angle)
  let fx=sx?Math.max(.01,(b.w+delta.x*sx)/b.w):1,fy=sy?Math.max(.01,(b.h+delta.y*sy)/b.h):1
  const proportional=many||!first.art.kind||first.art.kind==='text'&&sy!==0||m.shiftKey&&sx&&sy
  if(proportional){
   const k=(b.w*b.w*fx+b.h*b.h*fy)/(b.w*b.w+b.h*b.h)
   const min=Math.max(.01,...entries.map(({art,p,size})=>art.kind==='text'?Math.max(3/p.w,8/size):art.kind==='shape'?Math.max(1/p.w,.3/p.h):Math.min(1,widthLimit(art))/p.w))
   const max=Math.min(...entries.map(({art,p,size})=>Math.min(widthLimit(art)/p.w,art.kind==='text'?400/size:art.kind==='shape'?extentLimit(art)/p.h:Infinity)))
   const pageLimit=many?Math.max(1,Math.min((sx>0?a.w-b.l:b.r)/b.w,(sy>0?a.h-b.t:b.b)/b.h)):Infinity
   fx=fy=clamp(k,min,Math.min(max,pageLimit))
  }else{
   fx=clamp(fx,(first.art.kind==='text'?3:1)/first.p.w,extentLimit(first.art)/first.p.w)
   if(first.art.kind==='shape')fy=clamp(fy,.3/first.p.h,extentLimit(first.art)/first.p.h)
  }
  const shift=turnVector(sx*b.w*(fx-1)/2,sy*b.h*(fy-1)/2,b.angle)
  for(const {art,p,box,size} of entries){
   const next=artPose(art)
   const cx=b.cx+shift.x+(box.cx-b.cx)*fx,cy=b.cy+shift.y+(box.cy-b.cy)*fy
   Object.assign(next,rawPosition(cx,cy),{w:p.w*fx})
   if(art.kind==='shape')next.h=p.h*fy
   if(art.kind==='text'&&proportional){
    art.size=clamp(Math.round(size*fx),8,400)
    if(!many)$('freeSize').value=art.size
   }
  }
  arrangeArt()
  const result=many?unionBounds(arts):geometry.get(first.art)
  readout(Math.round(result.w)+' × '+Math.round(result.h)+' px')
 },cancel=>{if(cancel){resetTransforms(entries);assetPanel()}})
}
function rotateObjects(degrees){
 const arts=chosen()
 if(!arts.length||arts.some(x=>x.lock||x.hidden)||showing)return
 remember()
 const center=unionBounds(arts)
 for(const art of arts){
  const p=artPose(art),b=geometry.get(art)
  const v=turnVector(b.cx-center.cx,b.cy-center.cy,degrees)
  Object.assign(p,rawPosition(center.cx+v.x,center.cy+v.y),{angle:normAngle(angleOf(p)+degrees)})
 }
 arrangeArt();scheduleDraft()
}

stage.addEventListener('pointerdown',e=>{
 if(showing||e.button!==0||pointerSession||e.target.closest('.art,[data-layer]'))return
 document.activeElement?.blur()
 const rect=stage.getBoundingClientRect(),from=relativePoint(e,rect)
 const keep=e.shiftKey||e.metaKey||e.ctrlKey,initial=keep?chosen():[]
 let matched=initial
 beginPointer(e,m=>{
  const pt=relativePoint(m,rect)
  const x=clamp(pt.x,0,a.w),y=clamp(pt.y,0,a.h)
  const l=Math.min(from.x,x),t=Math.min(from.y,y),r=Math.max(from.x,x),b=Math.max(from.y,y)
  const marquee=$('marquee');marquee.hidden=false
  Object.assign(marquee.style,{left:pctX(l),top:pctY(t),width:pctX(r-l),height:pctY(b-t)})
  const hits=assetsHere().filter(art=>{
   const box=geometry.get(art)
   return box&&!art.lock&&!art.hidden&&box.l<=r&&box.r>=l&&box.t<=b&&box.b>=t
  })
  matched=[...new Set([...initial,...hits.flatMap(clusterFor)])]
  readout('框选 '+matched.length+' 个对象')
 },cancel=>{
  if(cancel)return
  if(matched.length)chooseAssets(matched,false)
  else deselectCanvas()
 },()=>{if(!keep)deselectCanvas()},false)
})
// Native title slots still honor the safe area for each slide type.
layers.forEach((el,i)=>{
 el.onpointerdown=e=>{
  if(showing||document.fullscreenElement||e.target.isContentEditable||e.button!==0||pointerSession)return
  document.activeElement?.blur();selectText(i,e.target)
  const r=stage.getBoundingClientRect(),origin=pos()[i].slice()
  beginPointer(e,(m,dx,dy)=>{
   const x=origin[0]+100*dx/r.width,y=origin[1]+100*dy/r.height
   const center=snapEnabled&&!m.altKey&&Math.abs(x-50)*r.width/100<4
   pos()[i]=[center?50:x,y];layout()
   $('guideX').hidden=!center||pos()[i][0]!==50;$('guideX').style.left='50%'
  },cancel=>{if(cancel){pos()[i]=origin;layout()}})
 }
})
function editTitleOnStage(key){
 const spec={event:['customTitle','event','name'],main:['theme','title','t'],sub:['prize','sub','u']}[key]
 if(showing||!spec||isRealtime(item()))return
 const [id,field,prop]=spec,el=$(id),input=$(field),data=key==='event'?a:item()
 if(el.hidden||el.isContentEditable||layers[fields[key][1]].hidden)return
 selectText(fields[key][1],el)
 const initial=data[prop]
 remember()
 el.contentEditable='plaintext-only';el.focus({preventScroll:true})
 getSelection().selectAllChildren(el)
 el.onkeydown=e=>{
  e.stopPropagation()
  if(e.isComposing)return
  if(e.key==='Enter'||e.key==='Escape'){
   e.preventDefault()
   if(e.key==='Escape')input.value=data[prop]=initial
   el.blur()
  }
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='b'){e.preventDefault();applyFontPatch({bold:!(styleOf(key).bold??true)})}
 }
 el.oninput=()=>{
  input.value=data[prop]=el.innerText.replace(/[\r\n]+/g,' ').slice(0,input.maxLength)
  layout();renderFlowList()
 }
 el.onblur=()=>{
  el.removeAttribute('contenteditable')
  el.onblur=el.onkeydown=el.oninput=null
  el.textContent=data[prop]
  if(data!==item()&&data!==a)return
  layers[0].hidden=item().heading==='none'||(item().heading==='text'&&!a.name)
  paintPeople(item());paintFonts();layout();renderFlowList();scheduleDraft()
 }
}
for(const [id,key] of [['customTitle','event'],['theme','main'],['prize','sub']])$(id).ondblclick=()=>editTitleOnStage(key)
function editLinkedField(){
 if(['event','main','sub'].includes(target))return editTitleOnStage(target)
 const el=target==='tag'?$('programNo'):$('peopleEditor').querySelector(target==='dept'?'.info label:nth-of-type(2) input':'.info input')
 if(el){openTab(0);el.focus();el.select()}
}
$('badge').ondblclick=()=>{if(!showing)editLinkedField()}
$('credits').ondblclick=e=>{
 if(showing)return
 const card=e.target.closest('.person')
 if(!card)return
 const index=Number(card.dataset.castIndex),row=$('peopleEditor').children[index]
 if(!row)return
 openTab(0)
 if(e.target.tagName==='IMG')row.querySelector('.photoButton').click()
 else{
  const input=row.querySelectorAll('.info input')[e.target.tagName==='SPAN'?1:0]
  input.focus();input.select()
 }
}
function setZoom(value,anchor){
 const z=clamp(Math.round(value*100)/100,.5,3)
 const viewport=canvasWrap.getBoundingClientRect(),before=stage.getBoundingClientRect()
 const x=anchor?anchor.clientX-viewport.left:viewport.width/2,y=anchor?anchor.clientY-viewport.top:viewport.height/2
 const relX=(viewport.left+x-before.left)/before.width,relY=(viewport.top+y-before.top)/before.height
 zoomFactor=z
 canvasWrap.classList.toggle('zoomed',z!==1);canvasWrap.classList.toggle('shrunk',z<1)
 canvasWrap.style.setProperty('--view-width',100*z+'%')
 canvasWrap.style.setProperty('--view-height',canvasWrap.clientWidth*a.h/a.w+'px')
 $('viewScale').textContent=$('zoomValue').textContent=Math.round(z*100)+'%'
 $('zoomMore').disabled=z>=3;$('zoomLess').disabled=z<=.5
 const after=stage.getBoundingClientRect()
 canvasWrap.scrollLeft=z>1?relX*after.width-x:0
 canvasWrap.scrollTop=z>1?relY*after.height-y:0
 if(!showing){drawSelection();syncRibbon()}
}
new ResizeObserver(()=>{
 if(zoomFactor!==1&&!showing)canvasWrap.style.setProperty('--view-height',canvasWrap.clientWidth*a.h/a.w+'px')
}).observe(canvasWrap)
$('zoomMore').onclick=()=>setZoom(zoomFactor+.25)
$('zoomLess').onclick=()=>setZoom(zoomFactor-.25)
$('zoomValue').onclick=$('zoomFit').onclick=()=>setZoom(1)
$('gridTool').onclick=()=>{
 gridEnabled=!gridEnabled;$('canvasGrid').hidden=!gridEnabled
 $('gridTool').setAttribute('aria-pressed',gridEnabled)
}
$('snapTool').onclick=()=>{
 snapEnabled=!snapEnabled;$('snapTool').setAttribute('aria-pressed',snapEnabled)
}
canvasWrap.addEventListener('wheel',e=>{
 if(showing||pointerSession||!(e.metaKey||e.ctrlKey))return
 e.preventDefault();setZoom(zoomFactor+(e.deltaY<0 ? .1 : -.1),e)
},{passive:false})
canvasWrap.addEventListener('pointerdown',e=>{
 if(showing||zoomFactor<=1||(!panKey&&e.button!==1))return
 e.stopPropagation()
 const x=canvasWrap.scrollLeft,y=canvasWrap.scrollTop
 beginPointer(e,(event,dx,dy)=>{
  canvasWrap.classList.add('panning')
  canvasWrap.scrollLeft=x-dx;canvasWrap.scrollTop=y-dy
 },()=>canvasWrap.classList.remove('panning'),()=>{},false)
},true)
function clearPan(){panKey=false;canvasWrap.classList.remove('panReady','panning')}
window.addEventListener('keyup',e=>{if(e.code==='Space')clearPan()})
window.addEventListener('blur',clearPan)

