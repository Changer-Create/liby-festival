// PPT pages use ordinary activity items and layers. The parser is needed only at import.
const pptDialog=$('pptDialog'),pptInput=$('pptFile')
let pptEngineLoading
async function loadPptEngine(){
 if(typeof eventStagePptEngine!=='function'){
  pptEngineLoading??=new Promise((resolve,reject)=>{
   const script=document.createElement('script')
   script.src='./ppt/engine-0.8.0.js'
   script.onload=resolve
   script.onerror=()=>{pptEngineLoading=null;script.remove();reject(Error('导入组件未加载，请检查页面文件或网络后重试。'))}
   document.head.append(script)
  })
  await pptEngineLoading
 }
 // Both functions are application code, independent of the selected file.
 const code='('+pptWorker.toString()+')('+eventStagePptEngine.toString()+')'
 const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
 try{return new Worker(url)}finally{URL.revokeObjectURL(url)}
}
function pptFont(families){
 const aliases={'等线':'ya',dengxian:'ya','微软雅黑':'ya','微软雅黑 light':'ya','microsoft yahei ui':'ya',
  '黑体':'wh','宋体':'ws','新宋体':'ws','楷体':'wk','仿宋':'fang','苹方-简':'ping','思源黑体':'sans','思源宋体':'serifSC',
  calibri:'arial',aptos:'arial','aptos display':'arial','helvetica neue':'arial',helvetica:'arial'}
 for(const face of families||[]){
  const name=face.trim().toLowerCase()
  const key=Object.keys(fonts).find(id=>fonts[id][1].toLowerCase()===name||fonts[id][0].toLowerCase()===name)
  if(key)return key
  if(Object.hasOwn(aliases,name))return aliases[name]
 }
 return 'sans'
}
function pptFit(paper,plan){
 const scale=Math.min(plan.w/paper.width,plan.h/paper.height)
 return {x:(1-paper.width*scale/plan.w)/2,y:(1-paper.height*scale/plan.h)/2,
  sx:scale/plan.w,sy:scale/plan.h,ratio:plan.w/plan.h,key:plan.w+'/'+plan.h}
}
async function pptPicture(layer,fit,isBackground=false){
 // SVG is an intermediate image only. Never insert its XML in a document or a saved plan.
 const image=new Image()
 const w=layer.w*fit.sy*1620,h=layer.h*fit.sy*1620
 if(layer.svg){
  const size=' width="'+Math.max(1,Math.round(Math.min(4096,w)))+'" height="'+Math.max(1,Math.round(Math.min(4096,h)))+'"'
  image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(layer.svg.replace('<svg ','<svg'+size+' '))
 }else{
  if(!/^data:image\/(?:png|jpe?g|webp|gif|bmp|svg\+xml|tiff?);base64,/i.test(layer.src||''))throw Error('图片类型无法识别。')
  image.src=layer.src
 }
 await image.decode()
 const aspect=image.naturalWidth/image.naturalHeight
 if(!isBackground&&/^data:image\/(?:png|jpeg|webp);base64,/i.test(layer.src)&&
    layer.src.length<1400000&&image.naturalWidth*image.naturalHeight<=6000000)return {src:layer.src,aspect}
 const canvas=document.createElement('canvas')
 const W=isBackground?fit.ratio*1620:layer.svg?w:image.naturalWidth
 const H=isBackground?1620:layer.svg?h:image.naturalHeight
 const shrink=Math.min(1,3840/Math.max(W,H),Math.sqrt(5500000/(W*H)))
 canvas.width=Math.max(1,Math.round(W*shrink));canvas.height=Math.max(1,Math.round(H*shrink))
 const ctx=canvas.getContext('2d')
 if(!ctx)throw Error('没有足够的内存处理图片。')
 if(isBackground){
  ctx.fillStyle='#111827';ctx.fillRect(0,0,canvas.width,canvas.height)
  const x=fit.x*canvas.width,y=fit.y*canvas.height
  ctx.drawImage(image,x,y,canvas.width-x*2,canvas.height-y*2)
 }else ctx.drawImage(image,0,0,canvas.width,canvas.height)
 const src=canvas.width*canvas.height<120000?canvas.toDataURL():canvas.toDataURL('image/webp',.94)
 canvas.width=canvas.height=0
 if(!/^data:image\/(png|jpeg|webp);base64,/.test(src))throw Error('图片生成失败。')
 return {src,aspect:W/H}
}
async function pptPage(raw,index,paper,fit,signal){
 const q={...make(0,'',''),heading:'none',logo:false,label:'PPT 第 '+index+' 页',pptPage:index,
  notes:raw.notes,skip:raw.skip,assets:[],fit:'contain'}
 const warnings=new Set(raw.warnings)
 if(!raw.svg&&Math.max(fit.x,fit.y)<.0001)q.solid=raw.solid
 else{
  const svg=raw.svg||'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none"><rect width="100" height="100" fill="'+raw.solid+'"/></svg>'
  q.bg=(await pptPicture({svg,w:paper.width,h:paper.height},fit,true)).src
 }
 for(const [i,layer] of raw.layers.entries()){
  signal.throwIfAborted()
  const pose={x:100*(fit.x+layer.x*fit.sx),y:100*(fit.y+layer.y*fit.sy),
   w:100*layer.w*fit.sx,h:100*layer.h*fit.sy,angle:normAngle(layer.angle)}
  const item={alpha:clamp(layer.alpha??100,0,100),poses:{[fit.key]:pose},lock:false,back:false}
  if(layer.bleed)item.pptBleed={x:Math.max(0,100*fit.x),y:Math.max(0,100*fit.y)}
  if(layer.kind==='text'){
   const size=clamp(layer.size*fit.sy*1080,8,400)
   q.assets.push({...item,kind:'text',text:layer.text,font:pptFont(layer.fonts),size:+size.toFixed(2),
    bold:layer.bold,align:layer.align,color:layer.color,bg:false,shadow:false,fill:'#132860',
    pptText:{line:clamp(layer.line,.8,3),italic:layer.italic,underline:layer.underline,strike:layer.strike}})
  }else if(layer.kind==='shape'){
   q.assets.push({...item,kind:'shape',shape:layer.shape,fill:layer.fill,stroke:'#123b8c',weight:0})
  }else{
   try{
    const data=await pptPicture(layer,fit)
    const frame=layer.w/layer.h
    if(layer.crop)item.pptCrop=layer.crop
    q.assets.push({...item,...data,name:layer.name||'PPT 图片 '+(i+1),flip:!!layer.flip,
     frame,crop:'frame',stretch:Math.abs(data.aspect-frame)>.001,cropX:50,cropY:50})
   }catch{warnings.add('有图片无法读取')}
  }
 }
 if(warnings.size)q.pptWarning=Array.from(warnings).join('。')+'。'
 return q
}
async function importPpt(file){
 if(!file||showing||binding||document.querySelector('dialog[open]')||document.fullscreenElement)return
 closeCanvasMenu();pointerSession?.abort()
 const plan=a,anchor=item(),pages=[],controller=new AbortController(),{signal}=controller
 const status=$('pptStatus'),progress=$('pptProgress'),hint=$('pptHint'),stop=$('pptStop')
 let worker,watch,bytes=0
 const fail=reason=>{
  if(signal.aborted)return
  controller.abort();worker?.terminate();clearTimeout(watch)
  status.textContent='未导入 PPT';hint.textContent=reason+' 原活动未更改。'
  progress.hidden=true;stop.textContent='知道了'
 }
 const cancel=()=>{
  controller.abort();worker?.terminate();clearTimeout(watch)
  pptDialog.close()
 }
 const guard=()=>{clearTimeout(watch);watch=setTimeout(()=>fail('处理超时，请压缩图片或拆分文稿后重试。'),90000)}
 status.textContent='正在读取 PPT';$('pptName').textContent=file.name
 progress.hidden=false;progress.removeAttribute('value')
 hint.textContent='仅在本机处理。各页将插入第 '+(plan.index+1)+' 个环节后。'
 stop.textContent='取消导入';stop.onclick=cancel
 pptDialog.oncancel=e=>{e.preventDefault();cancel()}
 pptDialog.showModal()
 if(!/\.pptx?$/i.test(file.name)||!file.size)return fail('请选择非空的 .ppt 或 .pptx 文件。')
 if(file.size>100*1024*1024)return fail('文件超过 100 MB，请压缩图片或分批导入。')
 try{
  guard()
  worker=await loadPptEngine()
  if(signal.aborted){worker.terminate();return}
  let paper,fit
  worker.onerror=e=>{e.preventDefault();fail('导入组件运行失败，请重新打开控台后再试。')}
  worker.onmessageerror=()=>fail('无法读取页面数据。')
  worker.onmessage=async({data})=>{
   if(signal.aborted)return
   guard()
   try{
    if(data.error)return fail(data.error)
    if(data.total){
     paper=data;fit=pptFit(data,plan)
     progress.max=data.total;progress.value=0
    }else{
     const page=await pptPage(data.result,data.index,paper,fit,signal)
     if(signal.aborted)return
     bytes+=(page.bg?.length||0)+page.assets.reduce((n,x)=>n+(x.src?.length||0),0)
     if(bytes>160*1024*1024)return fail('导入后的图片数据过大，请压缩图片或分批导入。')
     pages.push(page);progress.value=data.index
    }
    if(pages.length<paper.total){
     status.textContent='正在导入第 '+(pages.length+1)+' / '+paper.total+' 页'
     worker.postMessage({next:true})
     return
    }
    if(plan!==a||!plan.items.includes(anchor)||showing||binding||fit.key!==a.w+'/'+a.h)return fail('活动或画布已切换，请重新导入。')
    const at=plan.items.indexOf(anchor)+1,affected=pages.filter(p=>p.pptWarning).length
    remember()
    plan.items.splice(at,0,...pages)
    try{go(at)}catch(err){
     plan.items.splice(at,pages.length);go(at-1)
     throw err
    }
    scheduleDraft()
    cancel()
    notify('已导入 '+pages.length+' 页'+(affected?'，其中 '+affected+' 页有兼容提示，请检查「内容」。':'，可一次撤销'))
   }catch{fail('第 '+(pages.length+1)+' 页转换失败，请检查页面和图片。')}
  }
  worker.postMessage({file})
 }catch(err){fail(err.message||'无法使用 PPT 导入组件。')}
}
function showPptInfo(q){
 const isPpt=!!q.pptPage
 $('pptPanel').hidden=!isPpt
 $('contentLabel').hidden=$('title').closest('label').hidden=isPpt
 if(!isPpt)return
 $('subField').hidden=true
 $('pptTitle').textContent='PPT · 第 '+q.pptPage+' 页'
 $('pptLayers').hidden=!q.assets?.length
 $('pptDetail').textContent=q.pptWarning||''
 $('pptDetail').hidden=!q.pptWarning
}
$('pptLayers').onclick=()=>openTab(2)
$('importPpt').onclick=$('addPpt').onclick=()=>pptInput.click()
pptInput.onchange=()=>{
 const file=pptInput.files[0];pptInput.value=''
 importPpt(file)
}
