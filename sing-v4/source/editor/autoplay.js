// Presentation timing always stays in the control window, including on external screens.
function timing(raw={}){
 return {seconds:clamp(Math.round(Number(raw?.seconds)||8),1,3600),loop:!!raw?.loop,
  on:!!raw?.on,start:Math.max(1,Math.floor(Number(raw?.start)||1)),end:Math.max(0,Math.floor(Number(raw?.end)||0))}
}
let ticker=null,autoMode='off',deadline=0,pausedTime=0,autoMessage='',priorBlack=false
const settings=()=>a.timing??=timing()
const intervalMs=()=>1000*(item().seconds||settings().seconds)
const range=()=>{
 const cfg=settings(),start=Math.min(a.items.length,cfg.start)-1,end=Math.min(a.items.length,cfg.end||a.items.length)-1
 return [start,Math.max(start,end)]
}
const needHold=q=>q.hold??[1,2,4].includes(q.k)
function firstEligible(){
 const [start,end]=range(),i=findPage(start,1)
 return i<=end?i:-1
}
function timedNext(){
 const [start,end]=range(),i=stepTo(1)
 if(i>=start&&i<=end)return i
 return settings().loop?firstEligible():-1
}
function paintTimer(){
 const running=autoMode==='running',paused=autoMode==='paused'
 $('pauseAuto').lastChild.textContent=running?'暂停演示':paused?'继续演示':'自动演示'
 $('pauseAuto').disabled=blackout
 $('adjustAuto').disabled=blackout
 $('remaining').textContent=running?'剩余 '+Math.max(0,Math.ceil((deadline-performance.now())/1000))+' 秒'+(settings().loop?' · 循环':''):autoMessage||'按 P 开始自动演示'
 $('autoconfig').classList.toggle('active',settings().on)
 $('start').lastChild.textContent=settings().on?'自动放映':'从头放映'
}
function stopTimer(message=''){
 if(ticker!==null)clearInterval(ticker)
 ticker=null;autoMode='off';pausedTime=0;autoMessage=message;paintTimer()
}
function pauseTimer(reason='已暂停'){
 if(autoMode!=='running')return
 pausedTime=Math.max(100,deadline-performance.now());autoMode='paused';autoMessage=reason
 clearInterval(ticker);ticker=null;paintTimer()
}
function startTimer(resume=false,explicit=false){
 if(!showing||blackout)return
 if(business?.rolling&&isRealtime(item())&&item().k===2)return stopTimer('正在滚号 · 已暂停')
 const remaining=resume&&autoMode==='paused'?pausedTime:intervalMs()
 stopTimer()
 const [lo,hi]=range()
 if(a.index<lo||a.index>hi)return stopTimer('已离开演示范围')
 if(needHold(item())&&!explicit)return stopTimer('本页等待手动切换')
 deadline=performance.now()+remaining;autoMode='running';autoMessage=''
 if(!manual){queued=timedNext();viewQueued()}
 paintTimer()
 ticker=setInterval(()=>{
  if(!showing||blackout||autoMode!=='running')return
  if(performance.now()<deadline)return paintTimer()
  const i=timedNext()
  if(i<0)return stopTimer('演示结束 · 停在末页')
  if(i===a.index){deadline=performance.now()+intervalMs();paintTimer();return}
  project(i)
 },150)
}
function toggleAuto(){
 if(!showing||blackout)return
 if(autoMode==='running')return pauseTimer()
 const [lo,hi]=range()
 if(a.index<lo||a.index>hi){const first=firstEligible();if(first<0)return notify('演示范围内没有可播放页面');project(first)}
 startTimer(true,true)
}
function renderTimeSettings(){
 $('duration').value=item().seconds||''
 $('hold').checked=needHold(item())
 updateTimingSummary()
 paintTimer()
}
function updateTimingSummary(){
 const page=item()
 $('timingSummary').textContent=page.skip?'顺播跳过':needHold(page)?'手动切换':page.seconds?page.seconds+' 秒':'跟随全场'
}
function autoDialog(){
 pauseTimer('设置中 · 已暂停')
 const cfg=settings(),[from,to]=range()
 for(const [id,val] of [['autoStart',from],['autoEnd',to]]){
  const choices=a.items.map((q,i)=>new Option((i+1)+'　'+printable(i).slice(0,14),i+1))
  if(id==='autoEnd')choices.unshift(new Option('直到最后一页','0'))
  $(id).replaceChildren(...choices);$(id).value=id==='autoEnd'&&!cfg.end?'0':String(val+1)
 }
 $('autoWarning').textContent=''
 $('seconds').value=cfg.seconds;$('loop').checked=cfg.loop;$('autoOn').checked=cfg.on
 $('playAuto').lastChild.textContent=showing?'从起始页演示':'预演选定范围'
 $('autoDialog').showModal()
}
$('duration').onchange=e=>{
 const value=e.target.value
 item().seconds=value?clamp(Math.round(+value)||1,1,3600):0
 e.target.value=item().seconds||''
 updateTimingSummary()
}
$('hold').onchange=e=>{item().hold=e.target.checked;updateTimingSummary()}
$('autoconfig').onclick=$('adjustAuto').onclick=autoDialog
$('closeAuto').onclick=()=>$('autoDialog').close()
$('pauseAuto').onclick=toggleAuto
$('autoForm').onsubmit=e=>{
 e.preventDefault()
 const cfg={seconds:+$('seconds').value,loop:$('loop').checked,on:$('autoOn').checked,start:+$('autoStart').value,end:+$('autoEnd').value}
 if(cfg.end&&cfg.end<cfg.start){$('autoWarning').textContent='结束页不能在起始页之前。';return}
 const i=findPage(cfg.start-1,1)
 if(i<0||cfg.end&&i>=cfg.end){$('autoWarning').textContent='选定范围内的页面均已标记跳过。';return}
 if(!showing)remember()
 a.timing=timing(cfg);$('autoDialog').close();stopTimer();scheduleDraft()
 if(e.submitter===$('playAuto')){
  if(!showing)begin(false,false,i)
  else project(i)
  startTimer()
 }else if(showing)stopTimer('设置已保存 · 按 P 开始')
 else notify('已保存演示设置')
}
