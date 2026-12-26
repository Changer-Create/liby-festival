// Web entry shares the native editor, projector, plan importer and live controls.
function webEntry(){
 const open=document.createElement('button')
 open.id='importPlan';open.textContent='打开活动'
 $('edittools').insertBefore(open,$('save'))
 open.onclick=()=>{if(!binding)$('localActivity').click()}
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
 document.querySelector('header small').textContent='网页版 · 0.8 预览'
 document.querySelector('.tip').textContent='把公屏窗口拖到扩展屏后，单击画面进入全屏。手机扫码签到、独立评委码及指定外屏放映请使用桌面版。'
 $('bgTip').textContent='图片、文字和现场记录保存在当前浏览器。交接前请点「保存活动」下载 JSON 文件。'
 window.eventStageUpdate=info=>{if(business&&info.session===a.session)updateBar(info)}
 $('downloadApp').onclick=()=>window.open('./download/','_blank','noopener,noreferrer')
 document.body.classList.add('webEdition')
 bootDesktop().catch(err=>{notify(err.message||'本地活动恢复失败，请打开活动文件');document.body.inert=false})
}
webEntry()

