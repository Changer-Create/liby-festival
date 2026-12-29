// Browser deployment of the desktop hub. A single controller owns the active
// session. Manager, judge and screen frames consume the same role-specific views.
(()=>{
'use strict'
const clone=structuredClone
const id=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('')
function randomInt(min,max){
 if(max===undefined){max=min;min=0}
 const span=max-min
 if(!Number.isSafeInteger(span)||span<1||span>4294967296)throw Error('无效的抽取范围')
 const ceiling=4294967296-4294967296%span,buf=new Uint32Array(1)
 do{crypto.getRandomValues(buf)}while(buf[0]>=ceiling)
 return min+buf[0]%span
}
const {must,clean,entry,change}=(()=>{
 const module={exports:{}}
 /* Attendance module */
 return module.exports
})()
const {init,act,view,migrate,avg}=(()=>{
 const module={exports:{}}
 /* Scoring module */
 return module.exports
})()
const raffle=(()=>{
 const module={exports:{}}
 /* Draw module */
 return module.exports
})()
/* Portable business data */

const base=new URL('./live/',location.href)
const paths={1:'index.html',2:'draw.html',4:'check.html'}
const pathFor=(type,key,display=false)=>new URL(paths[type]+'?v={{buildVersion}}'+(type===2&&display?'&public':'')+'#'+key,base).href
const get=id=>document.getElementById(id)
const prompts={1:'评分管理',2:'抽奖管理',4:'签到管理'}
let cache,readback=null,savedPlan=null,formal=null,bridge=null,newest=0,unwritten=false
let recovered=false,booting=true
const dbName='liby-festival.event-stage.0.8'
function storageWarning(){
 get('backupState').textContent='请另存活动文件'
 get('backupState').title='当前浏览器无法保存恢复点。关闭本页前，请用「保存活动」下载文件。'
}
function openCache(){
 return new Promise((resolve,reject)=>{
  const job=indexedDB.open(dbName,1)
  job.onupgradeneeded=()=>job.result.createObjectStore('session')
  job.onerror=job.onblocked=()=>reject(Error('浏览器存储不可用'))
  job.onsuccess=()=>{
   cache=job.result
   cache.onversionchange=()=>{cache.close();cache=null;storageWarning()}
   const read=cache.transaction('session').objectStore('session').get('active')
   read.onsuccess=()=>resolve(read.result);read.onerror=()=>reject(read.error)
  }
 })
}
async function setupCache(){
 // An extra window may work independently, without overwriting the first window's recovery file.
 if(navigator.locks){
  const acquired=await new Promise(done=>navigator.locks.request(dbName,{ifAvailable:true},lock=>{
   done(!!lock);if(lock)return new Promise(resolve=>window.addEventListener('pagehide',resolve,{once:true}))
  }).catch(()=>done(false)))
  if(!acquired){storageWarning();return null}
 }
 try{return await openCache()}catch{storageWarning();return null}
}
function checkpoint(plan){
 if(plan)savedPlan=plan
 if(!savedPlan||!db)return Promise.resolve()
 if(!cache){unwritten=true;storageWarning();return Promise.reject(Error('请用「保存活动」下载文件'))}
 const tick=++newest
 unwritten=true
 return new Promise((resolve,reject)=>{
  const tx=cache.transaction('session','readwrite')
  tx.oncomplete=()=>{if(tick===newest)unwritten=false;resolve()}
  tx.onabort=()=>{storageWarning();reject(Error('浏览器存储空间不足，请立即另存活动'))}
  const table=tx.objectStore('session')
  table.put({plan:savedPlan,db,formal,mobile:mobile.saved},'active')
 })
}
function queueCheckpoint(){checkpoint().catch(storageWarning)}
const networkLocal='127.0.0.1'
const port=0,address=()=>[],attempts=new Map()
let cast=[],db,name,session,network=false
const onUpdate=()=>{
 if(booting)return
 // Listeners pull their own role-scoped view. No state or credentials in the event.
 window.dispatchEvent(new Event('stage-business-change'))
 if(typeof window.eventStageUpdate==='function')window.eventStageUpdate(summarize())
}
function renameEvent(title){
 if(name===title)return
 name=title
 mobile.wake()
 queueMicrotask(onUpdate)
}
/* Common project operations */
/* Web mobile host */
function commit(next){
 next.rev=db.rev+1;db=next;mobile.wake()
 queueCheckpoint()
 queueMicrotask(onUpdate)
}
function mountSession(plan,database,restored=false){
 const uid=restored&&/^[a-f0-9]{32}$/i.test(plan.session)?plan.session:id()
 must(database?.check&&database?.score,'活动文件缺少现场资料')
 must(plan.items.every(q=>!q.group||database.groups?.some(g=>g.uid===q.group&&g.kind===q.k)),'活动文件中缺少关联项目')
 mobile.stop(false)
 session=uid;db=database;name=plan.name;cast=[];bridge=null
 plan.session=uid;savedPlan=plan
 live.clear();activate(db)
 for(const g of db.groups||[])activate(g)
 booting=false;queueCheckpoint()
}
function summarize(){
 const data=stats()
 data.groups=data.groups.map(g=>({...g,src:pathFor(g.kind,live.get(g.uid).screen,true)}))
 const screen={}
 for(const kind of [1,2,4])screen[kind]=pathFor(kind,live.get('').screen,true)
 if(bridge)screen[1]=bridge.screen
 return {...data,screen,session,cloud:!!bridge,practice:!!formal,phoneStatus:mobile.status(),phoneMessage:mobile.message()}
}
function localApi(route,p){
 const local=true,req={socket:{remoteAddress:networkLocal}}
 const send=(status,data)=>clone(data)
 must(db&&p&&/^[a-f0-9]{32}$/i.test(p.key),'当前入口已经关闭，请在活动控台重新打开')
 /* Service routes */
 throw Error('当前操作不受支持')
}
window.eventStageRequest=(path,payload)=>{
 try{return localApi(path,clone(payload))}
 catch(e){return {error:e.message||'本机操作未完成'}}
}
const manager=get('businessWindow'),workspace=get('businessFrame')
let workKey=''
function closeManager(){
 if(manager.open)manager.close()
 workspace.removeAttribute('src');workKey=''
}
function mayClose(){
 const active=manager.dataset.group||''
 return !manager.open||manager.dataset.type!=='2'||!live.get(active)?.preview?.rolling
}
function returnFromManager(e){
 if(e)e.preventDefault()
 if(!mayClose()){alert('请先停止抽奖或取消滚号。');return}
 closeManager();onUpdate()
}
get('closeWorkspace').onclick=returnFromManager
manager.addEventListener('cancel',returnFromManager)
function manageWorkspace(type,uid){
 const obj=lookup(uid)
 must(paths[type]&&obj&&(!uid||obj.kind===type),'请选择有效的评分项目或奖池')
 const addr=type===1&&!uid&&bridge?bridge.admin:pathFor(type,live.get(uid).admin)
 const key=type+'-'+uid
 manager.dataset.type=type;manager.dataset.group=uid
 get('workspacePhones').hidden=!!db.sealedAt||type===2||!!(type===1&&!uid&&bridge)
 get('windowCaption').textContent=prompts[type]+(uid?' · '+obj.name:'')
 if(key!==workKey||workspace.src!==addr){workspace.src=addr;workKey=key}
 if(!manager.open)manager.showModal()
 workspace.focus()
}
async function originalEvent(){
 if(bridge){bridge=null;return}
 const chooser=get('privateFiles')
 const files=await new Promise(resolve=>{
  chooser.value=''
  chooser.oncancel=()=>resolve([])
  chooser.onchange=()=>resolve(Array.from(chooser.files))
  chooser.click()
 })
 if(!files.length)return
 const read=async prefix=>{
  const file=files.find(f=>f.name.startsWith(prefix))
  must(file&&file.size<8192,'请同时选取原 V4 的 01 管理后台与 02 投屏电脑入口文件')
  const html=await file.text(),href=html.match(/href="([^"]+)"/)?.[1]
  must(href&&href.startsWith('https://changer-create.github.io/liby-festival/sing-v4/#')&&new URL(href).hash.length>10,'入口文件与原 V4 不符')
  return href
 }
 try{
  const admin=await read('01-管理后台'),screen=await read('02-投屏电脑')
  must(admin!==screen,'请分别选择管理和公屏入口')
  if(confirm('连接原 V4 云端场次后，评分管理会操作原有线上比赛。本地分数不会上传。确认切换？'))bridge={admin,screen}
 }finally{chooser.value=''}
}
async function dispatch(m){
 if(m.op==='resume'){
  readback=await setupCache()
  if(!readback?.plan||!readback?.db)return {plan:null}
  recovered=true
  return {plan:JSON.stringify(readback.plan)}
 }
 if(m.op==='bind'){
  const plan=m.plan
  if(db)must(!stats().rolling,'请先结束当前抽奖')
  const recovery=recovered&&readback?.plan?.session===plan.session
  const next=recovery?readback.db:m.snapshot?restore(m.snapshot):initial()
  closeManager()
  mountSession(plan,next,recovery)
  formal=recovery?readback.formal||null:null
  if(recovery)mobile.resume(readback.mobile)
  readback=null;recovered=false
  queueCheckpoint()
  return {...summarize(),known:recovery}
 }
 must(db&&m.session===session,'活动未就绪，请重新打开活动')
 switch(m.op){
  case 'checkpoint':
   renameEvent(m.plan.name)
   await checkpoint(m.plan);return {ok:true}
  case 'guide':
   window.open('./guide.html?v={{buildVersion}}','_blank','noopener,noreferrer');return {ok:true}
  case 'stats':break
  case 'network':
   if(m.on)await mobile.start()
   else mobile.stop()
   break
  case 'project':{
   const uid=project(m.k,m.label)
   return {uid,info:summarize()}
  }
  case 'manage':
   renameEvent(m.name)
   if(m.k===1)cast=clone(m.cast||[])
   manageWorkspace(m.k,m.uid||'')
   break
  case 'practice':{
   must(!bridge&&!stats().rolling,'请先结束抽奖并断开原 V4 云端连接')
   closeManager()
   if(formal){
    const back=formal
    formal=null;mountSession(back.plan,back.db,true)
   }else{
    const copy=restore(rehearsal(db))
    formal=clone({plan:m.plan,db})
    mountSession(clone(m.plan),copy)
   }
   return {plan:clone(savedPlan),info:summarize()}
  }
  case 'seal':
   must(!bridge&&!formal,'请先结束彩排并断开原 V4 云端连接')
   seal(!!m.value);mobile.stop();closeManager();break
  case 'cloud':
   must(!formal&&!db.sealedAt,'请先返回正式场次并解除封存')
   await originalEvent();mobile.wake();break
  case 'export':
   must(!stats().rolling,'请在停止抽奖后保存活动')
   return {snapshot:portable(db)}
  default:throw Error('没有此操作')
 }
 return summarize()
}
window.host={
 async business(m){
  try{return await dispatch(m)}catch(e){return {error:e.message||'未能执行此操作'}}
 }
}
window.addEventListener('beforeunload',e=>{
 if(network||unwritten||db&&stats().rolling){e.preventDefault();e.returnValue=''}
})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
})()

