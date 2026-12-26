'use strict'
// The local service owns the pool, the batch and the result. A user-interface
// refresh takes the writer lease, but never chooses or resamples a winner.
const {randomBytes,randomInt}=require('node:crypto')
const {must,clean}=require('./check')
const id=()=>randomBytes(16).toString('hex')
const validId=s=>typeof s==='string'&&/^[a-f0-9]{32}$/.test(s)
const range=n=>Number.isInteger(n)&&n>=1&&n<=1000
const omitted=r=>(r.changes||[]).flatMap(x=>x.from)
const current=d=>d.rounds[d.active]
function validDraw(d){
 must(d&&Array.isArray(d.rounds)&&d.rounds.length&&Number.isInteger(d.active)&&d.rounds[d.active])
 const ids=new Set(),won=new Set()
 for(const r of d.rounds){
  if(!r.rid)r.rid=id()
  must(validId(r.rid)&&!ids.has(r.rid),'奖项编号重复，请重新打开活动')
  ids.add(r.rid)
  must(clean(r.title)&&clean(r.name,150)&&[r.lo,r.hi,r.qty].every(range)&&r.hi>=r.lo&&r.qty<=r.hi-r.lo+1)
  must(Array.isArray(r.won)&&(!r.won.length||r.won.length===r.qty)&&new Set(r.won).size===r.won.length)
  must(!r.changes||Array.isArray(r.changes))
  for(const c of r.changes||[])must(Array.isArray(c.from)&&Array.isArray(c.to)&&c.from.length>0&&c.from.length===c.to.length)
  for(const n of [...r.won,...(r.changes||[]).flatMap(c=>[...c.from,...c.to]),...(r.eligible||[])])must(Number.isInteger(n)&&n>=r.lo&&n<=r.hi)
  must(!r.eligible||Array.isArray(r.eligible)&&new Set(r.eligible).size===r.eligible.length&&r.won.every(n=>r.eligible.includes(n)),'中奖号码不在开抽名单内')
  const history=[...r.won,...omitted(r)]
  must(new Set(history).size===history.length,'本轮存在重复的中奖或替换号码')
  for(const n of r.won){must(!d.unique||!won.has(n),'跨轮次中奖号重复');won.add(n)}
  must(!r.photo||r.photo==='pillow'||/^data:image\/(png|webp|jpeg);base64,[a-zA-Z0-9+/=]+$/.test(r.photo))
 }
}
function configure(before,requested){
 const next=structuredClone(requested)
 validDraw(next)
 const locked=new Map((before?.rounds||[]).filter(r=>r.won.length).map(r=>[r.rid,r]))
 for(const r of next.rounds){
  const old=locked.get(r.rid)
  if(old){
   must(JSON.stringify(old)===JSON.stringify(r),'已开奖的奖项不能通过设置修改')
   locked.delete(r.rid)
  }else must(!r.won.length&&!r.changes?.length&&!r.eligible,'设置不能写入中奖名单')
 }
 must(!locked.size,'已有开奖结果的奖项不能删除')
 return next
}
function shuffle(source,count=source.length){
 const data=source.slice()
 must(count<=data.length,'可抽人数不足')
 for(let i=0;i<count;i++){
  const j=randomInt(i,data.length)
  ;[data[i],data[j]]=[data[j],data[i]]
 }
 return data.slice(0,count)
}
function start(draw,check,slots){
 const r=current(draw),swap=slots.length>0
 must(swap===!!r.won.length,'本轮状态已更新，请先核对中奖名单')
 must(slots.every((n,i)=>Number.isInteger(n)&&n>=0&&n<r.won.length&&(!i||n>slots[i-1])),'请核对补抽位置')
 const eligible=swap?r.eligible:draw.signedOnly?check.list.filter(x=>x.at&&x.code>=r.lo&&x.code<=r.hi).map(x=>x.code):null
 const allowed=eligible&&new Set(eligible),blocked=new Set()
 for(const round of draw.rounds)if(draw.unique||round===r){
  for(const n of [...round.won,...omitted(round)])blocked.add(n)
 }
 const bag=[]
 for(let n=r.lo;n<=r.hi;n++)if(!blocked.has(n)&&(!allowed||allowed.has(n)))bag.push(n)
 const need=swap?slots.length:r.qty
 must(bag.length>=need,'可抽人数不足，请检查签到人数、号码范围及跨轮排除设置')
 return {batch:id(),rid:r.rid,active:draw.active,slots,eligible,bag:shuffle(bag),sequence:randomInt(0x100000000),at:Date.now()}
}
function previewFor(obj){
 if(!obj.draw)return null
 const r=current(obj.draw),p=obj.pendingDraw
 if(!p)return {r}
 return {r:p.eligible?{...r,eligible:p.eligible}:r,rolling:true,swapping:p.slots,sequence:p.sequence,bag:p.bag}
}
function stateFor(obj,access,sealedAt){
 return {state:obj.draw,writeId:access.writeId,pending:obj.pendingDraw||null,sealedAt:sealedAt||null}
}
function change(obj,access,p,db,commit){
 const op=p.op
 if(!op)return {state:obj.draw}
 if(op==='journal')return {history:obj.journal||[]}
 if(op==='acquire'){
  must(validId(p.owner),'请重新打开抽奖管理')
  if(p.owner!==access.owner){access.owner=p.owner;access.writeId=id()}
  return stateFor(obj,access,db.sealedAt)
 }
 must(access.owner&&access.owner===p.owner,'此奖池已由其他窗口接管，请关闭旧窗口')
 if(op==='status')return stateFor(obj,access,db.sealedAt)
 must(!db.sealedAt,'活动记录已封存，只可查看和导出')
 // Finishing a completed batch is a read, even if the prior reply never reached the desk.
 if(op==='finish'&&p.batch&&p.batch===obj.lastBatch&&!obj.pendingDraw)return {...stateFor(obj,access),already:true}
 must(p.writeId===access.writeId,'奖池数据已更新，请核对最新中奖记录')
 const pending=obj.pendingDraw,draw=structuredClone(obj.draw)
 const rows=[],at=Date.now(),patch={draw}
 let celebrate=false,marked=[]
 function log(r,i,position,action,from,to,batch){
  rows.push({at,round:i+1,rid:r.rid,title:r.title,prize:r.name,position:position+1,action,from,to,batch})
 }
 if(op==='save'){
  must(!pending,'滚号期间不能修改设置')
  patch.draw=configure(draw,p.state)
 }else if(op==='start'){
  must(draw&&!pending&&p.active===draw.active,'该轮已在滚号或轮次已改变')
  must(Array.isArray(p.slots))
  patch.pendingDraw=start(draw,db.check,p.slots)
 }else if(op==='finish'||op==='cancel'){
  must(draw&&pending&&pending.batch===p.batch&&draw.active===pending.active&&current(draw).rid===pending.rid,'批次已变化，请对照已保存的结果')
  patch.pendingDraw=null
  if(op==='finish'){
   const r=current(draw),swap=pending.slots.length>0
   const positions=swap?pending.slots:Array.from({length:r.qty},(_,i)=>i)
   const from=positions.map(i=>r.won[i]??null)
   const to=shuffle(pending.bag,positions.length).sort((a,b)=>a-b)
   const time=new Date(at).toLocaleString('zh-CN',{hour12:false})
   if(swap){
    ;(r.changes??=[]).push({from,to,time})
    marked=positions
   }else{
    r.time=time
    if(pending.eligible)r.eligible=pending.eligible
   }
   positions.forEach((pos,j)=>{
    r.won[pos]=to[j]
    log(r,draw.active,pos,swap?'补抽':'开奖',from[j],to[j],p.batch)
   })
   validDraw(draw)
   patch.lastBatch=p.batch
   celebrate=true
  }
 }else if(op==='reset'){
  must(draw&&!pending&&Number.isInteger(p.i)&&(p.i===-1||draw.rounds[p.i]),'请核对重置轮次')
  const batch=id()
  draw.rounds.forEach((r,i)=>{
   if(p.i!==-1&&i!==p.i)return
   r.won.forEach((n,j)=>log(r,i,j,'重置',n,null,batch))
   r.won=[];r.time='';r.changes=[];delete r.eligible
  })
  draw.active=Math.max(0,p.i)
  patch.lastBatch=null
 }else throw Error('未知抽奖操作')
 if(rows.length)patch.journal=[...(obj.journal||[]),...rows]
 const saved=commit(patch,op==='reset')
 access.preview={...previewFor(saved),celebrate,recent:marked}
 access.version++;access.writeId=id()
 return stateFor(saved,access)
}
module.exports={validDraw,previewFor,change}

