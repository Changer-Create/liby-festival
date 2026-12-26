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
function relevantKinds(){
 const kinds=new Set(a.items.filter(isBusiness).map(q=>q.k))
 for(const g of business?.groups||[])kinds.add(g.kind)
 if(business?.hasDraw)kinds.add(2)
 if(business?.usedScore||business?.cloud)kinds.add(1)
 if(business?.hasAttendance||business?.open)kinds.add(4)
 return kinds
}
function workButtons(){
 if(!desktop||!business)return
 const kinds=relevantKinds(),sealed=!!business.sealedAt
 $('allGroups').hidden=!kinds.size&&!sealed&&!business.network
 $('allGroups').textContent=sealed?'已封存 · 查看记录':'现场管理'
 $('cloudMode').hidden=!kinds.has(1)||business.practice||sealed
 $('lan').hidden=sealed||(!business.network&&!kinds.has(4)&&!kinds.has(1))
 $('createGroup').disabled=sealed
 const allProjects=$('groupDialog').dataset.mode==='all'
 $('connectionTools').hidden=!allProjects||($('lan').hidden&&($('cloudMode').hidden||showing))
 $('archiveTools').hidden=!allProjects||business.practice||business.cloud||showing
 $('sealEvent').disabled=!!business.rolling
 const notices=[business.cloud&&'已连接 V4 云端',business.network&&'手机连接已开启',business.open&&'签到开放中',business.rolling&&'抽奖滚号中'].filter(Boolean)
 $('liveState').hidden=!notices.length
 $('liveState').textContent=notices.join(' · ')
 all('[data-work]').forEach(b=>b.hidden=!showing||item().k!==+b.dataset.work)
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
  $('cloudMode').hidden=data.practice
  $('practice').disabled=data.cloud
  $('importPlan').disabled=$('new').disabled=data.practice
 }
 if(business){
  business.rolling=!!data.rolling
  for(const g of business.groups||[]){
   const latest=data.groups?.find(t=>t.uid===g.uid)
   if(latest)Object.assign(g,latest)
  }
  for(const key of ['complete','count','won','signed','open','network','primaryRolling','sealedAt','usedScore','hasDraw','hasAttendance'])business[key]=data[key]
 }
 workButtons()
 if(data.rolling&&item()?.k===2)pauseTimer('正在滚号 · 已暂停')
 $('lan').textContent=data.network?'手机连接已开启':'开启手机连接'
 $('lan').setAttribute('aria-pressed',data.network)
 const scores=data.groups?.filter(g=>g.kind===1)||[],draws=data.groups?.filter(g=>g.kind===2)||[]
 $('scored').textContent=scores.length?(1+scores.length)+' 项':data.cloud?'原版云端':data.complete+' / '+data.count
 $('checked').textContent=data.signed+' 人'+(data.open?' · 开放':'')
 $('drawn').textContent=data.rolling?'滚号中':draws.length?(1+draws.length)+' 池':data.won+' 人'
 $('cloudMode').textContent=data.cloud?'返回本地评分':'连接原 V4 云端'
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
function chooseGroup(k=0){
 pauseTimer('选择管理项目 · 已暂停')
 $('groupDialog').dataset.mode=k?'kind':'all'
 workButtons()
 $('groupCreate').hidden=true
 $('manageChoices').replaceChildren()
 $('projectTitle').textContent=k?names[k]+'管理':'现场管理'
 const available=relevantKinds()
 for(const type of k?[k]:[1,4,2].filter(v=>available.has(v))){
  const title=document.createElement('h3')
  title.textContent=names[type]+'管理'
  $('manageChoices').append(title)
  const first={...business,uid:'',name:type===4?'活动签到':type===1&&business.cloud?'原版云端':'默认'+groupWord(type),rolling:business.primaryRolling}
  for(const g of [first,...(business.groups||[]).filter(q=>q.kind===type)]){
   const b=document.createElement('button'),n=document.createElement('small')
   b.type='button';b.className='soft';b.textContent=g.name
   n.textContent=type===4?g.signed+' 人已签到':type===1?(!g.uid&&business.cloud?'已连接':g.complete+' / '+g.count+' 组完成'):g.rolling?'滚号中':g.won+' 人中奖'
   b.append(n);b.onclick=()=>{$('groupDialog').close();manage(type,g.uid)}
   $('manageChoices').append(b)
  }
 }
 if(!k&&!business.practice&&!business.cloud&&!showing){
  const b=$('sealEvent')
  $('archiveTools').open=!!business.sealedAt
  b.textContent=business.sealedAt?'解除封存并重发入口':'封存本场记录'
  b.onclick=async()=>{
   const value=!business.sealedAt
   if(!confirm(value?'封存后将关闭手机连接和各管理窗口，原入口失效。仍可查看、导出成绩、签到及中奖记录。确认封存？':'解除封存后可继续修改记录。请重新开启手机连接，重新发放入口。'))return
   b.disabled=true
   try{
    business=await invoke('seal',{value,plan:a})
    $('groupDialog').close();updateBar(business);render()
    notify(value?'业务已封存，可查看和导出。请另存最终活动文件。':'已解除封存，请重发手机入口。')
   }catch(err){$('projectTitle').textContent=err.message}
   finally{b.disabled=false}
  }
 }
 $('groupDialog').showModal()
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
 if(uid===undefined){
  if(item().k===k)uid=item().group||''
  else if(business?.groups?.some(g=>g.kind===k))return chooseGroup(k)
  else uid=''
 }
 const cast=k===1&&(uid||!business?.cloud)?await collectCast():[]
 updateBar(await invoke('manage',{k,uid,cast,name:a.name}))
}
async function bootDesktop(){
 document.body.classList.add('desktop')
 $('businessBar').hidden=false;$('addCheck').hidden=false
 $('allGroups').onclick=()=>chooseGroup()
 $('closeGroup').onclick=()=>$('groupDialog').close()
 $('groupChoice').onchange=e=>selectGroup(e.target.value)
 $('createGroup').onclick=()=>{
  const k=item().k
  $('groupDialog').dataset.mode='create'
  workButtons()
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
 $('workLaunch').onclick=()=>manage(item().k)
 all('[data-work]').forEach(b=>b.onclick=()=>manage(+b.dataset.work))
 $('markOff').onchange=e=>{item().hideMark=e.target.checked;mount(stage,item())}
 $('sourceMode').onchange=e=>{item().poster=e.target.value==='poster';openTab(0);render()}
 $('lan').onclick=async()=>{
  const on=$('lan').getAttribute('aria-pressed')!=='true'
  if(!confirm(on?'允许现场局域网内的手机通过专属入口评分和签到？请使用可信的会场网络，手机与电脑需能互相访问。':'暂停所有手机评分和签到连接？已保存记录会保留。'))return
  business=await invoke('network',{on});updateBar(business)
 }
 $('cloudMode').onclick=async()=>{
  const wasCloud=business.cloud
  business=await invoke('cloud');updateBar(business);render()
  if(wasCloud!==business.cloud)$('groupDialog').close()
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
