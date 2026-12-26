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
