'use strict'
const {BrowserWindow,dialog,ipcMain,app,screen,shell}=require('electron')
const path=require('node:path'),fs=require('node:fs')
const {create,write,id}=require('./service')
const {must}=require('./check')
const cloudBase='https://changer-create.github.io/liby-festival/sing-v4/'
const title={1:'评分管理',2:'抽奖管理',4:'签到管理'}

// Only the packaged main frame may control windows or request an activity backup.
async function connect(desk,{test,info}){
 const dir=path.join(app.getPath('userData'),'events-v1')
 const last=path.join(dir,'current.json'),cursor=path.join(dir,'projection.json')
 let checkpointId='',lastPage=-1
 const hub=create(dir,{loopback:test,onUpdate:s=>{
  if(!desk.isDestroyed()&&!desk.webContents.isCrashed())desk.webContents.send('stage-update',{op:'summary',stats:{...s,cloud:!!remote}})
 }})
 await hub.listen()
 let remote=null
 const windows=new Map()
 const closeAll=()=>{
  for(const win of [...windows.values()])if(!win.isDestroyed())win.destroy()
  windows.clear()
 }
 const publicUrls=()=>({...hub.urls().screen,...(remote?{1:remote.screen}:{})})
 const parentFile=uid=>path.join(dir,'rehearsal-'+uid+'.json')
 const practicing=()=>!!hub.session&&fs.existsSync(parentFile(hub.session))
 function state(){
  const stats=hub.stats()
  const groups=stats.groups.map(g=>({...g,src:hub.urls(g.uid).screen[g.kind]}))
  return {...stats,groups,practice:practicing(),cloud:!!remote,session:hub.session,screen:publicUrls()}
 }
 function manage(k,uid=''){
  const group=uid?hub.stats().groups.find(g=>g.uid===uid&&g.kind===k):null
  must(!uid||group,'没有找到该项目')
  const slot=uid||k,caption=title[k]+(group?' · '+group.name:'')
  must(Object.hasOwn(title,k),'未知工作区')
  const url=remote&&k===1&&!uid?remote.admin:hub.urls(uid).admin[k]
  if(windows.has(slot)){
   const win=windows.get(slot)
   if(win.isMinimized())win.restore()
   if(!test){win.show();win.focus()}
   return
  }
  const display=screen.getDisplayMatching(desk.getBounds()).workArea
  const width=Math.min(1380,display.width),height=Math.min(920,display.height)
  const w=new BrowserWindow({title:caption,width,height,minWidth:800,minHeight:560,
   x:display.x+Math.floor((display.width-width)/2),y:display.y+Math.floor((display.height-height)/2),
   parent:desk,autoHideMenuBar:true,show:false,backgroundColor:'#f2f6fc',
   webPreferences:{contextIsolation:true,nodeIntegration:false,sandbox:true,devTools:false,spellcheck:false,backgroundThrottling:false}})
  windows.set(slot,w)
  if(test){
   w.webContents.on('console-message',d=>{if(d.level==='error')console.error('workspace',k,d.message.slice(0,160))})
   w.webContents.on('did-fail-load',(_e,code)=>console.log('load failed',k,code))
  }
  w.webContents.on('page-title-updated',e=>e.preventDefault())
  w.setMenuBarVisibility(false)
  w.webContents.on('will-navigate',e=>e.preventDefault())
  w.webContents.setWindowOpenHandler(({url:link})=>{
   if(k===1){
    try{
     const base=new URL(url),target=new URL(link)
     if(target.pathname===base.pathname&&target.port===base.port&&target.protocol===base.protocol&&target.hash&&target.hash!==base.hash&&
      (remote?target.origin===base.origin:/^(\d{1,3}\.){3}\d{1,3}$/.test(target.hostname))){
      return {action:'allow',overrideBrowserWindowOptions:{width:520,height:800,autoHideMenuBar:true,webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true}}}
     }
    }catch{}
   }
   return {action:'deny'}
  })
  w.on('close',e=>{
   if(k===2&&!test&&(uid?hub.stats().groups.find(g=>g.uid===uid)?.rolling:hub.stats().primaryRolling)){
    e.preventDefault()
    dialog.showMessageBoxSync(w,{type:'info',message:'正在滚号',detail:'请先停止开奖，或取消本次空缺重抽。'})
   }
  })
  w.on('closed',()=>{if(windows.get(slot)===w)windows.delete(slot)})
  w.webContents.on('render-process-gone',()=>{
   if(k===2)hub.cancel(uid)
   if(!w.isDestroyed())w.destroy()
   info(title[k]+'意外关闭，请重新打开并核对记录。')
  })
  w.loadURL(url).then(()=>{if(!w.isDestroyed()&&!test){w.show();w.focus()}}).catch(()=>{
   if(!w.isDestroyed()){w.destroy();info(title[k]+'未加载，请检查连接。')}
  })
 }
 async function cloud(){
  if(!remote){
   const choice=await dialog.showOpenDialog(desk,{title:'同时选取原 V4 比赛入口的 01 管理后台和 02 投屏电脑文件',properties:['openFile','multiSelections'],filters:[{name:'V4 入口',extensions:['html']}]})
   if(choice.canceled)return
   const read=prefix=>{
    const file=choice.filePaths.find(f=>path.basename(f).startsWith(prefix))
    must(file&&fs.statSync(file).size<8192,'请同时选择原版 01、02 两个入口文件')
    const html=fs.readFileSync(file,'utf8')
    const href=html.match(/href="([^"]+)"/)?.[1]
    must(href?.startsWith(cloudBase+'#')&&new URL(href).hash.length>10,'评分入口与原版不符')
    return href
   }
   const admin=read('01-管理后台'),publicURL=read('02-投屏电脑')
   must(admin!==publicURL,'后台与投屏入口必须分开')
   if(dialog.showMessageBoxSync(desk,{message:'切换到原 V4 云端场次？',detail:'仅限这两份原始入口。将连接既有比赛，操作直接影响线上数据。当前本地分数不会上传。',buttons:['取消','切换到线上'],cancelId:0,defaultId:0})!==1)return
   remote={admin,screen:publicURL}
  }else remote=null
  windows.get(1)?.destroy()
 }
 function checkpoint(plan){
  must(plan?.session===hub.session,'活动已更换')
  const stamp=id()
  write(last,{...plan,checkpointId:stamp})
  checkpointId=stamp;lastPage=plan.index
 }
 // A projector acknowledgment advances only a small cursor. A later edited
 // plan has a new id, so an old cursor cannot select a page in a different deck.
 function rememberPage(index){
  if(!checkpointId||index===lastPage||!Number.isSafeInteger(index)||index<0)return
  try{
   write(cursor,{session:hub.session,checkpointId,index})
   lastPage=index
  }catch{info('放映位置未能保存，请记下当前页并检查磁盘空间。')}
 }
 function resume(){
  if(test&&!hub.session&&!(process.env.EVENT_RESTORE_TEST==='1'&&process.argv.some(x=>x.startsWith('--user-data-dir='))))return null
  if(!fs.existsSync(last))return null
  const raw=fs.readFileSync(last,'utf8')
  if(!fs.existsSync(cursor))return raw
  try{
   const mark=JSON.parse(fs.readFileSync(cursor,'utf8'))
   const plan=JSON.parse(raw)
   if(mark.checkpointId&&mark.checkpointId===plan.checkpointId&&mark.session===plan.session&&Number.isSafeInteger(mark.index)&&mark.index>=0&&mark.index<plan.items.length){
    plan.index=mark.index
    return JSON.stringify(plan)
   }
  }catch{} // The deck remains usable if only the cursor file is unreadable.
  return raw
 }
 ipcMain.handle('business',async(e,m)=>{
  if(desk.isDestroyed()||e.sender!==desk.webContents||e.senderFrame!==desk.webContents.mainFrame)return {error:'仅控台可操作'}
  try{
   if(m.op==='resume')return {plan:resume()}
   if(m.op==='bind'){
    const plan=m.plan
    if(hub.session&&hub.stats().rolling){
     if(plan.session===hub.session&&!m.snapshot)return {...state(),known:true}
     throw Error('请先停止滚号再更换活动')
    }
    let uid=plan.session||id()
    if(!test&&m.snapshot&&/^[a-f0-9]{32}$/i.test(uid)&&fs.existsSync(path.join(dir,uid+'.json'))){
     const found=JSON.parse(fs.readFileSync(path.join(dir,uid+'.json'),'utf8'))
     const options=['使用本机进度','将文件作为独立场次','取消']
     const action=dialog.showMessageBoxSync(desk,{type:'question',title:'打开活动',message:'本机已有该场次的现场记录',detail:'文件包含第 '+m.snapshot.rev+' 版，本机保存至第 '+found.rev+' 版。使用本机进度会保留当前评分、签到和中奖记录。以独立场次打开将使用文件快照，手机入口将重新生成。两种方式均使用文件中的页面编排。',buttons:options,defaultId:0,cancelId:2})
     if(action===2)return {cancelled:true}
     if(action===1)uid=id()
    }
    const known=hub.bind(uid,plan.name,m.snapshot,plan.items)
    closeAll()
    remote=null
    plan.session=uid
    checkpoint(plan)
    return {...state(),known}
   }
   must(m.session&&m.session===hub.session,'活动未就绪，请稍后再试')
   switch(m.op){
    case 'guide':{
     const message=await shell.openPath(path.join(__dirname,'..','Guide.html'))
     if(message)throw Error('请打开程序附带的使用说明 Guide.html')
     return {ok:true}
    }
    case 'practice':{
     must(!remote&&!hub.stats().rolling,'请结束抽奖并切回本地评分后再进行彩排')
     checkpoint(m.plan)
     const returning=practicing()
     const plan=returning?JSON.parse(fs.readFileSync(parentFile(hub.session),'utf8')):{...m.plan,session:id()}
     if(!returning)write(parentFile(plan.session),m.plan)
     hub.bind(plan.session,plan.name,returning?null:hub.rehearse())
     closeAll()
     checkpoint(plan)
     return {plan,info:state()}
    }
    case 'checkpoint':checkpoint(m.plan);hub.rename(m.plan.name);return {ok:true}
    case 'project':{
     const uid=hub.project(m.k,m.label)
     return {uid,info:state()}
    }
    case 'manage':
     hub.rename(m.name)
     if(m.k===1)hub.setCast(m.cast||[])
     manage(m.k,m.uid);break
    case 'seal':{
     must(!remote&&!practicing(),'请先结束彩排并返回本地正式场次')
     checkpoint(m.plan)
     hub.seal(!!m.value)
     closeAll()
     break
    }
    case 'network':hub.toggle(!!m.on);break
    case 'cloud':must(!hub.stats().sealedAt,'封存场次不能连接云端');must(!practicing(),'彩排中不能连接正式云端');await cloud();break
    case 'stats':return {...hub.stats(),cloud:!!remote}
    default:throw Error('未知操作')
   }
   return state()
  }catch(err){return {error:err.message||'无法更新现场数据'}}
 })
 desk.on('closed',()=>{closeAll();hub.server.close()})
 return {hub,windows,state,closeAll,checkpoint,rememberPage,pack(plan){
  must(plan.session===hub.session&&!hub.stats().rolling,'请在开奖结束且活动就绪后保存')
  checkpoint(plan)
  return {...plan,business:hub.export()}
 }}
}
module.exports={connect}
