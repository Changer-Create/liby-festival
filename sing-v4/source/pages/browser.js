// Web entry shares the native editor, projector, plan importer and live controls.
let phoneWorking=false
function phoneControls(info){
 const state=info.phoneStatus||'off'
 const caption={off:'手机连接',opening:'连接中…',online:'手机连接已开',retry:'手机重连中'}[state]
 const hint=info.phoneMessage||(info.network?'关闭手机连接并停用本场二维码':'开启手机扫码签到和独立评委打分')
 for(const button of [$('lan'),$('workspacePhoneButton')]){
  button.disabled=phoneWorking
  button.title=hint
  button.dataset.state=state
  button.setAttribute('aria-pressed',!!info.network)
  button.querySelector('span').textContent=caption
 }
 $('phoneHint').textContent=info.phoneMessage||({off:'',opening:'正在连接…',online:'请保持控台在线',retry:'请检查网络'})[state]
}
async function togglePhones(onlyEnable=false){
 if(phoneWorking||!business||business.sealedAt)return
 const on=!business.network
 if(onlyEnable&&!on)return
 const ask=on?'开启本场手机签到和评委打分？手机和控台均需联网，可以使用不同网络。手机所需的活动资料和提交内容将加密中转。请保持本页开启，评委码只发给本人。':'关闭手机连接后，本次签到码和所有评委码都将失效。已保存记录会保留。确认关闭？'
 if(!confirm(ask))return
 phoneWorking=true;phoneControls(business)
 const previous=a.session
 try{
  const info=await invoke('network',{on})
  if(previous!==a.session)return
  business=info;updateBar(info)
  notify(on?'已开启手机连接。请在「签到」开放签到，或在「评分 → 评委入口」分发专属码。':'手机连接已关闭，已保存的记录仍在本场活动中。')
 }catch(e){
  if($('businessWindow').open)alert(e.message)
 }finally{phoneWorking=false;if(business)phoneControls(business)}
}
function webEntry(){
 $('importPlan').onclick=()=>{if(!binding)$('localActivity').click()}
 $('localActivity').onchange=async e=>{
  const file=e.target.files[0];e.target.value=''
  if(!file||showing||binding)return
  if(!confirm('打开活动会替换浏览器的当前编排和现场记录。请先保存需要保留的活动。'))return
  try{await readPlan(await file.text())}catch{notify('无法读取该活动文件')}
 }
 $('save').lastChild.textContent='保存活动'
 $('save').onclick=async()=>{
  if(binding||!a.session)return
  try{
   const {snapshot}=await invoke('export')
   const link=document.createElement('a')
   const data=JSON.stringify({...a,business:snapshot})
   link.href=URL.createObjectURL(new Blob([data],{type:'application/json;charset=utf-8'}))
   link.download=(a.name||'活动').replace(/[\\/:*?"<>|]/g,'-')+'-活动.json'
   link.click();setTimeout(()=>URL.revokeObjectURL(link.href),60000)
   notify('活动文件已生成，包含本地业务记录，请妥善保管。')
  }catch(e){notify(e.message)}
 }
 document.querySelector('header small').textContent='网页版 · {{appVersion}} 预览'
 document.querySelector('.tip').textContent='放映时先在控台预览。点「打开公屏」，把新窗口拖到扩展屏后单击全屏。'
 $('bgTip').textContent='图片、文字和现场记录保存在当前浏览器。交接前请点「保存活动」下载 JSON 文件。'
 window.eventStageUpdate=info=>{if(business&&info.session===a.session)updateBar(info)}
 $('downloadApp').onclick=()=>window.open('./download/?v={{buildVersion}}','_blank','noopener,noreferrer')
 $('workspacePhoneButton').onclick=()=>togglePhones()
 window.enableStagePhones=()=>togglePhones(true)
 document.body.classList.add('webEdition')
 bootDesktop().catch(err=>{notify(err.message||'本地活动恢复失败，请打开活动文件');document.body.inert=false})
}
webEntry()

