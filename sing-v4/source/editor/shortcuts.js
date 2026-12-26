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

