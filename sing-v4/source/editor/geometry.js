// The same fixed geometry is used in the picker, slide and detached screen.
const shapeTypes={
 rect:['矩形'],round:['圆角矩形'],ellipse:['椭圆'],triangle:['三角形',[50,0,100,100,0,100]],
 diamond:['菱形',[50,0,100,50,50,100,0,50]],pentagon:['五边形',[50,0,100,39,81,100,19,100,0,39]],
 hexagon:['六边形',[24,0,76,0,100,50,76,100,24,100,0,50]],star:['五角星',[50,0,62,35,100,37,70,60,81,100,50,77,19,100,30,60,0,37,38,35]],
 arrowRight:['右箭头',[0,28,60,28,60,0,100,50,60,100,60,72,0,72]],arrowLeft:['左箭头',[100,28,40,28,40,0,0,50,40,100,40,72,100,72]],
 arrowUp:['上箭头',[0,42,50,0,100,42,70,42,70,100,30,100,30,42]],
 doubleArrow:['双向箭头',[0,50,27,0,27,29,73,29,73,0,100,50,73,100,73,71,27,71,27,100]],
 slant:['平行四边形',[20,0,100,0,80,100,0,100]],trapezoid:['梯形',[20,0,80,0,100,100,0,100]],
 bubble:['对话框',[0,0,100,0,100,75,47,75,22,100,22,75,0,75]],line:['直线']
}
const cropTypes={original:['原始比例',0],wide:['宽屏 16∶9',16/9],normal:['横向 4∶3',4/3],square:['正方形 1∶1',1],portrait:['竖向 3∶4',3/4],circle:['圆形',1]}
const strokeWeights=[0,1,2,3,4,6,8,12,16,24]
const pictureRatio=art=>art.crop==='frame'&&art.frame||cropTypes[art.crop]?.[1]||art.aspect
function selectCrop(id,art){
 const select=$(id),frame=select.querySelector('option[value="frame"]')
 if(art.frame&&!frame)select.add(new Option('PPT 原框','frame'),0)
 if(!art.frame)frame?.remove()
 select.value=art.crop||'original'
}
const shapeName=art=>shapeTypes[art.shape]?.[0]||'矩形'
const angleOf=p=>Number.isFinite(p.angle)?p.angle:0
const normAngle=n=>Math.round(((((n+180)%360)+360)%360-180)*10)/10
const radians=degrees=>degrees*Math.PI/180
function shapeSVG(kind,w,h,fill,stroke='#0c3996',thickness=0){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg')
 const W=Math.max(.01,w),H=Math.max(.01,h)
 svg.setAttribute('viewBox','0 0 '+W+' '+H)
 svg.setAttribute('preserveAspectRatio','none')
 svg.setAttribute('aria-hidden','true')
 const points=shapeTypes[kind]?.[1]
 const edge=kind==='line'?0:Math.min(thickness,W*.82,H*.82),d=edge/2
 const x=W-edge,y=H-edge
 const node=document.createElementNS(ns,points?'polygon':kind==='ellipse'?'ellipse':'rect')
 if(points)node.setAttribute('points',points.map((n,i)=>d+n*(i%2?y:x)/100).join(' '))
 else{
  const attrs=kind==='ellipse'?{cx:W/2,cy:H/2,rx:x/2,ry:y/2}:{x:d,y:d,width:x,height:y,rx:kind==='round'?Math.min(21.6,x*.21,y*.21):0}
  for(const [key,v] of Object.entries(attrs))node.setAttribute(key,v)
 }
 node.setAttribute('fill',fill)
 if(edge){node.setAttribute('stroke',stroke);node.setAttribute('stroke-width',edge);node.setAttribute('stroke-linejoin','round')}
 svg.append(node)
 return svg
}
function miniShape(kind,color='#4c8af1'){
 const svg=shapeSVG(kind,40,kind==='line'?3:28,color)
 if(kind==='line'){svg.setAttribute('viewBox','0 -12.5 40 28')}
 return svg
}
for(const id of ['shapeKind','quickShape'])$(id).replaceChildren(...Object.entries(shapeTypes).map(([key,[name]])=>new Option(name,key)))
for(const id of ['cropMode','quickCrop'])$(id).replaceChildren(...Object.entries(cropTypes).map(([key,[name]])=>new Option(name,key)))
for(const id of ['strokeWidth','quickWeight'])$(id).replaceChildren(...strokeWeights.map(n=>new Option(n?n+' px':'无轮廓',String(n))))
const geometry=new WeakMap()
function artPose(art){
 const key=a.w+'/'+a.h
 art.poses??={}
 if(!art.poses[key]){
  const prev=Object.values(art.poses)[0]
  art.poses[key]=prev?{...prev}:{x:50,y:50,w:art.kind==='text'?42:art.kind==='shape'?24:Math.min(24,60*pictureRatio(art)*a.h/a.w),h:18}
 }
 return art.poses[key]
}
const extentLimit=art=>art.pptBleed?500:100
const widthLimit=art=>extentLimit(art)*(art.kind?1:Math.min(1,pictureRatio(art)*a.h/a.w))
function setStyle(art,el,p){
 const child=el.firstChild
 if(art.kind==='text'){
  if(!child.isContentEditable&&child.textContent!==art.text)child.textContent=art.text
  Object.assign(child.style,{
   fontFamily:familyOf(art.font),fontSize:(art.size/10.8)+'cqh',fontWeight:art.bold?'800':'400',
   textAlign:art.align,color:art.color,background:art.bg?art.fill:'transparent',
   borderRadius:art.bg?'.15em':'0',padding:art.bg?'.12em .28em':'0',
   textShadow:art.shadow?'0 .04em .12em #102c74b0':'none'
  })
  if(art.pptText){
   const {line,italic,underline,strike}=art.pptText
   Object.assign(child.style,{lineHeight:String(line),minHeight:line+'em',letterSpacing:'normal',
    fontStyle:italic?'italic':'normal',fontWeight:art.bold?'700':'400',
    textDecoration:[underline?'underline':'',strike?'line-through':''].join(' ').trim()||'none'})
  }
 }else if(art.kind==='shape'){
  child.style.height=p.h+'cqh'
  const width=p.w*a.w/a.h*10.8,height=p.h*10.8
  const signature=[art.shape,width,height,art.fill,art.stroke,art.weight].join(' ')
  if(child.shapeKey!==signature){
   child.shapeKey=signature
   child.replaceChildren(shapeSVG(art.shape,width,height,art.fill,art.stroke,art.weight))
  }
 }else{
  const cropped=!!cropTypes[art.crop]?.[1]||art.crop==='frame'&&!art.stretch
  child.style.height=p.w*a.w/a.h/pictureRatio(art)+'cqh'
  child.style.objectFit=cropped?'cover':'fill'
  child.style.objectPosition=(art.cropX??50)+'% '+(art.cropY??50)+'%'
  child.style.borderRadius=art.crop==='circle'?'50%':''
  // Retain the uncropped picture for the original-ratio option. Clip within the
  // in-flow frame so the selection handles and the detached projector agree.
  const clip=art.crop==='frame'&&art.pptCrop
  el.style.overflow=clip?'hidden':''
  child.style.transformOrigin=clip?'0 0':''
  if(clip){
   const sx=1/(1-clip.l-clip.r),sy=1/(1-clip.t-clip.b)
   const tx=art.flip?1+clip.l*sx:-clip.l*sx
   child.style.objectFit='fill'
   child.style.transform='translate('+100*tx+'%,'+(-100*clip.t*sy)+'%) scale('+(art.flip?-sx:sx)+','+sy+')'
  }else child.style.transform=art.flip?'scaleX(-1)':''
 }
 child.style.opacity=art.alpha/100
}
// All bounds use the actual slide's pixel coordinates. DOM zoom never changes saved positions.
function boundsOf(cx,cy,w,h,angle=0){
 const cos=Math.abs(Math.cos(radians(angle))),sin=Math.abs(Math.sin(radians(angle)))
 const width=w*cos+h*sin,height=w*sin+h*cos
 return {cx,cy,w,h,angle,width,height,l:cx-width/2,r:cx+width/2,t:cy-height/2,b:cy+height/2}
}
function unionBounds(objects){
 const boxes=objects.map(art=>geometry.get(art)).filter(Boolean)
 if(!boxes.length)return null
 const l=Math.min(...boxes.map(b=>b.l)),r=Math.max(...boxes.map(b=>b.r)),t=Math.min(...boxes.map(b=>b.t)),b=Math.max(...boxes.map(b=>b.b))
 return boundsOf((l+r)/2,(t+b)/2,r-l,b-t)
}
// The stage itself clips full-width presentations. For letterboxed pages, map
// the original slide edges into the rotated layer's own coordinates as well.
function slideClip(bleed,b){
 if(!bleed||(!bleed.x&&!bleed.y)||!b.w||!b.h)return ''
 const l=bleed.x*a.w/100,t=bleed.y*a.h/100,r=a.w-l,d=a.h-t
 return 'polygon('+[[l,t],[r,t],[r,d],[l,d]].map(([x,y])=>{
  const local=turnVector(x-b.cx,y-b.cy,-b.angle)
  return (50+100*local.x/b.w)+'% '+(50+100*local.y/b.h)+'%'
 }).join(',')+')'
}
function moveDelta(arts,b,dx,dy){
 if(arts.every(art=>art.pptBleed))return [dx,dy]
 return [clamp(dx,Math.min(0,-b.l),Math.max(0,a.w-b.r)),clamp(dy,Math.min(0,-b.t),Math.max(0,a.h-b.b))]
}
function placeArt(art,el,i){
 if(!el)return
 const p=artPose(art),max=widthLimit(art),min=item().pptPage?Math.min(.05,max):art.kind==='text'?3:Math.min(1,max)
 p.w=clamp(p.w,min,max)
 if(art.kind==='shape')p.h=clamp(p.h??18,.3,extentLimit(art))
 el.style.width=p.w+'%'
 setStyle(art,el,p)
 const w=p.w*a.w/100,angle=angleOf(p)
 let h=art.kind==='shape'?p.h*a.h/100:art.kind==='text'?0:w/pictureRatio(art)
 if(art.kind==='text'){
  const scale=a.h/Math.max(1,stage.getBoundingClientRect().height)
  const measuredHeight=()=>parseFloat(getComputedStyle(el).height)*scale||art.size*a.h/1080
  h=measuredHeight()
  let fontSize=art.size
  for(let n=0;n<5&&h>a.h;n++){
   fontSize*=.98*a.h/h
   el.firstChild.style.fontSize=fontSize/10.8+'cqh'
   h=measuredHeight()
  }
 }
 const raw=boundsOf(0,0,w,h,angle)
 const bleed=art.pptBleed
 const fit=bleed?1:Math.min(1,a.w/raw.width,a.h/raw.height)
 const halfX=raw.width*fit*50/a.w,halfY=raw.height*fit*50/a.h
 const minX=bleed?bleed.x-halfX+Math.min(halfX,.01):halfX
 const minY=bleed?bleed.y-halfY+Math.min(halfY,.01):halfY
 p.x=clamp(p.x,minX,100-minX);p.y=clamp(p.y,minY,100-minY)
 const box=boundsOf(p.x*a.w/100,p.y*a.h/100,w*fit,h*fit,angle)
 box.fit=fit
 geometry.set(art,box)
 el.style.clipPath=slideClip(bleed,box)
 el.classList.toggle('back',!!art.back);el.classList.toggle('locked',!!art.lock)
 el.style.left=p.x+'%';el.style.top=p.y+'%';el.style.visibility=art.hidden?'hidden':''
 el.style.transform='translate(-50%,-50%) rotate('+angle+'deg) scale('+fit+')'
 if(i!==selected||showing)return
 $('artSize').max=max;$('artSize').min=min;$('artSize').value=p.w
 $('artSize').disabled=$('centerArt').disabled=$('shapeHeight').disabled=$('artAngle').disabled=$('rotateRight').disabled=!!art.lock
 $('artValue').textContent=p.w.toFixed(1)+'%'
 $('artAlpha').value=art.alpha;$('alphaValue').textContent=art.alpha+'%'
 if(document.activeElement!==$('artAngle'))$('artAngle').value=angle
 if(art.kind==='shape'){$('shapeHeight').max=extentLimit(art);$('shapeHeight').value=p.h;$('heightValue').textContent=p.h.toFixed(1)+'%'}
 for(const key of ['x','y']){
  const input=$('art'+key),min=key==='x'?minX:minY
  input.min=min;input.max=100-min;input.value=p[key];input.disabled=!!art.lock
  $('artO'+key).textContent=p[key].toFixed(1)+'%'
 }
}
function arrangeArt(){
 const nodes=stage.querySelectorAll('.art')
 ;(item().assets||[]).forEach((art,i)=>placeArt(art,nodes[i],i))
 if(!showing&&!replaying){drawSelection();syncRibbon()}
}
function paintAssets(q){
 stage.querySelectorAll('.art').forEach(el=>el.remove())
 ;(q.assets||[]).forEach((art,i)=>{
  const el=document.createElement('div'),body=art.kind?document.createElement('div'):new Image()
  el.className='art'
  if(art.kind==='text'){
   el.classList.add('textBox');body.className='textbox'
   el.ondblclick=e=>{
    if(art.lock||showing||body.isContentEditable||e.shiftKey||e.metaKey||e.ctrlKey)return
    chooseAssets([art],false);editOnStage(art,el)
   }
  }else if(!art.kind){body.src=art.src;body.alt='';body.draggable=false}
  else body.className='shapeBody'
  el.append(body);stage.append(el)
  el.onpointerdown=e=>beginArtDrag(e,art)
 })
}

