
const $=id=>document.getElementById(id),all=s=>Array.from(document.querySelectorAll(s)),clone=structuredClone,defaultBG=$('bg').src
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
 frame.querySelectorAll('img').forEach(el=>{if(el.hidden)el.remove();else if(el.hasAttribute('src'))el.src=el.src})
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
 if(binding||$('businessWindow').open)return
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
 if($('businessWindow').open)return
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
 d.head.append(sheet);window.eventStageFonts.copyTo(d);const slot=d.createElement('div');slot.id='slot';d.body.append(slot)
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
 if(fonts[font])window.eventStageFonts.use(fonts[font][1])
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
// The same fixed geometry is used in the picker, slide and detached screen.
const shapeTypes={
 rect:['矩形'],round:['圆角矩形'],ellipse:['椭圆'],triangle:['三角形',[50,0,100,100,0,100]],
 diamond:['菱形',[50,0,100,50,50,100,0,50]],pentagon:['五边形',[50,0,100,39,81,100,19,100,0,39]],
 hexagon:['六边形',[24,0,76,0,100,50,76,100,24,100,0,50]],star:['五角星',[50,0,62,35,100,37,70,60,81,100,50,77,19,100,30,60,0,37,38,35]],
 arrowRight:['右箭头',[0,28,60,28,60,0,100,50,60,100,60,72,0,72]],arrowLeft:['左箭头',[100,28,40,28,40,0,0,50,40,100,40,72,100,72]],
 arrowUp:['上箭头',[0,42,50,0,100,42,70,42,70,100,30,100,30,42]],
 doubleArrow:['双向箭头',[0,50,27,0,27,29,73,29,73,0,100,50,73,100,73,71,27,71,27,100]],
 slant:['平行四边形',[20,0,100,0,80,100,0,100]],trapezoid:['梯形',[20,0,80,0,100,100,0,100]],
 bubble:['对话框',[0,0,100,0,100,75,47,75,22,100,22,75,0,75]],line:['直线']
}
const cropTypes={original:['原始比例',0],wide:['宽屏 16∶9',16/9],normal:['横向 4∶3',4/3],square:['正方形 1∶1',1],portrait:['竖向 3∶4',3/4],circle:['圆形',1]}
const strokeWeights=[0,1,2,3,4,6,8,12,16,24]
const pictureRatio=art=>art.crop==='frame'&&art.frame||cropTypes[art.crop]?.[1]||art.aspect
function selectCrop(id,art){
 const select=$(id),frame=select.querySelector('option[value="frame"]')
 if(art.frame&&!frame)select.add(new Option('PPT 原框','frame'),0)
 if(!art.frame)frame?.remove()
 select.value=art.crop||'original'
}
const shapeName=art=>shapeTypes[art.shape]?.[0]||'矩形'
const angleOf=p=>Number.isFinite(p.angle)?p.angle:0
const normAngle=n=>Math.round(((((n+180)%360)+360)%360-180)*10)/10
const radians=degrees=>degrees*Math.PI/180
function shapeSVG(kind,w,h,fill,stroke='#0c3996',thickness=0){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg')
 const W=Math.max(.01,w),H=Math.max(.01,h)
 svg.setAttribute('viewBox','0 0 '+W+' '+H)
 svg.setAttribute('preserveAspectRatio','none')
 svg.setAttribute('aria-hidden','true')
 const points=shapeTypes[kind]?.[1]
 const edge=kind==='line'?0:Math.min(thickness,W*.82,H*.82),d=edge/2
 const x=W-edge,y=H-edge
 const node=document.createElementNS(ns,points?'polygon':kind==='ellipse'?'ellipse':'rect')
 if(points)node.setAttribute('points',points.map((n,i)=>d+n*(i%2?y:x)/100).join(' '))
 else{
  const attrs=kind==='ellipse'?{cx:W/2,cy:H/2,rx:x/2,ry:y/2}:{x:d,y:d,width:x,height:y,rx:kind==='round'?Math.min(21.6,x*.21,y*.21):0}
  for(const [key,v] of Object.entries(attrs))node.setAttribute(key,v)
 }
 node.setAttribute('fill',fill)
 if(edge){node.setAttribute('stroke',stroke);node.setAttribute('stroke-width',edge);node.setAttribute('stroke-linejoin','round')}
 svg.append(node)
 return svg
}
function miniShape(kind,color='#4c8af1'){
 const svg=shapeSVG(kind,40,kind==='line'?3:28,color)
 if(kind==='line'){svg.setAttribute('viewBox','0 -12.5 40 28')}
 return svg
}
for(const id of ['shapeKind','quickShape'])$(id).replaceChildren(...Object.entries(shapeTypes).map(([key,[name]])=>new Option(name,key)))
for(const id of ['cropMode','quickCrop'])$(id).replaceChildren(...Object.entries(cropTypes).map(([key,[name]])=>new Option(name,key)))
for(const id of ['strokeWidth','quickWeight'])$(id).replaceChildren(...strokeWeights.map(n=>new Option(n?n+' px':'无轮廓',String(n))))
const geometry=new WeakMap()
function artPose(art){
 const key=a.w+'/'+a.h
 art.poses??={}
 if(!art.poses[key]){
  const prev=Object.values(art.poses)[0]
  art.poses[key]=prev?{...prev}:{x:50,y:50,w:art.kind==='text'?42:art.kind==='shape'?24:Math.min(24,60*pictureRatio(art)*a.h/a.w),h:18}
 }
 return art.poses[key]
}
const extentLimit=art=>art.pptBleed?500:100
const widthLimit=art=>extentLimit(art)*(art.kind?1:Math.min(1,pictureRatio(art)*a.h/a.w))
function setStyle(art,el,p){
 const child=el.firstChild
 if(art.kind==='text'){
  if(!child.isContentEditable&&child.textContent!==art.text)child.textContent=art.text
  Object.assign(child.style,{
   fontFamily:familyOf(art.font),fontSize:(art.size/10.8)+'cqh',fontWeight:art.bold?'800':'400',
   textAlign:art.align,color:art.color,background:art.bg?art.fill:'transparent',
   borderRadius:art.bg?'.15em':'0',padding:art.bg?'.12em .28em':'0',
   textShadow:art.shadow?'0 .04em .12em #102c74b0':'none'
  })
  if(art.pptText){
   const {line,italic,underline,strike}=art.pptText
   Object.assign(child.style,{lineHeight:String(line),minHeight:line+'em',letterSpacing:'normal',
    fontStyle:italic?'italic':'normal',fontWeight:art.bold?'700':'400',
    textDecoration:[underline?'underline':'',strike?'line-through':''].join(' ').trim()||'none'})
  }
 }else if(art.kind==='shape'){
  child.style.height=p.h+'cqh'
  const width=p.w*a.w/a.h*10.8,height=p.h*10.8
  const signature=[art.shape,width,height,art.fill,art.stroke,art.weight].join(' ')
  if(child.shapeKey!==signature){
   child.shapeKey=signature
   child.replaceChildren(shapeSVG(art.shape,width,height,art.fill,art.stroke,art.weight))
  }
 }else{
  const cropped=!!cropTypes[art.crop]?.[1]||art.crop==='frame'&&!art.stretch
  child.style.height=p.w*a.w/a.h/pictureRatio(art)+'cqh'
  child.style.objectFit=cropped?'cover':'fill'
  child.style.objectPosition=(art.cropX??50)+'% '+(art.cropY??50)+'%'
  child.style.borderRadius=art.crop==='circle'?'50%':''
  // Retain the uncropped picture for the original-ratio option. Clip within the
  // in-flow frame so the selection handles and the detached projector agree.
  const clip=art.crop==='frame'&&art.pptCrop
  el.style.overflow=clip?'hidden':''
  child.style.transformOrigin=clip?'0 0':''
  if(clip){
   const sx=1/(1-clip.l-clip.r),sy=1/(1-clip.t-clip.b)
   const tx=art.flip?1+clip.l*sx:-clip.l*sx
   child.style.objectFit='fill'
   child.style.transform='translate('+100*tx+'%,'+(-100*clip.t*sy)+'%) scale('+(art.flip?-sx:sx)+','+sy+')'
  }else child.style.transform=art.flip?'scaleX(-1)':''
 }
 child.style.opacity=art.alpha/100
}
// All bounds use the actual slide's pixel coordinates. DOM zoom never changes saved positions.
function boundsOf(cx,cy,w,h,angle=0){
 const cos=Math.abs(Math.cos(radians(angle))),sin=Math.abs(Math.sin(radians(angle)))
 const width=w*cos+h*sin,height=w*sin+h*cos
 return {cx,cy,w,h,angle,width,height,l:cx-width/2,r:cx+width/2,t:cy-height/2,b:cy+height/2}
}
function unionBounds(objects){
 const boxes=objects.map(art=>geometry.get(art)).filter(Boolean)
 if(!boxes.length)return null
 const l=Math.min(...boxes.map(b=>b.l)),r=Math.max(...boxes.map(b=>b.r)),t=Math.min(...boxes.map(b=>b.t)),b=Math.max(...boxes.map(b=>b.b))
 return boundsOf((l+r)/2,(t+b)/2,r-l,b-t)
}
// The stage itself clips full-width presentations. For letterboxed pages, map
// the original slide edges into the rotated layer's own coordinates as well.
function slideClip(bleed,b){
 if(!bleed||(!bleed.x&&!bleed.y)||!b.w||!b.h)return ''
 const l=bleed.x*a.w/100,t=bleed.y*a.h/100,r=a.w-l,d=a.h-t
 return 'polygon('+[[l,t],[r,t],[r,d],[l,d]].map(([x,y])=>{
  const local=turnVector(x-b.cx,y-b.cy,-b.angle)
  return (50+100*local.x/b.w)+'% '+(50+100*local.y/b.h)+'%'
 }).join(',')+')'
}
function moveDelta(arts,b,dx,dy){
 if(arts.every(art=>art.pptBleed))return [dx,dy]
 return [clamp(dx,Math.min(0,-b.l),Math.max(0,a.w-b.r)),clamp(dy,Math.min(0,-b.t),Math.max(0,a.h-b.b))]
}
function placeArt(art,el,i){
 if(!el)return
 const p=artPose(art),max=widthLimit(art),min=item().pptPage?Math.min(.05,max):art.kind==='text'?3:Math.min(1,max)
 p.w=clamp(p.w,min,max)
 if(art.kind==='shape')p.h=clamp(p.h??18,.3,extentLimit(art))
 el.style.width=p.w+'%'
 setStyle(art,el,p)
 const w=p.w*a.w/100,angle=angleOf(p)
 let h=art.kind==='shape'?p.h*a.h/100:art.kind==='text'?0:w/pictureRatio(art)
 if(art.kind==='text'){
  const scale=a.h/Math.max(1,stage.getBoundingClientRect().height)
  const measuredHeight=()=>parseFloat(getComputedStyle(el).height)*scale||art.size*a.h/1080
  h=measuredHeight()
  let fontSize=art.size
  for(let n=0;n<5&&h>a.h;n++){
   fontSize*=.98*a.h/h
   el.firstChild.style.fontSize=fontSize/10.8+'cqh'
   h=measuredHeight()
  }
 }
 const raw=boundsOf(0,0,w,h,angle)
 const bleed=art.pptBleed
 const fit=bleed?1:Math.min(1,a.w/raw.width,a.h/raw.height)
 const halfX=raw.width*fit*50/a.w,halfY=raw.height*fit*50/a.h
 const minX=bleed?bleed.x-halfX+Math.min(halfX,.01):halfX
 const minY=bleed?bleed.y-halfY+Math.min(halfY,.01):halfY
 p.x=clamp(p.x,minX,100-minX);p.y=clamp(p.y,minY,100-minY)
 const box=boundsOf(p.x*a.w/100,p.y*a.h/100,w*fit,h*fit,angle)
 box.fit=fit
 geometry.set(art,box)
 el.style.clipPath=slideClip(bleed,box)
 el.classList.toggle('back',!!art.back);el.classList.toggle('locked',!!art.lock)
 el.style.left=p.x+'%';el.style.top=p.y+'%';el.style.visibility=art.hidden?'hidden':''
 el.style.transform='translate(-50%,-50%) rotate('+angle+'deg) scale('+fit+')'
 if(i!==selected||showing)return
 $('artSize').max=max;$('artSize').min=min;$('artSize').value=p.w
 $('artSize').disabled=$('centerArt').disabled=$('shapeHeight').disabled=$('artAngle').disabled=$('rotateRight').disabled=!!art.lock
 $('artValue').textContent=p.w.toFixed(1)+'%'
 $('artAlpha').value=art.alpha;$('alphaValue').textContent=art.alpha+'%'
 if(document.activeElement!==$('artAngle'))$('artAngle').value=angle
 if(art.kind==='shape'){$('shapeHeight').max=extentLimit(art);$('shapeHeight').value=p.h;$('heightValue').textContent=p.h.toFixed(1)+'%'}
 for(const key of ['x','y']){
  const input=$('art'+key),min=key==='x'?minX:minY
  input.min=min;input.max=100-min;input.value=p[key];input.disabled=!!art.lock
  $('artO'+key).textContent=p[key].toFixed(1)+'%'
 }
}
function arrangeArt(){
 const nodes=stage.querySelectorAll('.art')
 ;(item().assets||[]).forEach((art,i)=>placeArt(art,nodes[i],i))
 if(!showing&&!replaying){drawSelection();syncRibbon()}
}
function paintAssets(q){
 stage.querySelectorAll('.art').forEach(el=>el.remove())
 ;(q.assets||[]).forEach((art,i)=>{
  const el=document.createElement('div'),body=art.kind?document.createElement('div'):new Image()
  el.className='art'
  if(art.kind==='text'){
   el.classList.add('textBox');body.className='textbox'
   el.ondblclick=e=>{
    if(art.lock||showing||body.isContentEditable||e.shiftKey||e.metaKey||e.ctrlKey)return
    chooseAssets([art],false);editOnStage(art,el)
   }
  }else if(!art.kind){body.src=art.src;body.alt='';body.draggable=false}
  else body.className='shapeBody'
  el.append(body);stage.append(el)
  el.onpointerdown=e=>beginArtDrag(e,art)
 })
}


// One primary selection keeps the existing inspector compatible. Extra selections
// are object references, never saved in an activity or sent to the projection.
let titleFocus=false,companions=[],alignScope='objects'
const assetsHere=()=>item().assets||[]
function chosen(){
 const primary=activeArt()
 if(!primary)return []
 if(!companions.length)return [primary]
 const set=new Set([...companions,primary])
 return assetsHere().filter(art=>set.has(art))
}
function setChosen(arts,primary=arts.at(-1)){
 const allHere=assetsHere()
 selected=primary?allHere.indexOf(primary):-1
 companions=selected<0?[]:arts.filter(x=>x!==primary&&allHere.includes(x))
 titleFocus=false
}
function clusterFor(art){
 return art.cluster?assetsHere().filter(x=>x.cluster===art.cluster):[art]
}
function splitUnits(arts){
 const map=new Map()
 for(const art of arts){
  const key=art.cluster||art
  if(!map.has(key))map.set(key,[])
  map.get(key).push(art)
 }
 return [...map.values()]
}
function chooseAssets(arts,expand=true){
 const values=expand?[...new Set(arts.flatMap(clusterFor))]:arts
 setChosen(values,arts.at(-1))
 if(tab===2){assetPanel();layout()}
 else openTab(2,false)
}
function toggleMember(art){
 const current=chosen(),members=clusterFor(art)
 if(current.includes(art))chooseAssets(current.filter(x=>!members.includes(x)),false)
 else chooseAssets([...current,art])
}
function deselectCanvas(){
 if(showing)return
 setChosen([]);assetPanel();layout()
}
function redrawAssets(arts,primary=arts.at(-1)){
 setChosen(arts,primary)
 paintAssets(item())
 if(tab!==2)openTab(2,false)
 else{assetPanel();layout()}
 renderFlowList();scheduleDraft()
}
function insertLayers(list){
 if(showing||!list.length)return
 remember()
 const allHere=item().assets??=[]
 allHere.push(...list)
 redrawAssets(list)
}
function insertLayer(art){insertLayers([art])}
function insertText(text='双击编辑文字',edit=true){
 const count=assetsHere().filter(x=>x.kind==='text').length
 const bg=item().solid||(!item().bg&&a.solid)||'#153770'
 const light=parseInt(bg.slice(1,3),16)*.299+parseInt(bg.slice(3,5),16)*.587+parseInt(bg.slice(5,7),16)*.114>166
 const art={kind:'text',poses:{[a.w+'/'+a.h]:{x:50,y:count===0?32:35+(count*9)%48,w:46}},
  alpha:100,back:false,lock:false,text:text.slice(0,1500),font:'sans',size:64,color:light?'#143975':'#ffffff',bold:true,shadow:!light,align:'center',fill:'#113677',bg:false}
 insertLayer(art)
 const node=stage.querySelectorAll('.art')[selected]
 if(edit&&node)editOnStage(art,node)
}
function insertShape(shape){
 if(!Object.hasOwn(shapeTypes,shape))return
 const n=assetsHere().filter(x=>x.kind==='shape').length%6
 const tall=['ellipse','diamond','triangle','pentagon','hexagon','star','arrowUp'].includes(shape)
 const line=shape==='line',h=line ? .7 : tall ? 27 : 18,w=line?31:tall?27*a.h/a.w:24
 const pose={x:50+n*2,y:50+n*3,w,h}
 insertLayer({kind:'shape',shape,fill:'#2469ed',stroke:'#123b8c',weight:0,poses:{[a.w+'/'+a.h]:pose},alpha:100,back:false,lock:false})
}
function newCluster(){return 'g'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,12)}
function duplicateObjects(arts){
 if(!arts.length||showing)return
 const clusters=new Map()
 const copies=arts.map(art=>{
  const copy=duplicate(art)
  if(copy.cluster){
   if(!clusters.has(copy.cluster))clusters.set(copy.cluster,newCluster())
   copy.cluster=clusters.get(copy.cluster)
  }
  copy.lock=false;copy.hidden=false
  return copy
 })
 // Move a copied set by one common offset so spacing survives pasting at an edge.
 const keys=new Set(copies.flatMap(art=>Object.keys(art.poses)))
 const current=a.w+'/'+a.h
 for(const key of keys){
  const points=copies.flatMap(art=>art.poses[key]?[art.poses[key]]:[])
  const right=points.some(p=>p.x+p.w/2>97),bottom=points.some(p=>p.y+(p.h||12)/2>96)
  for(const p of points){p.x+=right?-2:2;p.y+=bottom?-3:3}
 }
 for(const art of copies)if(!art.poses[current])artPose(art)
 insertLayers(copies)
}
function removeObjects(){
 const arts=chosen()
 if(!arts.length||arts.some(x=>x.lock)||showing)return
 remember()
 const set=new Set(arts)
 item().assets=assetsHere().filter(x=>!set.has(x))
 redrawAssets([])
}
function setGrouping(group){
 const arts=chosen()
 if(showing||arts.some(x=>x.lock||x.hidden))return
 if(group?splitUnits(arts).length<2:!arts.some(x=>x.cluster))return
 remember()
 if(group){
  const id=newCluster()
  for(const art of arts)art.cluster=id
 }else{
  const ids=new Set(arts.map(x=>x.cluster).filter(Boolean))
  for(const art of assetsHere())if(ids.has(art.cluster))delete art.cluster
 }
 assetPanel();layout();scheduleDraft()
}
function selectionFlag(flag,value){
 const arts=chosen()
 if(showing||!arts.length)return
 remember()
 const members=[...new Set(arts.flatMap(clusterFor))]
 for(const art of members)art[flag]=value
 setChosen(members);assetPanel();layout();renderFlowList();scheduleDraft()
}
function sortAssets(direction,apply=true){
 const arts=chosen(),pick=new Set(arts)
 if(!arts.length||arts.some(x=>x.lock)||showing)return false
 const previous=assetsHere(),out=previous.slice()
 // Send to the absolute top/bottom, including the title boundary. A single
 // forward/backward step stays inside the current foreground/background band.
 if(direction==='front'||direction==='back'){
  const back=direction==='back'
  const rest=previous.filter(art=>!pick.has(art))
  const next=back?[...arts,...rest]:[...rest,...arts]
  const changed=arts.some(art=>!!art.back!==back)||next.some((art,i)=>art!==previous[i])
  if(!changed||!apply)return changed
  remember()
  const primary=activeArt()
  for(const art of arts)art.back=back
  item().assets=next;redrawAssets(arts,primary)
  return true
 }
 for(const back of [false,true]){
  const indices=previous.flatMap((art,i)=>!!art.back===back?[i]:[])
  let row=indices.map(i=>previous[i])
  if(direction==='raise')for(let i=row.length-2;i>=0;i--){
   if(pick.has(row[i])&&!pick.has(row[i+1]))[row[i],row[i+1]]=[row[i+1],row[i]]
  }
  if(direction==='lower')for(let i=1;i<row.length;i++){
   if(pick.has(row[i])&&!pick.has(row[i-1]))[row[i],row[i-1]]=[row[i-1],row[i]]
  }
  indices.forEach((index,i)=>out[index]=row[i])
 }
 const changed=out.some((x,i)=>x!==previous[i])
 if(!changed||!apply)return changed
 remember()
 const primary=activeArt()
 item().assets=out;redrawAssets(arts,primary)
 return true
}
function moveObjects(arts,dx,dy){
 for(const art of arts){
  const p=artPose(art)
  p.x+=dx*100/a.w;p.y+=dy*100/a.h
 }
}
function nudgeObjects(axis,delta){
 const arts=chosen(),b=unionBounds(arts)
 if(!b||arts.some(x=>x.lock||x.hidden))return
 remember(stage)
 moveObjects(arts,...moveDelta(arts,b,axis?0:delta*a.w/100,axis?delta*a.h/100:0))
 arrangeArt();scheduleDraft()
}
function alignObjects(command){
 const arts=chosen(),units=splitUnits(arts).map(list=>({list,...unionBounds(list)}))
 if(showing||!units.length||arts.some(x=>x.lock||x.hidden))return
 const slide=units.length===1||alignScope==='slide'
 const box=slide?boundsOf(a.w/2,a.h/2,a.w,a.h):unionBounds(arts)
 if(command==='evenX'||command==='evenY'){
  if(units.length<3)return
  const horizontal=command==='evenX',key=horizontal?'l':'t',length=horizontal?'width':'height'
  units.sort((x,y)=>x[key]-y[key])
  const gap=(box[length]-units.reduce((sum,unit)=>sum+unit[length],0))/(units.length-1)
  remember()
  let next=box[key]
  for(const unit of units){
   const delta=next-unit[key]
   moveObjects(unit.list,horizontal?delta:0,horizontal?0:delta)
   next+=unit[length]+gap
  }
 }else{
  remember()
  for(const unit of units){
   const dx=command==='left'?box.l-unit.l:command==='right'?box.r-unit.r:command==='center'?box.cx-unit.cx:0
   const dy=command==='top'?box.t-unit.t:command==='bottom'?box.b-unit.b:command==='middle'?box.cy-unit.cy:0
   moveObjects(unit.list,dx,dy)
  }
 }
 arrangeArt();scheduleDraft()
}


// All native image and editable text positions are percentages of the stage.
const undoFrames=[],redoFrames=[]
let copiedLayer=null,typingElement=null,typingAt=0
function duplicate(v){
 if(!v||typeof v!=='object')return v
 if(Array.isArray(v))return v.map(duplicate)
 return Object.fromEntries(Object.entries(v).map(([k,node])=>[k,duplicate(node)]))
}
function equalTree(a,b){
 if(a===b)return true
 if(!a||!b||typeof a!=='object'||typeof b!=='object')return false
 const keys=Object.keys(a)
 return keys.length===Object.keys(b).length&&keys.every(k=>Object.hasOwn(b,k)&&equalTree(a[k],b[k]))
}
function historyUI(){
 $('undo').disabled=!undoFrames.length
 $('redo').disabled=!redoFrames.length
}
function resetHistory(){
 undoFrames.length=redoFrames.length=0
 copiedLayer=null;typingElement=null;companions=[];historyUI()
}
const snapshot=()=>({plan:duplicate(a),selected,tab,layer,target,titleFocus,extra:companions.map(x=>assetsHere().indexOf(x))})
function remember(el=null){
 if(showing)return
 const now=Date.now()
 if(el&&typingElement===el&&now-typingAt<750){typingAt=now;return}
 typingElement=el;typingAt=now
 if(undoFrames.length&&equalTree(undoFrames.at(-1).plan,a))return
 undoFrames.push(snapshot())
 if(undoFrames.length>35)undoFrames.shift()
 redoFrames.length=0;historyUI()
}
function restoreFrame(from,to){
 if(showing||!from.length)return
 document.activeElement?.blur()
 let f=from.pop()
 while(f&&equalTree(f.plan,a))f=from.pop()
 if(!f){historyUI();return}
 to.push(snapshot());typingElement=null
 a=f.plan;selected=f.selected;tab=f.tab;layer=f.layer;target=f.target
 titleFocus=f.titleFocus;companions=f.extra.map(i=>assetsHere()[i]).filter(Boolean)
 local=!!(item().bg||item().solid)
 render();historyUI();scheduleDraft()
}
$('undo').onclick=()=>restoreFrame(undoFrames,redoFrames)
$('redo').onclick=()=>restoreFrame(redoFrames,undoFrames)
const editAction='#copy,#del,#up,#down,#clear,#appendPerson,#reset,#resetFont,#applySize,#centerArt,#align button,#setSolid,#blank,[data-add],.member .del,.member .erase'
document.addEventListener('click',e=>{if(e.target.closest(editAction))remember()},true)
document.addEventListener('input',e=>{
 const el=e.target
 if(el.closest('main')&&!el.closest('#formatBar')&&!el.matches('[type=file],#search,#pageNo,#w,#h,#solid')&&!el.isContentEditable)remember(el)
},true)
const activeArt=()=>item().assets?.[selected]
function editOnStage(art,el){
 if(showing||art.lock||art.hidden||!el)return
 const box=el.firstChild
 remember()
 box.contentEditable='plaintext-only'
 box.focus({preventScroll:true})
 window.getSelection().selectAllChildren(box)
 box.oninput=()=>{
  art.text=box.innerText.replace(/\n$/,'').slice(0,1500)
  $('freeText').value=art.text
  updateLayerLabel()
  arrangeArt()
 }
 box.onkeydown=e=>{
  e.stopPropagation()
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='b'){
   e.preventDefault();remember();art.bold=!art.bold;$('freeBold').checked=art.bold;arrangeArt();return
  }
  if(e.key==='Escape'||(e.key==='Enter'&&(e.metaKey||e.ctrlKey))){e.preventDefault();box.blur()}
 }
 box.onblur=()=>{
  box.removeAttribute('contenteditable')
  box.textContent=art.text
  if(box.isConnected){arrangeArt();renderFlowList();scheduleDraft()}
 }
}
const labelFor=art=>art.kind==='text'?(art.text.trim()||'空文本框'):art.kind==='shape'?shapeName(art):art.name||'图片'
function updateLayerLabel(){
 if(!item().t)renderFlowList()
 const el=$('artList').querySelector('[aria-pressed=true] .layerName')
 if(el&&activeArt())el.textContent=labelFor(activeArt())
}
function assetPanel(){
 const assets=assetsHere(),art=activeArt(),arts=chosen(),many=arts.length>1
 $('artList').replaceChildren()
 $('artProps').hidden=$('artPosition').hidden=!art||many
 $('multiProps').hidden=!many
 $('position').hidden=!!art||tab!==1
 if(many){
  $('multiTitle').textContent='已选 '+arts.length+' 个对象'
 }
 if(tab!==2)return
 const order=assets.map((_,i)=>i).reverse().sort((x,y)=>Number(assets[x].back)-Number(assets[y].back))
 for(const i of order){
  const a=assets[i],img=a.kind?document.createElement('span'):new Image(),label=document.createElement('span'),button=document.createElement('button'),meta=document.createElement('small')
  label.className='layerName'
  if(a.kind){img.className='layerIcon';if(a.kind==='text')img.textContent='T';else img.append(miniShape(a.shape,a.fill))}
  else{img.src=a.src;img.alt=''}
  label.textContent=labelFor(a);meta.textContent=a.hidden?'隐藏':a.lock?'锁定':a.cluster?'组合':a.back?'底层':''
  button.append(img,label,meta);button.setAttribute('aria-pressed',arts.includes(a))
  button.title=labelFor(a)+' · 按住 Shift 多选'
  button.onclick=e=>e.shiftKey||e.metaKey||e.ctrlKey?toggleMember(a):chooseAssets([a])
  $('artList').append(button)
 }
 if(!art||many)return
 const isText=art.kind==='text',isShape=art.kind==='shape'
 $('propName').textContent=isText?'文本框':isShape?'形状':'图片'
 $('textControls').hidden=!isText;$('shapeControls').hidden=!isShape;$('imageControls').hidden=!!art.kind
 $('fillField').hidden=!isShape&&!(isText&&art.bg)
 $('freeFill').value=art.fill||'#165fe7'
 $('hideArt').textContent=art.hidden?'显示':'隐藏'
 if(isText){
  $('freeText').value=art.text;$('freeFamily').value=art.font
  $('freeSize').value=art.size;$('freeColor').value=art.color
  $('freeBold').checked=art.bold;$('freeBg').checked=art.bg;$('freeShadow').checked=art.shadow
  pick('align',['left','center','right'].indexOf(art.align))
 }
 if(isShape){
  $('shapeKind').value=art.shape
  $('strokeColor').value=art.stroke||'#123b8c'
  $('strokeWidth').value=String(art.weight||0)
  $('strokeColor').disabled=$('strokeWidth').disabled=art.shape==='line'
 }
 if(!art.kind){
  selectCrop('cropMode',art)
  const ratio=pictureRatio(art)
  $('cropPosition').hidden=(art.crop==='frame'?!!(art.stretch||art.pptCrop):!cropTypes[art.crop]?.[1])||Math.abs(art.aspect-ratio)<.0001
  $('cropX').parentElement.hidden=art.aspect<=ratio
  $('cropY').parentElement.hidden=art.aspect>=ratio
  $('cropX').value=art.cropX??50;$('cropY').value=art.cropY??50
 }
 $('behind').checked=art.back;$('lockArt').checked=art.lock
}
$('insertText').onclick=()=>insertText()
$('insertImage').onclick=()=>$('artFiles').click()
$('quickCopy').onclick=()=>duplicateObjects(chosen())
$('quickDelete').onclick=removeObjects
$('hideArt').onclick=()=>selectionFlag('hidden',!activeArt().hidden)
$('joinAssets').onclick=()=>setGrouping(true)
$('splitAssets').onclick=()=>setGrouping(false)
$('evenX').onclick=()=>alignObjects('evenX')
$('evenY').onclick=()=>alignObjects('evenY')
$('rotateRight').onclick=()=>rotateObjects(90)
$('artAngle').onchange=e=>{
 const art=activeArt()
 if(!art||art.lock)return
 if(e.target.value!==''){remember();artPose(art).angle=normAngle(+e.target.value)}
 e.target.value=angleOf(artPose(art));arrangeArt()
}
$('cropMode').onchange=e=>applyCrop(e.target.value)
for(const key of ['cropX','cropY'])$(key).oninput=e=>{
 const art=activeArt()
 if(!art||art.kind)return
 art[key]=+e.target.value;arrangeArt()
}
$('strokeColor').oninput=e=>styleShape({stroke:e.target.value,weight:activeArt().weight||3},e.target)
$('strokeWidth').onchange=e=>styleShape({weight:+e.target.value})
$('replacement').onchange=async e=>{
 const f=e.target.files[0],art=activeArt()
 e.target.value=''
 if(!f||!art||art.kind)return
 try{
  const data=await readImage(f)
  if(art!==activeArt()||showing)return
  remember();delete art.stretch;delete art.pptCrop
  Object.assign(art,data,{name:f.name,cropX:50,cropY:50});redrawAssets([art]);scheduleDraft()
 }catch{notify('图片读取失败')}
}
$('freeFamily').replaceChildren(...Array.from($('family').children,n=>n.cloneNode(true)))
for(const [id,key] of [['freeText','text'],['freeFamily','font'],['freeSize','size'],['freeColor','color'],['freeBold','bold'],['freeShadow','shadow'],['freeBg','bg'],['freeFill','fill'],['shapeKind','shape']]){
 $(id).oninput=e=>{
  const el=e.target,art=activeArt()
  if(!art)return
  art[key]=el.type==='checkbox'?el.checked:id==='freeSize'?clamp(Number(el.value)||8,8,400):el.value
  if(id==='freeBg')$('fillField').hidden=!el.checked
  if(id==='shapeKind'){
   $('strokeColor').disabled=$('strokeWidth').disabled=art.shape==='line'
   const icon=$('artList').querySelector('[aria-pressed=true] .layerIcon')
   if(icon)icon.replaceChildren(miniShape(art.shape,art.fill))
  }
  if(id==='freeFill'&&art.kind==='shape'){
   const icon=$('artList').querySelector('[aria-pressed=true] .layerIcon svg > *')
   if(icon)icon.setAttribute('fill',art.fill)
  }
  updateLayerLabel();arrangeArt()
 }
}
$('freeSize').onchange=()=>{if(activeArt())$('freeSize').value=activeArt().size}
$('shapeHeight').oninput=e=>{artPose(activeArt()).h=+e.target.value;arrangeArt()}
all('#align button').forEach((b,i)=>b.onclick=()=>{activeArt().align=['left','center','right'][i];pick('align',i);arrangeArt()})
$('blank').onclick=()=>{
 a.items.splice(a.index+1,0,{...make(0,'',''),heading:'none',logo:false,label:'空白页',solid:'#ffffff'})
 go(a.index+1)
}
$('setSolid').onclick=()=>{const t=local?item():a;t.solid=$('solid').value;delete t.bg;background()}
function attachSort(button,i){
 button.draggable=!showing
 button.ondragstart=e=>{
  if(showing)return e.preventDefault()
  e.dataTransfer.setData('application/x-stage-slide',String(i));e.dataTransfer.effectAllowed='move';button.classList.add('dragging')
 }
 button.ondragend=()=>all('#list button').forEach(b=>b.classList.remove('dragging','over'))
 button.ondragover=e=>{if(e.dataTransfer.types.includes('application/x-stage-slide')){e.preventDefault();button.classList.add('over')}}
 button.ondragleave=()=>button.classList.remove('over')
 button.ondrop=e=>{
  const raw=e.dataTransfer.getData('application/x-stage-slide')
  if(!raw||showing)return
  const n=+raw
  if(!a.items[n]||n===i)return
  remember();a.items.splice(i,0,a.items.splice(n,1)[0]);go(i);scheduleDraft()
 }
}
historyUI()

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

// Presentation timing always stays in the control window, including on external screens.
function timing(raw={}){
 return {seconds:clamp(Math.round(Number(raw?.seconds)||8),1,3600),loop:!!raw?.loop,
  on:!!raw?.on,start:Math.max(1,Math.floor(Number(raw?.start)||1)),end:Math.max(0,Math.floor(Number(raw?.end)||0))}
}
let ticker=null,autoMode='off',deadline=0,pausedTime=0,autoMessage='',priorBlack=false
const settings=()=>a.timing??=timing()
const intervalMs=()=>1000*(item().seconds||settings().seconds)
const range=()=>{
 const cfg=settings(),start=Math.min(a.items.length,cfg.start)-1,end=Math.min(a.items.length,cfg.end||a.items.length)-1
 return [start,Math.max(start,end)]
}
const needHold=q=>q.hold??[1,2,4].includes(q.k)
function firstEligible(){
 const [start,end]=range(),i=findPage(start,1)
 return i<=end?i:-1
}
function timedNext(){
 const [start,end]=range(),i=stepTo(1)
 if(i>=start&&i<=end)return i
 return settings().loop?firstEligible():-1
}
function paintTimer(){
 const running=autoMode==='running',paused=autoMode==='paused'
 $('pauseAuto').lastChild.textContent=running?'暂停演示':paused?'继续演示':'自动演示'
 $('pauseAuto').disabled=blackout
 $('adjustAuto').disabled=blackout
 $('remaining').textContent=running?'剩余 '+Math.max(0,Math.ceil((deadline-performance.now())/1000))+' 秒'+(settings().loop?' · 循环':''):autoMessage||'按 P 开始自动演示'
 $('autoconfig').classList.toggle('active',settings().on)
 $('start').lastChild.textContent=settings().on?'自动放映':'从头放映'
}
function stopTimer(message=''){
 if(ticker!==null)clearInterval(ticker)
 ticker=null;autoMode='off';pausedTime=0;autoMessage=message;paintTimer()
}
function pauseTimer(reason='已暂停'){
 if(autoMode!=='running')return
 pausedTime=Math.max(100,deadline-performance.now());autoMode='paused';autoMessage=reason
 clearInterval(ticker);ticker=null;paintTimer()
}
function startTimer(resume=false,explicit=false){
 if(!showing||blackout)return
 if(business?.rolling&&isRealtime(item())&&item().k===2)return stopTimer('正在滚号 · 已暂停')
 const remaining=resume&&autoMode==='paused'?pausedTime:intervalMs()
 stopTimer()
 const [lo,hi]=range()
 if(a.index<lo||a.index>hi)return stopTimer('已离开演示范围')
 if(needHold(item())&&!explicit)return stopTimer('本页等待手动切换')
 deadline=performance.now()+remaining;autoMode='running';autoMessage=''
 if(!manual){queued=timedNext();viewQueued()}
 paintTimer()
 ticker=setInterval(()=>{
  if(!showing||blackout||autoMode!=='running')return
  if(performance.now()<deadline)return paintTimer()
  const i=timedNext()
  if(i<0)return stopTimer('演示结束 · 停在末页')
  if(i===a.index){deadline=performance.now()+intervalMs();paintTimer();return}
  project(i)
 },150)
}
function toggleAuto(){
 if(!showing||blackout)return
 if(autoMode==='running')return pauseTimer()
 const [lo,hi]=range()
 if(a.index<lo||a.index>hi){const first=firstEligible();if(first<0)return notify('演示范围内没有可播放页面');project(first)}
 startTimer(true,true)
}
function renderTimeSettings(){
 $('duration').value=item().seconds||''
 $('hold').checked=needHold(item())
 updateTimingSummary()
 paintTimer()
}
function updateTimingSummary(){
 const page=item()
 $('timingSummary').textContent=page.skip?'顺播跳过':needHold(page)?'手动切换':page.seconds?page.seconds+' 秒':'跟随全场'
}
function autoDialog(){
 pauseTimer('设置中 · 已暂停')
 const cfg=settings(),[from,to]=range()
 for(const [id,val] of [['autoStart',from],['autoEnd',to]]){
  const choices=a.items.map((q,i)=>new Option((i+1)+'　'+printable(i).slice(0,14),i+1))
  if(id==='autoEnd')choices.unshift(new Option('直到最后一页','0'))
  $(id).replaceChildren(...choices);$(id).value=id==='autoEnd'&&!cfg.end?'0':String(val+1)
 }
 $('autoWarning').textContent=''
 $('seconds').value=cfg.seconds;$('loop').checked=cfg.loop;$('autoOn').checked=cfg.on
 $('playAuto').lastChild.textContent=showing?'从起始页演示':'预演选定范围'
 $('autoDialog').showModal()
}
$('duration').onchange=e=>{
 const value=e.target.value
 item().seconds=value?clamp(Math.round(+value)||1,1,3600):0
 e.target.value=item().seconds||''
 updateTimingSummary()
}
$('hold').onchange=e=>{item().hold=e.target.checked;updateTimingSummary()}
$('autoconfig').onclick=$('adjustAuto').onclick=autoDialog
$('closeAuto').onclick=()=>$('autoDialog').close()
$('pauseAuto').onclick=toggleAuto
$('autoForm').onsubmit=e=>{
 e.preventDefault()
 const cfg={seconds:+$('seconds').value,loop:$('loop').checked,on:$('autoOn').checked,start:+$('autoStart').value,end:+$('autoEnd').value}
 if(cfg.end&&cfg.end<cfg.start){$('autoWarning').textContent='结束页不能在起始页之前。';return}
 const i=findPage(cfg.start-1,1)
 if(i<0||cfg.end&&i>=cfg.end){$('autoWarning').textContent='选定范围内的页面均已标记跳过。';return}
 if(!showing)remember()
 a.timing=timing(cfg);$('autoDialog').close();stopTimer();scheduleDraft()
 if(e.submitter===$('playAuto')){
  if(!showing)begin(false,false,i)
  else project(i)
  startTimer()
 }else if(showing)stopTimer('设置已保存 · 按 P 开始')
 else notify('已保存演示设置')
}

// Desktop-only screens receive a public route, never a manager or judge entry.
const desktop=typeof window.host?.business==='function'
let business=null,draftTimer,binding=false,replaying=false,draftSerial=0
const isBusiness=q=>desktop&&[1,2,4].includes(q.k)
const isRealtime=q=>isBusiness(q)&&q.poster!==true
const invoke=async(op,params={})=>{
 try{
  const result=await window.host.business({op,session:a.session,...params})
  if(result.error)throw Error(result.error)
  return result
 }catch(err){notify(err.message);throw err}
}
function scheduleDraft(){
 if(!desktop||binding||showing||!a.session)return
 clearTimeout(draftTimer)
 const serial=++draftSerial
 $('backupState').textContent='保存中…'
 draftTimer=setTimeout(()=>saveDraft(serial),650)
}
async function saveDraft(serial){
 clearTimeout(draftTimer);draftTimer=null
 try{await invoke('checkpoint',{plan:a});if(serial===draftSerial)$('backupState').textContent='浏览器已保存'}
 catch{$('backupState').textContent='请立即另存活动'}
}
const projectOf=q=>q.group&&business?.groups?.find(g=>g.uid===q.group&&g.kind===q.k)
const groupWord=k=>k===1?'评分项目':'奖池'
function mount(frame,q){
 let src=isRealtime(q)&&(q.group?projectOf(q)?.src:business?.screen?.[q.k])
 const external=q.k===1&&!q.group&&business?.cloud
 const custom=!external&&!!(q.bg||q.solid||a.bg||a.solid)
 frame.classList.toggle('customLive',custom)
 if(src&&!external){
  const url=new URL(src)
  if(custom)url.searchParams.set('own','1')
  if(!q.logo)url.searchParams.set('logo','0')
  if(q.hideMark)url.searchParams.set('brand','0')
  src=url.href
 }
 frame.classList.toggle('live',isRealtime(q))
 let channel=frame.querySelector('.channel')
 if(!src){channel?.remove();return}
 if(channel&&channel.src===src)return
 channel?.remove()
 channel=document.createElement('iframe');channel.title=names[q.k]+'公屏'
 channel.className='channel';channel.tabIndex=-1
 channel.referrerPolicy='no-referrer'
 channel.setAttribute('sandbox','allow-scripts allow-same-origin')
 channel.src=src
 frame.append(channel)
}
const groupsFor=k=>(business?.groups||[]).filter(g=>g.kind===k)
function workButtons(){
 if(!desktop||!business)return
 const {practice,cloud,network,open,rolling,complete,count,won,signed}=business
 const sealed=!!business.sealedAt
 $('liveState').hidden=!sealed
 $('createGroup').disabled=sealed
 $('sealEvent').hidden=$('archiveDivider').hidden=!!(practice||cloud||showing)
 $('sealEvent').textContent=sealed?'解除封存并重发入口':'封存本场记录'
 $('sealEvent').disabled=!!rolling
 $('lan').hidden=sealed||document.body.classList.contains('webEdition')
 $('lan').setAttribute('aria-pressed',!!network)
 $('lan').querySelector('span').textContent=network?'手机连接已开':'手机连接'
 $('lan').title=network?'关闭手机连接':'开启手机连接，供局域网评委打分和手机签到'
 $('cloudMode').hidden=!!(practice||sealed||(showing&&!cloud))
 $('cloudMode').disabled=showing
 $('cloudMode').setAttribute('aria-pressed',!!cloud)
 $('cloudMode').querySelector('span').textContent=cloud?'V4 已连接':'V4 云端'
 $('cloudMode').title=cloud?(showing?'正在使用原 V4 云端评分':'返回本地评分'):'连接原 V4 云端场次'
 // A new event already owns a default score, raffle and attendance workspace.
 // Slides control what is projected, not which workspaces can be opened.
 for(const b of all('[data-work]')){
  const k=+b.dataset.work,n=groupsFor(k).length+1
  const summary=k===1?(n>1?n+' 项':cloud?'云端':complete+'/'+count)
   :k===2?(rolling?'滚号中':n>1?n+' 池':won+' 人')
   :signed+' 人'+(open?' · 开放':'')
  const status=k===1?(n>1?n+' 个评分项目':cloud?'原 V4 云端':complete+' / '+count+' 组完成')
   :k===2?(rolling?'正在滚号':n>1?n+' 个奖池':won+' 人中奖')
   :signed+' 人已签到'+(open?'，签到开放中':'')
  b.querySelector('small').textContent=summary
  b.classList.toggle('current',item().k===k)
  b.classList.toggle('running',!!(k===2&&rolling||k===4&&open))
  if(n>1)b.setAttribute('aria-haspopup','dialog')
  else b.removeAttribute('aria-haspopup')
  b.title=names[k]+'管理 · '+status
  b.setAttribute('aria-label',b.title)
 }
}
function livePanel(q){
 const isModule=isBusiness(q),active=isRealtime(q)
 document.body.classList.toggle('activeLive',active)
 $('sourcePanel').hidden=!isModule
 $('subField').hidden=active||q.k===3
 if(isModule){
  $('workTitle').textContent=names[q.k]+'现场'
  $('groupBox').hidden=![1,2].includes(q.k)
  if(q.k===1||q.k===2){
   $('groupLabel').textContent='关联'+groupWord(q.k)
   $('groupChoice').replaceChildren(new Option(q.k===1&&business?.cloud?'原版云端':'默认'+groupWord(q.k),''),
    ...(business?.groups||[]).filter(g=>g.kind===q.k).map(g=>new Option(g.name,g.uid)))
   $('groupChoice').value=q.group||''
  }
  $('workHint').textContent={1:'同一项目共用成绩。可在本机录入评分，手机独立打分请使用桌面版或原 V4 云端。',2:'同一奖池展示当前轮次。切页不会滚号或开奖，独立奖池分别排重。',4:'可导入名单、办理现场登记和补签。手机扫码请使用桌面版。'}[q.k]
  $('workLaunch').textContent='打开'+names[q.k]+'管理'
  $('sourceMode').value=active?'live':'poster'
  $('contentLabel').textContent=active?'流程信息':'介绍页内容'
  $('titleLabel').textContent=active?'环节名称 · 仅控台':'主标题'
 }
 $('markOff').checked=!!q.hideMark
 $('markOption').hidden=!active||q.k===4
 $('heading').closest('label').hidden=active
 $('logo').closest('label').hidden=active&&q.k===4
 if(active&&tab===1)tab=0
 workButtons()
 mount(stage,q)
}
function updateBar(data){
 if(!data||!desktop)return
 if(Object.hasOwn(data,'practice')){
  document.body.classList.toggle('practice',data.practice)
  $('practice').textContent=data.practice?'返回正式场次':'独立彩排'
  $('practice').disabled=data.cloud
  $('importPlan').disabled=$('new').disabled=data.practice
 }
 if(business){
  business.rolling=!!data.rolling
  for(const g of business.groups||[]){
   const latest=data.groups?.find(t=>t.uid===g.uid)
   if(latest)Object.assign(g,latest)
  }
  for(const key of ['complete','count','won','signed','open','network','primaryRolling','sealedAt','practice','cloud'])if(Object.hasOwn(data,key))business[key]=data[key]
 }
 workButtons()
 if(data.rolling&&item()?.k===2)pauseTimer('正在滚号 · 已暂停')
}
async function switchActivity(plan,snapshot,silent=false){
 if(binding)return
 clearTimeout(draftTimer);draftSerial++
 binding=true
 document.body.inert=true
 try{
  if(desktop){
   const info=await invoke('bind',{plan,snapshot})
   if(info.cancelled)return
   plan.session=info.session
   business=info;updateBar(info)
   $('backupState').textContent='浏览器已保存'
   if(!silent)notify(info.known?'已打开活动，使用本机保存的现场进度':'已打开独立场次')
  }
  a=plan;resetHistory();go(a.index)
 }finally{binding=false;document.body.inert=false}
}
async function chooseNew(){
 if(confirm('新建活动会开始独立的评分、签到和抽奖。请先保存当前活动文件，以便之后重新打开。'))await switchActivity(create())
}
async function collectCast(){
 const cast=[]
 for(const q of a.items.filter(x=>x.k===3)){
  const name=q.people.map(p=>p.name.trim()).filter(Boolean).join(' / ')
  if(!name)continue
  const row={name,song:q.t.trim()}
  const src=q.people.find(p=>p.photo)?.photo
  if(src)try{
   const img=new Image();img.src=src;await img.decode()
   const c=document.createElement('canvas'),w=Math.min(img.naturalWidth,img.naturalHeight)
   c.width=c.height=256
   c.getContext('2d').drawImage(img,(img.naturalWidth-w)/2,(img.naturalHeight-w)/2,w,w,0,0,256,256)
   row.photo=c.toDataURL('image/jpeg',.82)
  }catch{}
  cast.push(row)
 }
 return cast
}
function chooseGroup(k){
 pauseTimer('选择管理项目 · 已暂停')
 $('groupCreate').hidden=true
 $('manageChoices').replaceChildren()
 $('projectTitle').textContent='选择'+groupWord(k)
 const first={...business,uid:'',name:k===1&&business.cloud?'原版云端':'默认'+groupWord(k),rolling:business.primaryRolling}
 for(const g of [first,...groupsFor(k)]){
  const b=document.createElement('button'),n=document.createElement('small')
  b.type='button';b.className='soft';b.textContent=g.name
  if(item().k===k&&(item().group||'')===g.uid)b.setAttribute('aria-current','true')
  n.textContent=k===1?(!g.uid&&business.cloud?'已连接':g.complete+' / '+g.count+' 组完成'):g.rolling?'滚号中':g.won+' 人中奖'
  b.append(n);b.onclick=()=>{$('groupDialog').close();manage(k,g.uid)}
  $('manageChoices').append(b)
 }
 $('groupDialog').showModal()
}
async function toggleSeal(){
 if(showing||business.practice||business.cloud||business.rolling)return
 const value=!business.sealedAt
 if(!confirm(value?'封存后将关闭手机连接和各管理窗口，原入口失效。仍可查看、导出成绩、签到及中奖记录。确认封存？':'解除封存后可继续修改记录。请重新开启手机连接，重新发放入口。'))return
 $('sealEvent').disabled=true
 try{
  business=await invoke('seal',{value,plan:a})
  updateBar(business);render()
  notify(value?'业务已封存，可查看和导出。请另存最终活动文件。':'已解除封存，请重发手机入口。')
 }catch{ /* invoke already displayed the failure */ }
 finally{workButtons()}
}
function selectGroup(uid){
 if(showing||![1,2].includes(item().k))return
 remember()
 if(uid)item().group=uid
 else delete item().group
 render();scheduleDraft()
}
async function manage(k,uid){
 pauseTimer('进入业务操作 · 已暂停')
 if(uid===undefined&&groupsFor(k).length)return chooseGroup(k)
 uid??=''
 const cast=k===1&&(uid||!business?.cloud)?await collectCast():[]
 updateBar(await invoke('manage',{k,uid,cast,name:a.name}))
}
async function bootDesktop(){
 document.body.classList.add('desktop')
 $('businessBar').hidden=false;$('addCheck').hidden=false
 $('sealEvent').onclick=toggleSeal
 $('closeGroup').onclick=()=>$('groupDialog').close()
 $('groupChoice').onchange=e=>selectGroup(e.target.value)
 $('createGroup').onclick=()=>{
  const k=item().k
  $('manageChoices').replaceChildren()
  $('groupCreate').hidden=false
  $('projectTitle').textContent='新建独立'+groupWord(k)
  $('groupTip').textContent=k===1?'单独设置名单、计分规则和评委入口。原项目的记录会保留。':'这个奖池有独立轮次和中奖记录。所有奖池共用签到名单，跨轮排重只在当前奖池内生效。'
  $('newGroupName').value='';$('newGroupName').placeholder=k===1?'例如 复赛':'例如 观众福利'
  $('groupDialog').showModal();$('newGroupName').focus()
 }
 $('groupForm').onsubmit=async e=>{
  e.preventDefault()
  const label=$('newGroupName').value.trim()
  if($('groupCreate').hidden||!label||$('submitGroup').disabled)return
  $('submitGroup').disabled=true
  try{
   const {uid,info}=await invoke('project',{k:item().k,label})
   business=info;updateBar(info);selectGroup(uid)
   $('groupDialog').close();notify('已关联「'+label+'」')
  }catch{$('groupTip').textContent='请检查名称是否重复，或改选已有项目。'}
  finally{$('submitGroup').disabled=false}
 }
 $('userGuide').onclick=()=>invoke('guide')
 $('practice').onclick=async()=>{
  if(!confirm(business.practice?'结束彩排并返回正式场次？彩排修改不会合并，原场次将恢复。':'使用本场编排、名单和奖项创建独立彩排？彩排从空白成绩、签到和中奖记录开始，手机需用新码，正式进度会保留。'))return
  clearTimeout(draftTimer);draftSerial++
  binding=true;document.body.inert=true
  try{
   const result=await invoke('practice',{plan:a})
   a=result.plan;business=result.info;resetHistory();go(a.index);updateBar(business)
   notify(business.practice?'已进入彩排，手机连接和扫码签到默认关闭。':'已返回正式场次，请重新开启需要的手机连接。')
  }finally{binding=false;document.body.inert=false}
 }
 $('workLaunch').onclick=()=>manage(item().k,item().group||'')
 all('[data-work]').forEach(b=>b.onclick=()=>manage(+b.dataset.work))
 $('markOff').onchange=e=>{item().hideMark=e.target.checked;mount(stage,item())}
 $('sourceMode').onchange=e=>{item().poster=e.target.value==='poster';openTab(0);render()}
 $('lan').onclick=async()=>{
  const on=$('lan').getAttribute('aria-pressed')!=='true'
  if(!confirm(on?'允许现场局域网内的手机通过专属入口评分和签到？请使用可信的会场网络，手机与电脑需能互相访问。':'暂停所有手机评分和签到连接？已保存记录会保留。'))return
  business=await invoke('network',{on});updateBar(business)
 }
 $('cloudMode').onclick=async()=>{
  if(showing||business.practice||business.sealedAt)return
  business=await invoke('cloud');updateBar(business);render()
 }
 for(const type of ['click','input','change','pointerup','keydown'])document.addEventListener(type,e=>{
  if(showing)return
  // Expanding a menu or changing the canvas view does not edit the activity.
  if(type==='keydown'){
   if(!menu.hidden||e.key==='Tab'||(['Enter',' '].includes(e.key)&&e.target.closest?.('button,summary')))return
  }else if(e.target.closest?.('button[aria-expanded],#viewOptions,summary'))return
  queueMicrotask(scheduleDraft)
 })
 const {plan}=await invoke('resume')
 if(plan)await readPlan(plan,true)
 else await switchActivity(a,null,true)
 const poll=setInterval(async()=>{
  if(!a.session||binding)return
  try{const session=a.session,stats=await invoke('stats');if(session===a.session&&!binding)updateBar(stats)}
  catch{$('backupState').textContent='请检查本机连接'}
 },1600)
 window.addEventListener('pagehide',()=>{clearInterval(poll);clearTimeout(draftTimer)},{once:true})
}

// Editor overlay and pointer gestures. Coordinates are always measured in slide pixels.
const canvasFrame=$('canvasFrame'),canvasWrap=$('wrap'),selectionBox=$('selectionBox')
let snapEnabled=true,gridEnabled=false,zoomFactor=1,panKey=false,pointerSession=null
const cornerDirections={nw:[-1,-1],ne:[1,-1],se:[1,1],sw:[-1,1]}
const handleDirections={...cornerDirections,n:[0,-1],s:[0,1],w:[-1,0],e:[1,0]}
const pctX=x=>x*100/a.w+'%',pctY=y=>y*100/a.h+'%'
const rawPosition=(x,y)=>({x:x*100/a.w,y:y*100/a.h})
function relativePoint(e,r=stage.getBoundingClientRect()){
 return {x:(e.clientX-r.left)*a.w/r.width,y:(e.clientY-r.top)*a.h/r.height}
}
function boxStyle(el,b){
 Object.assign(el.style,{left:pctX(b.cx),top:pctY(b.cy),width:pctX(b.w),height:pctY(b.h)})
 el.style.setProperty('--angle',b.angle+'deg')
}
function drawSelection(){
 const arts=chosen().filter(x=>!x.hidden&&geometry.has(x)),many=arts.length>1
 const b=many?unionBounds(arts):geometry.get(arts[0])
 const frames=$('outlines')
 selectionBox.hidden=!b
 while(frames.childElementCount>(many?arts.length:0))frames.lastChild.remove()
 if(many)arts.forEach((art,i)=>{
  if(!frames.children[i])frames.append(document.createElement('i'))
  boxStyle(frames.children[i],geometry.get(art))
 })
 if(!b)return
 boxStyle(selectionBox,b)
 const locked=arts.some(x=>x.lock),kind=many?'many':arts[0].kind||'image'
 selectionBox.classList.toggle('many',many)
 selectionBox.classList.toggle('pinned',locked)
 const mode=locked?'pinned':kind
 if(selectionBox.dataset.mode!==mode){
  selectionBox.replaceChildren();selectionBox.dataset.mode=mode
  if(!locked){
   let handles=Object.keys(cornerDirections)
   if(kind==='shape')handles=Object.keys(handleDirections)
   if(kind==='text')handles.push('e','w')
   if(!many)handles.push('rotate')
   for(const direction of handles){
    const h=document.createElement('i')
    h.dataset.handle=direction
    if(direction==='rotate')h.title='拖动旋转，按住 Shift 每次旋转 15°'
    else{
     const [dx,dy]=handleDirections[direction]
     h.style.left=(dx+1)*50+'%';h.style.top=(dy+1)*50+'%'
     h.title=kind==='text'&&dy===0?'调整文本框宽度':'拖动调整大小'
    }
    h.onpointerdown=e=>beginTransform(e,direction)
    selectionBox.append(h)
   }
  }
 }
 const scale=stage.getBoundingClientRect().width/a.w
 for(const h of selectionBox.children){
  const d=h.dataset.handle
  if(d==='rotate'){
   const side=turnVector(0,-b.h/2-26/scale,b.angle)
   const inside=(x,y)=>x>8/scale&&x<a.w-8/scale&&y>8/scale&&y<a.h-8/scale
   const outside=!inside(b.cx+side.x,b.cy+side.y)
   h.classList.toggle('inside',outside)
   h.hidden=outside&&!inside(b.cx-side.x,b.cy-side.y)
  }else{
   const [dx,dy]=handleDirections[d]
   const dir=Math.round((Math.atan2(dy,dx)*180/Math.PI+b.angle)/45)
   h.style.cursor=['ew-resize','nwse-resize','ns-resize','nesw-resize'][((dir%4)+4)%4]
   h.hidden=(!dx&&b.w*scale<35)||(!dy&&b.h*scale<30)
  }
 }
}
function clearGuides(){
 for(const id of ['guideX','guideY','marquee','dragReadout'])$(id).hidden=true
}
function readout(text){
 $('dragReadout').textContent=text;$('dragReadout').hidden=false
}
function turnVector(x,y,angle){
 const c=Math.cos(radians(angle)),s=Math.sin(radians(angle))
 return {x:x*c-y*s,y:x*s+y*c}
}
function candidates(exclude){
 const xs=[0,a.w/2,a.w],ys=[0,a.h/2,a.h]
 const add=b=>{if(b){xs.push(b.l,b.cx,b.r);ys.push(b.t,b.cy,b.b)}}
 for(const art of assetsHere())if(!art.hidden&&!exclude.includes(art))add(geometry.get(art))
 if(!isRealtime(item())){
  const st=stage.getBoundingClientRect()
  for(const el of layers)if(!el.hidden){
   const r=el.getBoundingClientRect()
   if(r.width&&r.height)add(boundsOf((r.left-st.left+r.width/2)*a.w/st.width,(r.top-st.top+r.height/2)*a.h/st.height,r.width*a.w/st.width,r.height*a.h/st.height))
  }
 }
 if(gridEnabled)for(let n=1;n<20;n++){xs.push(n*a.w/20);ys.push(n*a.h/20)}
 return {xs,ys}
}
function smartSnap(id,values,targets,limit){
 let delta=0,best=limit,guide
 for(const target of targets)for(const value of values){
  const diff=target-value
  if(Math.abs(diff)<best){delta=diff;best=Math.abs(diff);guide=target}
 }
 const node=$(id)
 node.hidden=guide===undefined
 if(!node.hidden){
  if(id==='guideX')node.style.left=pctX(guide)
  else node.style.top=pctY(guide)
 }
 return delta
}
function beginPointer(e,move,finish=()=>{},click=()=>{},undo=true){
 if(showing||pointerSession||e.button!==0&&e.button!==1)return
 e.preventDefault()
 const page=item(),startX=e.clientX,startY=e.clientY,id=e.pointerId,owner=e.currentTarget
 let moved=false
 const run=event=>{
  if(event.pointerId!==id)return
  if(page!==item()||showing){end(null,true);return}
  const dx=event.clientX-startX,dy=event.clientY-startY
  if(!moved&&Math.hypot(dx,dy)<2.5)return
  if(!moved){
   if(undo)remember()
   try{owner.setPointerCapture(id)}catch{}
   moved=true
  }
  move(event,dx,dy)
 }
 const end=(event,cancel=false)=>{
  if(event?.pointerId!==undefined&&event.pointerId!==id)return
  window.removeEventListener('pointermove',run)
  window.removeEventListener('pointerup',done)
  window.removeEventListener('pointercancel',abort)
  window.removeEventListener('blur',abort)
  pointerSession=null
  try{if(owner.hasPointerCapture(id))owner.releasePointerCapture(id)}catch{}
  clearGuides()
  if(page!==item()||showing)return
  if(moved){finish(cancel);if(undo)scheduleDraft()}
  else if(!cancel)click()
 }
 const done=event=>end(event),abort=()=>end(null,true)
 pointerSession={abort}
 window.addEventListener('pointermove',run)
 window.addEventListener('pointerup',done)
 window.addEventListener('pointercancel',abort)
 window.addEventListener('blur',abort)
}
function originalTransforms(arts){
 return arts.map(art=>({art,p:{...artPose(art)},box:geometry.get(art),size:art.size}))
}
function resetTransforms(entries){
 for(const {art,p,size} of entries){
  art.poses[a.w+'/'+a.h]={...p}
  if(art.kind==='text')art.size=size
 }
 arrangeArt()
}
function beginArtDrag(e,art){
 if(showing||document.fullscreenElement||art.lock||e.target.isContentEditable||e.button!==0||pointerSession)return
 e.preventDefault();document.activeElement?.blur()
 const additive=e.shiftKey||e.ctrlKey||e.metaKey
 if(additive){toggleMember(art);if(!chosen().includes(art))return}
 else if(!chosen().includes(art))chooseAssets([art])
 const arts=chosen()
 if(!arts.length||arts.some(x=>x.lock||x.hidden))return
 const origin=originalTransforms(arts),box=unionBounds(arts),r=stage.getBoundingClientRect()
 const {xs,ys}=candidates(arts)
 beginPointer(e,(m,dx,dy)=>{
  let x=dx*a.w/r.width,y=dy*a.h/r.height
  if(snapEnabled&&!m.altKey){
   const range=4*a.w/r.width
   x+=smartSnap('guideX',[box.cx+x,box.l+x,box.r+x],xs,range)
   y+=smartSnap('guideY',[box.cy+y,box.t+y,box.b+y],ys,range)
  }else clearGuides()
  const [mx,my]=moveDelta(arts,box,x,y)
  if(mx!==x)$('guideX').hidden=true
  if(my!==y)$('guideY').hidden=true
  for(const entry of origin)Object.assign(artPose(entry.art),{x:entry.p.x+mx*100/a.w,y:entry.p.y+my*100/a.h})
  arrangeArt();readout('X '+Math.round(box.l+mx)+'　Y '+Math.round(box.t+my))
 },cancel=>{if(cancel)resetTransforms(origin)},()=>{
  if(!additive&&arts.length>1&&splitUnits(arts).length>1)chooseAssets([art])
 })
}
function beginTransform(e,direction){
 const arts=chosen()
 if(e.button!==0||showing||!arts.length||arts.some(x=>x.lock||x.hidden))return
 document.activeElement?.blur()
 const entries=originalTransforms(arts),many=arts.length>1,first=entries[0]
 const b=many?unionBounds(arts):first.box,r=stage.getBoundingClientRect()
 const from=relativePoint(e,r),start=Math.atan2(from.y-b.cy,from.x-b.cx)
 beginPointer(e,(m,dx,dy)=>{
  if(direction==='rotate'){
   const pt=relativePoint(m,r)
   let angle=b.angle+(Math.atan2(pt.y-b.cy,pt.x-b.cx)-start)*180/Math.PI
   if(m.shiftKey)angle=Math.round(angle/15)*15
   else if(!m.altKey&&Math.abs(angle-Math.round(angle/90)*90)<2)angle=Math.round(angle/90)*90
   Object.assign(artPose(first.art),first.p,{angle:normAngle(angle)})
   arrangeArt();readout(angleOf(artPose(first.art))+'°');return
  }
  const [sx,sy]=handleDirections[direction],delta=turnVector(dx*a.w/r.width,dy*a.h/r.height,-b.angle)
  let fx=sx?Math.max(.01,(b.w+delta.x*sx)/b.w):1,fy=sy?Math.max(.01,(b.h+delta.y*sy)/b.h):1
  const proportional=many||!first.art.kind||first.art.kind==='text'&&sy!==0||m.shiftKey&&sx&&sy
  if(proportional){
   const k=(b.w*b.w*fx+b.h*b.h*fy)/(b.w*b.w+b.h*b.h)
   const min=Math.max(.01,...entries.map(({art,p,size})=>art.kind==='text'?Math.max(3/p.w,8/size):art.kind==='shape'?Math.max(1/p.w,.3/p.h):Math.min(1,widthLimit(art))/p.w))
   const max=Math.min(...entries.map(({art,p,size})=>Math.min(widthLimit(art)/p.w,art.kind==='text'?400/size:art.kind==='shape'?extentLimit(art)/p.h:Infinity)))
   const pageLimit=many?Math.max(1,Math.min((sx>0?a.w-b.l:b.r)/b.w,(sy>0?a.h-b.t:b.b)/b.h)):Infinity
   fx=fy=clamp(k,min,Math.min(max,pageLimit))
  }else{
   fx=clamp(fx,(first.art.kind==='text'?3:1)/first.p.w,extentLimit(first.art)/first.p.w)
   if(first.art.kind==='shape')fy=clamp(fy,.3/first.p.h,extentLimit(first.art)/first.p.h)
  }
  const shift=turnVector(sx*b.w*(fx-1)/2,sy*b.h*(fy-1)/2,b.angle)
  for(const {art,p,box,size} of entries){
   const next=artPose(art)
   const cx=b.cx+shift.x+(box.cx-b.cx)*fx,cy=b.cy+shift.y+(box.cy-b.cy)*fy
   Object.assign(next,rawPosition(cx,cy),{w:p.w*fx})
   if(art.kind==='shape')next.h=p.h*fy
   if(art.kind==='text'&&proportional){
    art.size=clamp(Math.round(size*fx),8,400)
    if(!many)$('freeSize').value=art.size
   }
  }
  arrangeArt()
  const result=many?unionBounds(arts):geometry.get(first.art)
  readout(Math.round(result.w)+' × '+Math.round(result.h)+' px')
 },cancel=>{if(cancel){resetTransforms(entries);assetPanel()}})
}
function rotateObjects(degrees){
 const arts=chosen()
 if(!arts.length||arts.some(x=>x.lock||x.hidden)||showing)return
 remember()
 const center=unionBounds(arts)
 for(const art of arts){
  const p=artPose(art),b=geometry.get(art)
  const v=turnVector(b.cx-center.cx,b.cy-center.cy,degrees)
  Object.assign(p,rawPosition(center.cx+v.x,center.cy+v.y),{angle:normAngle(angleOf(p)+degrees)})
 }
 arrangeArt();scheduleDraft()
}

stage.addEventListener('pointerdown',e=>{
 if(showing||e.button!==0||pointerSession||e.target.closest('.art,[data-layer]'))return
 document.activeElement?.blur()
 const rect=stage.getBoundingClientRect(),from=relativePoint(e,rect)
 const keep=e.shiftKey||e.metaKey||e.ctrlKey,initial=keep?chosen():[]
 let matched=initial
 beginPointer(e,m=>{
  const pt=relativePoint(m,rect)
  const x=clamp(pt.x,0,a.w),y=clamp(pt.y,0,a.h)
  const l=Math.min(from.x,x),t=Math.min(from.y,y),r=Math.max(from.x,x),b=Math.max(from.y,y)
  const marquee=$('marquee');marquee.hidden=false
  Object.assign(marquee.style,{left:pctX(l),top:pctY(t),width:pctX(r-l),height:pctY(b-t)})
  const hits=assetsHere().filter(art=>{
   const box=geometry.get(art)
   return box&&!art.lock&&!art.hidden&&box.l<=r&&box.r>=l&&box.t<=b&&box.b>=t
  })
  matched=[...new Set([...initial,...hits.flatMap(clusterFor)])]
  readout('框选 '+matched.length+' 个对象')
 },cancel=>{
  if(cancel)return
  if(matched.length)chooseAssets(matched,false)
  else deselectCanvas()
 },()=>{if(!keep)deselectCanvas()},false)
})
// Native title slots still honor the safe area for each slide type.
layers.forEach((el,i)=>{
 el.onpointerdown=e=>{
  if(showing||document.fullscreenElement||e.target.isContentEditable||e.button!==0||pointerSession)return
  document.activeElement?.blur();selectText(i,e.target)
  const r=stage.getBoundingClientRect(),origin=pos()[i].slice()
  beginPointer(e,(m,dx,dy)=>{
   const x=origin[0]+100*dx/r.width,y=origin[1]+100*dy/r.height
   const center=snapEnabled&&!m.altKey&&Math.abs(x-50)*r.width/100<4
   pos()[i]=[center?50:x,y];layout()
   $('guideX').hidden=!center||pos()[i][0]!==50;$('guideX').style.left='50%'
  },cancel=>{if(cancel){pos()[i]=origin;layout()}})
 }
})
function editTitleOnStage(key){
 const spec={event:['customTitle','event','name'],main:['theme','title','t'],sub:['prize','sub','u']}[key]
 if(showing||!spec||isRealtime(item()))return
 const [id,field,prop]=spec,el=$(id),input=$(field),data=key==='event'?a:item()
 if(el.hidden||el.isContentEditable||layers[fields[key][1]].hidden)return
 selectText(fields[key][1],el)
 const initial=data[prop]
 remember()
 el.contentEditable='plaintext-only';el.focus({preventScroll:true})
 getSelection().selectAllChildren(el)
 el.onkeydown=e=>{
  e.stopPropagation()
  if(e.isComposing)return
  if(e.key==='Enter'||e.key==='Escape'){
   e.preventDefault()
   if(e.key==='Escape')input.value=data[prop]=initial
   el.blur()
  }
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='b'){e.preventDefault();applyFontPatch({bold:!(styleOf(key).bold??true)})}
 }
 el.oninput=()=>{
  input.value=data[prop]=el.innerText.replace(/[\r\n]+/g,' ').slice(0,input.maxLength)
  layout();renderFlowList()
 }
 el.onblur=()=>{
  el.removeAttribute('contenteditable')
  el.onblur=el.onkeydown=el.oninput=null
  el.textContent=data[prop]
  if(data!==item()&&data!==a)return
  layers[0].hidden=item().heading==='none'||(item().heading==='text'&&!a.name)
  paintPeople(item());paintFonts();layout();renderFlowList();scheduleDraft()
 }
}
for(const [id,key] of [['customTitle','event'],['theme','main'],['prize','sub']])$(id).ondblclick=()=>editTitleOnStage(key)
function editLinkedField(){
 if(['event','main','sub'].includes(target))return editTitleOnStage(target)
 const el=target==='tag'?$('programNo'):$('peopleEditor').querySelector(target==='dept'?'.info label:nth-of-type(2) input':'.info input')
 if(el){openTab(0);el.focus();el.select()}
}
$('badge').ondblclick=()=>{if(!showing)editLinkedField()}
$('credits').ondblclick=e=>{
 if(showing)return
 const card=e.target.closest('.person')
 if(!card)return
 const index=Number(card.dataset.castIndex),row=$('peopleEditor').children[index]
 if(!row)return
 openTab(0)
 if(e.target.tagName==='IMG')row.querySelector('.photoButton').click()
 else{
  const input=row.querySelectorAll('.info input')[e.target.tagName==='SPAN'?1:0]
  input.focus();input.select()
 }
}
function setZoom(value,anchor){
 const z=clamp(Math.round(value*100)/100,.5,3)
 const viewport=canvasWrap.getBoundingClientRect(),before=stage.getBoundingClientRect()
 const x=anchor?anchor.clientX-viewport.left:viewport.width/2,y=anchor?anchor.clientY-viewport.top:viewport.height/2
 const relX=(viewport.left+x-before.left)/before.width,relY=(viewport.top+y-before.top)/before.height
 zoomFactor=z
 canvasWrap.classList.toggle('zoomed',z!==1);canvasWrap.classList.toggle('shrunk',z<1)
 canvasWrap.style.setProperty('--view-width',100*z+'%')
 canvasWrap.style.setProperty('--view-height',canvasWrap.clientWidth*a.h/a.w+'px')
 $('viewScale').textContent=$('zoomValue').textContent=Math.round(z*100)+'%'
 $('zoomMore').disabled=z>=3;$('zoomLess').disabled=z<=.5
 const after=stage.getBoundingClientRect()
 canvasWrap.scrollLeft=z>1?relX*after.width-x:0
 canvasWrap.scrollTop=z>1?relY*after.height-y:0
 if(!showing){drawSelection();syncRibbon()}
}
new ResizeObserver(()=>{
 if(zoomFactor!==1&&!showing)canvasWrap.style.setProperty('--view-height',canvasWrap.clientWidth*a.h/a.w+'px')
}).observe(canvasWrap)
$('zoomMore').onclick=()=>setZoom(zoomFactor+.25)
$('zoomLess').onclick=()=>setZoom(zoomFactor-.25)
$('zoomValue').onclick=$('zoomFit').onclick=()=>setZoom(1)
$('gridTool').onclick=()=>{
 gridEnabled=!gridEnabled;$('canvasGrid').hidden=!gridEnabled
 $('gridTool').setAttribute('aria-pressed',gridEnabled)
}
$('snapTool').onclick=()=>{
 snapEnabled=!snapEnabled;$('snapTool').setAttribute('aria-pressed',snapEnabled)
}
canvasWrap.addEventListener('wheel',e=>{
 if(showing||pointerSession||!(e.metaKey||e.ctrlKey))return
 e.preventDefault();setZoom(zoomFactor+(e.deltaY<0 ? .1 : -.1),e)
},{passive:false})
canvasWrap.addEventListener('pointerdown',e=>{
 if(showing||zoomFactor<=1||(!panKey&&e.button!==1))return
 e.stopPropagation()
 const x=canvasWrap.scrollLeft,y=canvasWrap.scrollTop
 beginPointer(e,(event,dx,dy)=>{
  canvasWrap.classList.add('panning')
  canvasWrap.scrollLeft=x-dx;canvasWrap.scrollTop=y-dy
 },()=>canvasWrap.classList.remove('panning'),()=>{},false)
},true)
function clearPan(){panKey=false;canvasWrap.classList.remove('panReady','panning')}
window.addEventListener('keyup',e=>{if(e.code==='Space')clearPan()})
window.addEventListener('blur',clearPan)


// The ribbon and inspector edit the same activity objects. No second copy of slide data.
$('quickFont').replaceChildren(...Array.from($('family').children,n=>n.cloneNode(true)))
function focusedTitle(){
 if(!titleFocus||activeArt()||isRealtime(item())||layers[layer]?.hidden||layer===0&&item().heading!=='text')return ''
 const valid=activeFields().filter(key=>fields[key][1]===layer)
 return valid.includes(target)?target:valid[0]||''
}
function titleLabel(key){return key==='main'&&item().k===3?'节目名':fields[key]?.[0]||'页面'}
function syncRibbon(){
 if(showing||replaying)return
 const arts=chosen(),art=activeArt(),many=arts.length>1,title=focusedTitle()
 const type=many?'batch':art?art.kind||'image':title&&tab===1?'text':'page'
 const frozen=arts.some(o=>o.lock),invisible=arts.some(o=>o.hidden),groups=splitUnits(arts).length
 const label=many?'已选 '+arts.length+' 项':art?art.kind==='text'?'文本框':art.kind==='shape'?'形状':'图片':title?titleLabel(title):'页面'
 $('formatKind').textContent=label
 $('contextTools').hidden=type==='page'
 $('selectionActions').hidden=!art
 $('quickCopy').disabled=$('arrangeMenu').disabled=!art
 $('quickDelete').disabled=!art||frozen
 $('alignMenu').disabled=!art||frozen||invisible
 $('quickLock').hidden=!art;$('quickLock').setAttribute('aria-pressed',frozen)
 $('quickLock').title=frozen?'解锁位置':'锁定位置'
 $('quickLock').setAttribute('aria-label',$('quickLock').title)
 for(const section of ['text','shape','image','batch'])$(section+'Format').hidden=type!==section
 $('alphaTool').hidden=!['shape','image'].includes(type)
 if(type==='text'){
  const st=title?styleOf(title):art
  const color=title?st.color||fields[title][3]:art.color
  const sz=$('quickSize')
  $('quickFont').value=st.font||''
  sz.min=title?40:8;sz.max=title?150:400
  if(document.activeElement!==sz)sz.value=title?st.scale||100:art.size
  sz.title=title?'相对默认字号，40% 至 150%':'按 1080 高度设置字号，8 至 400 px'
  $('sizeUnit').textContent=title?'%':'px'
  $('quickBold').setAttribute('aria-pressed',st.bold??true)
  if($('quickInk').value!==color)$('quickInk').value=color
  $('quickInk').parentElement.style.setProperty('--ink',color)
  $('titleEdit').hidden=!title;$('quickJustify').hidden=!!title
  if(!title)for(const button of all('[data-justify]'))button.setAttribute('aria-pressed',button.dataset.justify===art.align)
 }
 if(type==='shape'){
  $('quickShape').value=art.shape;$('quickFill').value=art.fill
  $('quickStroke').value=art.stroke||'#123b8c';$('quickWeight').value=String(art.weight||0)
  $('quickStroke').disabled=$('quickWeight').disabled=art.shape==='line'
 }
 if(type==='image'){
  selectCrop('quickCrop',art)
  $('quickFlip').setAttribute('aria-pressed',!!art.flip)
 }
 if(type==='shape'||type==='image'){
  $('quickAlpha').value=art.alpha;$('qAlphaNum').textContent=art.alpha+'%'
 }
 if(many){
  $('joinAssets').disabled=frozen||invisible||groups<2
  $('splitAssets').disabled=frozen||invisible||!arts.some(x=>x.cluster)
  $('evenX').disabled=$('evenY').disabled=frozen||invisible||groups<3
 }
 let info=label
 if(art){
  const b=many?unionBounds(arts):geometry.get(art)
  if(many&&groups===1)info='组合 · '+arts.length+' 个对象'
  if(invisible)info+=' · 已隐藏'
  else if(frozen)info+=' · 已锁定'
  else if(b)info+='　'+Math.round(b.w)+' × '+Math.round(b.h)+' px'+(b.angle?'　'+b.angle+'°':'')
 }else if(title)info+=' · 双击编辑'
 else info=zoomFactor>1?'按住空格拖动画布':isRealtime(item())?'实时画面 · 在「'+names[item().k]+'管理」中更新内容':'单击对象调整样式，双击文字直接编辑'
 $('objectInfo').title=$('objectInfo').textContent=info
}
function applyFontPatch(patch,el=null){
 const art=activeArt(),title=focusedTitle()
 if(showing||!title&&(art?.kind!=='text'||companions.length))return
 remember(el)
 if(title){
  target=title
  const styles=item().styles??={}
  styles[title]={...styles[title],...patch}
  if(tab===1)fontPanel()
  paintFonts();layout()
 }else{
  Object.assign(art,patch)
  assetPanel();arrangeArt()
 }
 scheduleDraft()
}
function applySizeValue(){
 const field=$('quickSize'),v=field.valueAsNumber
 if(!Number.isFinite(v)){field.value=focusedTitle()?styleOf(focusedTitle()).scale||100:activeArt()?.size||64;return}
 const value=clamp(Math.round(v),+field.min,+field.max)
 field.value=value
 applyFontPatch(focusedTitle()?{scale:value}:{size:value},field)
}
function toggleBold(){
 const title=focusedTitle(),art=activeArt()
 if(title)applyFontPatch({bold:!(styleOf(title).bold??true)})
 else if(art?.kind==='text')applyFontPatch({bold:!art.bold})
}
function styleShape(patch,el=null){
 const art=activeArt()
 if(!art||art.kind!=='shape'||showing)return
 remember(el);Object.assign(art,patch)
 assetPanel();arrangeArt();scheduleDraft()
}
function applyCrop(crop){
 const art=activeArt()
 if(!art||art.kind||showing||!(Object.hasOwn(cropTypes,crop)||crop==='frame'&&art.frame))return
 remember()
 art.crop=crop;art.cropX=50;art.cropY=50
 assetPanel();arrangeArt();scheduleDraft()
}
$('quickSize').onchange=applySizeValue
$('quickSize').onkeydown=e=>{
 if(e.key==='Enter'){e.preventDefault();e.currentTarget.blur()}
 if(e.key==='Escape'){e.preventDefault();e.currentTarget.value='';e.currentTarget.blur();syncRibbon()}
}
$('quickSize').onblur=()=>syncRibbon()
$('quickFont').onchange=e=>applyFontPatch({font:e.target.value})
$('quickBold').onclick=toggleBold
$('quickInk').oninput=e=>applyFontPatch({color:e.target.value},e.target)
for(const button of all('[data-justify]'))button.onclick=()=>applyFontPatch({align:button.dataset.justify})
$('titleEdit').onclick=()=>{target=focusedTitle()||target;editLinkedField()}
$('quickShape').onchange=e=>styleShape({shape:e.target.value})
$('quickFill').oninput=e=>styleShape({fill:e.target.value},e.target)
$('quickStroke').oninput=e=>styleShape({stroke:e.target.value,weight:activeArt().weight||3},e.target)
$('quickWeight').onchange=e=>styleShape({weight:+e.target.value})
$('quickReplace').onclick=()=>$('replacement').click()
$('quickCrop').onchange=e=>applyCrop(e.target.value)
$('quickFlip').onclick=()=>{
 const art=activeArt()
 if(!art||art.kind||showing)return
 remember();art.flip=!art.flip;arrangeArt();scheduleDraft()
}
$('quickAlpha').oninput=e=>{
 const art=activeArt()
 if(!art||showing)return
 remember(e.target);art.alpha=+e.target.value;arrangeArt()
}
$('quickLock').onclick=()=>selectionFlag('lock',!chosen().some(x=>x.lock))
// Static command groups and generated canvas menus share dismissal, focus and positioning.
let menu=$('canvasMenu'),menuOwner=null
function closeCanvasMenu(restore=false){
 const previous=menuOwner
 menuOwner=null;menu.hidden=true
 if(previous){
  previous.setAttribute('aria-expanded','false')
  if(restore)previous.focus({preventScroll:true})
 }
}
function menuSection(name){
 if(menu.childElementCount)menu.append(document.createElement('hr'))
 if(!name)return
 const label=document.createElement('h3')
 label.textContent=name;menu.append(label)
}
function menuItem(label,fn,options={}){
 const btn=document.createElement('button')
 btn.type='button';btn.disabled=!!options.disabled
 if(options.danger)btn.className='menuDanger'
 const mark=document.createElement('span')
 mark.className='menuMark'
 if(options.checked!==undefined){
  btn.setAttribute('aria-pressed',options.checked)
  if(options.checked)mark.textContent='✓'
 }else if(options.path)mark.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+options.path+'"/></svg>'
 btn.append(mark,document.createTextNode(label))
 if(options.shortcut){const key=document.createElement('kbd');key.textContent=options.shortcut;btn.append(key)}
 btn.onclick=()=>{closeCanvasMenu();fn()}
 menu.append(btn)
}
function showCanvasMenu(owner,label,build,event){
 if(showing)return
 if(menuOwner===owner&&!event?.point){closeCanvasMenu();return}
 closeCanvasMenu()
 menu=build?$('canvasMenu'):$(owner.getAttribute('aria-controls'))
 menuOwner=owner
 if(owner)owner.setAttribute('aria-expanded','true')
 if(build){
  menu.replaceChildren();menu.setAttribute('aria-label',label)
  build()
 }
 menu.hidden=false
 const r=owner?.getBoundingClientRect(),w=menu.offsetWidth,h=menu.offsetHeight
 const x=event?.point?.x??(r.left>innerWidth/2?r.right-w:r.left),y=event?.point?.y??r.bottom+6
 menu.style.left=clamp(x,9,window.innerWidth-w-9)+'px'
 const above=(event?.point?.y??r.top)-h-6
 menu.style.top=clamp(y+h>window.innerHeight-9&&above>=9?above:y,9,window.innerHeight-h-9)+'px'
 menu.scrollTop=0
 if(event?.detail===0)menu.querySelector('button:enabled')?.focus({preventScroll:true})
}
for(const panel of all('.controlMenu')){
 const trigger=document.querySelector('[aria-controls="'+panel.id+'"]')
 trigger.onclick=e=>showCanvasMenu(trigger,null,null,e)
 // Keep the same controls mounted so file choosers, history and desktop IPC still work.
 if(panel.id!=='viewOptions')panel.addEventListener('click',e=>{
  if(e.target.closest('button:enabled'))closeCanvasMenu(true)
 },true)
}
function shapeGallery(){
 menuSection('基本形状')
 const tiles=document.createElement('div');tiles.className='shapeTiles'
 for(const [key,[name]] of Object.entries(shapeTypes)){
  const button=document.createElement('button')
  button.type='button';button.title='插入'+name
  button.append(miniShape(key),document.createTextNode(name))
  button.onclick=()=>{closeCanvasMenu();insertShape(key)}
  tiles.append(button)
 }
 menu.append(tiles)
}
const alignActions=[
 ['left','左对齐','M3 3v18M7 7h13v3H7zm0 7h8v3H7z'],
 ['center','水平居中','M12 2v20M3 6h18v4H3zm3 8h12v4H6z'],
 ['right','右对齐','M21 3v18M4 7h13v3H4zm5 7h8v3H9z'],
 ['top','顶端对齐','M3 3h18M7 7v13h3V7zm7 0v8h3V7z'],
 ['middle','垂直居中','M2 12h20M6 3v18h4V3zm8 3v12h4V6z'],
 ['bottom','底端对齐','M3 21h18M7 4v13h3V4zm7 5v8h3V9z']
]
function buildAlignMenu(){
 const n=splitUnits(chosen()).length
 if(n>1){
  for(const [key,label] of [['objects','相对于所选对象'],['slide','相对于画布']]){
   menuItem(label,()=>{alignScope=key;$('alignMenu').click()},{checked:alignScope===key})
  }
  menuSection()
 }else menuSection('对齐到画布')
 for(const [action,label,path] of alignActions)menuItem(label,()=>alignObjects(action),{path})
 if(n>1){
  menuSection()
  menuItem('横向平均分布',()=>alignObjects('evenX'),{disabled:n<3,path:'M3 4v16m18-16v16M6 7h4v10H6zm8 0h4v10h-4z'})
  menuItem('纵向平均分布',()=>alignObjects('evenY'),{disabled:n<3,path:'M4 3h16M4 21h16M7 6v4h10V6zm0 8v4h10v-4z'})
 }
}

function buildArrangeMenu(context=false){
 const objects=chosen(),locked=objects.some(x=>x.lock),hidden=objects.some(x=>x.hidden),back=objects.every(x=>x.back)
 if(context){
  const art=activeArt()
  if(art?.kind==='text'&&!locked&&!hidden&&objects.length===1)menuItem('编辑文字',()=>editOnStage(art,stage.querySelectorAll('.art')[selected]))
  if(art&&!art.kind&&objects.length===1)menuItem('更换图片',()=>$('replacement').click())
  menuItem('复制一份',()=>duplicateObjects(objects),{shortcut:modifier+' D',path:'M9 9h12v12H9zM15 6V3H3v12h3'})
  menuItem('删除所选',removeObjects,{danger:true,disabled:locked,shortcut:'Delete',path:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15'})
 }
 menuSection('图层顺序')
 for(const [key,text,path] of [
  ['front','置于顶层','M5 3h14M12 7v14M6 13l6-6 6 6'],
  ['raise','上移一层','M12 4v16M5 11l7-7 7 7'],
  ['lower','下移一层','M12 4v16M5 13l7 7 7-7'],
  ['back','置于底层','M5 21h14M12 3v14m-6-6 6 6 6-6']
 ])menuItem(text,()=>sortAssets(key),{disabled:!sortAssets(key,false),path})
 if(!isRealtime(item()))menuItem(back?'移到标题上方':'移到标题下方',()=>selectionFlag('back',!back),{disabled:locked})
 menuSection()
 if(objects.length>1||objects.some(x=>x.cluster)){
  menuItem('组合',()=>setGrouping(true),{disabled:locked||hidden||splitUnits(objects).length<2,shortcut:modifier+' G'})
  menuItem('取消组合',()=>setGrouping(false),{disabled:locked||hidden||!objects.some(x=>x.cluster),shortcut:modifier+' ⇧ G'})
 }
 if(objects.length===1)menuItem('向右旋转 90°',()=>rotateObjects(90),{disabled:locked||hidden,path:'M21 4v6h-6M20 10a8 8 0 1 0-1 7'})
 menuItem(locked?'解锁位置':'锁定位置',()=>selectionFlag('lock',!locked),{path:'M4 10h16v11H4zM7 10V7a5 5 0 0 1 10 0v3'})
 menuItem(hidden?'显示对象':'隐藏对象',()=>selectionFlag('hidden',!hidden),{path:'M2 12Q12-3 22 12 12 27 2 12ZM9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0'})
}
$('insertShape').onclick=e=>showCanvasMenu(e.currentTarget,'插入形状',shapeGallery,e)
$('alignMenu').onclick=e=>showCanvasMenu(e.currentTarget,'对齐与分布',buildAlignMenu,e)
$('arrangeMenu').onclick=e=>showCanvasMenu(e.currentTarget,'排列',()=>buildArrangeMenu(),e)
canvasFrame.addEventListener('contextmenu',e=>{
 if(showing||e.target.isContentEditable||pointerSession)return
 e.preventDefault();document.activeElement?.blur()
 const node=e.target.closest('.art')
 const obj=node?assetsHere()[Array.from(stage.querySelectorAll('.art')).indexOf(node)]:null
 if(obj&&!chosen().includes(obj))chooseAssets([obj])
 const point={x:e.clientX,y:e.clientY}
 showCanvasMenu(null,'画布操作',()=>{
  if(obj)buildArrangeMenu(true)
  else{
   menuItem('插入图片',()=>$('artFiles').click())
   menuItem('插入文本框',()=>insertText())
   menuItem('插入形状',()=>showCanvasMenu(null,'插入形状',shapeGallery,{point}))
   menuSection()
   menuItem('全选本页对象',selectPageObjects,{disabled:!assetsHere().some(x=>!x.hidden&&!x.lock),shortcut:modifier+' A'})
   menuItem('设置本页背景',()=>{openTab(3);local=true;background()})
  }
 },{point})
})
document.addEventListener('pointerdown',e=>{
 if(!menu.hidden&&!menu.contains(e.target)&&!menuOwner?.contains(e.target))closeCanvasMenu()
},true)
document.addEventListener('focusin',e=>{
 if(!menu.hidden&&!menu.contains(e.target)&&!menuOwner?.contains(e.target))closeCanvasMenu()
})
document.addEventListener('keydown',e=>{
 if(menu.hidden)return
 if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();closeCanvasMenu(true);return}
 if(e.key==='Tab'){
  if(menu.id==='canvasMenu')closeCanvasMenu(true)
  return
 }
 const tiles=!!menu.querySelector('.shapeTiles'),buttons=Array.from(menu.querySelectorAll('button:enabled')).filter(b=>b.offsetWidth)
 if(!buttons.length)return
 const index=buttons.indexOf(document.activeElement)
 const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:tiles?-4:-1,ArrowDown:tiles?4:1}[e.key]
 if(!step)return
 e.stopImmediatePropagation();e.preventDefault()
 buttons[index<0?0:(index+step+buttons.length)%buttons.length].focus()
},true)
window.addEventListener('resize',()=>closeCanvasMenu())
window.addEventListener('scroll',e=>{
 if(menu.hidden||menu.contains(e.target))return
 if(!menuOwner||e.target.contains(menuOwner))closeCanvasMenu()
},true)


const modifier=/Mac|iPhone|iPad/.test(navigator.platform)?'⌘':'Ctrl'
function shortcutBlocked(e){
 return showing||binding||e.isComposing||e.defaultPrevented||!menu.hidden||document.querySelector('dialog[open]')||
  e.target?.closest?.('input,textarea,select,[contenteditable],dialog')||document.activeElement?.isContentEditable
}
function selectPageObjects(){
 if(showing)return
 const arts=assetsHere().filter(art=>!art.lock&&!art.hidden)
 if(arts.length)chooseAssets(arts,false)
}
function clipObjects(e,cut){
 const arts=chosen()
 if(shortcutBlocked(e)||!arts.length||!e.clipboardData||cut&&arts.some(x=>x.lock))return
 e.preventDefault()
 copiedLayer=arts.map(duplicate)
 e.clipboardData.setData('application/x-activity-layer','yes')
 e.clipboardData.setData('text/plain',arts.map(labelFor).join('\n'))
 if(cut)removeObjects()
 notify((cut?'已剪切 ':'已复制 ')+arts.length+' 个对象，可跨页粘贴')
}
document.addEventListener('copy',e=>clipObjects(e,false))
document.addEventListener('cut',e=>clipObjects(e,true))
document.addEventListener('paste',e=>{
 if(shortcutBlocked(e))return
 if(copiedLayer&&e.clipboardData?.getData('application/x-activity-layer')==='yes'){
  e.preventDefault();duplicateObjects(copiedLayer);return
 }
 const pictures=Array.from(e.clipboardData?.files||[]).filter(f=>f.type.startsWith('image/'))
 if(pictures.length){e.preventDefault();addArt(pictures);return}
 const text=e.clipboardData?.getData('text/plain')
 if(text){e.preventDefault();insertText(text,false)}
})
document.addEventListener('keydown',e=>{
 if(pointerSession){
  if(e.key==='Escape'){e.preventDefault();pointerSession.abort()}
  else if(!showing)e.preventDefault()
  return
 }
 if(shortcutBlocked(e))return
 const key=e.key.toLowerCase(),mod=e.metaKey||e.ctrlKey,art=activeArt()
 const run=fn=>{e.preventDefault();if(!e.repeat)fn()}
 if(e.code==='Space'&&zoomFactor>1&&!mod&&!e.altKey&&(e.target.tagName!=='BUTTON'||e.target.closest('#viewBar'))){
  e.preventDefault();panKey=true;canvasWrap.classList.add('panReady');return
 }
 if(mod){
  if(key==='z')return run(()=>$(e.shiftKey?'redo':'undo').click())
  if(key==='y')return run(()=>$('redo').click())
  if(key==='a'&&assetsHere().length)return run(selectPageObjects)
  if(key==='d'&&art)return run(()=>duplicateObjects(chosen()))
  if(key==='g'&&art)return run(()=>setGrouping(!e.shiftKey))
  if(key==='b'&&(focusedTitle()||art?.kind==='text'))return run(toggleBold)
  if(key==='['&&art)return run(()=>sortAssets(e.shiftKey?'back':'lower'))
  if(key===']'&&art)return run(()=>sortAssets(e.shiftKey?'front':'raise'))
  if(key==='0')return run(()=>setZoom(1))
  if(key==='='||key==='+')return run(()=>setZoom(zoomFactor+.25))
  if(key==='-')return run(()=>setZoom(zoomFactor-.25))
  return
 }
 if(key==='escape')return run(deselectCanvas)
 if(e.altKey||!art)return
 if(key==='delete'||key==='backspace')return run(removeObjects)
 if((key==='f2'||key==='enter'&&!e.target.closest?.('button'))&&art.kind==='text'&&!art.lock&&!art.hidden&&chosen().length===1){
  return run(()=>editOnStage(art,stage.querySelectorAll('.art')[selected]))
 }
})


// Only this function and the pinned, local parser factory run in a dedicated Worker.
// The document is sent as a File, never concatenated into code or injected into the DOM.
function pptWorker(engine){
 const {parse,layoutText,placeGroupChild,renderSlideToSvg,renderElementToSvg,readImageMetadata}=engine()
 const mb=1024*1024,limit=message=>{throw Object.assign(Error(message),{user:true})}
 const measure=typeof OffscreenCanvas==='function'?new OffscreenCanvas(1,1).getContext('2d'):null
 const measureText=measure?(s,run,scale)=>{
  const fonts=run.fonts.map(f=>JSON.stringify(f)).join(',')
  measure.font=(run.i?'italic ':'')+(run.b?'bold ':'')+run.size*scale+'px '+(fonts?fonts+',':'')+'Arial, "Microsoft YaHei", sans-serif'
  return measure.measureText(s).width
 }:undefined

 // Only the blobs produced while parsing this file can be used as image sources.
 // Keep the registry scoped to the worker. No fetch, external links or embedded fonts.
 const assets=new Map(),createURL=URL.createObjectURL.bind(URL)
 URL.createObjectURL=blob=>{
  const url=createURL(blob)
  assets.set(url,blob)
  return url
 }
 function inline(url){
  const blob=assets.get(url)
  if(!blob||!/^image\/(png|jpe?g|gif|bmp|webp|svg\+xml|tiff?)$/i.test(blob.type))return ''
  if(blob.size>48*mb)limit('单张图片超过 48 MB，请压缩图片后再导入。')
  const reader=new FileReaderSync()
  const meta=readImageMetadata(new Uint8Array(reader.readAsArrayBuffer(blob)))
  if(meta&&meta.width*meta.height>64000000)limit('单张图片像素过高，请缩小原图后再导入。')
  return reader.readAsDataURL(blob)
 }
 function svgImages(svg){
  return svg.replace(/blob:[^"'<>\s)]+/g,inline)
 }
 function color(value,fallback='#000000'){
  if(/^#[a-f0-9]{6}$/i.test(value))return {hex:value,alpha:100}
  const match=/^rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)$/.exec(value)
  if(!match)return {hex:fallback,alpha:100}
  return {
   hex:'#'+match.slice(1,4).map(n=>Math.round(Math.min(255,+n)).toString(16).padStart(2,'0')).join(''),
   alpha:Math.round(Math.min(1,Number(match[4]??1))*100)
  }
 }
 const visible=paint=>paint&&paint.type!=='none'&&color(paint.color).alpha>0
 const stroked=el=>el.stroke?.width>0&&color(el.stroke.color).alpha>0
 function rotate(el,x,y){
  const rad=el.rot*Math.PI/180,cos=Math.cos(rad),sin=Math.sin(rad)
  return {x:el.x+el.w/2+x*cos-y*sin,y:el.y+el.h/2+x*sin+y*cos}
 }
 // Group transforms include scaling in child coordinates and rotation about the group centre.
 function childFrame(group,child){
  const box=placeGroupChild(group,child),sx=group.flipH?-1:1,sy=group.flipV?-1:1
  const c=rotate(group,(box.x+box.w/2-group.w/2)*sx,(box.y+box.h/2-group.h/2)*sy)
  return {...box,x:c.x-box.w/2,y:c.y-box.h/2,rot:group.rot+sx*sy*box.rot,
   flipH:!!group.flipH!==!!box.flipH,flipV:!!group.flipV!==!!box.flipV}
 }
 function textStyle(run,scale){
  const paint=color(run.color)
  return {bold:!!run.b,italic:!!run.i,underline:!!run.u,strike:!!run.strike,
   fonts:run.fonts,size:run.size*scale,color:paint.hex,alpha:paint.alpha}
 }
 // Keep ordinary text boxes editable. Separate genuinely different colours/sizes so that
 // editing one run doesn't erase the typography of neighbouring runs.
 function textLayers(el,body,add){
  if(!body?.paragraphs?.length)return
  const layout=layoutText(body,el.w,el.h,{measureText,includeCarets:false})
  const [a,b,c,d,e,f]=layout.transform,angle=el.rot+Math.atan2(b,a)*180/Math.PI
  const blocks=[]
  for(const line of layout.lines){
   const paragraph=body.paragraphs[line.paragraphIndex],parts=[]
   for(const segment of line.segments){
    const run=paragraph.runs[segment.runIndex]||paragraph.runs[0]
    if(!run||!segment.text)continue
    const style=textStyle(run,layout.scale),key=JSON.stringify(style)
    const prev=parts.at(-1)
    if(prev?.key===key){prev.text+=segment.text;prev.w=segment.x+segment.width-prev.x}
    else parts.push({key,style,text:segment.text,x:segment.x,w:segment.width})
   }
   for(const part of parts){
    if(!part.text.trim()||!part.style.alpha)continue
    if(part.text.length>1500)limit('有一行文字超过 1500 个字符，请拆分该文本框后再导入。')
    const single=parts.length===1&&layout.columns===1
    const align=single&&['center','right'].includes(line.align)?line.align:'left'
    const left=body.insets[3],right=layout.layoutWidth-body.insets[1]
    const anchor=single?line.anchorX:part.x
    const space=align==='center'?2*Math.min(anchor-left,right-anchor):align==='right'?anchor-left:right-anchor
    const w=Math.max(part.w+1,Math.min(single?space:part.w+2,layout.layoutWidth))
    const x=anchor+(align==='center'?0:align==='right'?-w/2:w/2)
    const y=single?line.y+line.height/2:line.baseline-.28*part.style.size
    const prev=blocks.at(-1)
    // Keep automatic line breaks out of the editable text. Otherwise a different
    // fallback font can wrap the line again, leaving one character on its own.
    const start=line.segments[0],end=line.segments.at(-1)
    const gap=prev?.paragraph===paragraph&&start.runIndex>=0&&prev.end.runIndex===start.runIndex
     ?paragraph.runs[start.runIndex].text.slice(prev.end.to,start.from):'\n'
    const join=/^\s*$/.test(gap)?gap:'\n'
    if(single&&prev?.single&&prev.key===part.key&&align===prev.align&&
      Math.abs(prev.x-x)<.1&&Math.abs(prev.w-w)<.1&&Math.abs(prev.line-line.height)<.1&&
      Math.abs(prev.y+prev.h/2+line.height/2-y)<.2&&prev.text.length+join.length+part.text.length<=1500){
     prev.text+=join+part.text;prev.h+=line.height;prev.y+=line.height/2;prev.end=end;prev.paragraph=paragraph
    }else blocks.push({...part,x,y,w,h:line.height,line:line.height,single,align,paragraph,end})
   }
  }
  for(const part of blocks){
   const {x,y,w,h,text,style,align}=part
   const pos=rotate(el,a*x+c*y+e-el.w/2,b*x+d*y+f-el.h/2)
   add({kind:'text',...pos,w,h,text,angle,align,...style,line:part.line/style.size})
  }
 }
 function tableLayers(table,add){
  let y=0
  table.rows.forEach((row,i)=>{
   let x=0
   row.cells.forEach((cell,j)=>{
    const w=table.colWidths.slice(j,j+cell.colSpan).reduce((s,v)=>s+v,0)||table.colWidths[j]
    const h=table.rows.slice(i,i+cell.rowSpan).reduce((s,v)=>s+v.height,0)||row.height
    if(cell.text&&!cell.merged){
     const pos=rotate(table,x+(w-table.w)/2,y+(h-table.h)/2)
     textLayers({x:pos.x-w/2,y:pos.y-h/2,w,h,rot:table.rot},
      {...cell.text,insets:cell.margins||cell.text.insets,anchor:cell.vAlign||cell.text.anchor},add)
    }
    x+=table.colWidths[j]||0
   })
   y+=row.height
  })
 }
 function illustration(el,base,add){
  // Render just this object's appearance. Text is removed before making the picture.
  const pad=stroked(el)?el.stroke.width/2:0
  const w=el.w+pad*2,h=el.h+pad*2
  if(w<=0||h<=0)return
  const {defs,markup}=renderElementToSvg({...el,x:pad,y:pad,rot:0,link:undefined},
   {textMode:'svg',measureText,includeEditMarkers:false})
  const svg='<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 '+w+' '+h+'"><defs>'+defs+'</defs>'+markup+'</svg>'
  add({...base,w,h,svg:svgImages(svg)})
 }
 function page(pres,slide){
  const layers=[],warnings=new Set()
  const {width,height}=pres
  let weight=0,visited=0
  // Test the slide axes and the object's own axes. Never pull a presenter's
  // spare captions or rehearsal instructions from the pasteboard onto the screen.
  function position({x,y,w,h,angle}){
   const r=angle*Math.PI/180,c=Math.cos(r),s=Math.sin(r)
   const dx=x-width/2,dy=y-height/2,cos=Math.abs(c),sin=Math.abs(s)
   const W=cos*w+sin*h,H=sin*w+cos*h
   if(2*Math.abs(dx)>=width+W||2*Math.abs(dy)>=height+H||
      2*Math.abs(dx*c+dy*s)>=w+width*cos+height*sin||
      2*Math.abs(dy*c-dx*s)>=h+height*cos+width*sin)return 'outside'
   return 2*Math.abs(dx)+W>width+.01||2*Math.abs(dy)+H>height+.01?'edge':'inside'
  }
  function add(layer){
   if(![layer.x,layer.y,layer.w,layer.h,layer.angle].every(Number.isFinite))limit('存在无法识别的对象坐标，请另存为 PPTX 后重试。')
   if(layer.w<=0||layer.h<=0)return
   const placement=position(layer)
   if(placement==='outside'){warnings.add('已跳过完全在页面外的对象');return}
   if(placement==='edge')layer.bleed=true
   if(layers.length>=800)limit('单页图层过多，请拆分该页后再导入。')
   weight+=layer.src?.length||layer.svg?.length||layer.text?.length||0
   if(weight>100*mb)limit('单页图片数据过大，请压缩该页图片后重试。')
   layers.push(layer)
  }
  function visit(el,depth=0){
   if(++visited>4000||depth>40)limit('单页组合或对象过多，请简化页面后再导入。')
   const base={x:el.x+el.w/2,y:el.y+el.h/2,w:el.w,h:el.h,angle:el.rot,name:el.name||''}
   if(el.kind==='group'){
    for(const child of el.children)visit(childFrame(el,child),depth+1)
   }else if(base.w>0&&base.h>0&&position(base)==='outside'){
    warnings.add('已跳过完全在页面外的对象')
   }else if(el.kind==='table'){
    const rows=el.rows.map(row=>({...row,cells:row.cells.map(cell=>({...cell,text:null}))}))
    illustration({...el,rows},{...base,name:'表格底图'},add)
    tableLayers(el,add)
   }else if(el.kind==='shape'){
    if(visible(el.fill)||stroked(el)){
     const rect=/^M 0 0 L [\d.]+ 0 L [\d.]+ [\d.]+ L 0 [\d.]+ Z$/.test(el.path)
     if(rect&&el.fill?.type==='solid'&&!stroked(el)&&!el.effects){
      const paint=color(el.fill.color)
      add({...base,kind:'shape',shape:'rect',fill:paint.hex,alpha:paint.alpha})
     }else illustration({...el,text:null},{...base,name:base.name||'图形'},add)
    }
    if(el.text)textLayers(el,el.text,add)
   }else if(el.kind==='image'){
    if(el.media)warnings.add('音视频仅保留封面')
    if(!el.src||!assets.has(el.src)&&!el.src.startsWith('data:image/')){
     warnings.add('外链或缺失图片未导入');return
    }
    const crop=el.crop
    const simpleCrop=!crop||[crop.l,crop.r,crop.t,crop.b].every(n=>Number.isFinite(n)&&n>=0)&&
     crop.l+crop.r<.9999&&crop.t+crop.b<.9999
    if(simpleCrop&&!el.clipPath&&!el.flipV&&!el.filter&&!el.duotone&&!el.effects&&!stroked(el)){
     const src=inline(el.src)||(/^data:image\/(png|jpeg|webp);base64,/i.test(el.src)?el.src:'')
     if(src)return add({...base,src,crop,flip:!!el.flipH,alpha:Math.round(100*(el.alpha??1))})
    }
    illustration({...el,media:undefined},base,add)
   }else if(el.preview){
    illustration(el,base,add);warnings.add('特殊对象转为图片')
   }else warnings.add('部分特殊对象未导入')
  }
  const fill=slide.background
  const plain=!visible(fill)||fill.type==='solid'&&color(fill.color).alpha===100
  const solid=plain?color(fill?.color,'#ffffff').hex:''
  const svg=plain?'':svgImages(renderSlideToSvg({width,height,slides:[]},{background:fill,elements:[]},{textMode:'svg'}))
  for(const element of slide.elements)visit(element)
  if(slide.animations?.length||slide.transition)warnings.add('动画和切换按静态画面导入')
  return {layers,solid,svg,skip:!!slide.hidden,notes:slide.notes||'',warnings:Array.from(warnings)}
 }
 let deck,index=0,count=0
 self.onmessage=async({data})=>{
  try{
   if(data.file){
    deck=await parse(await data.file.arrayBuffer(),{embeddedFonts:'source',zip:{
     maxEntries:12000,maxEntryBytes:100*mb,maxTotalBytes:320*mb,maxCompressionRatio:1000
    }})
    if(!deck.slides.length||![deck.width,deck.height].every(n=>Number.isFinite(n)&&n>0))limit('没有找到可导入的幻灯片。')
    if(deck.slides.length>300)limit('每次可导入 300 页，请拆分演示文稿后重试。')
    postMessage({total:deck.slides.length,width:deck.width,height:deck.height})
   }else if(data.next&&deck){
    const result=page(deck,deck.slides[index++])
    count+=result.layers.length
    if(count>12000)limit('图层过多，请分批导入。')
    postMessage({index,result})
    if(index===deck.slides.length)deck.dispose?.()
   }
  }catch(error){
   const message=String(error?.message||'')
   const reason=error?.user?message:
    /password|encrypt|加密|密码/i.test(message)?'文件已加密，请用 PowerPoint 或 WPS 另存为无密码的副本。':
    error?.name==='ZipSafetyError'?'文件压缩结构异常或解压后过大，请检查源文件。':
    '无法读取这份 PPT，请确认文件完整，或另存为 PPTX 后重试。'
   postMessage({error:reason})
  }
 }
}

// PPT pages use ordinary activity items and layers. The parser is needed only at import.
const pptDialog=$('pptDialog'),pptInput=$('pptFile')
let pptEngineLoading
async function loadPptEngine(){
 if(typeof eventStagePptEngine!=='function'){
  pptEngineLoading??=new Promise((resolve,reject)=>{
   const script=document.createElement('script')
   script.src='./ppt/engine-0.8.0.js'
   script.onload=resolve
   script.onerror=()=>{pptEngineLoading=null;script.remove();reject(Error('导入组件未加载，请检查页面文件或网络后重试。'))}
   document.head.append(script)
  })
  await pptEngineLoading
 }
 // Both functions are application code, independent of the selected file.
 const code='('+pptWorker.toString()+')('+eventStagePptEngine.toString()+')'
 const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
 try{return new Worker(url)}finally{URL.revokeObjectURL(url)}
}
function pptFont(families){
 const aliases={'等线':'ya',dengxian:'ya','微软雅黑':'ya','微软雅黑 light':'ya','microsoft yahei ui':'ya',
  '黑体':'wh','宋体':'ws','新宋体':'ws','楷体':'wk','仿宋':'fang','苹方-简':'ping','思源黑体':'sans','思源宋体':'serifSC',
  calibri:'arial',aptos:'arial','aptos display':'arial','helvetica neue':'arial',helvetica:'arial'}
 for(const face of families||[]){
  const name=face.trim().toLowerCase()
  const key=Object.keys(fonts).find(id=>fonts[id][1].toLowerCase()===name||fonts[id][0].toLowerCase()===name)
  if(key)return key
  if(Object.hasOwn(aliases,name))return aliases[name]
 }
 return 'sans'
}
function pptFit(paper,plan){
 const scale=Math.min(plan.w/paper.width,plan.h/paper.height)
 return {x:(1-paper.width*scale/plan.w)/2,y:(1-paper.height*scale/plan.h)/2,
  sx:scale/plan.w,sy:scale/plan.h,ratio:plan.w/plan.h,key:plan.w+'/'+plan.h}
}
async function pptPicture(layer,fit,isBackground=false){
 // SVG is an intermediate image only. Never insert its XML in a document or a saved plan.
 const image=new Image()
 const w=layer.w*fit.sy*1620,h=layer.h*fit.sy*1620
 if(layer.svg){
  const size=' width="'+Math.max(1,Math.round(Math.min(4096,w)))+'" height="'+Math.max(1,Math.round(Math.min(4096,h)))+'"'
  image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(layer.svg.replace('<svg ','<svg'+size+' '))
 }else{
  if(!/^data:image\/(?:png|jpe?g|webp|gif|bmp|svg\+xml|tiff?);base64,/i.test(layer.src||''))throw Error('图片类型无法识别。')
  image.src=layer.src
 }
 await image.decode()
 const aspect=image.naturalWidth/image.naturalHeight
 if(!isBackground&&/^data:image\/(?:png|jpeg|webp);base64,/i.test(layer.src)&&
    layer.src.length<1400000&&image.naturalWidth*image.naturalHeight<=6000000)return {src:layer.src,aspect}
 const canvas=document.createElement('canvas')
 const W=isBackground?fit.ratio*1620:layer.svg?w:image.naturalWidth
 const H=isBackground?1620:layer.svg?h:image.naturalHeight
 const shrink=Math.min(1,3840/Math.max(W,H),Math.sqrt(5500000/(W*H)))
 canvas.width=Math.max(1,Math.round(W*shrink));canvas.height=Math.max(1,Math.round(H*shrink))
 const ctx=canvas.getContext('2d')
 if(!ctx)throw Error('没有足够的内存处理图片。')
 if(isBackground){
  ctx.fillStyle='#111827';ctx.fillRect(0,0,canvas.width,canvas.height)
  const x=fit.x*canvas.width,y=fit.y*canvas.height
  ctx.drawImage(image,x,y,canvas.width-x*2,canvas.height-y*2)
 }else ctx.drawImage(image,0,0,canvas.width,canvas.height)
 const src=canvas.width*canvas.height<120000?canvas.toDataURL():canvas.toDataURL('image/webp',.94)
 canvas.width=canvas.height=0
 if(!/^data:image\/(png|jpeg|webp);base64,/.test(src))throw Error('图片生成失败。')
 return {src,aspect:W/H}
}
async function pptPage(raw,index,paper,fit,signal){
 const q={...make(0,'',''),heading:'none',logo:false,label:'PPT 第 '+index+' 页',pptPage:index,
  notes:raw.notes,skip:raw.skip,assets:[],fit:'contain'}
 const warnings=new Set(raw.warnings)
 if(!raw.svg&&Math.max(fit.x,fit.y)<.0001)q.solid=raw.solid
 else{
  const svg=raw.svg||'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none"><rect width="100" height="100" fill="'+raw.solid+'"/></svg>'
  q.bg=(await pptPicture({svg,w:paper.width,h:paper.height},fit,true)).src
 }
 for(const [i,layer] of raw.layers.entries()){
  signal.throwIfAborted()
  const pose={x:100*(fit.x+layer.x*fit.sx),y:100*(fit.y+layer.y*fit.sy),
   w:100*layer.w*fit.sx,h:100*layer.h*fit.sy,angle:normAngle(layer.angle)}
  const item={alpha:clamp(layer.alpha??100,0,100),poses:{[fit.key]:pose},lock:false,back:false}
  if(layer.bleed)item.pptBleed={x:Math.max(0,100*fit.x),y:Math.max(0,100*fit.y)}
  if(layer.kind==='text'){
   const size=clamp(layer.size*fit.sy*1080,8,400)
   q.assets.push({...item,kind:'text',text:layer.text,font:pptFont(layer.fonts),size:+size.toFixed(2),
    bold:layer.bold,align:layer.align,color:layer.color,bg:false,shadow:false,fill:'#132860',
    pptText:{line:clamp(layer.line,.8,3),italic:layer.italic,underline:layer.underline,strike:layer.strike}})
  }else if(layer.kind==='shape'){
   q.assets.push({...item,kind:'shape',shape:layer.shape,fill:layer.fill,stroke:'#123b8c',weight:0})
  }else{
   try{
    const data=await pptPicture(layer,fit)
    const frame=layer.w/layer.h
    if(layer.crop)item.pptCrop=layer.crop
    q.assets.push({...item,...data,name:layer.name||'PPT 图片 '+(i+1),flip:!!layer.flip,
     frame,crop:'frame',stretch:Math.abs(data.aspect-frame)>.001,cropX:50,cropY:50})
   }catch{warnings.add('有图片无法读取')}
  }
 }
 if(warnings.size)q.pptWarning=Array.from(warnings).join('。')+'。'
 return q
}
async function importPpt(file){
 if(!file||showing||binding||document.querySelector('dialog[open]')||document.fullscreenElement)return
 closeCanvasMenu();pointerSession?.abort()
 const plan=a,anchor=item(),pages=[],controller=new AbortController(),{signal}=controller
 const status=$('pptStatus'),progress=$('pptProgress'),hint=$('pptHint'),stop=$('pptStop')
 let worker,watch,bytes=0
 const fail=reason=>{
  if(signal.aborted)return
  controller.abort();worker?.terminate();clearTimeout(watch)
  status.textContent='未导入 PPT';hint.textContent=reason+' 原活动未更改。'
  progress.hidden=true;stop.textContent='知道了'
 }
 const cancel=()=>{
  controller.abort();worker?.terminate();clearTimeout(watch)
  pptDialog.close()
 }
 const guard=()=>{clearTimeout(watch);watch=setTimeout(()=>fail('处理超时，请压缩图片或拆分文稿后重试。'),90000)}
 status.textContent='正在读取 PPT';$('pptName').textContent=file.name
 progress.hidden=false;progress.removeAttribute('value')
 hint.textContent='仅在本机处理。各页将插入第 '+(plan.index+1)+' 个环节后。'
 stop.textContent='取消导入';stop.onclick=cancel
 pptDialog.oncancel=e=>{e.preventDefault();cancel()}
 pptDialog.showModal()
 if(!/\.pptx?$/i.test(file.name)||!file.size)return fail('请选择非空的 .ppt 或 .pptx 文件。')
 if(file.size>100*1024*1024)return fail('文件超过 100 MB，请压缩图片或分批导入。')
 try{
  guard()
  worker=await loadPptEngine()
  if(signal.aborted){worker.terminate();return}
  let paper,fit
  worker.onerror=e=>{e.preventDefault();fail('导入组件运行失败，请重新打开控台后再试。')}
  worker.onmessageerror=()=>fail('无法读取页面数据。')
  worker.onmessage=async({data})=>{
   if(signal.aborted)return
   guard()
   try{
    if(data.error)return fail(data.error)
    if(data.total){
     paper=data;fit=pptFit(data,plan)
     progress.max=data.total;progress.value=0
    }else{
     const page=await pptPage(data.result,data.index,paper,fit,signal)
     if(signal.aborted)return
     bytes+=(page.bg?.length||0)+page.assets.reduce((n,x)=>n+(x.src?.length||0),0)
     if(bytes>160*1024*1024)return fail('导入后的图片数据过大，请压缩图片或分批导入。')
     pages.push(page);progress.value=data.index
    }
    if(pages.length<paper.total){
     status.textContent='正在导入第 '+(pages.length+1)+' / '+paper.total+' 页'
     worker.postMessage({next:true})
     return
    }
    if(plan!==a||!plan.items.includes(anchor)||showing||binding||fit.key!==a.w+'/'+a.h)return fail('活动或画布已切换，请重新导入。')
    const at=plan.items.indexOf(anchor)+1,affected=pages.filter(p=>p.pptWarning).length
    remember()
    plan.items.splice(at,0,...pages)
    try{go(at)}catch(err){
     plan.items.splice(at,pages.length);go(at-1)
     throw err
    }
    scheduleDraft()
    cancel()
    notify('已导入 '+pages.length+' 页'+(affected?'，其中 '+affected+' 页有兼容提示，请检查「内容」。':'，可一次撤销'))
   }catch{fail('第 '+(pages.length+1)+' 页转换失败，请检查页面和图片。')}
  }
  worker.postMessage({file})
 }catch(err){fail(err.message||'无法使用 PPT 导入组件。')}
}
function showPptInfo(q){
 const isPpt=!!q.pptPage
 $('pptPanel').hidden=!isPpt
 $('contentLabel').hidden=$('title').closest('label').hidden=isPpt
 if(!isPpt)return
 $('subField').hidden=true
 $('pptTitle').textContent='PPT · 第 '+q.pptPage+' 页'
 $('pptLayers').hidden=!q.assets?.length
 $('pptDetail').textContent=q.pptWarning||''
 $('pptDetail').hidden=!q.pptWarning
}
$('pptLayers').onclick=()=>openTab(2)
$('importPpt').onclick=$('addPpt').onclick=()=>pptInput.click()
pptInput.onchange=()=>{
 const file=pptInput.files[0];pptInput.value=''
 importPpt(file)
}

document.fonts.addEventListener('loadingdone',()=>{layout();if(showing){viewQueued();if(!isRealtime(item()))updateOutput()}})
async function readPlan(text,silent=false){
 try{
  const match=text.match(/<script type="application\/json" id="saved">([\s\S]*?)<\/script>/)
  const data=JSON.parse(match?match[1]:text)
  if(!data||!Array.isArray(data.items)||data.items.length===0||typeof data.name!=='string'||!Number.isSafeInteger(data.w)||!Number.isSafeInteger(data.h)||data.h<=0||data.w/data.h<1.25||data.w/data.h>4)throw Error()
  const photo=v=>typeof v==='string'&&/^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(v)?v:''
  const textOf=v=>typeof v==='string'?v:''
  const solid=v=>/^#[0-9a-f]{6}$/i.test(textOf(v))?v:''
  const items=data.items.map(raw=>{
   if(!raw||![0,1,2,3,4].includes(raw.k))throw Error()
   const q=make(raw.k,textOf(raw.t),textOf(raw.u))
   if(raw.k===0&&Number.isSafeInteger(raw.pptPage)&&raw.pptPage>0){
    q.pptPage=raw.pptPage
    if(raw.pptWarning)q.pptWarning=textOf(raw.pptWarning).slice(0,260)
   }
   if([1,2].includes(q.k)&&/^[a-f0-9]{32}$/.test(raw.group))q.group=raw.group
   q.solid=solid(raw.solid);q.poster=!!raw.poster;q.hideMark=!!raw.hideMark
   q.seconds=Number.isInteger(raw.seconds)&&raw.seconds>0?clamp(raw.seconds,1,3600):0
   if(typeof raw.hold==='boolean')q.hold=raw.hold
   if(q.k===3){
    q.programNo=textOf(raw.programNo);q.category=textOf(raw.category)
    if(Array.isArray(raw.people)&&raw.people.length)q.people=raw.people.map(p=>({...person(textOf(p?.name),textOf(p?.department)),photo:photo(p?.photo)}))
   }
   if(raw.styles){
    q.styles={}
    for(const key of Object.keys(fields)){
     const st=raw.styles[key]
     if(!st)continue
     const style=q.styles[key]={}
     if(Object.hasOwn(fonts,st.font))style.font=st.font
     if(typeof st.bold==='boolean')style.bold=st.bold
     if(Number.isFinite(st.scale))style.scale=clamp(st.scale,40,150)
     if(/^#[0-9a-f]{6}$/i.test(textOf(st.color)))style.color=st.color
    }
   }
   if(Array.isArray(raw.assets))q.assets=raw.assets.map(art=>{
    const src=photo(art.src),poses={}
    const shape=art.kind==='shape',label=art.kind==='text'
    if(!shape&&!label&&(!src||!Number.isFinite(art.aspect)||art.aspect<=0))throw Error()
    const bleed=art.pptBleed
    const edge=bleed&&[bleed.x,bleed.y].every(n=>Number.isFinite(n)&&n>=0&&n<50)
    const max=edge?500:100
    for(const [size,p] of Object.entries(art.poses||{})){
     if(/^\d+\/\d+$/.test(size)&&p&&[p.x,p.y,p.w].every(Number.isFinite))poses[size]={
      x:clamp(p.x,100-max,max),y:clamp(p.y,100-max,max),w:clamp(p.w,0,max),
      h:Number.isFinite(p.h)?clamp(p.h,.3,max):18,angle:Number.isFinite(p.angle)?normAngle(p.angle):0
     }
    }
    const props={poses,back:!!art.back,lock:!!art.lock,hidden:!!art.hidden,alpha:Number.isFinite(art.alpha)?clamp(art.alpha,0,100):100}
    if(edge)props.pptBleed={x:bleed.x,y:bleed.y}
    if(typeof art.cluster==='string'&&/^[a-z0-9_-]{1,64}$/i.test(art.cluster))props.cluster=art.cluster
    if(label&&Number.isFinite(art.pptText?.line)){
     const st=art.pptText
     props.pptText={line:clamp(st.line,.8,3),italic:!!st.italic,underline:!!st.underline,strike:!!st.strike}
    }
    if(!shape&&!label&&Number.isFinite(art.frame)&&art.frame>0){
     props.frame=clamp(art.frame,.0001,10000)
     if(art.stretch)props.stretch=true
     const {l,r,t,b}=art.pptCrop||{}
     if([l,r,t,b].every(n=>Number.isFinite(n)&&n>=0)&&l+r<.9999&&t+b<.9999)props.pptCrop={l,r,t,b}
    }
    if(label)return {...props,kind:'text',text:textOf(art.text).slice(0,1500),font:Object.hasOwn(fonts,art.font)?art.font:'',
     size:Number.isFinite(art.size)?clamp(art.size,8,400):64,color:solid(art.color)||'#ffffff',shadow:!!art.shadow,bold:!!art.bold,
     align:['left','center','right'].includes(art.align)?art.align:'center',fill:solid(art.fill)||'#132860',bg:!!art.bg}
    if(shape)return {...props,kind:'shape',shape:Object.hasOwn(shapeTypes,art.shape)?art.shape:'rect',fill:solid(art.fill)||'#165df5',
     stroke:solid(art.stroke)||'#123b8c',weight:strokeWeights.includes(art.weight)?art.weight:0}
    return {...props,src,name:textOf(art.name),aspect:art.aspect,
     crop:art.crop==='frame'&&props.frame?'frame':Object.hasOwn(cropTypes,art.crop)?art.crop:'original',flip:!!art.flip,
     cropX:Number.isFinite(art.cropX)?clamp(art.cropX,0,100):50,cropY:Number.isFinite(art.cropY)?clamp(art.cropY,0,100):50}
   })
   q.gift=!!raw.gift;q.logo=!!raw.logo;q.skip=!!raw.skip
   q.notes=textOf(raw.notes);q.label=textOf(raw.label)
   q.heading=['brand','text','none'].includes(raw.heading)?raw.heading:'none'
   if(raw.bg){q.bg=photo(raw.bg);if(!q.bg)throw Error()}
   if(['cover','contain'].includes(raw.fit))q.fit=raw.fit
   for(const [k,v] of Object.entries(raw.pos||{})){
    if(/^\d+\/\d+$/.test(k)&&Array.isArray(v)&&v.length===3&&v.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)))q.pos[k]=v
   }
   return q
  })
  if(data.bg&&!photo(data.bg))throw Error()
  const next={name:data.name,items,timing:timing(data.timing),solid:solid(data.solid),session:textOf(data.session),w:data.w,h:data.h,fit:data.fit==='contain'?'contain':'cover',bg:photo(data.bg),index:0}
  next.index=clamp(Number.isSafeInteger(data.index)?data.index:0,0,items.length-1)
  return switchActivity(next,data.business,silent)
 }catch{notify('无法读取活动，请选择本控台保存的 JSON 或网页编排副本。')}
}
// Web entry shares the native editor, projector, plan importer and live controls.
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
 document.querySelector('header small').textContent='网页版 · 0.8.1 预览'
 document.querySelector('.tip').textContent='放映时先在控台预览。点「打开公屏」，把新窗口拖到扩展屏后单击全屏。'
 $('bgTip').textContent='图片、文字和现场记录保存在当前浏览器。交接前请点「保存活动」下载 JSON 文件。'
 window.eventStageUpdate=info=>{if(business&&info.session===a.session)updateBar(info)}
 $('downloadApp').onclick=()=>window.open('./download/?v=0.8.1-preview.1','_blank','noopener,noreferrer')
 document.body.classList.add('webEdition')
 bootDesktop().catch(err=>{notify(err.message||'本地活动恢复失败，请打开活动文件');document.body.inert=false})
}
webEntry()


new ResizeObserver(layout).observe(stage)
render()
