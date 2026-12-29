// The web console and the mobile pages share only this transport.
// Invitations stay in the URL fragment. The relay never receives the invitation secret.
window.StageRelay=(()=>{
 'use strict'
 const endpoint='https://bjjralybdcuczwllxbvo.supabase.co/functions/v1/event-stage-mobile'
 /* Realtime transport */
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
