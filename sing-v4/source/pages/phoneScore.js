if(window.isStagePhone){
 notice.hidden=false;notice.textContent='正在连接评分控台…'
 const refresh=()=>{if(!document.hidden&&!window.stageInviteClosed)sync()}
 window.addEventListener('online',refresh)
 document.addEventListener('visibilitychange',refresh)
 setInterval(refresh,4700)
}else setInterval(()=>sync(),800)
sync()
