'use strict'
const {app,BrowserWindow,Menu,dialog,screen,ipcMain,powerSaveBlocker}=require('electron')
const path=require('node:path'),fs=require('node:fs/promises')
const isMac=process.platform==='darwin'
const editorPreview=require('./package.json').editorPreview===true
const test=process.argv.includes('--stage-self-test')
app.setName(editorPreview?'活动运营控台-编辑预览':'活动运营控台')
if(editorPreview||test){
 // The packaged UI test creates activities. Keep them away from the operator's last event.
 const dir=test
  ? app.commandLine.getSwitchValue('user-data-dir')||require('node:fs').mkdtempSync(path.join(app.getPath('temp'),'event-stage-test-'))
  : path.join(app.getPath('appData'),'活动运营控台-编辑预览')
 require('node:fs').mkdirSync(dir,{recursive:true})
 app.setPath('userData',dir)
 app.setPath('sessionData',dir)
}
let flushing=false,ops,desk,stage,ready=false,pending=null,outputId=null,blocker,closing=false,autoClosing=false
function send(w,m){if(w&&!w.isDestroyed()&&!w.webContents.isCrashed())w.webContents.send('stage-update',m)}
const info=message=>send(desk,{op:'notice',message})
const currentScreen=()=>screen.getDisplayMatching(desk.getBounds())
function options(){
 const current=currentScreen()
 let external=0
 return screen.getAllDisplays().map(d=>({
  id:String(d.id),external:d.id!==current.id,
  label:[d.id===current.id?'控台屏':'扩展屏 '+(++external),d.size.width+'×'+d.size.height,d.label?.replace('内建视网膜显示器','内建')].filter(Boolean).join(' · ')
 }))
}
function devices(){if(desk&&!desk.isDestroyed())send(desk,{op:'displays',items:options()})}
function prefs(){return {preload:path.join(__dirname,'preload.js'),sandbox:true,contextIsolation:true,nodeIntegration:false,backgroundThrottling:false,devTools:false,spellcheck:false}}
function restrict(w){
 const c=w.webContents
 c.setWindowOpenHandler(()=>({action:'deny'}))
 c.on('will-navigate',e=>e.preventDefault())
 c.on('context-menu',e=>e.preventDefault())
 if(test)c.on('console-message',detail=>{if(detail.level==='error')console.error(detail.message.slice(0,200))})
}
function stop(message=''){
 const prior=stage
 stage=null;pending=null;outputId=null;ready=false
 if(blocker!==undefined){powerSaveBlocker.stop(blocker);blocker=undefined}
 if(prior&&!prior.isDestroyed())prior.destroy()
 if(!closing&&desk&&!desk.isDestroyed()){
  if(message)send(desk,{op:'lost',message})
  if(!test)desk.focus()
  devices()
 }
}
function refresh(){
 if(!desk||desk.isDestroyed())return
 if(stage){
  const target=screen.getAllDisplays().find(d=>String(d.id)===outputId)
  if(!target)stop('放映屏幕已断开，已停止输出。请重新选择屏幕。')
  else if(!test&&screen.getDisplayMatching(stage.getBounds()).id!==target.id)stop('屏幕布局已改变，请重新选择放映屏幕。')
 }
 devices()
}
function sendFrame(){if(stage&&ready&&pending)send(stage,{...pending,op:'frame'})}
function start(m){
 if(stage)stop()
 const d=screen.getAllDisplays().find(s=>String(s.id)===m.display)
 if(!test&&d&&screen.getAllDisplays().length>1&&currentScreen().id===d.id){
  const result=dialog.showMessageBoxSync(desk,{message:'所选放映屏幕也是控台屏幕',detail:'继续会盖住当前控台。如需双屏，请返回编排并选择扩展屏。',buttons:['取消输出','在本屏放映'],defaultId:0,cancelId:0})
  if(result!==1){send(desk,{op:'lost',message:'未输出，当前为预演。'});return}
 }
 if(!d){send(desk,{op:'lost',message:'放映屏幕不可用，请重新选择。'});devices();return}
 pending=m;outputId=m.display
 const win=new BrowserWindow({...d.bounds,show:false,backgroundColor:'#000000',frame:false,hasShadow:false,
  skipTaskbar:true,autoHideMenuBar:true,fullscreenable:true,enableLargerThanScreen:true,webPreferences:prefs()})
 stage=win
 restrict(win);win.setMenuBarVisibility(false)
 win.on('closed',()=>{if(stage===win)stop('放映窗口已关闭，保留当前页。')})
 let retried=false
 win.webContents.on('render-process-gone',()=>{
  if(stage!==win||closing)return
  const target=screen.getAllDisplays().find(s=>String(s.id)===outputId)
  if(retried||!target||(!test&&screen.getDisplayMatching(win.getBounds()).id!==target.id)){
   stop('放映中断，请核对显示器后从当前页重开。');return
  }
  retried=true;ready=false
  send(desk,{op:'recovering'})
  win.loadFile('Screen.html').catch(()=>{if(stage===win)stop('放映窗口未能恢复，请从当前页重开。')})
 })
 win.webContents.on('before-input-event',(e,input)=>{
  if(input.type!=='keyDown'||input.meta||input.alt||input.control)return
  e.preventDefault()
  if(!input.isAutoRepeat)send(desk,{op:'key',key:input.key})
 })
 win.loadFile('Screen.html').catch(()=>{if(stage===win)stop('公屏加载失败，请重试。')})
 if(!test){
  win.setBounds(d.bounds)
  if(isMac)win.setSimpleFullScreen(true)
  else win.setFullScreen(true)
  win.show()
  if(d.id!==currentScreen().id)desk.focus()
  blocker=powerSaveBlocker.start('prevent-display-sleep')
 }
}
async function fileAction(m){
 if(stage)return
 if(m.op==='save'){
  const name=String(m.name||'活动').replace(/[\\/:*?"<>|]/g,'-').slice(0,70)
  const {canceled,filePath}=await dialog.showSaveDialog(desk,{title:'保存活动',defaultPath:name+'.json',filters:[{name:'活动文件',extensions:['json']}]})
  if(!canceled&&filePath){
   const tmp=filePath+'.'+Date.now()+'.tmp'
   const output=JSON.stringify(ops.pack(JSON.parse(m.json)))
   await fs.writeFile(tmp,output,{flag:'wx',mode:0o600,flush:true})
   await fs.rename(tmp,filePath)
   info('已保存 '+path.basename(filePath))
  }
 }else{
  const {canceled,filePaths}=await dialog.showOpenDialog(desk,{title:'打开活动或网页编排副本',properties:['openFile'],filters:[{name:'活动与编排副本',extensions:['json','html']}]})
  if(!canceled&&filePaths.length)send(desk,{op:'load',text:await fs.readFile(filePaths[0],'utf8')})
 }
}
ipcMain.on('stage-event',(e,m)=>{
 if(!m||closing||e.senderFrame!==e.sender.mainFrame)return
 if(desk&&!desk.isDestroyed()&&e.sender===desk.webContents){
  if(m.op==='ready')devices()
  if(m.op==='start')start(m)
  if(m.op==='frame'&&stage&&outputId===m.display){pending=m;sendFrame()}
  if(m.op==='stop')stop()
  if(m.op==='save'||m.op==='open')fileAction(m).catch(err=>info('文件操作失败，'+err.message))
 }else if(stage&&e.sender===stage.webContents){
  if(m.op==='ready'){ready=true;sendFrame()}
  if(m.op==='shown'&&m.serial===pending?.serial){
   if(!pending.black&&m.page===pending.page)ops.rememberPage(m.page)
   send(desk,m)
  }
  if(m.op==='failed'&&m.serial===pending?.serial)send(desk,m)
  if(m.op==='click'&&outputId===String(currentScreen().id))send(desk,{op:'key',key:'ArrowRight'})
 }
})
if(!test&&!app.requestSingleInstanceLock())app.quit()
else app.whenReady().then(async()=>{
 const display=screen.getAllDisplays().find(d=>d.internal)||screen.getPrimaryDisplay()
 const {x,y,width:w,height:h}=display.workArea
 const width=Math.min(1460,w),height=Math.min(950,h)
 desk=new BrowserWindow({x:x+Math.floor((w-width)/2),y:y+Math.floor((h-height)/2),width,height,
  minWidth:820,minHeight:580,show:false,title:'活动运营控台',autoHideMenuBar:true,webPreferences:prefs()})
 restrict(desk)
 Menu.setApplicationMenu(isMac?Menu.buildFromTemplate([{label:'活动运营控台',submenu:[{role:'quit'}]},{label:'编辑',submenu:[{role:'undo'},{role:'redo'},{type:'separator'},{role:'cut'},{role:'copy'},{role:'paste'},{role:'selectAll'}]}]):null)
 desk.on('close',e=>{
  if(!test&&!autoClosing){
   if(flushing){e.preventDefault();return}
   if(ops?.hub?.session&&ops.hub.stats().rolling){
    e.preventDefault();dialog.showMessageBoxSync(desk,{message:'正在滚号，请先停止抽奖或取消空缺重抽。'});return
   }
   const v=dialog.showMessageBoxSync(desk,{message:'退出活动运营控台？',detail:'放映及手机服务将结束。请确认已保存活动文件，换机时需重新发放入口。',buttons:['取消','退出'],defaultId:0,cancelId:0})
   if(v!==1){e.preventDefault();return}
   if(ops?.hub?.session&&!desk.webContents.isCrashed()){
    // Persist the final keystroke even if the user closed before the draft timer.
    e.preventDefault();flushing=true
    desk.webContents.executeJavaScript('JSON.stringify(a)').then(text=>ops.checkpoint(JSON.parse(text))).then(()=>{
     if(ops.hub.stats().rolling){info('请先停止抽奖再退出。');return}
     autoClosing=true;desk.close()
    }).catch(()=>{
     if(!desk.isDestroyed()&&dialog.showMessageBoxSync(desk,{message:'最后的页面修改未能自动保存',detail:'建议返回控台，先将活动另存到有空间的位置。',buttons:['返回控台','仍然退出'],defaultId:0,cancelId:0})===1){autoClosing=true;desk.close()}
    }).finally(()=>{flushing=false})
    return
   }
  }
  closing=true;ops?.closeAll();stop()
 })
 desk.webContents.on('render-process-gone',()=>{
  if(closing)return
  stop()
  desk.reload()
 })
 desk.on('moved',devices)
 for(const event of ['display-added','display-removed','display-metrics-changed'])screen.on(event,refresh)
 ops=await require('./live/bridge').connect(desk,{test,info})
 await desk.loadFile('Console.html')
 if(!test){desk.show();desk.focus()}
 else{
  try{await require('./smoke.js')({desk,output:()=>stage,screen,options,refresh,ops});autoClosing=true;app.exit(0)}
  catch(err){console.error(String(err),err.stack);app.exit(1)}
 }
}).catch(err=>{console.error(err);app.exit(1)})
app.on('second-instance',()=>{if(desk&&!desk.isDestroyed()){desk.restore();desk.show();desk.focus()}})
app.on('window-all-closed',()=>app.quit())
