
const $=id=>document.getElementById(id),all=s=>Array.from(document.querySelectorAll(s)),clone=structuredClone,original=document.documentElement.outerHTML,defaultBG=$('bg').src
const icons={ticket:'<path d="M2 5h20v5a2 2 0 0 0 0 4v5H2v-5a2 2 0 0 0 0-4Z"/><path d="M15 5v2m0 4v2m0 4v2M6 12h5"/>',
score:'<path d="M8 20V5h8v15M2 20h20M3 20V10h5m8 3h5v7"/><path d="M11 9l1-1v4"/>',
draw:'<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9M12 8v13m0-13C5 8 5 3 8 3c2 0 4 3 4 5 0-2 2-5 4-5 3 0 3 5-4 5Z"/>',
checkin:'<circle cx="9" cy="7" r="4"/><path d="M2 20v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 3 1m1 3 2.5 2.5L22 14"/>',
phone:'<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M10 18h4"/>',
cloud:'<path d="M7 18a5 5 0 0 1-1-9.9A6.5 6.5 0 0 1 18.6 10a4.1 4.1 0 0 1-.6 8z"/>',
history:'<path d="M3 11a9 9 0 1 1 2.4 7.4M3 5v6h6"/><path d="M12 7v5l3 2"/>',
settings:'<path d="M3 6h4m4 0h10M3 18h10m4 0h4M3 12h10m4 0h4"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="15" cy="18" r="2"/>',
screen:'<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8m-4-4v4"/>',
play:'<path d="M5 4q0-2 2-1l14 8q1.5 1 0 2L7 21q-2 1-2-1Z"/>',stop:'<rect x="4" y="4" width="16" height="16" rx="2"/>',close:'<path d="M6 6l12 12M18 6 6 18"/>',plus:'<path d="M12 5v14M5 12h14"/>',help:'<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4 2.8q-1 .4-1 2M12 17h.01"/>',done:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',download:'<path d="M12 3v12m-5-5 5 5 5-5M3 16v4h18v-4"/>',up:'<path d="M5 12l7-7 7 7M12 5v15"/>',down:'<path d="M5 12l7 7 7-7M12 19V4"/>',del:'<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>',copy:'<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V3H3v12h2"/>',upload:'<path d="M12 16V3M6 9l6-6 6 6M3 16v5h18v-5"/>'}
all('[data-ico]').forEach(e=>e.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[e.dataset.ico]+'</svg>'))
const person=(name='',department='')=>({name,department})
const names=['画面','评分','抽奖','节目','签到']
const make=(k,t,u)=>({k,t:t??['新画面','实时积分榜','幸运抽奖','','活动签到'][k],u:u??['','评分进行中','奖品名称 × 1','','扫码签到'][k],heading:'text',logo:true,gift:false,pos:{},...(k===3?{programNo:'',category:'',people:[person()]}:{})})
const create=()=>({timing:{seconds:8,loop:false,on:false,start:1,end:0},name:'新建活动',items:[make(0,'欢迎莅临','')],index:0,w:1920,h:1080,bg:'',fit:'cover'})
let a=JSON.parse($('saved').textContent)||{...create(),name:'立白科技集团文化节',items:[make(0,'欢迎莅临','麒麟争锋　五 Li 全开'),{...make(3,'追光的人'),programNo:'01',category:'双人合唱',people:[person('林晓','品牌营销部'),person('陈晨','人力资源部')]},make(1),{...make(2,'三等奖','立小麒抱枕 × 16'),gift:true},make(0,'合影留念','感谢参与')],index:1}
let layer=1,local=false,timer
const item=()=>a.items[a.index],layers=all('[data-layer]'),stage=$('stage'),notify=s=>{$('notice').textContent=s;$('notice').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('notice').hidden=true,3500)}
$('board').innerHTML='<div class="flap"><b>0</b><i class="line"></i></div>'.repeat(4)
$('scores').innerHTML=Array.from({length:6},(_,i)=>'<div>0'+(i+1)+' 号选手<b>??.??</b></div>').join('')
const defaults=k=>k===3?[[50,12],[50,43],[50,69]]:k?[[50,11],[50,31.5],[50,46.8]]:[[50,13],[50,47],[50,66]]
const pos=()=>item().pos[a.w+'/'+a.h]??=defaults(item().k)
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n)),pick=(id,i)=>all('#'+id+' button').forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
function limits(i){
 const width=i===1?Math.max(layers[i].offsetWidth,$('badge').offsetWidth):layers[i].offsetWidth
 const half=Math.min(48,width/stage.clientWidth*50+3)
 const x=[Math.max(half,i===0&&item().logo?Math.min(100-half,half+32*a.h/a.w):0),100-half]
 if(item().k===3){
  const bounds=[[10.5,14],[$('badge').hidden?32:41,46],[68,79]]
  if(i===1){
   const label=$('badge').hidden?0:elHeight($('badge'))+1.2
   const top=layers[0].hidden?4:pos()[0][1]+elHeight(layers[0])/2+1
   bounds[i][0]=Math.min(bounds[i][1],Math.max(bounds[i][0],top+label+elHeight(layers[1])/2))
  }
  if(i===2){
   const h=elHeight(layers[2])/2
   bounds[i]=[Math.min(96-h,Math.max(55,pos()[1][1]+elHeight(layers[1])/2+1)+h),Math.min(86,96-h)]
  }
  return [x,bounds[i]]
 }
 return [x,(item().k?[[10.8,12],[29.8,32.3],[46.5,48]]:[[11,18],[35,51],[63,88]])[i]]
}
const elHeight=el=>el.getBoundingClientRect().height/stage.getBoundingClientRect().height*100
function personEditor(q){
 const isCast=q.k===3
 $('castFields').hidden=!isCast;$('subField').hidden=isCast
 $('contentLabel').textContent=isCast?'节目信息':'环节内容'
 $('titleLabel').textContent=isCast?'节目名':'主标题'
 $('title').placeholder=isCast?'填写节目名称':''
 const labels=all('#layer button')
 labels[1].textContent=isCast?'节目名':'环节主标题'
 labels[2].textContent=isCast?'人员与部门':'副标题'
 const editor=$('peopleEditor');editor.replaceChildren()
 if(!isCast)return
 $('programNo').value=q.programNo;$('category').value=q.category
 q.people.forEach((p,i)=>{
  const row=document.createElement('div');row.className='member'
  row.innerHTML='<div class="bar"><strong>人员 '+(i+1)+'</strong><button class="photoAction erase">清除照片</button><button class="del">移除人员</button></div><div class="info"><button class="photoButton">＋照片</button><label class="field">姓名或团队<input maxlength="40" placeholder="填写姓名或团队名"></label><label class="field">部门名<input maxlength="50" placeholder="选填"></label></div><input type="file" accept="image/jpeg,image/png,image/webp" hidden>'
  const remove=row.querySelector('.del'),pick=row.querySelector('.photoButton'),upload=row.querySelector('[type=file]'),erase=row.querySelector('.erase')
  pick.title=(p.photo?'更换照片':'上传照片')+' · 人员 '+(i+1)
  pick.setAttribute('aria-label',pick.title)
  remove.setAttribute('aria-label','移除人员 '+(i+1))
  erase.hidden=!p.photo
  if(p.photo){const img=new Image();img.src=p.photo;pick.replaceChildren(img)}
  const update=src=>{if(item()!==q||showing)return;remember();p.photo=src;layer=2;personEditor(q);paint();scheduleDraft()}
  erase.onclick=()=>update('')
  pick.onclick=()=>upload.click()
  upload.onchange=async()=>{const f=upload.files[0];if(f)try{update((await readImage(f)).src)}catch{upload.value='';notify('无法读取照片，请使用 JPG、PNG 或 WebP 图片')}}
  remove.hidden=q.people.length===1
  remove.onclick=()=>{q.people.splice(i,1);layer=2;personEditor(q);paint();renderFlowList()}
  row.querySelectorAll('.info input').forEach((input,n)=>{
   const field=n?'department':'name'
   input.value=p[field]
   input.oninput=()=>{p[field]=input.value;layer=2;target=n?'dept':'name';titleFocus=true;paint();renderFlowList()}
  })
  editor.append(row)
 })
}
$('appendPerson').onclick=()=>{
 const q=item();q.people.push(person());personEditor(q);layer=2;paint()
 $('peopleEditor').lastChild.querySelector('input').focus()
}
for(const id of ['programNo','category'])$(id).oninput=e=>{item()[id]=e.target.value;layer=1;target='tag';titleFocus=true;paint();renderFlowList()}
function paintPeople(q){
 const cast=q.k===3,credits=$('credits'),badge=$('badge')
 stage.classList.toggle('artist',cast)
 stage.classList.toggle('noProgram',cast&&!q.t.trim())
 credits.replaceChildren();badge.replaceChildren()
 $('prize').hidden=cast
 if(cast){
  for(const [key,tag] of [['programNo','strong'],['category','span']]){
   const text=q[key].trim();if(!text)continue
   const part=document.createElement(tag);part.textContent=text;badge.append(part)
  }
  for(const [castIndex,p] of q.people.entries()){
   const card=document.createElement('div');card.className='person';card.dataset.castIndex=castIndex
   const bio=document.createElement('div');bio.className='bio'
   if(p.photo){const img=new Image();img.src=p.photo;img.alt='';img.draggable=false;card.classList.add('withPhoto');card.append(img)}
   for(const [key,tag] of [['name','b'],['department','span']]){
    const text=p[key].trim();if(!text)continue
    const part=document.createElement(tag);part.textContent=text;bio.append(part)
   }
   if(bio.childElementCount)card.append(bio)
   if(card.childElementCount)credits.append(card)
  }
 }
 credits.hidden=!credits.childElementCount
 badge.hidden=!badge.childElementCount
 layers[1].hidden=!q.t.trim()&&badge.hidden
 layers[2].hidden=cast?credits.hidden:!q.u.trim()
}
function fitPeople(){
 const box=$('credits'),badge=$('badge'),r=stage.getBoundingClientRect()
 if(!badge.hidden){
  const badgeSize=3.5*scaleOf('tag');badge.style.fontSize=badgeSize+'cqh'
  const width=badge.getBoundingClientRect().width
  if(width>.74*r.width)badge.style.fontSize=(badgeSize*.7*r.width/width)+'cqh'
 }
 if(box.hidden)return
 const cards=Array.from(box.querySelectorAll('.person')),count=cards.length
 const arrange=n=>{
  const fragment=document.createDocumentFragment()
  for(let i=0;i<count;i+=n){
   const row=document.createElement('div')
   row.className='creditRow';row.append(...cards.slice(i,i+n));fragment.append(row)
  }
  box.replaceChildren(fragment)
 }
 let best=0,cols=1
 for(let n=1;n<=Math.min(count,Math.max(2,Math.ceil(Math.sqrt(count*2))));n++){
  arrange(n);box.style.fontSize='6cqh'
  const b=box.getBoundingClientRect()
  const size=Math.min(count===1?7.6:6.6,6*.85*r.width/b.width,6*.37*r.height/b.height)
  if(size>=best){best=size;cols=n}
 }
 arrange(cols)
 box.style.fontSize=best+'cqh'
 for(let pass=0;pass<3;pass++){
  const b=box.getBoundingClientRect(),scale=Math.min(.86*r.width/b.width,.38*r.height/b.height)
  if(scale>=1)break
  best*=scale*.98;box.style.fontSize=best+'cqh'
 }
}
function layout(refitPeople=true){
 const r=a.w/a.h
 stage.style.aspectRatio=r; $('wrap').style.setProperty('--ratio',r);stage.style.setProperty('--scale',Math.min(1,1.82/r))
 const q=item()
 for(const [id,sz,max] of [['customTitle',9*scaleOf('event'),q.logo ? Math.min(.48,.91-.32/r) : .8],['theme',Math.min(q.k===3?15:q.k?13:18,12*scaleOf('main')),Math.min(.68,.91-.18/r)],['prize',4*scaleOf('sub'),.66]]){
  let el=$(id);el.style.fontSize=sz+'cqh'
  if(el.offsetWidth>max*stage.clientWidth)el.style.fontSize=sz*max*stage.clientWidth/el.offsetWidth+'cqh'
 }
 if(q.k===3&&refitPeople)fitPeople()
 layers.forEach((el,i)=>{
  const l=limits(i),p=pos()[i]
  p.forEach((n,j)=>{p[j]=Math.round(clamp(n,...l[j])*10)/10})
  el.style.left=p[0]+'%';el.style.top=p[1]+'%';el.classList.toggle('sel',titleFocus&&layer===i&&selected<0&&!showing)
 })
 arrangeArt();pick('layer',layer)
 const hidden=layers[layer].hidden
 ;['x','y'].forEach((id,i)=>{let el=$(id),lim=limits(layer)[i];el.min=lim[0].toFixed(1);el.max=lim[1].toFixed(1);el.value=pos()[layer][i];el.disabled=hidden;$('o'+id).textContent=hidden?'—':Number(el.value).toFixed(1)+'%'})
 $('reset').disabled=hidden
 $('help').textContent=hidden?'该标题已隐藏。请在环节内容中填写文字或开启活动标题。':a.w+' × '+a.h+' px　·　各尺寸单独记忆位置，自动限制在可用区域内。'
}
function renderFlowList(){
 $('sum').textContent=a.items.length+' 个环节';$('list').replaceChildren()
 $('flowToggle').firstElementChild.textContent='流程 '+(a.index+1)+'/'+a.items.length+' · '+printable(a.index)
 $('addAfter').textContent='在第 '+(a.index+1)+' 个环节后添加'
 $('flowTarget').textContent=(a.index+1)+' · '+printable(a.index)
 $('sortHint').hidden=a.items.length<2
 a.items.forEach((q,i)=>{let b=document.createElement('button');b.innerHTML='<b>'+String(i+1).padStart(2,'0')+'</b><span></span>';let s=b.lastChild;s.textContent=printable(i);let sm=document.createElement('small');const label=q.pptPage?'PPT '+q.pptPage+(q.pptWarning?' · 请检查':''):names[q.k];sm.textContent=label+(q.group?' · '+(projectOf(q)?.name||'未关联'):'')+(q.skip?' · 跳过':'')+(showing&&i===a.index?' · 当前页':'');b.classList.toggle('dim',!!q.skip&&i!==a.index);b.classList.toggle('on',showing&&i===a.index);s.append(sm);b.setAttribute('aria-pressed',i===a.index);attachSort(b,i);b.onclick=()=>showing?previewPage(i):go(i);$('list').append(b)})
 $('up').disabled=a.index===0;$('down').disabled=a.index===a.items.length-1;$('del').disabled=a.items.length===1
 if(!showing)revealFlowRow()
}
function revealFlowRow(){
 const list=$('list'),row=list.children[a.index]
 if(!row||!list.clientHeight)return
 const top=row.offsetTop-list.firstElementChild.offsetTop
 if(top<list.scrollTop)list.scrollTop=top
 else if(top+row.offsetHeight>list.scrollTop+list.clientHeight)list.scrollTop=top+row.offsetHeight-list.clientHeight
}
$('flowToggle').onclick=()=>{
 const toggle=$('flowToggle')
 toggle.setAttribute('aria-expanded',toggle.getAttribute('aria-expanded')!=='true')
 revealFlowRow()
}
$('list').addEventListener('click',()=>{if(!showing)$('flowToggle').setAttribute('aria-expanded','false')})
function background(){
 const q=item(),solid=q.solid||(!q.bg&&a.solid),src=q.bg||a.bg||defaultBG
 stage.classList.toggle('solid',!!solid);stage.style.backgroundColor=solid||''
 $('solid').value=(local?q.solid:a.solid)||'#153770'
 if($('bg').src!==src)$('bg').src=src
 $('bg').style.objectFit=q.fit||a.fit
 pick('scope',+local);$('source').textContent=solid?(q.solid?'当前环节纯色背景':'整场纯色背景'):(q.bg?'当前环节已单独设图':a.bg?'使用活动背景':'使用文化节默认背景')+(q.bg&&!local?'，整场更改不覆盖此图。':'')
 if(desktop&&!replaying)mount(stage,q)
 $('fit').value=local?q.fit||a.fit:a.fit;$('clear').textContent=local?'跟随整场设置':'恢复默认背景'
}
function render(){
 let q=item()
 if(zoomFactor!==1)canvasWrap.style.setProperty('--view-height',canvasWrap.clientWidth*a.h/a.w+'px')
 personEditor(q)
 $('skip').checked=!!q.skip;$('note').value=q.notes||'';$('event').value=a.name;$('title').value=q.t;$('sub').value=q.u;$('heading').value=q.heading;$('logo').checked=q.logo;$('gift').checked=q.gift;$('giftLabel').hidden=q.k!==2
 $('w').value=a.w;$('h').value=a.h;$('size').value=a.w+'x'+a.h;if(!$('size').value)$('size').value='custom';$('custom').hidden=$('size').value!=='custom'
 renderFlowList();livePanel(q);showPptInfo(q);paint();openTab(tab,false);renderTimeSettings()
}
function paint(){
 let q=item()
 $('theme').textContent=q.t;$('prize').textContent=q.u;$('customTitle').textContent=a.name
 document.querySelector('.logos').hidden=!q.logo;document.querySelector('.mark').hidden=q.heading!=='brand';$('customTitle').hidden=q.heading!=='text'
 layers[0].hidden=q.heading==='none'||(q.heading==='text'&&!a.name);paintPeople(q)
 $('photo').hidden=!q.gift||q.k!==2;$('scores').hidden=q.k!==1;$('board').hidden=q.k!==2
 paintFonts();paintAssets(q);background();layout()
}
function go(i){pointerSession?.abort();closeCanvasMenu();clearGuides();tab=0;selected=-1;companions=[];titleFocus=false;target='main';a.index=clamp(i,0,a.items.length-1);layer=1;local=!!(item().bg||item().solid);render()}
$('new').onclick=chooseNew
all('[data-add]').forEach(b=>b.onclick=()=>{a.items.splice(a.index+1,0,make(+b.dataset.add));go(a.index+1);if(item().k===3)$('title').focus({preventScroll:true})})
$('copy').onclick=()=>{a.items.splice(a.index+1,0,clone(item()));go(a.index+1)}
$('del').onclick=()=>{if(a.items.length>1&&confirm('移除这个环节？')){a.items.splice(a.index,1);go(a.index)}}
for(const [id,n] of [['up',-1],['down',1]])$(id).onclick=()=>{let i=a.index+n;a.items.splice(i,0,a.items.splice(a.index,1)[0]);go(i)}
$('event').oninput=e=>{titleFocus=true;layer=0;target='event';a.name=e.target.value;paint()}
for(const [id,k,i] of [['title','t',1],['sub','u',2],['heading','heading',0]])$(id).oninput=e=>{item()[k]=e.target.value;titleFocus=true;layer=i;target=['event','main','sub'][i];paint();renderFlowList()}
for(const id of ['logo','gift'])$(id).onchange=e=>{item()[id]=e.target.checked;paint()}
all('#scope button').forEach((b,i)=>b.onclick=()=>{local=!!i;background()})
$('browse').onclick=()=>$('file').click()
$('file').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return
 const target=local?item():a
 if(!['image/png','image/jpeg','image/webp'].includes(f.type))return notify('请选择 JPG、PNG 或 WebP 图片')
 try{const rd=new FileReader(),image=new Image();rd.onload=async()=>{try{image.src=rd.result;await image.decode();remember();delete target.solid;target.bg=rd.result;background();scheduleDraft()}catch{notify('图片解码失败')}};rd.onerror=()=>notify('读取图片失败');rd.readAsDataURL(f)}catch{notify('读取失败')}
}
$('fit').onchange=e=>{(local?item():a).fit=e.target.value;background()}
$('clear').onclick=()=>{if(local){delete item().bg;delete item().fit;delete item().solid}else{delete a.solid;a.bg='';a.fit='cover'}background()}
$('size').onchange=e=>{if(e.target.value==='custom'){$('custom').hidden=false;return} remember();[a.w,a.h]=e.target.value.split('x').map(Number);render()}
$('applySize').onclick=()=>{const w=+$('w').value,h=+$('h').value;if(![w,h].every(n=>Number.isSafeInteger(n)&&n>0)||w/h<1.25||w/h>4)return notify('请输入正整数，横屏宽高比支持 1.25 至 4');a.w=w;a.h=h;render()}
all('#layer button').forEach((b,i)=>b.onclick=()=>selectText(i))
for(const [j,id] of ['x','y'].entries())$(id).oninput=e=>{titleFocus=true;pos()[layer][j]=+e.target.value;layout()}
$('reset').onclick=()=>{titleFocus=true;pos()[layer]=defaults(item().k)[layer];layout()}
let showing=false,blackout=false,queued=-1,pub=null,digits='',digitTimer,manual=false
function printable(i){
 const q=a.items[i]
 if(q?.pptPage){
  const title=q.assets?.reduce((best,x)=>x.kind==='text'&&!x.hidden&&x.text.trim()&&x.size>(best?.size||0)?x:best,null)
  return title?.text.trim().split('\n')[0].slice(0,24)||q.label
 }
 if(q?.k!==3)return q?.t||q?.assets?.find(x=>x.kind==='text'&&!x.hidden)?.text.trim().slice(0,24)||q?.label||'无标题'
 const performers=q.people.map(p=>p.name.trim()).filter(Boolean).join('、')
 return [q.t.trim(),performers].filter(Boolean).join(' · ')||'节目展示'
}
const findPage=(start,step)=>{for(let i=start;i>=0&&i<a.items.length;i+=step)if(!a.items[i].skip)return i;return -1}
const stepTo=step=>findPage(a.index+step,step)
const previewRoot=$('preview').attachShadow({mode:'open'})
const previewCSS=document.createElement('style')
previewCSS.textContent=document.querySelector('style').textContent.split('/* Offline type */')[0]+' #stage{border-radius:0!important;box-shadow:none!important;pointer-events:none}'
const previewBox=document.createElement('div')
previewRoot.append(previewCSS,previewBox)
function publicSlide(){
 const frame=stage.cloneNode(true)
 frame.querySelectorAll('.art[style*="visibility: hidden"]').forEach(node=>node.remove())
 frame.querySelectorAll('[contenteditable]').forEach(node=>node.removeAttribute('contenteditable'))
 mount(frame,item())
 frame.querySelectorAll('.sel').forEach(el=>el.classList.remove('sel'))
 frame.querySelectorAll('img').forEach(el=>{if(el.hidden)el.remove()})
 return frame
}
function viewQueued(){
 const current=a.index
 $('take').disabled=queued<0||current===queued||blackout
 $('queued').textContent=queued<0?'已到最后一页':(queued+1)+'　'+printable(queued)
 $('preview').hidden=queued<0
 $('peekLabel').textContent=manual?'已选预览':'下一页'
 $('take').hidden=!manual&&(queued<0||queued===stepTo(1))
 $('take').textContent=manual?'切到所选页':'切到预览页'
 if(queued>=0){
  a.index=queued
  try{replaying=true;paint();previewBox.replaceChildren(publicSlide())}
  finally{a.index=current;replaying=false;paint()}
 }else previewBox.replaceChildren()
 all('#list button').forEach((b,i)=>b.classList.toggle('chosen',i===queued&&manual))
}
function previewPage(i){if(blackout)return;pauseTimer('选页预览 · 已暂停');manual=true;queued=i;viewQueued()}
function updateOutput(){
 if(!pub||pub.closed)return
 const d=pub.document,ticket=++pub.renderCount
 d.body.classList.toggle('dark',blackout)
 if(blackout)return
 // A font finishing in the editor may cause a second layout of this same page.
 if(pub.fontPage!==a.index){pub.fontPage=a.index;pub.fontDeadline=performance.now()+2000}
 const slot=d.getElementById('slot'),frame=publicSlide()
 frame.style.width='min(100vw, '+(100*a.w/a.h)+'vh)'
 const current=()=>pub&&!pub.closed&&pub.document===d&&pub.renderCount===ticket
 const photos=Array.from(frame.querySelectorAll('img'),img=>img.decode())
 // Keep the previous slide while a new typeface loads. A slow connection must not block the show.
 const faces=[]
 if(!isRealtime(item()))for(const el of frame.querySelectorAll('[style]')){
  if(el.style.fontFamily&&el.textContent&&!el.closest('[hidden]'))faces.push(d.fonts.load('16px '+el.style.fontFamily,el.textContent))
 }
 let timer
 const ready=faces.length?Promise.race([
  Promise.all(faces).then(()=>true,()=>false),
  new Promise(resolve=>{timer=setTimeout(()=>resolve(false),Math.max(0,pub.fontDeadline-performance.now()))})
 ]):true
 Promise.all([ready,...photos]).then(([loaded])=>{
  if(!current())return
  slot.replaceChildren(frame)
  if(!loaded)notify('公屏字体未就绪，暂用替代字体。请检查网络。')
 }).catch(()=>{if(current())notify('公屏图片未就绪，请重新切页')}).finally(()=>clearTimeout(timer))
}
function updateStatus(){
 const linked=pub&&!pub.closed
 $('external').lastChild.textContent=linked?'查看公屏':'打开公屏'
 $('screenState').textContent=linked?(pub.document.fullscreenElement?'独立公屏已全屏':'公屏已打开，拖至扩展屏后单击全屏。'):'仅本机预览。连接扩展屏时可打开独立公屏。'
}
function showInfo(){
 $('playing').textContent=blackout?'已黑屏 · 再按 B 恢复':'当前页　'+printable(a.index)
 $('count').textContent=(a.index+1)+' / '+a.items.length
 $('notes').textContent=item().notes||'本页暂无备注'
 $('prev').disabled=blackout||stepTo(-1)<0
 $('next').disabled=blackout||stepTo(1)<0
 $('black').textContent=blackout?'恢复画面':'黑屏'
 $('black').setAttribute('aria-pressed',blackout)
 $('wrap').classList.toggle('dimout',blackout)
 $('jump').disabled=$('pageNo').disabled=blackout
 $('pageNo').max=a.items.length
 $('pageNo').placeholder=a.index+1
 $('pageNo').value=digits=''
 $('take').disabled=blackout||queued<0||queued===a.index
 updateStatus()
}
function project(i){
 if(i<0||i>=a.items.length||blackout)return
 if(item()?.k===2&&isRealtime(item())&&business?.rolling&&a.index!==i){
  pauseTimer('正在滚号 · 已暂停');notify('请先在抽奖管理中停止滚号，再切换流程。');return
 }
 const running=autoMode==='running'
 stopTimer()
 go(i)
 manual=false;queued=stepTo(1)
 viewQueued();showInfo();updateOutput()
 if(running)startTimer()
 const row=$('list').children[i]
 if(row)$('list').scrollTop=row.offsetTop-$('list').children[0].offsetTop-90
}
function begin(first,fullscreen=false,chosenPage=null){
 if(binding)return
 pointerSession?.abort();clearPan()
 const i=chosenPage??(first?(settings().on?firstEligible():findPage(0,1)):a.index)
 if(i<0){notify('当前没有可顺播的页面，请取消至少一页的跳过设置');return}
 document.activeElement?.blur()
 closeCanvasMenu();clearGuides();setZoom(1);showing=true;document.body.classList.add('inshow')
 project(i)
 if(settings().on)startTimer()
 if(fullscreen)full()
}
function finish(){
 stopTimer();priorBlack=false;previewBox.replaceChildren()
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})
 if(pub&&!pub.closed)pub.close()
 pub=null;blackout=showing=manual=false;queued=-1;digits=''
 $('wrap').classList.remove('dimout')
 document.body.classList.remove('inshow')
 go(a.index)
}
async function full(){try{if(!document.fullscreenElement)await $('wrap').requestFullscreen();else await document.exitFullscreen()}catch{notify('浏览器未允许全屏，请使用 Chrome 或 Edge')}}
function toggleBlack(){
 if(!blackout){priorBlack=autoMode==='running';pauseTimer('黑屏 · 暂停计时')}
 blackout=!blackout;showInfo();updateOutput()
 if(!blackout&&priorBlack){priorBlack=false;startTimer(true,true)}
 paintTimer()
}
function jump(n){if(!Number.isInteger(n)||n<1||n>a.items.length){notify('请输入 1 到 '+a.items.length+' 之间的页码');return}$('pageNo').blur();project(n-1)}
function keys(e){
 if(e.defaultPrevented||!menu.hidden||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.target.isContentEditable||document.querySelector('dialog[open]'))return
 const k=e.key
 if(!showing){
  if(k==='F5'){e.preventDefault();if(!e.repeat)begin(!e.shiftKey,true);return}
  const d={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[1,-1],ArrowDown:[1,1]}[k]
  if(!d||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return
  const art=activeArt()
  if(art){
   e.preventDefault()
   nudgeObjects(d[0],d[1]*(e.shiftKey?1:.1))
   return
  }
  if(!titleFocus||isRealtime(item())||layers[layer].hidden)return
  e.preventDefault();remember(stage);pos()[layer][d[0]]+=d[1]*(e.shiftKey?1:.1);layout();return
 }
 if(k==='F5'){e.preventDefault();return}
 if((k===' '||k==='Enter')&&e.target.tagName==='SUMMARY'&&!digits)return
 if(!document.fullscreenElement&&e.target===$('pageNo')){
  if(k==='Enter'){e.preventDefault();jump(+$('pageNo').value)}
  if(k==='Escape')$('pageNo').blur()
  return
 }
 if(k==='Escape'){if(digits){digits='';$('pageNo').value=''}return}
 if(k==='p'||k==='P'){e.preventDefault();if(!e.repeat)toggleAuto();return}
 if(![' ','ArrowRight','ArrowDown','PageDown','Enter','ArrowLeft','ArrowUp','PageUp','Home','End','b','B','.','Backspace'].includes(k)&&!/^\d$/.test(k))return
 e.preventDefault();if(e.repeat)return
 if(['b','B','.'].includes(k)){toggleBlack();return}
 if(blackout)return
 if(/^\d$/.test(k)||k==='Backspace'){
  pauseTimer('输入页码 · 已暂停');digits=k==='Backspace'?digits.slice(0,-1):(digits+k).slice(-6)
  $('pageNo').value=digits;clearTimeout(digitTimer);digitTimer=setTimeout(()=>{$('pageNo').value=digits=''},3500);return
 }
 if(k==='Enter'&&digits){jump(+digits);return}
 if(k==='Home'||k==='End'){project(k==='Home'?findPage(0,1):findPage(a.items.length-1,-1));return}
 project(stepTo(['ArrowLeft','ArrowUp','PageUp'].includes(k)?-1:1))
}
function external(){
 if(pub&&!pub.closed){pub.focus();return}
 pub=window.open('','_blank','popup,width=960,height=540')
 if(!pub){notify('请允许弹出窗口，或使用本机全屏放映');return}
 const d=pub.document;d.title='活动公屏';pub.renderCount=0
 const sheet=d.createElement('style');sheet.textContent=document.querySelector('style').textContent+' body{margin:0;background:#000;overflow:hidden}#slot{width:100vw;height:100vh;display:grid;place-items:center}#stage{border-radius:0;box-shadow:none}body.dark #slot{visibility:hidden} :fullscreen *{cursor:none!important}'
 d.head.append(sheet);const slot=d.createElement('div');slot.id='slot';d.body.append(slot)
 d.addEventListener('click',()=>{if(!d.fullscreenElement)d.documentElement.requestFullscreen().catch(()=>notify('公屏全屏失败，请在公屏上手动操作'))})
 d.addEventListener('fullscreenchange',updateStatus)
 pub.addEventListener('keydown',keys);updateOutput();updateStatus()
}
setInterval(()=>{if(pub&&pub.closed){pub=null;updateStatus()}},700)
window.addEventListener('pagehide',()=>{if(pub&&!pub.closed)pub.close()})
$('start').onclick=()=>begin(true)
$('current').onclick=()=>begin(false)
$('finish').onclick=finish
$('full').onclick=full
$('external').onclick=external
$('prev').onclick=()=>project(stepTo(-1))
$('next').onclick=()=>project(stepTo(1))
$('take').onclick=()=>project(queued)
$('black').onclick=toggleBlack
$('jump').onclick=()=>jump(+$('pageNo').value)
$('wrap').onclick=()=>{if(document.fullscreenElement&&!blackout)project(stepTo(1))}
$('skip').onchange=e=>{item().skip=e.target.checked;renderFlowList();updateTimingSummary()}
$('note').oninput=e=>{item().notes=e.target.value}
window.addEventListener('keydown',keys)
$('batch').onclick=()=>$('pages').click()
$('pages').onchange=async e=>{
 const files=Array.from(e.target.files).sort((l,r)=>l.name.localeCompare(r.name,'zh-CN',{numeric:true})),event=a,anchor=item()
 e.target.value=''
 if(!files.length)return
 const pages=[];let failed=0
 $('batch').disabled=true
 try{
  for(const file of files){
   if(!['image/png','image/jpeg','image/webp'].includes(file.type)){failed++;continue}
   try{
    const bg=await new Promise((ok,fail)=>{let reader=new FileReader();reader.onload=()=>ok(reader.result);reader.onerror=fail;reader.readAsDataURL(file)})
    const img=new Image();img.src=bg;await img.decode()
    pages.push({...make(0,'',''),heading:'none',logo:false,bg,fit:'contain',label:file.name.replace(/\.[^.]*$/,'')})
   }catch{failed++}
  }
  if(event!==a||!a.items.includes(anchor)||showing)return notify('活动已切换，未插入图片。请返回编排后重新导入。')
  const at=a.items.indexOf(anchor)+1
  if(pages.length){remember();a.items.splice(at,0,...pages);go(at);scheduleDraft()}
  notify('已插入 '+pages.length+' 页'+(failed?'，跳过 '+failed+' 个不支持的文件':''))
 }finally{$('batch').disabled=false}
}
const bundled={
 sans:['Noto Sans SC · 黑体','Noto Sans SC'],
 serifSC:['Noto Serif SC · 宋体','Noto Serif SC'],
 smiley:['得意黑','Smiley Sans'],
 butter:['站酷庆科黄油体','ZCOOL QingKe HuangYou'],
 wei:['站酷小薇体','ZCOOL XiaoWei'],
 fun:['站酷快乐体','ZCOOL KuaiLe'],
 wenkai:['霞鹜文楷 · 轻便版','LXGW WenKai Lite'],
 ma:['马善政毛笔楷书','Ma Shan Zheng'],
 zhimang:['志莽行书','Zhi Mang Xing']
}
const localFonts={ali:['阿里巴巴普惠体','Alibaba PuHuiTi'],king:['创客贴金刚体','CKTKingKong'],ping:['苹方','PingFang SC'],song:['宋体','Songti SC'],kai:['楷体','Kaiti SC'],fang:['仿宋','STFangsong'],ya:['微软雅黑','Microsoft YaHei'],wk:['楷体 · Windows','KaiTi'],ws:['宋体 · Windows','SimSun'],wh:['黑体 · Windows','SimHei'],arial:['Arial','Arial'],times:['Times New Roman','Times New Roman']}
const fonts={...bundled,...localFonts}
$('family').add(new Option('默认字体',''))
for(const [name,group] of [['内置字体 · 随控台提供',bundled],['本机字体 · 依赖系统安装',localFonts]]){
 const node=document.createElement('optgroup');node.label=name
 for(const [key,[label,family]] of Object.entries(group)){
  const option=new Option(label,key);option.style.fontFamily='"'+family+'", sans-serif';node.append(option)
 }
 $('family').append(node)
}
const fields={
 event:['活动标题',0,'#customTitle','#ffffff'],main:['主标题',1,'#theme','#ffffff'],sub:['副标题',2,'#prize','#0b35ae'],
 tag:['编号和类型',1,'#badge','#ffffff'],name:['姓名或团队',2,'#credits b','#092786'],dept:['部门名',2,'#credits span','#1c51ac']
}
let tab=0,target='main',selected=-1
const activeFields=()=>item().k===3?['event','main','tag','name','dept']:['event','main','sub']
const styleOf=key=>item().styles?.[key]||{}
const scaleOf=key=>(styleOf(key).scale||100)/100
function familyOf(font){
 if(!Object.hasOwn(fonts,font))return ''
 if(font==='sans')return '"Noto Sans SC", sans-serif'
 const family=fonts[font][1]
 return '"'+family+'", "Noto Sans SC", sans-serif'
}
function fontPanel(){
 const options=activeFields()
 if(!options.includes(target)||fields[target][1]!==layer)target=options.find(key=>fields[key][1]===layer)
 $('targets').replaceChildren(...options.map(key=>{
  const button=document.createElement('button')
  button.textContent=key==='main'&&item().k===3?'节目名':fields[key][0]
  button.setAttribute('aria-pressed',key===target)
  button.onclick=()=>{titleFocus=true;target=key;layer=fields[key][1];fontPanel();layout()}
  return button
 }))
 const st=styleOf(target)
 $('family').value=st.font||'';$('fontScale').value=st.scale||100
 $('heavy').checked=st.bold??true
 $('ink').value=$('hex').value=st.color||fields[target][3]
 $('fontTip').textContent=target==='event'&&item().heading!=='text'?'请在「背景」将活动标题切换为「使用活动名称」。':''
 $('fontTip').hidden=!$('fontTip').textContent
 previewFont()
}
function installed(key){
 const ctx=document.createElement('canvas').getContext('2d')
 const size=family=>{ctx.font='48px '+family;return ctx.measureText('活动标题 1234Wwi').width}
 return ['monospace','serif','sans-serif'].some(base=>size('"'+fonts[key][1]+'", '+base)!==size(base))
}
function previewFont(){
 const key=$('family').value
 $('fontValue').textContent=$('fontScale').value+'%'
 $('sample').textContent=document.querySelector(fields[target][2])?.textContent.trim()||'活动文字预览'
 $('sample').style.fontFamily=familyOf(key);$('sample').style.fontWeight=$('heavy').checked?800:400
 $('fontSource').textContent=!key?'跟随系统默认字体':Object.hasOwn(bundled,key)?(window.eventStageFonts?'内置字体 · 网页按需加载':'内置字体 · 离线可用'):installed(key)?'本机字体 · 换机需安装':'未检测到字体 · 使用替代字体'
}
function editText(style){
 titleFocus=true
 const record=item().styles??={}
 record[target]={...record[target],...style}
 previewFont();paintFonts();layout()
}
$('family').onchange=e=>editText({font:e.target.value})
$('heavy').onchange=e=>editText({bold:e.target.checked})
$('fontScale').oninput=e=>editText({scale:+e.target.value})
$('ink').oninput=e=>{ $('hex').value=e.target.value;editText({color:e.target.value}) }
$('hex').onchange=e=>{
 const value=e.target.value.trim().replace(/^#/,'')
 if(/^[0-9a-f]{6}$/i.test(value)){ $('ink').value='#'+value;$('ink').oninput({target:$('ink')}) }
 else{e.target.value=$('ink').value;notify('请输入六位颜色值，如 #FFCC00')}
}
$('resetFont').onclick=()=>{if(item().styles)delete item().styles[target];fontPanel();paintFonts();layout()}
function paintFonts(){
 for(const [key,[,,selector]] of Object.entries(fields)){
  const st=styleOf(key)
  for(const el of all(selector)){
   el.style.fontFamily=familyOf(st.font);el.style.color=st.color||''
   el.style.fontWeight=st.bold===false?400:st.bold===true?900:''
   if(key==='name'||key==='dept')el.style.fontSize=(key==='name'?1:el.matches(':only-child')?.84:.64)*scaleOf(key)+'em'
  }
 }
}
function selectText(i,el){
 selected=-1;companions=[];titleFocus=true;layer=i
 target=i===0?'event':i===1?(el?.closest('#badge')?'tag':'main'):item().k===3?(el?.closest('.person span')?'dept':'name'):'sub'
 openTab(1)
}
function openTab(i,autoPick=true){
 tab=i;pick('tabs',i)
 all('.pane').forEach((p,k)=>p.hidden=k!==i)
 document.querySelector('.detail').scrollTop=0
 if(i===2){
  if(autoPick&&!activeArt()&&assetsHere().length)setChosen(clusterFor(assetsHere().at(-1)),assetsHere().at(-1))
  if(activeArt())titleFocus=false
 }else{
  selected=-1;companions=[]
  titleFocus=i===1
 }
 if(i===1)fontPanel()
 // Switching panels during pointerdown must keep the artist cards in place for dblclick.
 assetPanel();layout(false)
}
all('#tabs button').forEach((button,i)=>button.onclick=()=>openTab(i))
async function readImage(file){
 if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error()
 const src=await new Promise((resolve,reject)=>{
  const reader=new FileReader()
  reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file)
 })
 const img=new Image();img.src=src;await img.decode()
 return {src,aspect:img.naturalWidth/img.naturalHeight}
}
/* Include geometry.js */
/* Include selection.js */
/* Include layers.js */
$('centerArt').onclick=()=>{Object.assign(artPose(activeArt()),{x:50,y:50});arrangeArt()}
for(const key of ['x','y'])$('art'+key).oninput=e=>{artPose(activeArt())[key]=+e.target.value;arrangeArt()}
$('artSize').oninput=e=>{artPose(activeArt()).w=+e.target.value;arrangeArt()}
$('artAlpha').oninput=e=>{activeArt().alpha=+e.target.value;arrangeArt()}
for(const [id,key] of [['behind','back'],['lockArt','lock']])$(id).onchange=e=>selectionFlag(key,e.target.checked)
async function addArt(files,point){
 const q=item(),batch=[]
 for(const f of files){
  try{const art={...await readImage(f),name:f.name,poses:{},alpha:100,lock:false,back:false}
   const start=point||{x:50,y:50}
   Object.assign(artPose(art),{x:start.x+batch.length%7*2.5,y:start.y+batch.length%7*3.5})
   batch.push(art)
  }catch{notify('无法读取 '+f.name+'，请使用 JPG、PNG 或 WebP 图片')}
 }
 if(!batch.length||q!==item()||showing)return
 insertLayers(batch)
}
$('artFiles').onchange=e=>{const files=Array.from(e.target.files);e.target.value='';addArt(files)}
window.addEventListener('dragover',e=>e.preventDefault())
window.addEventListener('drop',e=>{
 e.preventDefault()
 if(showing||document.fullscreenElement||document.querySelector('dialog[open]'))return
 const files=Array.from(e.dataTransfer.files)
 if(files.some(f=>/\.pptx?$/i.test(f.name))){
  if(files.length!==1)return notify('请一次拖入一份 PPT。')
  return importPpt(files[0])
 }
 if(!canvasFrame.contains(e.target))return
 const r=stage.getBoundingClientRect()
 addArt(files,{x:(e.clientX-r.left)*100/r.width,y:(e.clientY-r.top)*100/r.height})
})

/* Include autoplay.js */
/* Include live.js */
/* Include canvas.js */
/* Include ribbon.js */
/* Include shortcuts.js */
/* Include pptworker.js */
/* Include powerpoint.js */
document.fonts.addEventListener('loadingdone',()=>{layout();if(showing){viewQueued();if(!isRealtime(item()))updateOutput()}})
$('save').onclick=()=>{
 const data=JSON.stringify(a).replaceAll('<','\\u003c')
 const text=original.replace(/(<script type="application\/json" id="saved">)[\s\S]*?(<\/script>)/,(_,start,end)=>start+data+end)
 const link=document.createElement('a');link.href=URL.createObjectURL(new Blob(['<!doctype html>'+text],{type:'text/html;charset=utf-8'}));link.download=(a.name||'活动')+'-编排副本.html';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}
new ResizeObserver(layout).observe(stage)
render()
