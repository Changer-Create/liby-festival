// Used only by the web edition's authenticated manager frame.
let displayedInvites=''
function openJudgeAccess(){
 popup('独立评委入口','<p id="inviteMessage"></p><div id="inviteTools"></div><div id="codes"></div>')
 displayedInvites=''
 refreshInvites()
}
function rotateJudge(j){
 if(!confirm('确认更换「'+s.judges[j]+'」的二维码？此评委的旧链接将失效，已交分数保留。'))return
 dlg.close();send('rotateJudge',{j})
}
function refreshInvites(){
 const codes=$('codes')
 if(!dlg.open||!codes||!s.keys)return
 const key=JSON.stringify([s.mobileState,s.mobileLinks,s.keys])
 if(key===displayedInvites)return
 displayedInvites=key
 codes.replaceChildren()
 const tools=$('inviteTools')
 tools.replaceChildren()
 const add=(slot,label,action)=>{
  const b=document.createElement('button')
  b.type='button';b.className='light';b.textContent=label;b.onclick=action
  slot.append(b)
  return b
 }
 const ready=s.mobileState==='online'
 $('inviteMessage').textContent=ready?'每位评委只扫自己的码。可用手机流量或 Wi-Fi，入口请单独发送给本人。':
  s.mobileState==='off'?'开启手机连接后，每位评委都会有自己的二维码。也可在本机单独录入。':
  s.mobileState==='retry'?'手机连接中断，正在重连。已保存的分数会保留。':'正在准备手机入口…'
 if(s.mobileState==='off')add(tools,'开启手机连接',async()=>{
  await window.parent.enableStagePhones?.()
  sync()
 })
 s.keys.forEach((local,i)=>{
  const row=document.createElement('div'),title=document.createElement('b')
  title.textContent=s.judges[i];row.append(title)
  const url=s.mobileLinks?.[i]
  if(url){
   const canvas=document.createElement('canvas')
   canvas.setAttribute('aria-label',s.judges[i]+'的专属评分二维码')
   row.append(canvas)
   QR.toCanvas(canvas,url,{width:224,margin:4})
   const anchor=document.createElement('a')
   anchor.href=url;anchor.target='_blank';anchor.rel='noopener noreferrer';anchor.textContent='打开专属评分页'
   row.append(anchor)
   const copy=add(row,'复制专属链接',async()=>{
    try{await navigator.clipboard.writeText(url);copy.textContent='已复制';setTimeout(()=>copy.textContent='复制专属链接',1600)}
    catch{prompt('请复制此评委的专属链接',url)}
   })
   add(row,'保存二维码',async()=>{
    const canvas=document.createElement('canvas')
    await QR.toCanvas(canvas,url,{width:1080,margin:4})
    const a=document.createElement('a')
    a.href=canvas.toDataURL('image/png');a.download='评委入口-'+s.judges[i]+'.png';a.click()
   })
   add(row,'更换二维码',()=>rotateJudge(i))
  }else if(ready){
   const note=document.createElement('small')
   note.textContent='正在生成新码…';row.append(note)
  }
  add(row,'本机录入',()=>{
   const win=window.open('./index.html?v={{buildVersion}}#'+local,'_blank','popup,width=520,height=810')
   if(!win)alert('请允许控台打开本机评委窗口')
  })
  codes.append(row)
 })
}
