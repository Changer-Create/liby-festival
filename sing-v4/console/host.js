// Browser deployment of the desktop hub. A single controller owns the active
// session. Manager, judge and screen frames consume the same role-specific views.
(()=>{
'use strict'
const clone=structuredClone
const id=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('')
function randomInt(min,max){
 if(max===undefined){max=min;min=0}
 const span=max-min
 if(!Number.isSafeInteger(span)||span<1||span>4294967296)throw Error('无效的抽取范围')
 const ceiling=4294967296-4294967296%span,buf=new Uint32Array(1)
 do{crypto.getRandomValues(buf)}while(buf[0]>=ceiling)
 return min+buf[0]%span
}
const {must,clean,entry,change}=(()=>{
 const module={exports:{}}
 'use strict'
const must=(v,msg='参数有误')=>{if(!v)throw Error(msg)}
const clean=(v,n=60)=>{must(typeof v==='string'&&v.trim().length<=n&&!/[\u0000-\u001f]/.test(v),'内容为空、过长或含控制字符');return v.trim()}
function entry(p){
 const name=clean(p.name,40),dept=clean(p.dept||''),code=String(p.code||'').trim()
 must(name&&/^\d{1,4}$/.test(code)&&+code>0&&+code<=1000,'请填写姓名及 0001–1000 的编号')
 return {name,dept,code:+code,at:null}
}
function change(c,p,staff,id){
 const now=Date.now()
 if(!staff){
  must(c.open,'签到暂未开放')
  const q=entry(p),r=c.list.find(x=>x.code===q.code)
  if(r)must(r.name===q.name,'姓名与编号不匹配')
  else must(!c.strict,'请核对名单中的姓名和编号')
  must(!r?.at,'该编号已经签到，请勿重复提交')
  if(!r)c.list.push(q)
  Object.assign(r||q,{at:now,via:'扫码'})
 }else{
  must(p.rev===c.rev,'名单有更新，请刷新后重试')
  const row=c.list.find(x=>x.code===p.code)
  switch(p.op){
   case 'open':c.open=!!p.value;break
   case 'strict':c.strict=!!p.value;break
   case 'import':{
    must(Array.isArray(p.rows)&&p.rows.length&&p.rows.length<=1000,'请输入有效名单')
    const taken=new Set(c.list.map(r=>r.code))
    for(const raw of p.rows){
     const q=entry(raw)
     must(!taken.has(q.code),'编号重复 '+q.code+'，本次未导入')
     taken.add(q.code);c.list.push(q)
    }
    break
   }
   case 'mark':must(row&&!row.at);Object.assign(row,{at:now,via:'补签'});break
   case 'undo':must(row?.at);row.at=null;delete row.via;break
   case 'remove':must(row&&!row.at,'请先撤销签到');c.list.splice(c.list.indexOf(row),1);break
   case 'reset':for(const q of c.list){q.at=null;delete q.via}c.open=false;c.token=id();break
   case 'rotate':c.token=id();break
   case 'address':c.address=clean(p.value);break
   default:must(false)
  }
 }
 c.rev++
}
module.exports={must,clean,entry,change}

 return module.exports
})()
const {init,act,view,migrate,avg}=(()=>{
 const module={exports:{}}
 'use strict'
function check(cond,msg='操作已过期，请刷新后再试'){if(!cond)throw Error(msg)}
function roster(t,max){
 const arr=t.split('\n').map(a=>a.trim()).filter(Boolean)
 check(arr.length&&arr.length<=max&&arr.every(x=>x.length<=32)&&new Set(arr).size===arr.length,'请检查人数、重名或超长姓名')
 return arr
}
function init(p,id){
 const names=roster(p.names,16), judges=roster(p.judges,20)
 const rule=p.rule||'mean'
 check(['mean','trim'].includes(rule),'请选择有效的计分规则')
 check(rule!=='trim'||judges.length>=3,'去高低分至少需要 3 位评委')
 return {id:id(),rule,hideAll:!!p.hideAll,showAllFinal:!!p.showAllFinal,audit:[],names,judges,keys:judges.map(id),rows:names.map(name=>({name,song:'待确认',v:{}})),history:[],pk:null,active:null,rev:0}
}
function validVotes(r,s){
 const eligible=s.judges.map((_,i)=>i).filter(i=>!r.excluded?.[i])
 const values=eligible.filter(i=>r.v[i]!=null).map(i=>r.v[i])
 return {eligible,values}
}
function progress(r,s){
 const {eligible,values}=validVotes(r,s)
 return values.length+'/'+eligible.length
}
function avg(r,s,partial=false){
 const {eligible,values}=validVotes(r,s),trim=s.rule==='trim'
 if(!values.length||((!partial||trim)&&values.length!==eligible.length))return null
 if(trim){
  if(values.length<3)return null
  values.sort((x,y)=>x-y)
  values.pop();values.shift()
 }
 return Math.round(values.reduce((x,y)=>x+y,0)/values.length)
}
function pairRow(row){return {name:row.name,v:{...row.v},excluded:{...row.excluded}}}
function fmt(n){return n==null?'??.??':(n/100).toFixed(2).padStart(5,'0')}
function mask(n){return n===10000?'1??.00':fmt(n).replace(/^(.)./,'$1?')}
function migrate(s){
 s.rule??='mean'
 s.audit??=[]
 if(s.table)return s
 s.table=true
 s.rows.forEach(r=>{r.extra=false})
 for(const p of [...s.history,...(s.pk?[s.pk]:[])]){
  if(p.out==='已取消')continue
  if(p.ci<0){p.ci=s.rows.length;s.rows.push({...p.rows[0],extra:true})}
  const r=s.rows[p.ci]
  Object.assign(r,{guest:true,after:p.index,v:p.rows[0].v})
  if(p.public)r.locked=s.rows[p.index].locked=true
 }
 s.active=null
 return s
}
function lineup(s){
 const ids=s.rows.map((_,i)=>i),out=[]
 for(const i of ids)if(!s.rows[i].guest){
  out.push(i,...ids.filter(t=>s.rows[t].guest&&s.rows[t].after===i))
 }
 return out.concat(ids.filter(i=>!out.includes(i)))
}
function profile(r){return {name:r.name,guest:!!r.guest,song:r.song||'待确认',photo:r.photo}}
function refreshPair(s){
 const p=s.pk
 if(p&&!p.public)p.rows=[p.ci,p.index].map(i=>pairRow(s.rows[i]))
}
function boardIds(s){
 const promoted=new Map()
 for(const h of s.history)if(h.public&&h.out==='踢馆成功'&&s.rows[h.ci]?.extra)promoted.set(h.ci,h.index)
 if(s.pk?.public&&result(s)==='踢馆成功'&&s.rows[s.pk.ci]?.extra)promoted.set(s.pk.ci,s.pk.index)
 return s.rows.flatMap((r,i)=>r.extra?[]:[i,...[...promoted].filter(([,defender])=>defender===i).map(([guest])=>guest)])
}
function finalBoard(s){
 return boardIds(s).map(i=>({i,value:avg(s.rows[i],s)}))
}
function awardedScores(s){
 const scores=finalBoard(s)
 check(!s.pk,'请先结束踢馆并返回评分榜')
 check(scores.every(x=>x.value!=null),'评分榜还有选手未收齐评分')
 return scores.sort((a,b)=>b.value-a.value)
}
function revealGroup(t){
 const rank=t.ranks[t.left-1]
 t.latest=rank;t.left=rank-1
}
function stageHolding(s){return Boolean(s.stage?.order)}
function publicProfile(r){
 const x=profile(r)
 if(/^(待确认|待定|选曲待定|未确认|暂无|待补充|待填写|待公布|未定|暂无歌曲|[-—]+)$/.test(x.song.trim()))x.song=''
 return x
}
function result(s){
 const [a,b]=s.pk.rows.map(r=>avg(r,s))
 return a==null||b==null?null:a>b?'踢馆成功':'踢馆失败'
}
function view(s,k){
 migrate(s)
 refreshPair(s)
 const p=s.pk
 if(k==='admin'){const {backup,...safe}=s;return {...safe,out:p&&result(s)}}
 if(k==='screen'&&stageHolding(s)){
  const t=s.stage
  const ranks=t.ranks||t.order.map((_,n)=>n+1)
  const rows=t.order.flatMap((i,n)=>{
   const rank=ranks[n]
   if((rank<=3)!==t.top)return []
   if(n<t.left)return [{}]
   return [{...publicProfile(s.rows[i]),rank,tied:ranks.filter(x=>x===rank).length>1,no:i+1,score:t.top||s.showAllFinal?fmt(avg(s.rows[i],s)):'',promoted:!!s.rows[i].extra}]
  })
  return {results:true,left:t.left,podium:t.top,rows,latest:t.latest}
 }
 if(k==='screen')return {rows:boardIds(s).map(i=>{const r=s.rows[i],value=avg(r,s,!s.stage?.full);return {...publicProfile(r),no:i+1,promoted:!!r.extra,score:s.hideAll?'':s.stage?.full?fmt(value):mask(value)}}),full:!!s.stage?.full,podium:s.stage?.podium?.map((i,n)=>({...publicProfile(s.rows[i]),rank:n+1})),live:-1,pk:p&&{names:p.rows.map(r=>r.name),guest:publicProfile(s.rows[p.ci]),defender:publicProfile(s.rows[p.index]),out:p.public?result(s):null,id:p.id}}
 if(s.testing){const v=view(s.backup,k);v.testing=true;v.rows.forEach(r=>r.locked=true);return v}
 const j=s.keys.indexOf(k)
 check(j>=0,'评委入口已失效，请重新扫码')
 return {judge:s.judges[j],rows:lineup(s).map(i=>{
 const r=s.rows[i]
 return {...profile(r),i,score:r.v[j]??null,version:r.ver?.[j]||0,excluded:!!r.excluded?.[j],locked:!!r.excluded?.[j]||!!s.testing||!!r.locked||stageHolding(s),order:r.extra?null:i+1}
 })}
}
function act(s,k,p,id){
 migrate(s)
 refreshPair(s)
 check(p.match===s.id)
 if(s.testing)check(k==='admin'&&['endTest','rewind','advance','startReveal','maskBoard','pk','publish','close','clearJudge'].includes(p.op),'投屏测试中，正式评分已暂停')
 const m=s.pk,r=Number.isInteger(p.i)&&s.rows[p.i]
 function reflect(){
  if(m&&!m.public)m.rows=[m.ci,m.index].map(i=>pairRow(s.rows[i]))
 }
 if(p.op==='vote'||p.op==='return'){
  check(!stageHolding(s),'请先恢复隐藏分数，再修改评分')
  const j=p.op==='vote'?s.keys.indexOf(k):p.j
  check(r&&!r.locked&&!r.excluded?.[j]&&Number.isInteger(j)&&j>=0&&j<s.judges.length&&p.version===(r.ver?.[j]||0),'该评分已更新或结果已公布，请核对')
  if(p.op==='vote'){
   check(typeof p.score==='string'&&/^\d{1,3}(\.\d{1,2})?$/.test(p.score)&&Number(p.score)<=100,'请输入 0 至 100 分，最多两位小数')
   r.v[j]=Math.round(Number(p.score)*100)
  }else{
   check(k==='admin'&&r.v[j]!=null)
   delete r.v[j]
  }
  r.ver=r.ver||{};r.ver[j]=p.version+1;reflect()
 }else{
  check(k==='admin')
  switch(p.op){
   case 'startTest':{
    check(!s.testing&&p.rev===s.rev)
    const test=act(JSON.parse(JSON.stringify(s)),k,{...p,op:'clearScores'},id)
    test.testing=true;test.backup=s
    test.rows.forEach((row,i)=>test.judges.forEach((_,j)=>row.v[j]=[9600,9800,9400,9200,9200,8900,8700,8300,9700,8100][i%10]+j%5*9))
    return test
   }
   case 'endTest':{
    check(s.testing&&s.backup&&p.rev===s.rev)
    return {...s.backup,id:id(),rev:s.rev+1}
   }
   case 'exclusion':{
    const j=p.j
    check(!s.testing&&!stageHolding(s)&&r&&!r.locked&&Number.isInteger(j)&&j>=0&&j<s.judges.length,'当前评分已锁定')
    check(p.version===(r.ver?.[j]||0)&&typeof p.exclude==='boolean'&&p.exclude!==!!r.excluded?.[j],'该评分已变化，请核对后重试')
    const reason=p.exclude?String(p.reason||'').trim():r.excluded[j]
    check(reason&&reason.length<=100&&!/[\u0000-\u001f]/.test(reason),'请填写 1 至 100 字的屏蔽原因')
    if(p.exclude){
     const min=s.rule==='trim'?3:1
     check(validVotes(r,s).eligible.length>min,'此规则至少需保留 '+min+' 位有效评委')
     r.excluded??={};r.excluded[j]=reason
    }else delete r.excluded[j]
    r.ver??={};r.ver[j]=p.version+1
    s.audit.push({i:p.i,j,excluded:p.exclude,at:Date.now(),score:r.v[j]??null,reason})
    reflect();break
   }
   case 'clearJudge':{
    const j=p.j
    check(!s.testing&&p.rev===s.rev&&Number.isInteger(j)&&j>=0&&j<s.keys.length,'请核对最新状态，测试中请先结束测试')
    delete s.stage
    s.history=s.history.filter(h=>!h.public)
    if(m&&m.public)m.public=false
    for(const row of s.rows){
     delete row.v[j];row.ver=row.ver||{};row.ver[j]=(row.ver[j]||0)+1
     delete row.locked
     if(row!==s.rows[m?.ci]){delete row.after;row.guest=!!row.extra}
    }
    reflect();break
   }
   case 'rotateJudge':{
    check(p.rev===s.rev&&Number.isInteger(p.j)&&p.j>=0&&p.j<s.keys.length)
    s.keys[p.j]=id();break
   }
   case 'clearScores':{
    check(p.rev===s.rev,'有新评分或资料变动，未执行重置。请核对后再试')
    s.id=id()
    s.pk=null;s.active=null;s.history=[];s.audit=[];delete s.stage
    for(const r of s.rows){
     r.v={};delete r.excluded;delete r.ver;delete r.locked;delete r.after
     r.guest=!!r.extra
    }
    break
   }
   case 'reset':{
    check(p.rev===s.rev,'已有新评分，请核对后重试')
    const n=migrate(init(p,id))
    for(const name of (p.guests||'').trim()?roster(p.guests,16):[]){
     check(!n.names.includes(name),'踢馆选手和常规选手请勿重复填写')
     n.rows.push({name,guest:true,extra:true,song:'待确认',v:{}})
    }
    for(const r of n.rows){const old=s.rows.find(x=>x.name===r.name);if(old){r.photo=old.photo;r.song=old.song}}
    if(Array.isArray(p.profiles))n.rows.forEach((r,i)=>{
     const a=p.profiles[i]
     if(a&&a.name===r.name){
      if(a.song)r.song=a.song.slice(0,60)
      if(a.photo&&/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(a.photo)&&a.photo.length<120000)r.photo=a.photo
     }
    })
    return n
   }
   case 'profile':{
    check(r&&typeof p.song==='string'&&p.song.length<=60)
    check(!p.photo||(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(p.photo)&&p.photo.length<120000),'照片过大，请换一张')
    r.song=p.song.trim()||'待确认';if(p.photo!==undefined)r.photo=p.photo;break
   }
   case 'startReveal':{
    check(p.rev===s.rev&&!s.stage,'成绩有更新，请重新核对')
    const list=awardedScores(s)
    check(list.length>=3,'至少需要三组选手')
    if(p.order){
     check(Array.isArray(p.order)&&p.order.length===list.length&&new Set(p.order).size===list.length)
     const sorted=p.order.map(i=>list.find(row=>row.i===i))
     check(sorted.every((row,i)=>row&&row.value===list[i].value),'只能调整同分选手的先后')
     list.splice(0,list.length,...sorted)
    }
    const ranks=list.map((x,i)=>p.order?i+1:list.findIndex(y=>y.value===x.value)+1)
    const cut=ranks.filter(r=>r<=3).length
    s.stage={order:list.map(x=>x.i),ranks,cut,left:list.length,latest:null,top:cut===list.length}
    break
   }
   case 'advance':{
    const t=s.stage
    check(t&&p.rev===s.rev&&t.left>0,'揭晓进度已变化')
    if(t.left===t.cut&&!t.top){t.top=true;t.latest=null}
    else revealGroup(t)
    break
   }
   case 'rewind':{
    const t=s.stage
    check(t&&p.rev===s.rev,'揭晓进度已变化，请核对后再试')
    if(t.top&&t.left===t.cut&&t.cut<t.order.length)t.top=false
    else if(t.left===t.order.length){delete s.stage;break}
    else t.left=t.ranks.lastIndexOf(t.ranks[t.left])+1
    t.latest=null
    break
   }
   case 'maskBoard':{
    check(!m,'请先结束踢馆')
    if(s.stage?.order&&s.stage.left===0)s.lastRanking={ranks:s.stage.ranks.slice(),order:s.stage.order.slice()}
    delete s.stage
    break
   }
   case 'pk':{
    check(!stageHolding(s),'请先恢复隐藏分数，再发起踢馆')
    const name=p.name.trim()
    check(!m&&r&&!r.guest&&!r.locked&&name&&name.length<=32&&name!==r.name,'请选择不同的双方，已公布的对阵不可重复使用')
    const normalize=x=>x.replace(/\s/g,'').replaceAll('／','/')
    let ci=s.rows.findIndex(x=>normalize(x.name)===normalize(name))
    check(ci!==p.i,'请选择不同的双方')
    if(ci<0){
     check(s.rows.length<32,'已达名单上限')
     ci=s.rows.length;s.rows.push({name,extra:true,song:'待确认',v:{},guest:true})
    }
    const g=s.rows[ci]
    check(!g.locked,'该踢馆者已有公布结果')
    s.pk={ci,index:p.i,id:id(),prior:!!g.guest,public:false,rows:[g,r].map(pairRow)}
    g.guest=true;g.after=p.i;break
   }
   case 'publish':
    check(m&&!m.public&&result(s)&&m.id===p.pk&&JSON.stringify(m.rows)===p.snapshot,'分数有变化，请重新核对再公布')
    m.public=true;s.rows[m.ci].locked=s.rows[m.index].locked=true;break
   case 'close':
    check(m&&p.pk===m.id&&p.published===m.public)
    s.history.push({...m,out:m.public?result(s):'已取消'})
    if(!m.public){const g=s.rows[m.ci];delete g.after;g.guest=m.prior||g.extra}
    s.pk=null;break
   default:check(false)
  }
 }
 // A completed reveal survives returning to the masked screen. Any new
 // competitive result invalidates it so the export cannot use obsolete ranks.
 if(['vote','return','pk','exclusion','clearJudge','clearScores','startReveal'].includes(p.op))delete s.lastRanking
 s.rev++
 return s
}
if(typeof module!=='undefined')module.exports={act,init,view,avg,fmt,mask,lineup,migrate}

 return module.exports
})()
const raffle=(()=>{
 const module={exports:{}}
 'use strict'
// The local service owns the pool, the batch and the result. A user-interface
// refresh takes the writer lease, but never chooses or resamples a winner.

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


 return module.exports
})()
function initial(){
 const score=migrate(init({names:'选手一\n选手二\n选手三\n选手四',judges:'评委一\n评委二'},id))
 return {score,draw:null,check:{token:id(),list:[],open:false,strict:true,rev:0},rev:0}
}

const {validDraw,previewFor}=raffle
function portable(db){
 const next=clone(db)
 delete next.check.token;delete next.check.address
 for(const obj of [next,...(next.groups||[])])for(const s of [obj.score,obj.score?.backup])if(s)delete s.keys
 return next
}
function rehearsal(db){
 const data=portable(db)
 delete data.sealedAt
 for(const row of data.check.list){row.at=null;delete row.via}
 data.check.open=false;data.check.rev=0
 for(const obj of [data,...(data.groups||[])]){
  if(obj.score){
   const s=obj.score.backup||obj.score
   obj.score=act(s,'admin',{op:'clearScores',rev:s.rev,match:s.id},id)
  }
  if(obj.draw){
   obj.draw.active=0;obj.journal=[];delete obj.pendingDraw;delete obj.lastBatch
   for(const r of obj.draw.rounds){r.won=[];r.time='';r.changes=[];delete r.eligible}
  }
 }
 data.rev=0
 return data
}
function restore(raw){
 const db=clone(raw),c=db.check
 must(Array.isArray(c.list)&&c.list.length<=1000&&Number.isSafeInteger(db.rev))
 c.list=c.list.map(v=>({...entry(v),at:Number.isSafeInteger(v.at)?v.at:null,...(Number.isSafeInteger(v.at)?{via:v.via==='补签'?'补签':'扫码'}:{})}))
 must(new Set(c.list.map(q=>q.code)).size===c.list.length)
 c.open=false;c.token=id();delete c.address
 const groups=db.groups||[]
 must(db.score&&Array.isArray(groups)&&new Set(groups.map(x=>x.uid)).size===groups.length)
 for(const g of groups){
  must(/^[a-f0-9]{32}$/.test(g.uid)&&clean(g.name,24)&&((g.kind===1&&g.score&&!g.draw)||(g.kind===2&&!g.score)),'独立项目资料错误')
 }
 for(const group of [db,...groups]){
  must(!group.pendingDraw,'此文件的抽奖尚未结束，请在原控台核对')
  if(group.draw)validDraw(group.draw)
  if(group.score)restoreScore(group.score)
 }
 return db
}
function restoreScore(score){
 for(const s of [score,score.backup]){
  if(!s)continue
  must(s.judges.length>0&&s.judges.length<=20&&s.rows.length>0&&s.rows.length<=32)
  must(['mean','trim'].includes(s.rule||'mean')&&typeof s.id==='string'&&Array.isArray(s.history))
  s.keys=score===s?s.judges.map(id):score.keys
  s.id=id()
  for(const r of s.rows){
   const excluded=Object.keys(r.excluded||{})
   must(excluded.every(j=>String(+j)===j&&Number.isInteger(+j)&&+j>=0&&+j<s.judges.length&&clean(r.excluded[j],100)))
   must(s.judges.length-excluded.length>=(s.rule==='trim'?3:1))
   must(Object.keys(r.v).every(j=>String(+j)===j&&Number.isInteger(+j)&&+j>=0&&+j<s.judges.length))
   must(clean(r.name,32)&&(!r.song||clean(r.song))&&Object.values(r.v).every(x=>Number.isInteger(x)&&x>=0&&x<=10000))
   must(!r.photo||/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(r.photo))
  }
  for(const name of s.judges)must(clean(name,32))
  for(const ranking of [s.stage,s.lastRanking]){
   if(!ranking)continue
   must(Array.isArray(ranking.ranks)&&Array.isArray(ranking.order)&&ranking.order.length===ranking.ranks.length&&
    new Set(ranking.order).size===ranking.order.length&&ranking.order.every(i=>Number.isInteger(i)&&s.rows[i])&&
    ranking.ranks.every((r,i)=>Number.isInteger(r)&&r>=1&&r<=i+1),'成绩文件中的名次无效')
  }
  if(s.stage)must([s.stage.left,s.stage.cut].every(n=>Number.isInteger(n)&&n>=0&&n<=s.stage.order.length))
  view(s,'screen')
 }
}


const base=new URL('./live/',location.href)
const paths={1:'index.html',2:'draw.html',4:'check.html'}
const pathFor=(type,key,display=false)=>new URL(paths[type]+'?v=0.8.1-preview.1-web.4'+(type===2&&display?'&public':'')+'#'+key,base).href
const get=id=>document.getElementById(id)
const prompts={1:'评分管理',2:'抽奖管理',4:'签到管理'}
let cache,readback=null,savedPlan=null,formal=null,bridge=null,newest=0,unwritten=false
let recovered=false,booting=true
const dbName='liby-festival.event-stage.0.8'
function storageWarning(){
 get('backupState').textContent='请另存活动文件'
 get('backupState').title='当前浏览器无法保存恢复点。关闭本页前，请用「保存活动」下载文件。'
}
function openCache(){
 return new Promise((resolve,reject)=>{
  const job=indexedDB.open(dbName,1)
  job.onupgradeneeded=()=>job.result.createObjectStore('session')
  job.onerror=job.onblocked=()=>reject(Error('浏览器存储不可用'))
  job.onsuccess=()=>{
   cache=job.result
   cache.onversionchange=()=>{cache.close();cache=null;storageWarning()}
   const read=cache.transaction('session').objectStore('session').get('active')
   read.onsuccess=()=>resolve(read.result);read.onerror=()=>reject(read.error)
  }
 })
}
async function setupCache(){
 // An extra window may work independently, without overwriting the first window's recovery file.
 if(navigator.locks){
  const acquired=await new Promise(done=>navigator.locks.request(dbName,{ifAvailable:true},lock=>{
   done(!!lock);if(lock)return new Promise(resolve=>window.addEventListener('pagehide',resolve,{once:true}))
  }).catch(()=>done(false)))
  if(!acquired){storageWarning();return null}
 }
 try{return await openCache()}catch{storageWarning();return null}
}
function checkpoint(plan){
 if(plan)savedPlan=plan
 if(!savedPlan||!db)return Promise.resolve()
 if(!cache){unwritten=true;storageWarning();return Promise.reject(Error('请用「保存活动」下载文件'))}
 const tick=++newest
 unwritten=true
 return new Promise((resolve,reject)=>{
  const tx=cache.transaction('session','readwrite')
  tx.oncomplete=()=>{if(tick===newest)unwritten=false;resolve()}
  tx.onabort=()=>{storageWarning();reject(Error('浏览器存储空间不足，请立即另存活动'))}
  const table=tx.objectStore('session')
  table.put({plan:savedPlan,db,formal,mobile:mobile.saved},'active')
 })
}
function queueCheckpoint(){checkpoint().catch(storageWarning)}
const networkLocal='127.0.0.1'
const port=0,address=()=>[],attempts=new Map()
let cast=[],db,name,session,network=false
const onUpdate=()=>{
 if(booting)return
 // Listeners pull their own role-scoped view. No state or credentials in the event.
 window.dispatchEvent(new Event('stage-business-change'))
 if(typeof window.eventStageUpdate==='function')window.eventStageUpdate(summarize())
}
function renameEvent(title){
 if(name===title)return
 name=title
 mobile.wake()
 queueMicrotask(onUpdate)
}
const live=new Map()
 const lookup=uid=>uid?(db.groups||[]).find(g=>g.uid===uid):db
 function activate(obj){
  live.set(obj.uid||'',{admin:id(),screen:id(),preview:previewFor(obj),version:1,writeId:id()})
 }
 function summary(obj){
  const s=obj.score
  return {uid:obj.uid||'',kind:obj.kind||0,name:obj.name||'',
   complete:s?.rows.filter(r=>avg(r,s)!=null).length||0,count:s?.rows.length||0,
   won:obj.draw?.rounds.reduce((n,r)=>n+r.won.length,0)||0,rolling:!!live.get(obj.uid||'')?.preview?.rolling}
 }
 const stats=()=>{
  const main=summary(db),groups=(db.groups||[]).map(summary)
  return {...main,name,network,port,rev:db.rev,signed:db.check.list.filter(r=>r.at).length,open:db.check.open,
   sealedAt:db.sealedAt||null,usedScore:!!(db.usedScore||db.score.rev||db.score.rows.some(r=>Object.keys(r.v||{}).length)),hasDraw:!!db.draw,hasAttendance:!!db.check.rev||!!db.check.list.length,
   primaryRolling:main.rolling,rolling:main.rolling||groups.some(g=>g.rolling),groups}
 }
 function seal(value){
  must(!!value!==!!db.sealedAt&&!stats().rolling,'请核对是否已封存或正在滚号')
  const next=clone(db)
  for(const obj of [next,...(next.groups||[])]){
   if(!obj.score)continue
   must(!value||!obj.score.testing,'请先退出评分投屏测试')
   must(!value||!obj.score.pk||obj.score.pk.public,'请先核对并结束踢馆对决')
   obj.score.keys=obj.score.judges.map(id)
  }
  if(value)next.sealedAt=Date.now()
  else delete next.sealedAt
  next.check.open=false;next.check.token=id();next.check.rev++
  commit(next,true)
  network=false;live.clear();activate(db)
  for(const group of db.groups||[])activate(group)
 }
 function project(kind,label){
  must(!db.sealedAt,'本场记录已封存')
  must([1,2].includes(kind)&&clean(label,24),'项目名不能为空，最多 24 字')
  const groups=db.groups||[]
  must(!groups.some(g=>g.kind===kind&&g.name===label.trim()),'已有同名项目，请直接选择')
  const g={uid:id(),name:label.trim(),kind,...(kind===1?{score:initial().score}:{draw:null})}
  commit({...db,groups:[...groups,g]})
  activate(g);return g.uid
 }
 function commitFor(obj,patch,backup){
  const next={...obj,...patch}
  commit(obj===db?next:{...db,groups:db.groups.map(g=>g===obj?next:g)},backup)
  return obj===db?db:next
 }
 
// One operator browser owns all writes. Only scoped, photo-free projections
// travel via the relay. The room owner's key is never included in an export.
const mobile=(()=>{
 const relay=window.StageRelay
 let active=null,epoch=0,lastFailure=''
 function status(){
  if(!active)return 'off'
  if(active.problem)return 'retry'
  return active.ready?'online':'opening'
 }
 function message(){
  return active?.problem||lastFailure
 }
 function changed(){
  epoch++
  if(db&&!booting)queueMicrotask(onUpdate)
 }
 function link(role,local){
  const a=active,slot=a?.links.get(local)
  if(status()!=='online'||!slot||slot.role!==role||db.sealedAt)return ''
  return pathFor(role,slot.secret+'.'+a.record.room)
 }
 function stop(save=true,reason=''){
  const a=active
  if(!a)return
  clearTimeout(a.timer)
  active=null;network=false;lastFailure=reason
  if(save)queueCheckpoint()
  changed()
  const {room,owner}=a.record
  relay.post({op:'close',room,owner}).then(()=>{
   for(const slot of a.links.values())a.wire.send(slot.channel.topic,'changed')
  }).catch(()=>{}).finally(()=>a.wire.close())
 }
 function schedule(a,delay){
  if(a!==active)return
  // A burst can bring a poll forward, but must never keep deferring it.
  const due=performance.now()+delay
  if(a.timer&&a.due<=due)return
  clearTimeout(a.timer)
  a.due=due
  a.timer=setTimeout(()=>{a.timer=null;cycle(a)},delay)
 }
 function wake(){
  if(!active)return
  if(active.working)active.again=true
  else schedule(active,20)
 }
 function routes(){
  const found=[{role:4,uid:'',local:db.check.token,event:String(name||'活动签到'),check:db.check}]
  for(const obj of [db,...(db.groups||[])]){
   if(!obj.score||(!obj.uid&&bridge))continue
   for(const local of obj.score.keys)found.push({role:1,local,uid:obj.uid||'',score:obj.score,event:String(obj.name||name||'现场评分')})
  }
  return found
 }
 function projection(row){
  const title=row.event.slice(0,120)
  if(row.role===4)return {role:'guest',open:!!row.check.open,strict:!!row.check.strict,name:title}
  const s=row.score,personal=view(s,row.local)
  const rows=personal.rows.map(r=>({
   i:r.i,name:String(r.name).slice(0,64),song:String(r.song||'').slice(0,80),guest:!!r.guest,
   order:r.order,score:r.score,version:r.version,excluded:r.excluded,locked:r.locked
  }))
  return {match:s.id,data:{judge:personal.judge,eventName:title,testing:!!personal.testing,rows}}
 }
 async function prepare(a){
  const sources=routes()
  must(sources.length<=1024,'本次手机连接的评委数量过多，请缩减活动中的评分项目')
  const {room,owner}=a.record,links=new Map(),byCap=new Map(),updates=[]
  await Promise.all(sources.map(async row=>{
   const {role,uid,local}=row
   let slot=a.links.get(local)
   if(!slot){
    const secret=await relay.invite(owner,room,role,local)
    const channel=await relay.channel(room,secret)
    slot={role,uid,local,secret,channel,cap:channel.cap}
   }
   const stamp=JSON.stringify([row.event,role===4?[row.check.open,row.check.strict]:[row.score.id,row.score.rev]])
   if(stamp!==slot.stamp){
    const data=projection(row)
    const contents=JSON.stringify(data)
    if(contents!==slot.contents){
     const etag=id(),box=await slot.channel.seal('view/'+etag,data)
     must(box.length<=65536,'手机评分页内容过长，请精简节目资料')
     updates.push({cap:slot.cap,etag,box})
     slot={...slot,etag,box}
    }
    slot={...slot,stamp,contents}
   }
   links.set(local,slot);byCap.set(slot.cap,slot)
  }))
  const acks=await Promise.all(a.record.receipts.filter(r=>byCap.has(r.cap)).map(async({id:nonce,cap,result})=>{
   const {channel,etag}=byCap.get(cap)
   const box=await channel.seal('reply/'+nonce,{...result,etag})
   return {id:nonce,cap,box}
  }))
  return {links,byCap,updates,acks}
 }
 function deliver(a,previous,byCap,updates,acks,renewed){
  // Only the judge's encrypted projection and its bound receipt may travel
  // over Broadcast. Never include a room, capability, invitation or ticket id.
  if(renewed){
   for(const [key,slot] of previous)if(!a.links.has(key))a.wire.send(slot.channel.topic,'changed')
   a.wire.watch([...byCap.values()].filter(s=>s.role===1).map(s=>s.channel.topic))
  }
  const replied=new Set()
  for(const ack of acks){
   const slot=byCap.get(ack.cap)
   if(slot?.role!==1)continue
   replied.add(ack.cap)
   a.wire.send(slot.channel.topic,'stored',{receipt:ack.box,etag:slot.etag,box:slot.box})
  }
  for(const change of updates){
   const slot=byCap.get(change.cap)
   if(slot.role===1&&!replied.has(change.cap)&&previous.has(slot.local))a.wire.send(slot.channel.topic,'changed')
  }
 }
 function applyOne(next,slot,p){
  must(p&&typeof p==='object'&&!db.sealedAt,'本场已停止手机提交')
  if(slot.role===4){
   must(slot.local===next.check.token&&p.op==='join','签到入口已失效，请重新扫码')
   must(typeof p.name==='string'&&typeof p.code==='string'&&typeof p.dept==='string','请核对签到资料')
   if(next.check===db.check)next.check=clone(next.check)
   const guest={op:'join',name:p.name,code:p.code,dept:p.dept}
   if(next.check.strict){
    const q=entry(guest)
    must(next.check.list.some(r=>r.name===q.name&&r.code===q.code),'请核对名单中的姓名和编号')
   }
   change(next.check,guest,false,id)
  }else{
   const index=slot.uid?next.groups.findIndex(q=>q.uid===slot.uid):-1
   const obj=slot.uid?next.groups[index]:next
   must(p.op==='vote'&&obj?.score?.keys.includes(slot.local)&&(slot.uid||!bridge),'评委入口已失效，请重新扫码')
   // The seat is chosen from the invitation, never from the phone's payload.
   const score=act(clone(obj.score),slot.local,{op:'vote',match:p.match,i:p.i,version:p.version,score:p.score},id)
   if(slot.uid)next.groups[index]={...obj,score,usedScore:true}
   else Object.assign(next,{score,usedScore:true})
  }
  next.rev++
 }
 async function receive(a,items,slots){
  const batch=await Promise.all(items.map(async item=>{
   const slot=slots.get(item.cap)
   if(!slot)return null
   try{
    const data=await slot.channel.open('request/'+item.id,item.box)
    return {item,slot,data}
   }catch{return {item,slot,data:null}}
  }))
  if(active!==a)return
  // No await between checking the live keys and committing this ordered batch.
  const next={...db,groups:[...(db.groups||[])]}
  for(const row of batch){
   if(!row)continue
   const {item,slot,data}=row
   let result
   try{
    applyOne(next,slot,data)
    result={ok:true}
   }catch(e){result={error:(e.message||'请核对后重试').slice(0,150)}}
   a.record.receipts.push({cap:item.cap,id:item.id,result})
  }
  if(next.rev!==db.rev){db=next;queueMicrotask(onUpdate)}
  if(a.record.receipts.length){
   a.needsSave=true
   a.again=true
  }
 }
 async function cycle(a,first=false){
  if(a!==active||a.working)return
  a.working=true;a.again=false
  let delay=1250
  try{
   // Persist the decisions together with the scores/roster BEFORE sending receipts.
   // Recovery may safely resend the same encrypted receipts after an interrupted sync.
   if(a.needsSave){
    await checkpoint()
    a.needsSave=false
   }
   if(active!==a)return
   const {room,owner}=a.record
   const {links,byCap,updates,acks}=await prepare(a)
   if(active!==a)return
   a.serial=Math.max(Date.now()*1000,a.serial+1)
   const result=await relay.post({op:first?'open':'sync',owner,room,serial:a.serial,
    keep:[...byCap.keys()],updates,acks})
   if(active!==a){
    if(first)relay.post({op:'close',room,owner}).catch(()=>{})
    return
   }
   must(Array.isArray(result.items),'手机连接未能建立，请稍后重试')
   const previous=a.links
   const renewed=!a.ready||a.problem||links.size!==previous.size||[...links.keys()].some(k=>!previous.has(k))
   a.links=links;a.record.receipts=[];a.ready=true;a.problem='';a.failures=0
   // Both the IndexedDB checkpoint and the authoritative receipt upload
   // have completed. A dropped notification still resolves via HTTP wait.
   // A broken optional transport must never discard a successful exchange.
   try{deliver(a,previous,byCap,updates,acks,renewed)}catch{a.wire.close()}
   if(renewed)changed()
   if(result.items.length)await receive(a,result.items,byCap)
  }catch(e){
   if(a!==active)return
   const reason=e.message||'控台与手机服务连接中断'
   if(first||e.code==='closed'||e.code==='invalid'){
    stop(true,first?reason:'原手机连接已失效，请重新开启并分发新码')
    if(first)throw e
    return
   }
   // A failed HTTP response can hide a committed exchange. Resend all views on reconnect.
   a.links.clear()
   if(a.problem!==reason){a.problem=reason;changed()}
   delay=Math.min(8000,1000*2**Math.min(3,a.failures++))
   if(a.needsSave)storageWarning()
  }finally{
   a.working=false
   if(a===active)schedule(a,a.again&&!a.problem?(a.needsSave?0:20):delay)
  }
 }
 function activateRoom(record){
  const room={record,links:new Map(),serial:0,ready:false,needsSave:false,failures:0,working:false,problem:''}
  room.wire=relay.operatorWire((topic,event)=>{
   // Hints never carry votes. Fetch only via the owner-authorized exchange.
   if(event==='queued'&&active===room&&!room.problem)wake()
  })
  active=room;network=true;lastFailure='';changed()
  return room
 }
 async function start(){
  if(active)return
  must(db&&!db.sealedAt,'请先解除本场封存')
  must(location.origin==='https://changer-create.github.io'&&relay?.supported(),'请使用浏览器打开正式发布的 HTTPS 版控台')
  must(cache,'无法取得本机保存权限，请关闭多余的控台窗口，并允许浏览器保存网站数据')
  const a=activateRoom({room:id(),owner:id()+id(),receipts:[]})
  a.needsSave=true
  await cycle(a,true)
 }
 function resume(record){
  if(!record||!cache||db.sealedAt||!relay?.supported()||!/^[a-f0-9]{32}$/.test(record.room)||
    !/^[a-f0-9]{64}$/.test(record.owner)||!Array.isArray(record.receipts))return
  cycle(activateRoom(record))
 }
 window.addEventListener('online',wake)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)wake()})
 return {link,start,stop,wake,resume,status,message,get epoch(){return epoch},get saved(){return active?.record||null}}
})()

function commit(next){
 next.rev=db.rev+1;db=next;mobile.wake()
 queueCheckpoint()
 queueMicrotask(onUpdate)
}
function mountSession(plan,database,restored=false){
 const uid=restored&&/^[a-f0-9]{32}$/i.test(plan.session)?plan.session:id()
 must(database?.check&&database?.score,'活动文件缺少现场资料')
 must(plan.items.every(q=>!q.group||database.groups?.some(g=>g.uid===q.group&&g.kind===q.k)),'活动文件中缺少关联项目')
 mobile.stop(false)
 session=uid;db=database;name=plan.name;cast=[];bridge=null
 plan.session=uid;savedPlan=plan
 live.clear();activate(db)
 for(const g of db.groups||[])activate(g)
 booting=false;queueCheckpoint()
}
function summarize(){
 const data=stats()
 data.groups=data.groups.map(g=>({...g,src:pathFor(g.kind,live.get(g.uid).screen,true)}))
 const screen={}
 for(const kind of [1,2,4])screen[kind]=pathFor(kind,live.get('').screen,true)
 if(bridge)screen[1]=bridge.screen
 return {...data,screen,session,cloud:!!bridge,practice:!!formal,phoneStatus:mobile.status(),phoneMessage:mobile.message()}
}
function localApi(route,p){
 const local=true,req={socket:{remoteAddress:networkLocal}}
 const send=(status,data)=>clone(data)
 must(db&&p&&/^[a-f0-9]{32}$/i.test(p.key),'当前入口已经关闭，请在活动控台重新打开')
 const staffFor=key=>local&&p.key===key
    const match=[...live.entries()].find(([,keys])=>staffFor(keys.admin)||staffFor(keys.screen))
    const roleKey=match?match[0]:null
    let obj=roleKey===null?null:lookup(roleKey)
    const access=live.get(roleKey)
    const staff=!!access&&staffFor(access.admin),publicView=!!access&&staffFor(access.screen)
    must(local||network)
    if(route==='/api'){
     must(!publicView||!p.op,'放映端只可查看')
     if(!obj)obj=[db,...(db.groups||[])].find(g=>g.score?.keys.includes(p.key))
     must(obj?.score&&(staff||publicView||obj.score.keys.includes(p.key)),'入口已失效，请重新扫码')
     must(!db.sealedAt||!p.op,'已封存，不能修改评分')
     if(p.cast&&staff)return send(200,{cast})
     const role=staff?'admin':publicView?'screen':p.key
     if(p.op){
      const score=act(clone(obj.score),role,p,id)
      obj=commitFor(obj,{score,usedScore:true},['reset','clearScores','clearJudge'].includes(p.op))
     }
     const tag=[obj.score.id,obj.score.rev,role,network,staff?mobile.epoch:0,name,staff?address().join(','):''].join('.')
     if(!p.op&&p.tag===tag)return send(200,{same:true})
     const data=view(obj.score,role)
     if(staff){
      data.sealedAt=db.sealedAt||null
      data.mobileState=mobile.status()
      data.mobileLinks=obj.score.keys.map(k=>mobile.link(1,k))
     }
     data.eventName=obj.name||name
     return send(200,{match:obj.score.id,data,tag,ips:staff?address():undefined})
    }
    if(route==='/attendance'){
     const guest=!db.sealedAt&&p.key===db.check.token
     must((roleKey===''&&(staff||publicView))||guest,'入口已失效，请重新扫码')
     if(p.op){
      must(!db.sealedAt,'已封存，不能修改签到记录')
      must(staff||guest&&p.op==='join','没有操作权限')
      if(guest){
       const ip=req.socket.remoteAddress,t=Date.now(),a=(attempts.get(ip)||[]).filter(x=>t-x<30000)
       must(a.length<40,'提交频繁，请稍后重试');attempts.set(ip,[...a,t])
      }
      if(p.op==='address')must(address().includes(p.value))
      const check=clone(db.check);change(check,p,staff,id)
      commit({...db,check},['reset','remove','undo'].includes(p.op))
     }
     const c=db.check,list=address(),ip=list.includes(c.address)?c.address:list[0]
     const url=mobile.link(4,c.token)
     const tag=[c.rev,name,ip,network,mobile.epoch].join('.')
     if(!p.op&&tag===p.tag)return send(200,{same:true})
     const info={name,open:c.open,strict:c.strict,tag}
     if(guest)return send(200,{...info,role:'guest'})
     Object.assign(info,{url,mobileState:mobile.status(),signed:c.list.filter(r=>r.at).length,total:c.list.length})
     return send(200,staff?{...info,role:'admin',localGuest:db.sealedAt?'':c.token,sealedAt:db.sealedAt||null,list:c.list,rev:c.rev,ips:list,ip}:{...info,role:'screen'})
    }
    if(route==='/raffle'){
     must((staff||publicView)&&(obj===db||obj.kind===2),'活动已切换，请关闭并重新打开')
     if(publicView){
      must(!p.op,'放映端只可查看')
      if(p.version===access.version)return send(200,{same:true})
      const preview=access.preview?{...access.preview,r:{...access.preview.r}}:null
      if(preview)delete preview.r.eligible
      return send(200,{version:access.version,preview})
     }
     const result=raffle.change(obj,access,p,db,(patch,backup)=>commitFor(obj,patch,backup))
     if(['start','cancel','finish','save','reset'].includes(p.op)&&!result.already)onUpdate(stats())
     return send(200,result)
    }
    
 throw Error('当前操作不受支持')
}
window.eventStageRequest=(path,payload)=>{
 try{return localApi(path,clone(payload))}
 catch(e){return {error:e.message||'本机操作未完成'}}
}
const manager=get('businessWindow'),workspace=get('businessFrame')
let workKey=''
function closeManager(){
 if(manager.open)manager.close()
 workspace.removeAttribute('src');workKey=''
}
function mayClose(){
 const active=manager.dataset.group||''
 return !manager.open||manager.dataset.type!=='2'||!live.get(active)?.preview?.rolling
}
function returnFromManager(e){
 if(e)e.preventDefault()
 if(!mayClose()){alert('请先停止抽奖或取消滚号。');return}
 closeManager();onUpdate()
}
get('closeWorkspace').onclick=returnFromManager
manager.addEventListener('cancel',returnFromManager)
function manageWorkspace(type,uid){
 const obj=lookup(uid)
 must(paths[type]&&obj&&(!uid||obj.kind===type),'请选择有效的评分项目或奖池')
 const addr=type===1&&!uid&&bridge?bridge.admin:pathFor(type,live.get(uid).admin)
 const key=type+'-'+uid
 manager.dataset.type=type;manager.dataset.group=uid
 get('workspacePhones').hidden=!!db.sealedAt||type===2||!!(type===1&&!uid&&bridge)
 get('windowCaption').textContent=prompts[type]+(uid?' · '+obj.name:'')
 if(key!==workKey||workspace.src!==addr){workspace.src=addr;workKey=key}
 if(!manager.open)manager.showModal()
 workspace.focus()
}
async function originalEvent(){
 if(bridge){bridge=null;return}
 const chooser=get('privateFiles')
 const files=await new Promise(resolve=>{
  chooser.value=''
  chooser.oncancel=()=>resolve([])
  chooser.onchange=()=>resolve(Array.from(chooser.files))
  chooser.click()
 })
 if(!files.length)return
 const read=async prefix=>{
  const file=files.find(f=>f.name.startsWith(prefix))
  must(file&&file.size<8192,'请同时选取原 V4 的 01 管理后台与 02 投屏电脑入口文件')
  const html=await file.text(),href=html.match(/href="([^"]+)"/)?.[1]
  must(href&&href.startsWith('https://changer-create.github.io/liby-festival/sing-v4/#')&&new URL(href).hash.length>10,'入口文件与原 V4 不符')
  return href
 }
 try{
  const admin=await read('01-管理后台'),screen=await read('02-投屏电脑')
  must(admin!==screen,'请分别选择管理和公屏入口')
  if(confirm('连接原 V4 云端场次后，评分管理会操作原有线上比赛。本地分数不会上传。确认切换？'))bridge={admin,screen}
 }finally{chooser.value=''}
}
async function dispatch(m){
 if(m.op==='resume'){
  readback=await setupCache()
  if(!readback?.plan||!readback?.db)return {plan:null}
  recovered=true
  return {plan:JSON.stringify(readback.plan)}
 }
 if(m.op==='bind'){
  const plan=m.plan
  if(db)must(!stats().rolling,'请先结束当前抽奖')
  const recovery=recovered&&readback?.plan?.session===plan.session
  const next=recovery?readback.db:m.snapshot?restore(m.snapshot):initial()
  closeManager()
  mountSession(plan,next,recovery)
  formal=recovery?readback.formal||null:null
  if(recovery)mobile.resume(readback.mobile)
  readback=null;recovered=false
  queueCheckpoint()
  return {...summarize(),known:recovery}
 }
 must(db&&m.session===session,'活动未就绪，请重新打开活动')
 switch(m.op){
  case 'checkpoint':
   renameEvent(m.plan.name)
   await checkpoint(m.plan);return {ok:true}
  case 'guide':
   window.open('./guide.html?v=0.8.1-preview.1-web.4','_blank','noopener,noreferrer');return {ok:true}
  case 'stats':break
  case 'network':
   if(m.on)await mobile.start()
   else mobile.stop()
   break
  case 'project':{
   const uid=project(m.k,m.label)
   return {uid,info:summarize()}
  }
  case 'manage':
   renameEvent(m.name)
   if(m.k===1)cast=clone(m.cast||[])
   manageWorkspace(m.k,m.uid||'')
   break
  case 'practice':{
   must(!bridge&&!stats().rolling,'请先结束抽奖并断开原 V4 云端连接')
   closeManager()
   if(formal){
    const back=formal
    formal=null;mountSession(back.plan,back.db,true)
   }else{
    const copy=restore(rehearsal(db))
    formal=clone({plan:m.plan,db})
    mountSession(clone(m.plan),copy)
   }
   return {plan:clone(savedPlan),info:summarize()}
  }
  case 'seal':
   must(!bridge&&!formal,'请先结束彩排并断开原 V4 云端连接')
   seal(!!m.value);mobile.stop();closeManager();break
  case 'cloud':
   must(!formal&&!db.sealedAt,'请先返回正式场次并解除封存')
   await originalEvent();mobile.wake();break
  case 'export':
   must(!stats().rolling,'请在停止抽奖后保存活动')
   return {snapshot:portable(db)}
  default:throw Error('没有此操作')
 }
 return summarize()
}
window.host={
 async business(m){
  try{return await dispatch(m)}catch(e){return {error:e.message||'未能执行此操作'}}
 }
}
window.addEventListener('beforeunload',e=>{
 if(network||unwritten||db&&stats().rolling){e.preventDefault();e.returnValue=''}
})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
})()

