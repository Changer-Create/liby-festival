// Only a transport failure leaves a draft to retry. A confirmed refusal
// comes with the current server snapshot and is handled separately in sync().
function scoreRetry(note,el,row,entry){
 if(entry?.status!=='待重试')return
 const b=document.createElement('button')
 b.type='button';b.className='scoreRetry'
 b.textContent='未保存 · 重试'
 b.setAttribute('aria-label','重试保存'+row.name+'的评分')
 b.onmousedown=e=>e.preventDefault()
 b.onclick=()=>{
  if(edits.get(row.i)!==entry||entry.status!=='待重试'||el.disabled||el.readOnly)return
  // Reuse the regular validation, original version and in-flight guard.
  el.onblur()
 }
 note.replaceChildren(b)
}
if(window.isStagePhone){
 notice.hidden=false;notice.textContent='正在连接评分控台…'
 const refresh=()=>{if(!document.hidden&&!window.stageInviteClosed)sync()}
 window.addEventListener('online',refresh)
 document.addEventListener('visibilitychange',refresh)
 window.addEventListener('stage-judge-change',refresh)
 function check(){
  if(window.stageInviteClosed)return
  if(!busy)refresh()
  setTimeout(check,window.stagePushActive()?12000:4700)
 }
 setTimeout(check,4700)
}else window.watchStageDesk(()=>sync())
sync()
