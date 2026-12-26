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
