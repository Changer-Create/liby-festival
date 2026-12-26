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
 moveObjects(arts,axis?0:clamp(delta*a.w/100,-b.l,a.w-b.r),axis?clamp(delta*a.h/100,-b.t,a.h-b.b):0)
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

