// One operator browser owns all writes. Only scoped, photo-free projections
// travel via the relay. The room owner's key is never included in an export.
const mobile=(()=>{
 const relay=window.StageRelay
 let active=null,epoch=0,lastFailure=''
 function status(){
  if(!active)return 'off'
  if(active.problem)return 'retry'
  return active.ready?'online':'opening'
 }
 function message(){
  return active?.problem||lastFailure
 }
 function changed(){
  epoch++
  if(db&&!booting)queueMicrotask(onUpdate)
 }
 function link(role,local){
  const a=active,slot=a?.links.get(local)
  if(status()!=='online'||!slot||slot.role!==role||db.sealedAt)return ''
  return pathFor(role,slot.secret+'.'+a.record.room)
 }
 function stop(save=true,reason=''){
  const a=active
  if(!a)return
  clearTimeout(a.timer)
  active=null;network=false;lastFailure=reason
  if(save)queueCheckpoint()
  changed()
  const {room,owner}=a.record
  relay.post({op:'close',room,owner}).then(()=>{
   for(const slot of a.links.values())a.wire.send(slot.channel.topic,'changed')
  }).catch(()=>{}).finally(()=>a.wire.close())
 }
 function schedule(a,delay){
  if(a!==active)return
  // A burst can bring a poll forward, but must never keep deferring it.
  const due=performance.now()+delay
  if(a.timer&&a.due<=due)return
  clearTimeout(a.timer)
  a.due=due
  a.timer=setTimeout(()=>{a.timer=null;cycle(a)},delay)
 }
 function wake(){
  if(!active)return
  if(active.working)active.again=true
  else schedule(active,20)
 }
 function routes(){
  const found=[{role:4,uid:'',local:db.check.token,event:String(name||'活动签到'),check:db.check}]
  for(const obj of [db,...(db.groups||[])]){
   if(!obj.score||(!obj.uid&&bridge))continue
   for(const local of obj.score.keys)found.push({role:1,local,uid:obj.uid||'',score:obj.score,event:String(obj.name||name||'现场评分')})
  }
  return found
 }
 function projection(row){
  const title=row.event.slice(0,120)
  if(row.role===4)return {role:'guest',open:!!row.check.open,strict:!!row.check.strict,name:title}
  const s=row.score,personal=view(s,row.local)
  const rows=personal.rows.map(r=>({
   i:r.i,name:String(r.name).slice(0,64),song:String(r.song||'').slice(0,80),guest:!!r.guest,
   order:r.order,score:r.score,version:r.version,excluded:r.excluded,locked:r.locked
  }))
  return {match:s.id,data:{judge:personal.judge,eventName:title,testing:!!personal.testing,rows}}
 }
 async function prepare(a){
  const sources=routes()
  must(sources.length<=1024,'本次手机连接的评委数量过多，请缩减活动中的评分项目')
  const {room,owner}=a.record,links=new Map(),byCap=new Map(),updates=[]
  await Promise.all(sources.map(async row=>{
   const {role,uid,local}=row
   let slot=a.links.get(local)
   if(!slot){
    const secret=await relay.invite(owner,room,role,local)
    const channel=await relay.channel(room,secret)
    slot={role,uid,local,secret,channel,cap:channel.cap}
   }
   const stamp=JSON.stringify([row.event,role===4?[row.check.open,row.check.strict]:[row.score.id,row.score.rev]])
   if(stamp!==slot.stamp){
    const data=projection(row)
    const contents=JSON.stringify(data)
    if(contents!==slot.contents){
     const etag=id(),box=await slot.channel.seal('view/'+etag,data)
     must(box.length<=65536,'手机评分页内容过长，请精简节目资料')
     updates.push({cap:slot.cap,etag,box})
     slot={...slot,etag,box}
    }
    slot={...slot,stamp,contents}
   }
   links.set(local,slot);byCap.set(slot.cap,slot)
  }))
  const acks=await Promise.all(a.record.receipts.filter(r=>byCap.has(r.cap)).map(async({id:nonce,cap,result})=>{
   const {channel,etag}=byCap.get(cap)
   const box=await channel.seal('reply/'+nonce,{...result,etag})
   return {id:nonce,cap,box}
  }))
  return {links,byCap,updates,acks}
 }
 function deliver(a,previous,byCap,updates,acks,renewed){
  // Only the judge's encrypted projection and its bound receipt may travel
  // over Broadcast. Never include a room, capability, invitation or ticket id.
  if(renewed){
   for(const [key,slot] of previous)if(!a.links.has(key))a.wire.send(slot.channel.topic,'changed')
   a.wire.watch([...byCap.values()].filter(s=>s.role===1).map(s=>s.channel.topic))
  }
  const replied=new Set()
  for(const ack of acks){
   const slot=byCap.get(ack.cap)
   if(slot?.role!==1)continue
   replied.add(ack.cap)
   a.wire.send(slot.channel.topic,'stored',{receipt:ack.box,etag:slot.etag,box:slot.box})
  }
  for(const change of updates){
   const slot=byCap.get(change.cap)
   if(slot.role===1&&!replied.has(change.cap)&&previous.has(slot.local))a.wire.send(slot.channel.topic,'changed')
  }
 }
 function applyOne(next,slot,p){
  must(p&&typeof p==='object'&&!db.sealedAt,'本场已停止手机提交')
  if(slot.role===4){
   must(slot.local===next.check.token&&p.op==='join','签到入口已失效，请重新扫码')
   must(typeof p.name==='string'&&typeof p.code==='string'&&typeof p.dept==='string','请核对签到资料')
   if(next.check===db.check)next.check=clone(next.check)
   const guest={op:'join',name:p.name,code:p.code,dept:p.dept}
   if(next.check.strict){
    const q=entry(guest)
    must(next.check.list.some(r=>r.name===q.name&&r.code===q.code),'请核对名单中的姓名和编号')
   }
   change(next.check,guest,false,id)
  }else{
   const index=slot.uid?next.groups.findIndex(q=>q.uid===slot.uid):-1
   const obj=slot.uid?next.groups[index]:next
   must(p.op==='vote'&&obj?.score?.keys.includes(slot.local)&&(slot.uid||!bridge),'评委入口已失效，请重新扫码')
   // The seat is chosen from the invitation, never from the phone's payload.
   const score=act(clone(obj.score),slot.local,{op:'vote',match:p.match,i:p.i,version:p.version,score:p.score},id)
   if(slot.uid)next.groups[index]={...obj,score,usedScore:true}
   else Object.assign(next,{score,usedScore:true})
  }
  next.rev++
 }
 async function receive(a,items,slots){
  const batch=await Promise.all(items.map(async item=>{
   const slot=slots.get(item.cap)
   if(!slot)return null
   try{
    const data=await slot.channel.open('request/'+item.id,item.box)
    return {item,slot,data}
   }catch{return {item,slot,data:null}}
  }))
  if(active!==a)return
  // No await between checking the live keys and committing this ordered batch.
  const next={...db,groups:[...(db.groups||[])]}
  for(const row of batch){
   if(!row)continue
   const {item,slot,data}=row
   let result
   try{
    applyOne(next,slot,data)
    result={ok:true}
   }catch(e){result={error:(e.message||'请核对后重试').slice(0,150)}}
   a.record.receipts.push({cap:item.cap,id:item.id,result})
  }
  if(next.rev!==db.rev){db=next;queueMicrotask(onUpdate)}
  if(a.record.receipts.length){
   a.needsSave=true
   a.again=true
  }
 }
 async function cycle(a,first=false){
  if(a!==active||a.working)return
  a.working=true;a.again=false
  let delay=1250
  try{
   // Persist the decisions together with the scores/roster BEFORE sending receipts.
   // Recovery may safely resend the same encrypted receipts after an interrupted sync.
   if(a.needsSave){
    await checkpoint()
    a.needsSave=false
   }
   if(active!==a)return
   const {room,owner}=a.record
   const {links,byCap,updates,acks}=await prepare(a)
   if(active!==a)return
   a.serial=Math.max(Date.now()*1000,a.serial+1)
   const result=await relay.post({op:first?'open':'sync',owner,room,serial:a.serial,
    keep:[...byCap.keys()],updates,acks})
   if(active!==a){
    if(first)relay.post({op:'close',room,owner}).catch(()=>{})
    return
   }
   must(Array.isArray(result.items),'手机连接未能建立，请稍后重试')
   const previous=a.links
   const renewed=!a.ready||a.problem||links.size!==previous.size||[...links.keys()].some(k=>!previous.has(k))
   a.links=links;a.record.receipts=[];a.ready=true;a.problem='';a.failures=0
   // Both the IndexedDB checkpoint and the authoritative receipt upload
   // have completed. A dropped notification still resolves via HTTP wait.
   // A broken optional transport must never discard a successful exchange.
   try{deliver(a,previous,byCap,updates,acks,renewed)}catch{a.wire.close()}
   if(renewed)changed()
   if(result.items.length)await receive(a,result.items,byCap)
  }catch(e){
   if(a!==active)return
   const reason=e.message||'控台与手机服务连接中断'
   if(first||e.code==='closed'||e.code==='invalid'){
    stop(true,first?reason:'原手机连接已失效，请重新开启并分发新码')
    if(first)throw e
    return
   }
   // A failed HTTP response can hide a committed exchange. Resend all views on reconnect.
   a.links.clear()
   if(a.problem!==reason){a.problem=reason;changed()}
   delay=Math.min(8000,1000*2**Math.min(3,a.failures++))
   if(a.needsSave)storageWarning()
  }finally{
   a.working=false
   if(a===active)schedule(a,a.again&&!a.problem?(a.needsSave?0:20):delay)
  }
 }
 function activateRoom(record){
  const room={record,links:new Map(),serial:0,ready:false,needsSave:false,failures:0,working:false,problem:''}
  room.wire=relay.operatorWire((topic,event)=>{
   // Hints never carry votes. Fetch only via the owner-authorized exchange.
   if(event==='queued'&&active===room&&!room.problem)wake()
  })
  active=room;network=true;lastFailure='';changed()
  return room
 }
 async function start(){
  if(active)return
  must(db&&!db.sealedAt,'请先解除本场封存')
  must(location.origin==='https://changer-create.github.io'&&relay?.supported(),'请使用浏览器打开正式发布的 HTTPS 版控台')
  must(cache,'无法取得本机保存权限，请关闭多余的控台窗口，并允许浏览器保存网站数据')
  const a=activateRoom({room:id(),owner:id()+id(),receipts:[]})
  a.needsSave=true
  await cycle(a,true)
 }
 function resume(record){
  if(!record||!cache||db.sealedAt||!relay?.supported()||!/^[a-f0-9]{32}$/.test(record.room)||
    !/^[a-f0-9]{64}$/.test(record.owner)||!Array.isArray(record.receipts))return
  cycle(activateRoom(record))
 }
 window.addEventListener('online',wake)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)wake()})
 return {link,start,stop,wake,resume,status,message,get epoch(){return epoch},get saved(){return active?.record||null}}
})()
