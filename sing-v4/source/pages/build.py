"""Compile the public GitHub Pages client using the shipped UI and the local state machines."""
from pathlib import Path
import os,re,json,shutil,hashlib,base64,html
here=Path(__file__).resolve().parent
src=here.parent
import sys
out=Path(sys.argv[1]).resolve()
editor=src/'editor'
assets=src
live=src/'live'
web=live/'web'
app=out/'console'
modules=app/'live'
downloads=app/'download'
version=json.loads((src/'package.json').read_text(encoding='utf-8'))['version']
web_version=version+'-web.4'
for p in [app,downloads,modules/'assets',app/'art']:
    p.mkdir(parents=True,exist_ok=True)

def read(file):return file.read_text()
def write(file,content):
    # Keep each HTML entry and its scripts on the same release across Pages cache refreshes.
    file.write_text(content.replace('{{buildVersion}}',version if file.parent==downloads else web_version).replace('{{appVersion}}',version.split('-')[0]))
def replace(s,old,new):
    if s.count(old)!=1:raise ValueError('无法合并源码 '+old[:65])
    return s.replace(old,new,1)
def part(s,first,last):
    start=s.index(first)
    return s[start:s.index(last,start)]
def block(s,first,last,new):
    return replace(s,part(s,first,last),new+'\n')
manifest=json.loads((here/'packages.json').read_text())
for key,platform in [('mac','macOS-arm64'),('win','Windows-x64')]:
    meta=manifest[key]
    if meta['name']!=f'EventStage-{version}-{platform}.zip' or sum(p['size'] for p in meta['parts'])!=meta['size']:
        raise ValueError(f'请先同步 {platform} 下载包和 packages.json')
write(downloads/'index.html',read(here/'download.html'))
write(downloads/'download.js',replace(read(here/'download.js'),'/* manifest */{}',json.dumps(manifest,separators=(',',':'))))
shutil.copy2(src/'Guide.html',app/'guide.html')
shutil.copy2(here/'publicLink.js',modules/'local.js')
write(modules/'relay.js',replace(read(here/'relay.js'),'/* Realtime transport */',read(here/'realtime.js')))
for f in ('style.css','engine.js','JSZip-LICENSE.txt','QR-LICENSE.txt'):
    shutil.copy2(web/f,modules/f)
for f in ('scene.webp','mark.webp','group.webp','culture.webp','singer.png','logo.png','qr.js','jszip.js'):
    shutil.copy2(web/'assets'/f,modules/'assets'/f)

# Use local business data, never the legacy cloud service, unless explicitly connected by the operator.
service=read(live/'service.js')
host=read(here/'webhost.js')
host=replace(host,'/* Attendance module */',read(live/'check.js'))
host=replace(host,'/* Scoring module */',read(live/'engine.js'))
drawEngine=read(live/'raffle.js')
drawEngine=block(drawEngine,'const {randomBytes,randomInt}', 'const validId=', '')
host=replace(host,'/* Draw module */',drawEngine)
defaults=part(service,'function initial(){','function write(file,obj){').replace("const raffle=require('./raffle')",'')
host=replace(host,'/* Portable business data */',defaults)
host=replace(host,'/* Common project operations */',part(service,'const live=new Map()','function bind(uid,title,snapshot,items=[]){'))
routes=part(service,'const staffFor=key=>','send(404,{})\n   }catch')
routes=replace(routes,"if(route==='/api'){","if(route==='/api'){\n     must(!publicView||!p.op,'放映端只可查看')")
routes=replace(routes,"role:'admin',sealedAt:db.sealedAt||null,list:c.list","role:'admin',localGuest:db.sealedAt?'':c.token,sealedAt:db.sealedAt||null,list:c.list")
routes=replace(routes,"if(staff)data.sealedAt=db.sealedAt||null", """if(staff){
      data.sealedAt=db.sealedAt||null
      data.mobileState=mobile.status()
      data.mobileLinks=obj.score.keys.map(k=>mobile.link(1,k))
     }""")
routes=replace(routes,"obj.score.rev,role,network,name","obj.score.rev,role,network,staff?mobile.epoch:0,name")
routes=replace(routes,"const url=ip?'http://'+ip+':'+port+'/check#'+c.token:''","const url=mobile.link(4,c.token)")
routes=replace(routes,"const tag=[c.rev,name,ip,network]","const tag=[c.rev,name,ip,network,mobile.epoch]")
routes=replace(routes,"Object.assign(info,{url,signed:","Object.assign(info,{url,mobileState:mobile.status(),signed:")
host=replace(host,'/* Web mobile host */',read(here/'mobileHost.js'))
host=replace(host,'/* Service routes */',routes)
write(app/'host.js',host)

def local_page(raw,mobile=True):
    scripts='<script src="relay.js?v={{buildVersion}}"></script><script src="local.js?v={{buildVersion}}"></script>' if mobile else '<script src="local.js"></script>'
    return replace(raw,'<head>','<head><meta name="referrer" content="no-referrer">'+scripts)
def calls(s,route):
    return s.replace("fetch('/"+route+"',","deskQuery('/"+route+"',")
score=read(web/'app.js')
score=replace(score,"fetch(window.FINAL_API||'/api',","deskQuery('/api',")
score=block(score,'function openJudgeAccess(){','function csv(){',read(here/'judgeAccess.js'))
score=replace(score,"else if(role==='admin')control()","else if(role==='admin'){control();refreshInvites()}")
score=replace(score,"async function api(p){","async function api(p,signal){")
score=replace(score," return requestState(p)\n"," return requestState(p,signal)\n")
score=replace(score,"async function requestState(p){","async function requestState(p,signal){")
score=replace(score,",signal:AbortSignal.timeout(12500)",",signal")
score=block(score,"async function sync(p={}){","  notice.hidden=true","""const sync=window.stageRequests(async(p,signal)=>{
 busy=true
 try{
  const a=await api(p,signal)
  if(signal?.aborted)return""")
score=replace(score," }catch(e){\n  if(p.op==='vote'", " }catch(e){\n  if(signal?.aborted)return\n  if(p.op==='vote'")
score=replace(score," }finally{busy=false}\n}", " }finally{busy=false}\n})")
score=replace(score,"sync();setInterval(()=>sync(),cloud?1500:800)",read(here/'phoneScore.js'))
score=replace(score,"notice.textContent=/入口/.test(e.message)?e.message:'连接中断，正在重连…'","notice.textContent=window.isStagePhone||/入口/.test(e.message)?e.message:'连接中断，正在重连…'")
score=replace(score,"if(/入口已失效/.test(e.message)){","if(/入口已失效/.test(e.message)){window.stageInviteClosed=true;")
score=replace(score,"change.status='保存中';el.readOnly=true;display()","change.status='保存中';el.readOnly=true;display();saveStatus()")
score=replace(score,"  if(a.same)return","""  if(a.same)return
  if(p.op==='vote'&&a.voteError){
   edits.delete(p.i);last=''
  }""")
score=replace(score,"  tag=a.tag||''","""  tag=a.tag||''
  if(p.op==='vote'&&a.voteError)alert(a.voteError)""")
score=replace(score,"  if(p.op==='vote'&&edits.has(p.i)){edits.get(p.i).status='未保存，点此重试';tag='';judge()}","""  if(p.op==='vote'&&edits.has(p.i)){
   tag=''
   if(/入口已失效/.test(e.message)){
    window.stageInviteClosed=true;edits.clear();app.replaceChildren();last='';s=null
   }else{
    edits.get(p.i).status='待重试'
    judge()
   }
   notice.hidden=false;notice.textContent=e.message
   return
  }""")
score=replace(score,"   note.className=entry?'dirty':saved?'good':''","""   note.className=entry?'dirty':saved?'good':''
   scoreRetry(note,el,r,entry)""")
score=replace(score,"if(!r.locked&&r.score!==Math.round(Number(d.value)*100))","if(!r.locked&&r.score!==Math.round(Number(d.value.replace(/[。．,，]/g,'.'))*100))")
score=replace(score,"温馨提醒：请核对姓名，逐项确认评分是否已保存","请核对姓名，逐项确认评分是否已保存")
write(modules/'app.js',score)
score_page=local_page(read(web/'index.html')).replace('歌王争霸赛 · 立白科技集团文化节','现场评分 · 活动运营控台')
score_page=replace(score_page,'href="style.css"','href="style.css?v={{buildVersion}}"')
score_page=replace(score_page,'</head>','<style>#codes>div{max-width:100%;min-width:150px;overflow-wrap:anywhere;border:1px solid #dfe8f6;padding:14px;border-radius:14px;align-content:start}#codes canvas{max-width:100%}#codes a{color:#1454cf;text-decoration:underline}#inviteMessage{line-height:1.65;color:#496386}#inviteTools button{margin-top:12px}body.judge h1,body.judge .scorehead{font-style:normal}.phone .cell .scoreRetry{width:100%;min-height:36px;padding:6px 2px;margin:2px 0 0;background:#fff0f4;color:#a51148;border:1px solid #f4b7ca;font:600 12px/1.35 system-ui;white-space:nowrap;border-radius:8px;box-shadow:none}.phone .cell .scoreRetry:focus-visible{outline:2px solid #175ae5}</style></head>')
write(modules/'index.html',replace(score_page,'src="app.js"','src="app.js?v={{buildVersion}}"'))
attendance=calls(local_page(read(web/'check.html')),'attendance')
attendance=attendance.replace('src="/assets/','src="./assets/')
attendance=replace(attendance,'<label>局域网地址','<label hidden>局域网地址')
attendance=replace(attendance,'<button id="rotate">更换二维码</button>','<button id="rotate">更换二维码</button></div><div class="row"><button id="enablePhones" class="primary" hidden>开启手机连接</button><button id="registerLocal">本机登记</button>')
attendance=replace(attendance,'<button id="qrSave" hidden>保存签到码</button>', '<button id="qrSave" hidden>保存签到码</button> <button id="copyLink" hidden>复制链接</button>')
attendance=replace(attendance,'<p id="result" role="status"></p>','<p id="result" role="status"></p><button id="retryPhone" hidden>重新连接</button>')
attendance=replace(attendance,"key=location.hash.slice(1),","key=location.hash.slice(1).split('.')[0],")
attendance=replace(attendance,",signal:AbortSignal.timeout(8000)",",signal")
attendance=block(attendance,'async function send(op,fields={}){',' busy=true',"""function send(op,fields={}){return dispatchCheck({op,fields})}
const dispatchCheck=window.stageRequests(async({op,fields={}},signal)=>{""")
attendance=replace(attendance,"  const data=await response.json()","  const data=await response.json()\n  if(signal?.aborted)return")
attendance=replace(attendance," busy=true",""" if(op==='join'&&joined)return
 busy=true
 if(op==='join'){
  $('submit').disabled=true
  $('result').textContent='正在提交，请等待控台确认…'
 }""")
attendance=replace(attendance,"  if(data.same)return","""  if(data.same)return
  $('retryPhone').hidden=true""")
attendance=replace(attendance,"else if(info.role==='guest')$('result').textContent=e.message","""else if(window.isStagePhone){
   info.tag=''
   const expired=/入口已失效|入口校验失败|入口类型不符/.test(e.message)
   if(!op||expired)phoneNotice(e.message,expired)
   if(op)$('result').textContent=e.message
  }else if(info.role==='guest')$('result').textContent=e.message""")
attendance=replace(attendance,"}finally{busy=false}\n}","}finally{busy=false;$('submit').disabled=false}\n})")
attendance=replace(attendance,"const tip=!s.open?'签到暂未开放':!s.url?'请在控台开启手机连接并接入局域网':'连接现场 Wi-Fi，扫码签到'", """const waiting=s.mobileState==='retry'?'手机连接中断，正在重连…':s.mobileState==='off'?'请开启手机连接，也可在本机登记':'正在准备签到码…'
 const tip=!s.url?waiting:!s.open?'签到暂未开放，可提前保存签到码':'请用手机扫码签到'""")
attendance=replace(attendance,"s.url?tip:'等待签到网络连接'","s.url?tip:s.mobileState==='retry'?'签到连接中断，正在恢复':'请到签到处登记'")
attendance=replace(attendance,"$('admin').hidden=false;",r"""$('registerLocal').disabled=!s.open||!!s.sealedAt
 $('registerLocal').onclick=()=>{
  if(!window.open('./check.html?v={{buildVersion}}#'+s.localGuest,'_blank','popup,width=480,height=690'))msg('请允许打开本机登记窗口')
 }
 $('enablePhones').hidden=!!s.sealedAt||s.mobileState!=='off'
 $('enablePhones').onclick=async()=>{await window.parent.enableStagePhones?.();send()}
 $('rotate').hidden=$('copyLink').hidden=!s.url
 $('copyLink').onclick=async()=>{
  try{await navigator.clipboard.writeText(s.url);msg('签到链接已复制')}
  catch{prompt('复制签到链接',s.url)}
 }
 $('admin').hidden=false;""")
attendance=replace(attendance,"send();setInterval(()=>{if(!joined)send()},1400)",read(here/'phoneCheck.js'))
write(modules/'check.html',attendance)
draw=calls(local_page(read(web/'draw.html'),False),'raffle')
draw=block(draw,'  const xhr=new XMLHttpRequest()', ' }catch{',"""  reply=window.contactDesk('/raffle',{key,owner,writeId,...fields})
  if(!reply)throw Error()""")
write(modules/'draw.html',draw)

# Keep the initial controller light. Fonts and media are served from this same site.
for i in range(1,6):
    shutil.copy2(editor/f'art{i}.webp',app/'art'/f'art{i}.webp')
shutil.copytree(src.parent/'console'/'fonts',app/'fonts',dirs_exist_ok=True)
fonts=''.join(p.read_text() for p in sorted((src.parent/'console').glob('type-*.css')))
# Group embedded font declarations by typeface; browsers load the custom faces on demand.
fontsets={}
for face in re.findall(r'@font-face\s*\{[^}]+\}',fonts):
    family=re.search(r"font-family:\s*'([^']+)'",face)[1]
    fontsets.setdefault(family,[]).append(face)
notes=(src.parent/'console'/'FONT-LICENSE.txt').read_text()
write(app/'FONT-LICENSE.txt',notes.strip())
fontFiles={}
for index,(family,faces) in enumerate(fontsets.items()):
    filename='type-'+str(index)+'.css'
    fontFiles[family]=filename
    write(app/filename,notes+'\n'+'\n'.join(faces))
fontsJS='const stageFonts='+json.dumps(fontFiles)+'\n'+read(here/'type.js')
write(app/'type.js',fontsJS)
sheet=''.join(read(editor/name) for name in ['controls.css','extended.css','ribbon.css','fonts.css'])+read(here/'browser.css')
body=re.sub(r'\{\{(art\d+\.webp)\}\}',r'./art/\1',read(editor/'template.html'))
body=block(body,'<div id="offlineMode"', '<main>','')
body=replace(body,'<button id="userGuide">','<button id="downloadApp" class="soft">下载桌面版</button><button id="userGuide">')
body=replace(body,'</main>','''</main>
<dialog id="businessWindow" aria-labelledby="windowCaption">
 <div class="windowHead"><strong id="windowCaption">现场管理</strong><div id="workspacePhones" hidden><small id="phoneHint" role="status"></small><button id="workspacePhoneButton" type="button" class="soft" aria-pressed="false"><span>手机连接</span></button></div><button id="closeWorkspace" class="soft" type="button">返回控台</button></div>
 <iframe id="businessFrame" title="现场管理工作区" referrerpolicy="no-referrer"></iframe>
</dialog>
<input id="localActivity" type="file" accept=".json,.html,application/json,text/html" hidden>
<input id="privateFiles" type="file" accept=".html,text/html" multiple hidden>''')
write(app/'index.html','''<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer">
<meta name="robots" content="noindex,nofollow"><title>活动运营控台 · 编排与放映</title>
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self' data: blob:; font-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self' https://bjjralybdcuczwllxbvo.supabase.co/functions/v1/event-stage-mobile wss://bjjralybdcuczwllxbvo.supabase.co/realtime/v1/websocket; frame-src 'self'; object-src 'none'; base-uri 'none'">
<style>'''+sheet+'''</style></head><body>'''+body+'''
<script src="type.js"></script><script src="live/relay.js?v={{buildVersion}}"></script><script src="host.js?v={{buildVersion}}"></script><script src="console.js?v={{buildVersion}}"></script></body></html>''')
script=re.sub(r'/\* Include ([a-z]+\.js) \*/',lambda match:read(editor/match[1]),read(editor/'editor.js'))
script=replace(script,'original=document.documentElement.outerHTML,','')
script=replace(script,"frame.querySelectorAll('img').forEach(el=>{if(el.hidden)el.remove()})","frame.querySelectorAll('img').forEach(el=>{if(el.hidden)el.remove();else if(el.hasAttribute('src'))el.src=el.src})")
script=replace(script,'function keys(e){',"""function keys(e){
 if($('businessWindow').open)return""")
script=replace(script,"d.head.append(sheet);","d.head.append(sheet);window.eventStageFonts.copyTo(d);")
script=replace(script,"function familyOf(font){","function familyOf(font){\n if(fonts[font])window.eventStageFonts.use(fonts[font][1])")
script=replace(script,"4:'打开手机连接，在签到管理中导入名单并开放签到。'","4:'开启手机连接后，选择名单核验或开放登记。点「开放签到」即可让观众扫码。'")
script=replace(script,"1:'选择同一个项目可重复展示成绩。其他比赛请新建独立项目。'","1:'同一项目共用成绩。在「评委入口」分发独立二维码。不同比赛可新建项目。'")
script=block(script," $('lan').hidden=sealed||document.body.classList.contains('webEdition')"," $('cloudMode').hidden="," $('lan').hidden=sealed\n phoneControls(business)")
script=replace(script,"'primaryRolling','sealedAt','practice','cloud'","'primaryRolling','sealedAt','practice','cloud','phoneStatus','phoneMessage'")
script=block(script," $('lan').onclick=async()=>{"," $('cloudMode').onclick=async()=>{"," $('lan').onclick=()=>togglePhones()")
script=script.replace("'本机已保存'","'浏览器已保存'")
script=replace(script,'if(binding)return\n pointerSession?.abort()',"""if(binding||$('businessWindow').open)return
 pointerSession?.abort()""")
desktop=read(src/'桌面控台.js')
importer=part(desktop,'async function readPlan(', 'function hostUI(){')
script=block(script,"$('save').onclick=()=>{","new ResizeObserver(layout)",importer+read(here/'browser.js'))
write(app/'console.js',script)

