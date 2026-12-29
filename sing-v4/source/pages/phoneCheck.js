// Guest progress is separate from the public screen and the operator table.
function phoneNotice(message,terminal=false){
 if(!window.isStagePhone)return
 $('form').hidden=false
 if(!info.role)$('title').textContent='活动签到'
 if(!info.role||terminal)$('join').hidden=true
 $('caption').textContent=message
 $('retryPhone').hidden=terminal
 if(terminal)phoneClosed=true
}
let phoneClosed=false
if(window.isStagePhone){
 phoneNotice('正在连接活动控台…')
 $('retryPhone').hidden=true
 $('retryPhone').onclick=()=>{if(!busy){info.tag='';send()}}
 const refresh=()=>{if(!document.hidden&&!busy&&!joined&&!phoneClosed)send()}
 window.addEventListener('online',refresh)
 document.addEventListener('visibilitychange',refresh)
 window.addEventListener('hashchange',()=>location.reload())
 setInterval(refresh,8500)
}else window.watchStageDesk(()=>{if(!joined)send()})
send()
