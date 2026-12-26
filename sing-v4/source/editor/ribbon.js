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

