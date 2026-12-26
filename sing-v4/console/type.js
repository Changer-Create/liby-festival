const stageFonts={"Noto Sans SC": "type-0.css", "ZCOOL XiaoWei": "type-1.css", "ZCOOL KuaiLe": "type-2.css", "Ma Shan Zheng": "type-3.css"}
const loaded=new Set(),viewers=new Set()
function linkFont(doc,family){
 const href=new URL(stageFonts[family],location.href).href
 const link=doc.createElement('link')
 link.rel='stylesheet';link.href=href
 doc.head.append(link)
}
window.eventStageFonts={
 use(family){
  if(!Object.hasOwn(stageFonts,family)||loaded.has(family))return
  loaded.add(family)
  linkFont(document,family)
  for(const doc of viewers){
   try{
    if(!doc.defaultView||doc.defaultView.closed){viewers.delete(doc);continue}
    linkFont(doc,family)
   }catch{viewers.delete(doc)}
  }
 },
 copyTo(doc){
  viewers.add(doc)
  for(const family of loaded)linkFont(doc,family)
  doc.defaultView.addEventListener('pagehide',()=>viewers.delete(doc),{once:true})
 }
}

