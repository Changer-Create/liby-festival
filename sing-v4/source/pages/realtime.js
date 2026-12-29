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
