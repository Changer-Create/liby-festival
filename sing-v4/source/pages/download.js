'use strict'
const packages=/* manifest */{}
const mb=n=>(n/1048576).toFixed(1)+' MB'
const hex=data=>[...new Uint8Array(data)].map(x=>x.toString(16).padStart(2,'0')).join('')
const getPart=async(part,signal)=>{
 for(let attempt=0;attempt<3;attempt++){
  try{
   const response=await fetch('./'+part.name,{cache:attempt?'reload':'default',signal})
   if(!response.ok)throw Error('下载暂不可用')
   const bytes=await response.arrayBuffer()
   if(bytes.byteLength!==part.size||hex(await crypto.subtle.digest('SHA-256',bytes))!==part.sha256)throw Error('文件校验未通过')
   return new Blob([bytes])
  }catch(err){
   if(signal.aborted||attempt===2)throw err
   await new Promise(r=>setTimeout(r,800*(attempt+1)))
  }
 }
}
for(const [platform,meta] of Object.entries(packages)){
 const el=document.getElementById(platform),button=el.querySelector('button'),bar=el.querySelector('progress'),state=el.querySelector('small')
 const label=button.textContent
 const icon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M3 16v4h18v-4"/></svg>'
 button.innerHTML=icon+label
 button.disabled=false
 const sizes='ZIP · '+mb(meta.size)
 state.textContent=sizes
 const sum=document.createElement('code')
 sum.textContent=meta.name+'  '+meta.sha256
 document.getElementById('sums').append(sum)
 const data=new Array(meta.parts.length)
 let controller=null
 button.onclick=async()=>{
  if(controller){controller.abort();return}
  controller=new AbortController()
  const signal=controller.signal
  const timeout=setTimeout(()=>controller?.abort(),30*60*1000)
  const queue=meta.parts.map((part,i)=>i).filter(i=>!data[i])
  let error
  const paint=()=>{
   const n=data.reduce((v,b)=>v+(b?.size||0),0)
   bar.max=meta.size;bar.value=n;bar.hidden=false
   state.textContent=mb(n)+' / '+mb(meta.size)+'　·　'+Math.floor(100*n/meta.size)+'%'
  }
  paint();button.textContent='暂停下载'
  try{
   const worker=async()=>{
    while(queue.length&&!signal.aborted){
     const i=queue.shift()
     try{data[i]=await getPart(meta.parts[i],signal);paint()}
     catch(err){if(!signal.aborted)error=err;controller.abort();return}
    }
   }
   await Promise.all([worker(),worker(),worker()])
   if(error)throw error
   if(signal.aborted){
    state.textContent='已暂停，可在本页继续下载';button.textContent='继续下载';return
   }
   const zip=new Blob(data,{type:'application/zip'})
   if(zip.size!==meta.size)throw Error('文件大小异常')
   const url=URL.createObjectURL(zip),link=document.createElement('a')
   link.href=url;link.download=meta.name
   document.body.append(link);link.click();link.remove()
   setTimeout(()=>URL.revokeObjectURL(url),120000)
   data.fill(null)
   button.innerHTML=icon+label;state.textContent='分段校验通过，请查看浏览器下载记录';bar.hidden=true
  }catch(err){
   button.textContent='继续下载'
   state.textContent=(err.message||'下载中断')+'，请检查网络后重试。'
  }finally{clearTimeout(timeout);controller=null}
 }
}

