// The web console and the mobile pages share only this transport.
// Invitations stay in the URL fragment. The relay never receives the invitation secret.
window.StageRelay=(()=>{
 'use strict'
 const endpoint='https://bjjralybdcuczwllxbvo.supabase.co/functions/v1/event-stage-mobile'
 // Supabase Realtime protocol v1, JSON Broadcast only. No presence, replay or table reads.
// This publishable browser key is deliberately public. Never substitute a secret key.
const realtimeKey='sb_publishable_QiJNdLR-qykVqPkPrmePFg_x5wW7Owu'
function realtime(onMessage,onJoin=()=>{}){
 const url=endpoint.replace('https://','wss://').split('/functions/')[0]+
  '/realtime/v1/websocket?apikey='+encodeURIComponent(realtimeKey)+'&vsn=1.0.0'
 const joins=new Map()
 let wanted=new Set(),socket=null,stopped=false,suspended=false,seq=0,failures=0
 let retry,connectTimer,heartbeat,joinTimer,ping='',lastPulse=0
 const ref=()=>String(++seq)
 function write(topic,event,payload,joinRef=null,messageRef=ref()){
  if(socket?.readyState!==1||socket.bufferedAmount>512*1024)return false
  try{
   socket.send(JSON.stringify({topic,event,payload,ref:messageRef,join_ref:joinRef}))
   return true
  }catch{return false}
 }
 function reset(){
  clearTimeout(retry);retry=null
  clearTimeout(connectTimer);clearInterval(heartbeat);clearTimeout(joinTimer);joinTimer=null
  ping='';joins.clear()
  const closing=socket;socket=null
  try{closing?.close()}catch{}
 }
 function allowed(){
  return !stopped&&!suspended&&wanted.size&&navigator.onLine!==false&&typeof WebSocket==='function'
 }
 function reconnect(){
  reset()
  if(!allowed())return
  const delay=Math.min(30000,650*2**Math.min(failures++,6))+Math.random()*400
  retry=setTimeout(()=>{retry=null;connect()},delay)
 }
 function subscribe(){
  if(socket?.readyState!==1||joinTimer)return
  // Allow one ordinary 20-seat project to join at once. Pace larger changes.
  let remaining=20
  for(const topic of wanted){
   if(joins.has(topic))continue
   if(!remaining--){
    joinTimer=setTimeout(()=>{joinTimer=null;subscribe()},450)
    return
   }
   const id=ref()
   joins.set(topic,{id,ready:false,at:Date.now()})
   const config={broadcast:{ack:false,self:false},presence:{enabled:false},postgres_changes:[],private:false}
   if(!write(topic,'phx_join',{config},id,id))return reconnect()
  }
 }
 function handle(data){
  if(typeof data!=='string'||data.length>74000)return
  let frame
  try{frame=JSON.parse(data)}catch{return}
  const {topic,event,payload,join_ref,ref:id}=frame||{}
  if(topic==='phoenix'&&event==='phx_reply'&&id===ping){
   if(payload?.status!=='ok')return reconnect()
   ping='';failures=0;lastPulse=Date.now()
   return
  }
  const slot=joins.get(topic)
  if(!slot||(join_ref&&slot.id!==join_ref))return
  if(event==='phx_reply'&&slot.id===id){
   if(payload?.status!=='ok')return reconnect()
   slot.ready=true
   onJoin(topic)
  }else if(event==='phx_error'||event==='phx_close'||(event==='system'&&payload?.status==='error')){
   reconnect()
  }else if(slot.ready&&event==='broadcast'&&payload?.type==='broadcast'){
   onMessage(topic,payload.event,payload.payload)
  }
 }
 function connect(){
  if(!allowed()||socket||retry)return
  let ws
  try{ws=new WebSocket(url)}catch{return reconnect()}
  socket=ws
  connectTimer=setTimeout(()=>{if(socket===ws)reconnect()},8000)
  ws.onopen=()=>{
   if(socket!==ws)return
   clearTimeout(connectTimer);lastPulse=Date.now()
   heartbeat=setInterval(()=>{
    if(socket!==ws)return
    if(ping||[...joins.values()].some(j=>!j.ready&&Date.now()-j.at>12000))return reconnect()
    ping=ref()
    if(!write('phoenix','heartbeat',{},null,ping))reconnect()
   },18000)
   subscribe()
  }
  ws.onmessage=e=>{if(socket===ws)handle(e.data)}
  ws.onclose=ws.onerror=()=>{if(socket===ws)reconnect()}
 }
 function watch(topics){
  if(stopped)return
  wanted=new Set(topics)
  if(!wanted.size)return reset()
  for(const [topic,slot] of joins){
   if(wanted.has(topic))continue
   joins.delete(topic)
   if(!write(topic,'phx_leave',{},slot.id))return reconnect()
  }
  connect();subscribe()
 }
 function send(topic,event,data={}){
  const slot=joins.get(topic)
  return !!slot?.ready&&write(topic,'broadcast',{type:'broadcast',event,payload:data},slot.id)
 }
 const events=new AbortController()
 const listen=(event,fn)=>window.addEventListener(event,fn,{signal:events.signal})
 listen('offline',reset)
 listen('online',()=>{reset();connect()})
 listen('pagehide',()=>{suspended=true;reset()})
 listen('pageshow',()=>{suspended=false;connect()})
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)return
  if(socket?.readyState===1&&Date.now()-lastPulse>30000)reset()
  connect()
 },{signal:events.signal})
 return {watch,send,ready:topic=>!!joins.get(topic)?.ready,
  close(){stopped=true;events.abort();wanted.clear();reset()}}
}

// Realtime limits channels per connection. Share a connection across projects
// and stagger any additional ones. All seats remain available over HTTP.
function operatorWire(onMessage){
 const sockets=[],routes=new Map()
 const seatsPerSocket=90
 function removeLast(){
  const entry=sockets.pop()
  clearTimeout(entry.timer)
  entry.wire.close()
 }
 function watch(topics){
  // Keep the assignment stable during a key rotation regardless of seal order.
  topics.sort()
  routes.clear()
  const previous=sockets.length
  while(sockets.length>Math.ceil(topics.length/seatsPerSocket))removeLast()
  for(let i=0;i<topics.length;i+=seatsPerSocket){
   const index=i/seatsPerSocket
   let entry=sockets[index]
   if(!entry){
    entry={wire:realtime(onMessage),timer:null}
    sockets.push(entry)
    if(index>previous){
     entry.timer=setTimeout(()=>{
      entry.timer=null;entry.wire.watch(entry.topics)
     },(index-previous)*2250)
    }
   }
   entry.topics=topics.slice(i,i+seatsPerSocket)
   for(const topic of entry.topics)routes.set(topic,entry.wire)
   if(!entry.timer)entry.wire.watch(entry.topics)
  }
 }
 return {watch,
  send:(topic,event,data)=>routes.get(topic)?.send(topic,event,data),
  close(){routes.clear();while(sockets.length)removeLast()}
 }
}

 const encoder=new TextEncoder(),decoder=new TextDecoder()
 const hex=bytes=>Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join('')
 const random=()=>hex(crypto.getRandomValues(new Uint8Array(16)))
 const binary=value=>Uint8Array.from(value.match(/../g),s=>parseInt(s,16))
 const encode=bytes=>{
  let value=''
  for(let i=0;i<bytes.length;i+=8192)value+=String.fromCharCode(...bytes.subarray(i,i+8192))
  return btoa(value)
 }
 function supported(){
  return window.isSecureContext&&!!window.crypto?.subtle
 }
 async function invite(owner,room,role,localKey){
  const k=await crypto.subtle.importKey('raw',binary(owner),{name:'HMAC',hash:'SHA-256'},false,['sign'])
  return hex(await crypto.subtle.sign('HMAC',k,encoder.encode([room,role,localKey].join('/')))).slice(0,32)
 }
 async function channel(room,secret){
  if(!supported())throw Error('请在支持安全连接的浏览器中打开网页')
  const cap=hex(await crypto.subtle.digest('SHA-256',encoder.encode('stage/cap/'+room+'/'+secret)))
  // Topic names must never double as submission capabilities or invitation keys.
  const topic='realtime:stage-'+hex(await crypto.subtle.digest('SHA-256',encoder.encode('stage/notify/'+room+'/'+secret)))
  const key=await crypto.subtle.importKey('raw',binary(secret),'AES-GCM',false,['encrypt','decrypt'])
  const params=(iv,label)=>({name:'AES-GCM',iv,additionalData:encoder.encode(room+'/'+cap+'/'+label)})
  return {
   cap,topic,
   async seal(label,data){
    const iv=crypto.getRandomValues(new Uint8Array(12))
    const body=await crypto.subtle.encrypt(params(iv,label),key,encoder.encode(JSON.stringify(data)))
    const packet=new Uint8Array(12+body.byteLength)
    packet.set(iv);packet.set(new Uint8Array(body),12)
    return encode(packet)
   },
   async open(label,box){
    const packet=Uint8Array.from(atob(box),ch=>ch.charCodeAt(0))
    const raw=await crypto.subtle.decrypt(params(packet.slice(0,12),label),key,packet.slice(12))
    return JSON.parse(decoder.decode(raw))
   }
  }
 }
 const errors={
  invalid:'手机连接参数无效，请重新扫码',closed:'入口已失效，请向工作人员索取新二维码',
  busy:'当前连接较多，请稍后重试',offline:'控台暂时离线，正在等待重连',
  missing:'未收到提交记录，请核对后重试',expired:'控台未及时确认，请核对记录后重试',
  stale:'正在同步较新的记录，请稍候',service:'手机服务连接中断，请检查网络'
 }
 async function post(packet,timeout=8500,signal){
  if(signal?.aborted)throw new DOMException('Cancelled','AbortError')
  const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),timeout)
  const cancel=()=>abort.abort()
  signal?.addEventListener('abort',cancel,{once:true})
  let data
  try{
   // Keep the browser's preflight cache. The server always marks the JSON no-store.
   const response=await fetch(endpoint,{method:'POST',mode:'cors',
    credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',
    headers:{'Content-Type':'application/json'},body:JSON.stringify(packet),signal:abort.signal})
   data=await response.json()
   if(!response.ok&&!data.error)throw Error()
  }catch{data={error:'service'}}
  finally{clearTimeout(timer);signal?.removeEventListener('abort',cancel)}
  if(signal?.aborted)throw new DOMException('Cancelled','AbortError')
  if(!data||data.error){
   const code=data?.error||'service'
   throw Object.assign(Error(errors[code]||errors.service),{code})
  }
  return data
 }
 return {supported,random,invite,channel,post,realtime,operatorWire}
})()
