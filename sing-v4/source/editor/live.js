// Desktop-only screens receive a public route, never a manager or judge entry.
const desktop=typeof window.host?.business==='function'
let business=null,draftTimer,binding=false,replaying=false,draftSerial=0
const isBusiness=q=>desktop&&[1,2,4].includes(q.k)
const isRealtime=q=>isBusiness(q)&&q.poster!==true
const invoke=async(op,params={})=>{
 try{
  const result=await window.host.business({op,session:a.session,...params})
  if(result.error)throw Error(result.error)
  return result
 }catch(err){notify(err.message);throw err}
}
function scheduleDraft(){
 if(!desktop||binding||showing||!a.session)return
 clearTimeout(draftTimer)
 const serial=++draftSerial
 $('backupState').textContent='保存中…'
 draftTimer=setTimeout(()=>saveDraft(serial),650)
}
async function saveDraft(serial){
 clearTimeout(draftTimer);draftTimer=null
 try{await invoke('checkpoint',{plan:a});if(serial===draftSerial)$('backupState').textContent='本机已保存'}
 catch{$('backupState').textContent='请立即另存活动'}
}
const projectOf=q=>q.group&&business?.groups?.find(g=>g.uid===q.group&&g.kind===q.k)
const groupWord=k=>k===1?'评分项目':'奖池'
function mount(frame,q){
 let src=isRealtime(q)&&(q.group?projectOf(q)?.src:business?.screen?.[q.k])
 const external=q.k===1&&!q.group&&business?.cloud
 const custom=!external&&!!(q.bg||q.solid||a.bg||a.solid)
 frame.classList.toggle('customLive',custom)
 if(src&&!external){
  const url=new URL(src)
  if(custom)url.searchParams.set('own','1')
  if(!q.logo)url.searchParams.set('logo','0')
  if(q.hideMark)url.searchParams.set('brand','0')
  src=url.href
 }
 frame.classList.toggle('live',isRealtime(q))
 let channel=frame.querySelector('.channel')
 if(!src){channel?.remove();return}
 if(channel&&channel.src===src)return
 channel?.remove()
 channel=document.createElement('iframe');channel.title=names[q.k]+'公屏'
 channel.className='channel';channel.tabIndex=-1
 channel.referrerPolicy='no-referrer'
 channel.setAttribute('sandbox','allow-scripts allow-same-origin')
 channel.src=src
 frame.append(channel)
}
const groupsFor=k=>(business?.groups||[]).filter(g=>g.kind===k)
function workButtons(){
 if(!desktop||!business)return
 const {practice,cloud,network,open,rolling,complete,count,won,signed}=business
 const sealed=!!business.sealedAt
 $('liveState').hidden=!sealed
 $('createGroup').disabled=sealed
 $('sealEvent').hidden=$('archiveDivider').hidden=!!(practice||cloud||showing)
 $('sealEvent').textContent=sealed?'解除封存并重发入口':'封存本场记录'
 $('sealEvent').disabled=!!rolling
 $('lan').hidden=sealed||document.body.classList.contains('webEdition')
 $('lan').setAttribute('aria-pressed',!!network)
 $('lan').querySelector('span').textContent=network?'手机连接已开':'手机连接'
 $('lan').title=network?'关闭手机连接':'开启手机连接，供局域网评委打分和手机签到'
 $('cloudMode').hidden=!!(practice||sealed||(showing&&!cloud))
 $('cloudMode').disabled=showing
 $('cloudMode').setAttribute('aria-pressed',!!cloud)
 $('cloudMode').querySelector('span').textContent=cloud?'V4 已连接':'V4 云端'
 $('cloudMode').title=cloud?(showing?'正在使用原 V4 云端评分':'返回本地评分'):'连接原 V4 云端场次'
 // A new event already owns a default score, raffle and attendance workspace.
 // Slides control what is projected, not which workspaces can be opened.
 for(const b of all('[data-work]')){
  const k=+b.dataset.work,n=groupsFor(k).length+1
  const summary=k===1?(n>1?n+' 项':cloud?'云端':complete+'/'+count)
   :k===2?(rolling?'滚号中':n>1?n+' 池':won+' 人')
   :signed+' 人'+(open?' · 开放':'')
  const status=k===1?(n>1?n+' 个评分项目':cloud?'原 V4 云端':complete+' / '+count+' 组完成')
   :k===2?(rolling?'正在滚号':n>1?n+' 个奖池':won+' 人中奖')
   :signed+' 人已签到'+(open?'，签到开放中':'')
  b.querySelector('small').textContent=summary
  b.classList.toggle('current',item().k===k)
  b.classList.toggle('running',!!(k===2&&rolling||k===4&&open))
  if(n>1)b.setAttribute('aria-haspopup','dialog')
  else b.removeAttribute('aria-haspopup')
  b.title=names[k]+'管理 · '+status
  b.setAttribute('aria-label',b.title)
 }
}
function livePanel(q){
 const isModule=isBusiness(q),active=isRealtime(q)
 document.body.classList.toggle('activeLive',active)
 $('sourcePanel').hidden=!isModule
 $('subField').hidden=active||q.k===3
 if(isModule){
  $('workTitle').textContent=names[q.k]+'现场'
  $('groupBox').hidden=![1,2].includes(q.k)
  if(q.k===1||q.k===2){
   $('groupLabel').textContent='关联'+groupWord(q.k)
   $('groupChoice').replaceChildren(new Option(q.k===1&&business?.cloud?'原版云端':'默认'+groupWord(q.k),''),
    ...(business?.groups||[]).filter(g=>g.kind===q.k).map(g=>new Option(g.name,g.uid)))
   $('groupChoice').value=q.group||''
  }
  $('workHint').textContent={1:'选择同一个项目可重复展示成绩。其他比赛请新建独立项目。',2:'同一奖池展示当前轮次。切页不会滚号或开奖，独立奖池分别排重。',4:'打开手机连接，在签到管理中导入名单并开放签到。'}[q.k]
  $('workLaunch').textContent='打开'+names[q.k]+'管理'
  $('sourceMode').value=active?'live':'poster'
  $('contentLabel').textContent=active?'流程信息':'介绍页内容'
  $('titleLabel').textContent=active?'环节名称 · 仅控台':'主标题'
 }
 $('markOff').checked=!!q.hideMark
 $('markOption').hidden=!active||q.k===4
 $('heading').closest('label').hidden=active
 $('logo').closest('label').hidden=active&&q.k===4
 if(active&&tab===1)tab=0
 workButtons()
 mount(stage,q)
}
function updateBar(data){
 if(!data||!desktop)return
 if(Object.hasOwn(data,'practice')){
  document.body.classList.toggle('practice',data.practice)
  $('practice').textContent=data.practice?'返回正式场次':'独立彩排'
  $('practice').disabled=data.cloud
  $('importPlan').disabled=$('new').disabled=data.practice
 }
 if(business){
  business.rolling=!!data.rolling
  for(const g of business.groups||[]){
   const latest=data.groups?.find(t=>t.uid===g.uid)
   if(latest)Object.assign(g,latest)
  }
  for(const key of ['complete','count','won','signed','open','network','primaryRolling','sealedAt','practice','cloud'])if(Object.hasOwn(data,key))business[key]=data[key]
 }
 workButtons()
 if(data.rolling&&item()?.k===2)pauseTimer('正在滚号 · 已暂停')
}
async function switchActivity(plan,snapshot,silent=false){
 if(binding)return
 clearTimeout(draftTimer);draftSerial++
 binding=true
 document.body.inert=true
 try{
  if(desktop){
   const info=await invoke('bind',{plan,snapshot})
   if(info.cancelled)return
   plan.session=info.session
   business=info;updateBar(info)
   $('backupState').textContent='本机已保存'
   if(!silent)notify(info.known?'已打开活动，使用本机保存的现场进度':'已打开独立场次')
  }
  a=plan;resetHistory();go(a.index)
 }finally{binding=false;document.body.inert=false}
}
async function chooseNew(){
 if(confirm('新建活动会开始独立的评分、签到和抽奖。请先保存当前活动文件，以便之后重新打开。'))await switchActivity(create())
}
async function collectCast(){
 const cast=[]
 for(const q of a.items.filter(x=>x.k===3)){
  const name=q.people.map(p=>p.name.trim()).filter(Boolean).join(' / ')
  if(!name)continue
  const row={name,song:q.t.trim()}
  const src=q.people.find(p=>p.photo)?.photo
  if(src)try{
   const img=new Image();img.src=src;await img.decode()
   const c=document.createElement('canvas'),w=Math.min(img.naturalWidth,img.naturalHeight)
   c.width=c.height=256
   c.getContext('2d').drawImage(img,(img.naturalWidth-w)/2,(img.naturalHeight-w)/2,w,w,0,0,256,256)
   row.photo=c.toDataURL('image/jpeg',.82)
  }catch{}
  cast.push(row)
 }
 return cast
}
function chooseGroup(k){
 pauseTimer('选择管理项目 · 已暂停')
 $('groupCreate').hidden=true
 $('manageChoices').replaceChildren()
 $('projectTitle').textContent='选择'+groupWord(k)
 const first={...business,uid:'',name:k===1&&business.cloud?'原版云端':'默认'+groupWord(k),rolling:business.primaryRolling}
 for(const g of [first,...groupsFor(k)]){
  const b=document.createElement('button'),n=document.createElement('small')
  b.type='button';b.className='soft';b.textContent=g.name
  if(item().k===k&&(item().group||'')===g.uid)b.setAttribute('aria-current','true')
  n.textContent=k===1?(!g.uid&&business.cloud?'已连接':g.complete+' / '+g.count+' 组完成'):g.rolling?'滚号中':g.won+' 人中奖'
  b.append(n);b.onclick=()=>{$('groupDialog').close();manage(k,g.uid)}
  $('manageChoices').append(b)
 }
 $('groupDialog').showModal()
}
async function toggleSeal(){
 if(showing||business.practice||business.cloud||business.rolling)return
 const value=!business.sealedAt
 if(!confirm(value?'封存后将关闭手机连接和各管理窗口，原入口失效。仍可查看、导出成绩、签到及中奖记录。确认封存？':'解除封存后可继续修改记录。请重新开启手机连接，重新发放入口。'))return
 $('sealEvent').disabled=true
 try{
  business=await invoke('seal',{value,plan:a})
  updateBar(business);render()
  notify(value?'业务已封存，可查看和导出。请另存最终活动文件。':'已解除封存，请重发手机入口。')
 }catch{ /* invoke already displayed the failure */ }
 finally{workButtons()}
}
function selectGroup(uid){
 if(showing||![1,2].includes(item().k))return
 remember()
 if(uid)item().group=uid
 else delete item().group
 render();scheduleDraft()
}
async function manage(k,uid){
 pauseTimer('进入业务操作 · 已暂停')
 if(uid===undefined&&groupsFor(k).length)return chooseGroup(k)
 uid??=''
 const cast=k===1&&(uid||!business?.cloud)?await collectCast():[]
 updateBar(await invoke('manage',{k,uid,cast,name:a.name}))
}
async function bootDesktop(){
 document.body.classList.add('desktop')
 $('businessBar').hidden=false;$('addCheck').hidden=false
 $('sealEvent').onclick=toggleSeal
 $('closeGroup').onclick=()=>$('groupDialog').close()
 $('groupChoice').onchange=e=>selectGroup(e.target.value)
 $('createGroup').onclick=()=>{
  const k=item().k
  $('manageChoices').replaceChildren()
  $('groupCreate').hidden=false
  $('projectTitle').textContent='新建独立'+groupWord(k)
  $('groupTip').textContent=k===1?'单独设置名单、计分规则和评委入口。原项目的记录会保留。':'这个奖池有独立轮次和中奖记录。所有奖池共用签到名单，跨轮排重只在当前奖池内生效。'
  $('newGroupName').value='';$('newGroupName').placeholder=k===1?'例如 复赛':'例如 观众福利'
  $('groupDialog').showModal();$('newGroupName').focus()
 }
 $('groupForm').onsubmit=async e=>{
  e.preventDefault()
  const label=$('newGroupName').value.trim()
  if($('groupCreate').hidden||!label||$('submitGroup').disabled)return
  $('submitGroup').disabled=true
  try{
   const {uid,info}=await invoke('project',{k:item().k,label})
   business=info;updateBar(info);selectGroup(uid)
   $('groupDialog').close();notify('已关联「'+label+'」')
  }catch{$('groupTip').textContent='请检查名称是否重复，或改选已有项目。'}
  finally{$('submitGroup').disabled=false}
 }
 $('userGuide').onclick=()=>invoke('guide')
 $('practice').onclick=async()=>{
  if(!confirm(business.practice?'结束彩排并返回正式场次？彩排修改不会合并，原场次将恢复。':'使用本场编排、名单和奖项创建独立彩排？彩排从空白成绩、签到和中奖记录开始，手机需用新码，正式进度会保留。'))return
  clearTimeout(draftTimer);draftSerial++
  binding=true;document.body.inert=true
  try{
   const result=await invoke('practice',{plan:a})
   a=result.plan;business=result.info;resetHistory();go(a.index);updateBar(business)
   notify(business.practice?'已进入彩排，手机连接和扫码签到默认关闭。':'已返回正式场次，请重新开启需要的手机连接。')
  }finally{binding=false;document.body.inert=false}
 }
 $('workLaunch').onclick=()=>manage(item().k,item().group||'')
 all('[data-work]').forEach(b=>b.onclick=()=>manage(+b.dataset.work))
 $('markOff').onchange=e=>{item().hideMark=e.target.checked;mount(stage,item())}
 $('sourceMode').onchange=e=>{item().poster=e.target.value==='poster';openTab(0);render()}
 $('lan').onclick=async()=>{
  const on=$('lan').getAttribute('aria-pressed')!=='true'
  if(!confirm(on?'允许现场局域网内的手机通过专属入口评分和签到？请使用可信的会场网络，手机与电脑需能互相访问。':'暂停所有手机评分和签到连接？已保存记录会保留。'))return
  business=await invoke('network',{on});updateBar(business)
 }
 $('cloudMode').onclick=async()=>{
  if(showing||business.practice||business.sealedAt)return
  business=await invoke('cloud');updateBar(business);render()
 }
 for(const type of ['click','input','change','pointerup','keydown'])document.addEventListener(type,e=>{
  if(showing)return
  // Expanding a menu or changing the canvas view does not edit the activity.
  if(type==='keydown'){
   if(!menu.hidden||e.key==='Tab'||(['Enter',' '].includes(e.key)&&e.target.closest?.('button,summary')))return
  }else if(e.target.closest?.('button[aria-expanded],#viewOptions,summary'))return
  queueMicrotask(scheduleDraft)
 })
 const {plan}=await invoke('resume')
 if(plan)await readPlan(plan,true)
 else await switchActivity(a,null,true)
 const poll=setInterval(async()=>{
  if(!a.session||binding)return
  try{const session=a.session,stats=await invoke('stats');if(session===a.session&&!binding)updateBar(stats)}
  catch{$('backupState').textContent='请检查本机连接'}
 },1600)
 window.addEventListener('pagehide',()=>{clearInterval(poll);clearTimeout(draftTimer)},{once:true})
}
