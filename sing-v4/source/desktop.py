from pathlib import Path
import sys,re,json
src=Path(__file__).resolve().parent
dest=Path(sys.argv[1])
from editor.compose import compose
import shutil
dest.mkdir(parents=True,exist_ok=True)
for f in ['main.js','package.json','preload.js','smoke.js','Guide.html']:
 shutil.copy2(src/f,dest/f)
shutil.copytree(src/'live',dest/'live',dirs_exist_ok=True)
base=compose()
def patch(l,r):
 global base
 if base.count(l)!=1:raise Exception('原型版本不匹配 '+l)
 base=base.replace(l,r)
def block(start,end,repl):
 patch(base[base.index(start):base.index(end,base.index(start))],repl+'\n')
css=base.split('<style>')[1].split('</style>')[0]
block('function updateOutput()', 'function showInfo()', '''function updateOutput(){sendSlide()}
function updateStatus(){
 $('external').lastChild.textContent=liveOutput?'停止公屏输出':'开始放映'
 $('screenState').textContent=liveOutput?(displayName+' · '+(outputProblem|| (renderedPage===a.index?(blackout?'已黑屏':'放映第 '+(renderedPage+1)+' 页'):'等待放映画面'))):'仅控台预演，未输出至公屏。'
}''')
patch('if(fullscreen)full()','if(fullscreen)sendSlide(true)')
patch('function finish(){','function finish(){\n stopOutput()')
block('async function full()', 'function toggleBlack()', '')
block('function external(){', "$('prev').onclick", '')
block("$('save').onclick=()=>{", 'new ResizeObserver(layout)', '')
patch("if(k==='Escape'){if(digits){digits='';$('pageNo').value=''}return}", "if(k==='Escape'){e.preventDefault();controlKey('Escape');return}")
patch('new ResizeObserver(layout).observe(stage)',(src/'桌面控台.js').read_text()+'\nnew ResizeObserver(layout).observe(stage)')
metadata=json.loads((dest/'package.json' if (dest/'package.json').exists() else src/'package.json').read_text())
patch('{{desktopVersion}}',metadata['version'].split('-')[0]+(' 编辑预览' if metadata.get('editorPreview') else ''))
patch('<head>', '''<head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; font-src data:; frame-src http://127.0.0.1:* https://changer-create.github.io/liby-festival/sing-v4/; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'">''')
patch('</style>','''header{padding:10px 18px}header .tools{justify-content:flex-end;gap:4px}header .tools button{padding:9px 10px}#screenState{overflow-wrap:anywhere}@media(max-width:1090px){header .tools{width:100%;justify-content:flex-start}} </style>''')
(dest/'Console.html').write_text(base)
(dest/'Screen.html').write_text('''<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; font-src data:; frame-src http://127.0.0.1:* https://changer-create.github.io/liby-festival/sing-v4/; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'"><style>'''+css+'''
body{margin:0;background:#000;overflow:hidden}#slot{position:relative;width:100vw;height:100vh;display:grid;place-items:center}
#emergency{width:100vw;height:100vh;display:grid;place-items:center;background:linear-gradient(137deg,#0c2e75,#102055);font:600 5vh/1.35 sans-serif;color:#fff;letter-spacing:.24em}
#slot>#stage{position:absolute;border-radius:0;box-shadow:none}*{cursor:none!important;-webkit-user-select:none;pointer-events:none}
</style></head><body><div id="slot"></div><script>
let version=0,latest=0,currentPage=-1,isBlack=false,firstContent=true
function coverFailure(){
 const slot=document.getElementById('slot')
 if(isBlack||[...slot.children].some(e=>e.style.opacity!=='0'))return
 const emergency=document.createElement('div')
 emergency.id='emergency';emergency.textContent='请稍候'
 slot.replaceChildren(emergency)
}
async function display(frame){
 const ticket=++version,slot=document.getElementById('slot')
 if(frame.black){slot.replaceChildren();return true}
 const next=document.createElement('template')
 next.innerHTML=frame.html
 const node=next.content.firstElementChild
 if(node?.id!=='stage')throw Error('画面格式错误')
 const stage=document.importNode(node,true)
 const waits=Array.from(stage.querySelectorAll('img'),image=>image.decode())
 for(const el of stage.querySelectorAll('[style]')){
  if(el.style.fontFamily&&el.textContent)waits.push(document.fonts.load('16px '+el.style.fontFamily,el.textContent))
 }
 await Promise.all(waits)
 if(ticket!==version)return false
 const channel=stage.querySelector('iframe.channel')
 if(channel){
  const local=new URL(channel.src).hostname==='127.0.0.1'
  stage.style.opacity='0'
  const ready=new Promise((resolve,reject)=>{
   const finish=ok=>{
    clearTimeout(timer);window.removeEventListener('message',message)
    if(!ok){stage.remove();reject(new Error('未收到公屏回执'))}
    else resolve()
   }
   const timer=setTimeout(()=>finish(false),10000)
   const message=e=>{
    if(e.source===channel.contentWindow&&e.origin===new URL(channel.src).origin&&e.data?.type==='stage:painted')finish(true)
   }
   if(local)window.addEventListener('message',message)
   else channel.addEventListener('load',()=>finish(true),{once:true})
  })
  slot.append(stage)
  await ready
  if(ticket!==version){stage.remove();return false}
  for(const old of [...slot.children])if(old!==stage)old.remove()
  stage.style.opacity=''
 }else slot.replaceChildren(stage)
 return true
}
window.host.receive(async msg=>{
 if(msg.op!=='frame')return
 try{
  latest=msg.serial;const ok=await display(msg)
  if(ok&&msg.serial===latest){
   // On a new high-DPI surface the very first readback can still be the
   // window background after two frames. Warm up only the first content frame.
   if(firstContent&&!msg.black){
    await new Promise(requestAnimationFrame)
    await document.fonts.ready
    const start=performance.now()
    while(performance.now()-start<120){
     if(msg.serial!==latest)return
     await new Promise(requestAnimationFrame)
    }
    if(msg.serial!==latest)return
    firstContent=false
   }
   currentPage=msg.page;isBlack=msg.black
   requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(msg.serial===latest)window.host.send({op:'shown',serial:msg.serial,page:msg.page})
   }))
  }
 }catch{
  if(msg.serial===latest){
   coverFailure()
   window.host.send({op:'failed',serial:msg.serial,previous:currentPage,black:isBlack})
  }
 }
})
document.addEventListener("click",()=>window.host.send({op:"click"}))
window.host.send({op:'ready'})
</script></body></html>''')
