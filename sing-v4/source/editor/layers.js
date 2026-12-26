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
 $('position').hidden=!!art||!titleFocus&&tab!==1
 if(many){
  $('multiTitle').textContent='已选 '+arts.length+' 个对象'
  const frozen=arts.some(x=>x.lock||x.hidden)
  $('groupLayers').disabled=frozen||splitUnits(arts).length<2
  $('ungroupLayers').disabled=frozen||!arts.some(x=>x.cluster)
  $('deleteLayers').disabled=arts.some(x=>x.lock)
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
 $('textControls').hidden=!isText;$('shapeControls').hidden=!isShape;$('replaceArt').hidden=$('imageControls').hidden=!!art.kind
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
  $('cropMode').value=art.crop||'original'
  const ratio=pictureRatio(art)
  $('cropPosition').hidden=!cropTypes[art.crop]?.[1]||Math.abs(art.aspect-ratio)<.0001
  $('cropX').parentElement.hidden=art.aspect<=ratio
  $('cropY').parentElement.hidden=art.aspect>=ratio
  $('cropX').value=art.cropX??50;$('cropY').value=art.cropY??50
 }
 $('behind').checked=art.back;$('lockArt').checked=art.lock
 $('deleteArt').disabled=!!art.lock
 $('raiseArt').disabled=!sortAssets('raise',false);$('lowerArt').disabled=!sortAssets('lower',false)
}
$('insertText').onclick=$('newLabel').onclick=()=>insertText()
$('insertImage').onclick=()=>$('artFiles').click()
$('copyArt').onclick=$('quickCopy').onclick=$('copyLayers').onclick=()=>duplicateObjects(chosen())
$('deleteArt').onclick=$('quickDelete').onclick=$('deleteLayers').onclick=removeObjects
$('hideArt').onclick=()=>selectionFlag('hidden',!activeArt().hidden)
$('raiseArt').onclick=()=>sortAssets('raise')
$('lowerArt').onclick=()=>sortAssets('lower')
$('groupLayers').onclick=$('joinAssets').onclick=()=>setGrouping(true)
$('ungroupLayers').onclick=$('splitAssets').onclick=()=>setGrouping(false)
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
$('replaceArt').onclick=()=>$('replacement').click()
$('replacement').onchange=async e=>{
 const f=e.target.files[0],art=activeArt()
 e.target.value=''
 if(!f||!art||art.kind)return
 try{
  const data=await readImage(f)
  if(art!==activeArt()||showing)return
  remember();Object.assign(art,data,{name:f.name,cropX:50,cropY:50});redrawAssets([art])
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
