// Single-token links use the local opener. Two-token links work on another device.
(()=>{
 'use strict'
 const mobile=location.hash.match(/^#([a-f0-9]{32})\.([a-f0-9]{32})$/)
 const relay=window.StageRelay
 window.isStagePhone=!!mobile
 function host(){
  try{
   if(window.parent!==window){
    if(window.parent.eventStageRequest)return window.parent
    if(window.parent.opener?.eventStageRequest)return window.parent.opener
   }
   if(window.opener?.eventStageRequest)return window.opener
   if(window.opener?.parent?.eventStageRequest)return window.opener.parent
  }catch{}
  return null
 }
 window.contactDesk=(path,data)=>{
  try{
   const controller=!mobile&&host()
   if(controller&&!controller.closed)return controller.eventStageRequest(path,data)
  }catch{}
  return {error:'本机控台已关闭，请从活动运营控台重新进入'}
 }
 // Serialize writes in input order. An obsolete background read must not
 // queue a vote behind the network, nor repaint over a newer saved score.
 window.stageRequests=run=>{
  const writes=[]
  let running=false,refresh=false,reader=null
  return async function enqueue(request={}){
   if(request.op){writes.push(request);reader?.abort()}
   else refresh=true
   if(running)return
   running=true
   try{
    while(writes.length||refresh){
     const next=writes.shift()
     if(!next)refresh=false
     reader=next?null:new AbortController()
     await run(next||{},reader?.signal)
    }
   }finally{reader=null;running=false}
  }
 }
 // The iframe and separate projection window subscribe to their own opener.
 // Coalesce the local invalidations without sending any score data between windows.
 window.watchStageDesk=refresh=>{
  let controller,queued=false
  function notify(){
   if(queued)return
   queued=true
   queueMicrotask(()=>{queued=false;refresh()})
  }
  function attach(){
   const desk=host()
   if(desk===controller)return
   detach()
   controller=desk
   controller?.addEventListener('stage-business-change',notify)
  }
  function detach(){
   try{controller?.removeEventListener('stage-business-change',notify)}catch{}
   controller=null
  }
  attach()
  window.addEventListener('pagehide',detach)
  window.addEventListener('pageshow',e=>{if(e.persisted){attach();notify()}})
  setInterval(()=>{attach();notify()},3500)
 }
 let current,closed=false,wire,pending,seenTag='',refreshTimer,topicName,lastPush=0
 // An older operator or a network with blocked sockets still needs regular reads.
 window.stagePushActive=()=>!!wire?.ready(topicName)&&Date.now()-lastPush<60000
 function requestRefresh(){
  if(refreshTimer||closed||document.hidden)return
  refreshTimer=setTimeout(()=>{
   refreshTimer=null
   if(!closed&&!document.hidden)window.dispatchEvent(new Event('stage-judge-change'))
  },45)
 }
 function listen(channel){
  if(wire||closed)return
  topicName=channel.topic
  let joined=false
  wire=relay.realtime((topic,event,data)=>{
   if(topic!==channel.topic||closed)return
   if(event==='stored'||event==='changed')lastPush=Date.now()
   if(event==='stored'){
    if(pending)pending.deliver(data)
    else if(data?.etag!==seenTag)requestRefresh()
   }else if(event==='changed')requestRefresh()
  },()=>{
   if(pending)pending.notify(true)
   else if(joined)requestRefresh()
   joined=true
  })
  wire.watch([channel.topic])
 }
 // A notification is optional. Only a receipt authenticated against this
 // exact request and matching view may complete a save before the HTTP poll.
 async function submit(channel,base,id,box,guest){
  const start=Date.now(),inflight=new AbortController()
  let sent=false,step=0,notified=false,arrived,wake
  const slot={
   notify(rejoined=false){
    if(rejoined)notified=false
    if(sent&&!notified&&!arrived)notified=wire?.send(channel.topic,'queued')
   },
   async deliver(data){
    if(!data||typeof data.receipt!=='string'||data.receipt.length>2048||
     typeof data.etag!=='string'||!/^[0-9a-f]{32}$/.test(data.etag)||
     typeof data.box!=='string'||data.box.length>65536)return
    try{
     const receipt=await channel.open('reply/'+id,data.receipt)
     if(receipt?.etag!==data.etag||!(receipt.ok===true||typeof receipt.error==='string'))return
     const view=await channel.open('view/'+data.etag,data.box)
     if(pending!==slot||arrived||!view?.data?.judge||view.data.keys)return
     arrived={receipt,view,etag:data.etag}
     inflight.abort();wake?.()
    }catch{} // Ignore delayed or unrelated packets and continue the HTTP fallback.
   }
  }
  if(!guest)pending=slot
  try{
   while(Date.now()-start<20500){
    if(arrived)return arrived
    let item
    try{
     item=await relay.post(sent?{...base,op:'wait',id}:{...base,op:'submit',id,box},5000,inflight.signal)
     sent=true
    }catch(e){
     if(arrived)return arrived
     if(e.code!=='service'||(!sent&&Date.now()-start>8500))throw e
    }
    if(arrived)return arrived
    if(item?.receipt){
     const receipt=await channel.open('reply/'+id,item.receipt)
     const view=await channel.open('view/'+item.etag,item.box)
     return {receipt,view,etag:item.etag}
    }
    if(!guest)slot.notify()
    // Keep the same ticket id across retries. Missing pushes, older controls
    // and guests all use the durable HTTP receipt as their fallback.
    const delay=Math.min(1700,(notified||guest?650:430)+270*step++)
    await new Promise(done=>{
     const timer=setTimeout(done,delay)
     wake=()=>{clearTimeout(timer);done()}
    })
    wake=null
   }
   if(arrived)return arrived
   throw Error('控台尚未确认，请核对后再试')
  }finally{if(pending===slot)pending=null}
 }
 async function phoneQuery(path,p,signal){
  const guest=path==='/attendance'
  if(closed)throw Error('入口已失效，请向工作人员索取新二维码')
  if(!guest&&path!=='/api'||p.op&&p.op!==(guest?'join':'vote'))throw Error('此入口没有操作权限')
  if(!relay?.supported())throw Error('请复制完整入口到新版手机浏览器打开')
  if(navigator.onLine===false)throw Error('手机已离线，请联网后重试')
  const [,secret,room]=mobile
  current??=relay.channel(room,secret)
  const channel=await current,base={room,cap:channel.cap}
  let result,tag,voteError=''
  if(!p.op){
   const reply=await relay.post({...base,op:'read',etag:p.tag},8500,signal)
   if(reply.same)return {same:true}
   tag=reply.etag
   result=await channel.open('view/'+tag,reply.box)
  }else{
   const id=relay.random()
   const change=guest?{op:'join',code:p.code,name:p.name,dept:p.dept}:
    {op:'vote',i:p.i,version:p.version,match:p.match,score:p.score}
   const box=await channel.seal('request/'+id,change)
   const {receipt,view,etag}=await submit(channel,base,id,box,guest)
   if(!receipt.ok){
    const reason=receipt.error||'提交未完成，请核对后重试'
    if(guest)throw Error(reason)
    voteError=reason
   }
   tag=etag;result=view
  }
  if(guest?result.role!=='guest':!result.data?.judge||result.data.keys)
   throw Error('入口类型不符，请重新扫码')
  if(!guest&&!signal?.aborted){
   seenTag=tag
   try{listen(channel)}catch{wire?.close();wire=null}
  }
  return {...result,tag,...(voteError?{voteError}:{})}
 }
 window.deskQuery=async(path,options)=>{
  const data=JSON.parse(options.body)
  let result
  try{result=mobile?await phoneQuery(path,data,options.signal):window.contactDesk(path,data)}
  catch(e){
   if(e.code==='closed'){closed=true;wire?.close()}
   result={error:e.name==='OperationError'?'入口校验失败，请重新扫码':e.message||'连接失败，请稍后重试'}
  }
  return {ok:!result.error,json:async()=>result}
 }
 window.addEventListener('DOMContentLoaded',()=>{
  if(mobile)return
  if(!location.hash||!host()){
   const box=document.createElement('section')
   box.style.cssText='max-width:520px;background:white;padding:28px;border-radius:16px;margin:18vh auto;color:#14356e;text-align:center;font:16px/1.7 system-ui'
   const link=document.createElement('a')
   link.href='../';link.textContent='打开活动运营控台'
   box.append('请使用工作人员提供的完整二维码，或从主控台打开管理入口。',document.createElement('br'),link)
   document.body.replaceChildren(box)
  }
 })
})()
