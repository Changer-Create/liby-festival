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
 const pause=ms=>new Promise(done=>setTimeout(done,ms))
 let current,closed=false
 async function phoneQuery(path,p){
  const guest=path==='/attendance'
  if(closed)throw Error('入口已失效，请向工作人员索取新二维码')
  if(!guest&&path!=='/api'||p.op&&p.op!==(guest?'join':'vote'))throw Error('此入口没有操作权限')
  if(!relay?.supported())throw Error('请复制完整入口到新版手机浏览器打开')
  if(navigator.onLine===false)throw Error('手机已离线，请联网后重试')
  const [,secret,room]=mobile
  current??=relay.channel(room,secret)
  const channel=await current,base={room,cap:channel.cap}
  let reply,voteError=''
  if(!p.op){
   reply=await relay.post({...base,op:'read',etag:p.tag})
   if(reply.same)return {same:true}
  }else{
   const id=relay.random()
   const change=guest?{op:'join',code:p.code,name:p.name,dept:p.dept}:
    {op:'vote',i:p.i,version:p.version,match:p.match,score:p.score}
   const box=await channel.seal('request/'+id,change)
   const start=Date.now()
   let sent=false,step=0
   while(Date.now()-start<20500){
    let item
    try{
     item=await relay.post(sent?{...base,op:'wait',id}:{...base,op:'submit',id,box},5000)
     sent=true
    }catch(e){
     if(e.code!=='service'||(!sent&&Date.now()-start>8500))throw e
    }
    if(item?.receipt){
     const receipt=await channel.open('reply/'+id,item.receipt)
     if(!receipt.ok){
      const reason=receipt.error||'提交未完成，请核对后重试'
      if(guest)throw Error(reason)
      // A definitive refusal already includes the current state of this seat.
      voteError=reason
     }
     reply=item
     break
    }
    await pause(Math.min(1700,650+270*step++))
   }
   if(!reply)throw Error('控台尚未确认，请核对后再试')
  }
  const result=await channel.open('view/'+reply.etag,reply.box)
  if(guest?result.role!=='guest':!result.data?.judge||result.data.keys)
   throw Error('入口类型不符，请重新扫码')
  return {...result,tag:reply.etag,...(voteError?{voteError}:{})}
 }
 window.deskQuery=async(path,options)=>{
  const data=JSON.parse(options.body)
  let result
  try{result=mobile?await phoneQuery(path,data):window.contactDesk(path,data)}
  catch(e){
   if(e.code==='closed')closed=true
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
