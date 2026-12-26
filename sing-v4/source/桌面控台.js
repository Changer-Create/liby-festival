// Only the compiled-in local console can send commands. A saved show is data.
const sendHost=(op,fields={})=>window.host.send({op,...fields})
const device=document.createElement('select')
device.id='device'
device.onchange=()=>{device.dataset.manual='yes';device.title=device.selectedOptions[0]?.textContent||''}
device.setAttribute('aria-label','放映屏幕')
device.style.cssText='width:auto;max-width:240px'
let outputProblem='',liveOutput=false,liveDisplayId='',displayName='',frameSerial=0,renderedPage=-1
const displayHint=document.createElement('div')
displayHint.id='displayHint';displayHint.className='editonly'
displayHint.hidden=true;displayHint.setAttribute('role','status')
document.querySelector('header').after(displayHint)
function applyDisplays(devices){
 displayHint.hidden=devices.length!==1
 displayHint.textContent='仅检测到一块屏幕 · 可点「仅预演」保留控台。接入外屏并选择扩展显示后，右上角可选择放映屏幕。'
 const old=device.value
 device.replaceChildren(...devices.map(d=>new Option(d.label,d.id)))
 // The projector stays pinned until Stop, even if the operator moves the desk
 // window or the OS reorders the available displays while a show is running.
 if(liveOutput&&devices.some(d=>d.id===liveDisplayId))device.value=liveDisplayId
 else if(device.dataset.manual&&devices.some(d=>d.id===old))device.value=old
 else{
  delete device.dataset.manual
  device.value=(devices.find(d=>d.external)||devices[0])?.id||''
 }
 device.title=device.selectedOptions[0]?.textContent||''
 $('start').disabled=$('current').disabled=!device.value
}
function sendSlide(start=false){
 if(!showing||(!liveOutput&&!start))return
 renderedPage=-1
 if(start){
  if(!device.value){notify('未检测到可用的放映屏幕，请重新接入。');return}
  if(draftTimer)saveDraft(draftSerial)
  liveDisplayId=device.value;liveOutput=true;device.disabled=true
  displayName=device.selectedOptions[0]?.textContent||''
 }
 const frame=publicSlide()
 frame.style.width='min(100vw, '+(100*a.w/a.h)+'vh)'
 outputProblem=''
 const serial=++frameSerial
 updateStatus()
 sendHost(start?'start':'frame',{display:liveDisplayId,html:blackout?'':frame.outerHTML,black:blackout,page:a.index,serial})
}
function frameFailed(data){
 if(data.serial!==frameSerial||!showing||!liveOutput)return
 priorBlack=false;pauseTimer('画面异常 · 已暂停')
 outputProblem='未切入第 '+(a.index+1)+' 页 · '+(data.black?'保持黑屏':data.previous>=0?'仍在放映第 '+(data.previous+1)+' 页':'已显示备用画面')
 updateStatus()
 notify('请核对图片或连接，再输入页码回车重试。')
}
function frameAck(serial,n){
 if(serial!==frameSerial||!showing||!liveOutput)return
 renderedPage=n;updateStatus()
}
function outputLost(msg){
 liveOutput=false;liveDisplayId='';device.disabled=false;renderedPage=-1;frameSerial++;priorBlack=false
 if(showing){pauseTimer('输出已中断');updateStatus()}
 if(msg)notify(msg)
}
function stopOutput(){
 if(!liveOutput)return
 liveOutput=false;liveDisplayId='';device.disabled=false;frameSerial++
 sendHost('stop')
}
function controlKey(key){
 if(!showing)return
 if(key==='Escape'){if(digits){digits='';$('pageNo').value='';return}finish();return}
 keys({key,preventDefault(){},target:document.body})
}
async function readPlan(text,silent=false){
 try{
  const match=text.match(/<script type="application\/json" id="saved">([\s\S]*?)<\/script>/)
  const data=JSON.parse(match?match[1]:text)
  if(!data||!Array.isArray(data.items)||data.items.length===0||typeof data.name!=='string'||!Number.isSafeInteger(data.w)||!Number.isSafeInteger(data.h)||data.h<=0||data.w/data.h<1.25||data.w/data.h>4)throw Error()
  const photo=v=>typeof v==='string'&&/^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(v)?v:''
  const textOf=v=>typeof v==='string'?v:''
  const solid=v=>/^#[0-9a-f]{6}$/i.test(textOf(v))?v:''
  const items=data.items.map(raw=>{
   if(!raw||![0,1,2,3,4].includes(raw.k))throw Error()
   const q=make(raw.k,textOf(raw.t),textOf(raw.u))
   if([1,2].includes(q.k)&&/^[a-f0-9]{32}$/.test(raw.group))q.group=raw.group
   q.solid=solid(raw.solid);q.poster=!!raw.poster;q.hideMark=!!raw.hideMark
   q.seconds=Number.isInteger(raw.seconds)&&raw.seconds>0?clamp(raw.seconds,1,3600):0
   if(typeof raw.hold==='boolean')q.hold=raw.hold
   if(q.k===3){
    q.programNo=textOf(raw.programNo);q.category=textOf(raw.category)
    if(Array.isArray(raw.people)&&raw.people.length)q.people=raw.people.map(p=>({...person(textOf(p?.name),textOf(p?.department)),photo:photo(p?.photo)}))
   }
   if(raw.styles){
    q.styles={}
    for(const key of Object.keys(fields)){
     const st=raw.styles[key]
     if(!st)continue
     const style=q.styles[key]={}
     if(Object.hasOwn(fonts,st.font))style.font=st.font
     if(typeof st.bold==='boolean')style.bold=st.bold
     if(Number.isFinite(st.scale))style.scale=clamp(st.scale,40,150)
     if(/^#[0-9a-f]{6}$/i.test(textOf(st.color)))style.color=st.color
    }
   }
   if(Array.isArray(raw.assets))q.assets=raw.assets.map(art=>{
    const src=photo(art.src),poses={}
    const shape=art.kind==='shape',label=art.kind==='text'
    if(!shape&&!label&&(!src||!Number.isFinite(art.aspect)||art.aspect<=0))throw Error()
    for(const [size,p] of Object.entries(art.poses||{})){
     if(/^\d+\/\d+$/.test(size)&&p&&[p.x,p.y,p.w].every(Number.isFinite))poses[size]={
      x:clamp(p.x,0,100),y:clamp(p.y,0,100),w:clamp(p.w,0,100),
      h:Number.isFinite(p.h)?clamp(p.h,.3,100):18,angle:Number.isFinite(p.angle)?normAngle(p.angle):0
     }
    }
    const props={poses,back:!!art.back,lock:!!art.lock,hidden:!!art.hidden,alpha:Number.isFinite(art.alpha)?clamp(art.alpha,0,100):100}
    if(typeof art.cluster==='string'&&/^[a-z0-9_-]{1,64}$/i.test(art.cluster))props.cluster=art.cluster
    if(label)return {...props,kind:'text',text:textOf(art.text).slice(0,1500),font:Object.hasOwn(fonts,art.font)?art.font:'',
     size:Number.isFinite(art.size)?clamp(art.size,8,400):64,color:solid(art.color)||'#ffffff',shadow:!!art.shadow,bold:!!art.bold,
     align:['left','center','right'].includes(art.align)?art.align:'center',fill:solid(art.fill)||'#132860',bg:!!art.bg}
    if(shape)return {...props,kind:'shape',shape:Object.hasOwn(shapeTypes,art.shape)?art.shape:'rect',fill:solid(art.fill)||'#165df5',
     stroke:solid(art.stroke)||'#123b8c',weight:strokeWeights.includes(art.weight)?art.weight:0}
    return {...props,src,name:textOf(art.name),aspect:art.aspect,
     crop:Object.hasOwn(cropTypes,art.crop)?art.crop:'original',flip:!!art.flip,
     cropX:Number.isFinite(art.cropX)?clamp(art.cropX,0,100):50,cropY:Number.isFinite(art.cropY)?clamp(art.cropY,0,100):50}
   })
   q.gift=!!raw.gift;q.logo=!!raw.logo;q.skip=!!raw.skip
   q.notes=textOf(raw.notes);q.label=textOf(raw.label)
   q.heading=['brand','text','none'].includes(raw.heading)?raw.heading:'none'
   if(raw.bg){q.bg=photo(raw.bg);if(!q.bg)throw Error()}
   if(['cover','contain'].includes(raw.fit))q.fit=raw.fit
   for(const [k,v] of Object.entries(raw.pos||{})){
    if(/^\d+\/\d+$/.test(k)&&Array.isArray(v)&&v.length===3&&v.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)))q.pos[k]=v
   }
   return q
  })
  if(data.bg&&!photo(data.bg))throw Error()
  const next={name:data.name,items,timing:timing(data.timing),solid:solid(data.solid),session:textOf(data.session),w:data.w,h:data.h,fit:data.fit==='contain'?'contain':'cover',bg:photo(data.bg),index:0}
  next.index=clamp(Number.isSafeInteger(data.index)?data.index:0,0,items.length-1)
  return switchActivity(next,data.business,silent)
 }catch{notify('无法读取活动，请选择本控台保存的 JSON 或网页编排副本。')}
}
function hostUI(){
 $('edittools').insertBefore(device,$('current'))
 const open=document.createElement('button')
 open.id='importPlan';open.textContent='打开活动'
 open.onclick=()=>{if(confirm('打开其他活动会替换当前编排，请先保存需要保留的修改。'))sendHost('open')}
 $('edittools').insertBefore(open,$('save'))
 $('save').lastChild.textContent='保存活动'
 $('save').onclick=()=>sendHost('save',{json:JSON.stringify(a),name:a.name})
 $('start').onclick=()=>begin(true,true)
 $('current').onclick=()=>begin(false,true)
 const test=document.createElement('button')
 test.id='rehearse';test.textContent='仅预演';test.onclick=()=>begin(false,false)
 $('edittools').insertBefore(test,device)
 $('full').hidden=true
 $('external').onclick=()=>{if(liveOutput){stopOutput();outputLost('已停止输出，保留预演位置')}else sendSlide(true)}
 $('finish').onclick=finish
 document.querySelector('header small').textContent='{{desktopVersion}}'
 document.title='活动运营控台'
 document.querySelector('.tip').textContent='选择放映屏幕后，从头或从当前页开始。Esc 结束放映，B 临时黑屏。单屏会覆盖控台，双屏请用扩展显示。通过顶部管理按钮操作互动环节。'
 $('bgTip').textContent='图片与备注保存在本机活动文件中。支持打开此前保存的网页编排副本。'
 document.querySelector('#helpkeys span:last-child').firstChild.textContent='结束放映'
 sendHost('ready')
 bootDesktop().catch(()=>notify('未能恢复现场，请打开已保存的活动文件。'))
}
window.host.receive(data=>{
 switch(data.op){
  case 'summary':updateBar(data.stats);break
  case 'displays':applyDisplays(data.items);break
  case 'recovering':
   priorBlack=false;renderedPage=-1;outputProblem=''
   pauseTimer('输出恢复中 · 已暂停');updateStatus()
   notify('放映窗口正在恢复，请核对画面后手动继续。');break
  case 'failed':frameFailed(data);break
  case 'shown':frameAck(data.serial,data.page);break
  case 'lost':outputLost(data.message);break
  case 'key':controlKey(data.key);break
  case 'load':readPlan(data.text).catch(err=>notify(err.message));break
  case 'notice':notify(data.message);break
 }
})
hostUI()
