// Only a controller that opened this frame/window can supply a local session.
(()=>{
 function host(){
  if(window.parent!==window){
   if(window.parent.eventStageRequest)return window.parent
   if(window.parent.opener?.eventStageRequest)return window.parent.opener
  }
  if(window.opener?.eventStageRequest)return window.opener
  if(window.opener?.parent?.eventStageRequest)return window.opener.parent
  return null
 }
 window.contactDesk=(path,data)=>{
  try{
   const controller=host()
   if(controller&&!controller.closed)return controller.eventStageRequest(path,data)
  }catch{}
  return {error:'本机控台已关闭，请从活动运营控台重新进入'}
 }
 window.deskQuery=async(path,options)=>{
  const result=window.contactDesk(path,JSON.parse(options.body))
  return {ok:!result.error,json:async()=>result}
 }
 window.addEventListener('DOMContentLoaded',()=>{
  if(!location.hash||!host()){
   const box=document.createElement('section')
   box.style.cssText='max-width:520px;background:white;padding:28px;border-radius:16px;margin:18vh auto;color:#14356e;text-align:center;font:16px/1.7 system-ui'
   const link=document.createElement('a')
   link.href='../';link.textContent='打开活动运营控台'
   box.append('请通过本机控台选择对应的管理入口。',document.createElement('br'),link)
   document.body.replaceChildren(box)
  }
 })
})()

