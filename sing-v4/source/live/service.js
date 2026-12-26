'use strict'
const http=require('node:http'),os=require('node:os'),crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path')
const {must,clean,entry,change}=require('./check')
const {init,act,view,migrate,avg}=require('./engine')
const id=()=>crypto.randomBytes(16).toString('hex')
const ips=()=>Object.values(os.networkInterfaces()).flat().filter(x=>x.family==='IPv4'&&!x.internal).map(x=>x.address)
const clone=structuredClone
function initial(){
 const score=migrate(init({names:'选手一\n选手二\n选手三\n选手四',judges:'评委一\n评委二'},id))
 return {score,draw:null,check:{token:id(),list:[],open:false,strict:true,rev:0},rev:0}
}
const raffle=require('./raffle')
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
function write(file,obj){
 fs.writeFileSync(file+'.tmp',JSON.stringify(obj),{mode:0o600,flush:true})
 fs.renameSync(file+'.tmp',file)
}
function create(dir,{loopback=false,onUpdate=()=>{}}={}){
 fs.mkdirSync(dir,{recursive:true,mode:0o700})
 const web=path.join(__dirname,'web')
 let cast=[],db,file,name,session,port,network=false
 // Credentials and transient rolling previews never go into the event file.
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
 function bind(uid,title,snapshot,items=[]){
  must(/^[a-f0-9]{32}$/i.test(uid),'活动编号无效，请打开原始活动文件')
  const dest=path.join(dir,uid+'.json'),exists=fs.existsSync(dest)
  const data=exists?JSON.parse(fs.readFileSync(dest,'utf8')):snapshot?restore(snapshot):initial()
  for(const row of data.check.list)if(!row.at)delete row.via
  must(items.every(q=>!q.group||data.groups?.some(g=>g.kind===q.k&&g.uid===q.group)),exists?'本机缺少文件中关联的项目，请重新打开并选择「将文件作为独立场次」。':'活动文件中缺少关联项目')
  for(const g of [data,...(data.groups||[])])if(g.draw)validDraw(g.draw)
  if(!exists)write(dest,data)
  cast=[];name=title;db=data;session=uid;file=dest;network=false
  live.clear();activate(db)
  for(const g of db.groups||[])activate(g)
  return exists
 }
 function commit(next,backup=false){
  next.rev=db.rev+1
  if(backup)fs.copyFileSync(file,file+'.'+Date.now()+'.bak')
  write(file,next);db=next
 }
 const address=()=>network?(loopback?['127.0.0.1']:ips()):[]
 function urls(uid=''){
  const {admin,screen}=live.get(uid)
  const base='http://127.0.0.1:'+port
  const group=k=>({1:base+'/#'+k,2:base+'/draw#'+k,4:base+'/check#'+k})
  return {admin:group(admin),screen:{...group(screen),2:base+'/draw?public#'+screen}}
 }
 const attempts=new Map()
 function handle(req,res){
  const local=req.socket.remoteAddress==='127.0.0.1',route=req.url.split('?')[0]
  function send(status,obj,mime='application/json; charset=utf-8'){
   res.writeHead(status,{'Content-Type':mime,'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'"})
   res.end(Buffer.isBuffer(obj)?obj:JSON.stringify(obj))
  }
  if(!db||!local&&!network||!/^(\d{1,3}\.){3}\d{1,3}:\d+$/.test(req.headers.host||''))return send(403,{error:'服务未开放'})
  if(req.method==='GET'){
   const f=({'/':'index.html','/draw':'draw.html','/check':'check.html'})[route]||route.slice(1)
   if(!/^(index\.html|style\.css|app\.js|engine\.js|check\.html|assets\/(qr\.js|jszip\.js|[a-z]+\.(png|webp)))$/.test(f)&&!(local&&f==='draw.html'))return send(404,{})
   const mime={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',png:'image/png',webp:'image/webp',css:'text/css'}[f.split('.').pop()]
   try{return send(200,fs.readFileSync(path.join(web,f)),mime)}catch{return send(404,{})}
  }
  if(req.method!=='POST'||req.headers.origin&&req.headers.origin!=='http://'+req.headers.host||req.headers['content-type']!=='application/json')return send(403,{})
  let body=''
  req.setEncoding('utf8')
  req.on('data',x=>{body+=x;if(body.length>(local?32e6:160000))req.destroy()})
  req.on('end',()=>{
   try{
    const p=JSON.parse(body)
    const staffFor=key=>local&&p.key===key
    const match=[...live.entries()].find(([,keys])=>staffFor(keys.admin)||staffFor(keys.screen))
    const roleKey=match?match[0]:null
    let obj=roleKey===null?null:lookup(roleKey)
    const access=live.get(roleKey)
    const staff=!!access&&staffFor(access.admin),publicView=!!access&&staffFor(access.screen)
    must(local||network)
    if(route==='/api'){
     if(!obj)obj=[db,...(db.groups||[])].find(g=>g.score?.keys.includes(p.key))
     must(obj?.score&&(staff||publicView||obj.score.keys.includes(p.key)),'入口已失效，请重新扫码')
     must(!db.sealedAt||!p.op,'已封存，不能修改评分')
     if(p.cast&&staff)return send(200,{cast})
     const role=staff?'admin':publicView?'screen':p.key
     if(p.op){
      const score=act(clone(obj.score),role,p,id)
      obj=commitFor(obj,{score,usedScore:true},['reset','clearScores','clearJudge'].includes(p.op))
     }
     const tag=[obj.score.id,obj.score.rev,role,network,name,staff?address().join(','):''].join('.')
     if(!p.op&&p.tag===tag)return send(200,{same:true})
     const data=view(obj.score,role)
     if(staff)data.sealedAt=db.sealedAt||null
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
     const url=ip?'http://'+ip+':'+port+'/check#'+c.token:''
     const tag=[c.rev,name,ip,network].join('.')
     if(!p.op&&tag===p.tag)return send(200,{same:true})
     const info={name,open:c.open,strict:c.strict,tag}
     if(guest)return send(200,{...info,role:'guest'})
     Object.assign(info,{url,signed:c.list.filter(r=>r.at).length,total:c.list.length})
     return send(200,staff?{...info,role:'admin',sealedAt:db.sealedAt||null,list:c.list,rev:c.rev,ips:list,ip}:{...info,role:'screen'})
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
    send(404,{})
   }catch(err){send(400,{error:err.message||'操作失败'})}
  })
 }
 const server=http.createServer(handle)
 return {server,bind,urls,stats,project,seal,rehearse:()=>rehearsal(db),export:()=>portable(db),get session(){return session},
  setCast(v){cast=v},rename(t){name=t},toggle(on){must(!on||!db.sealedAt,'活动已封存，请先解除封存');network=on},cancel(uid=''){const g=live.get(uid);if(g){g.preview=previewFor(lookup(uid));g.version++;onUpdate(stats())}},
  async listen(n=loopback?0:18766){
   const open=port=>new Promise((resolve,reject)=>{
    const fail=err=>reject(err)
    server.once('error',fail)
    server.listen(port,loopback?'127.0.0.1':'0.0.0.0',()=>{server.off('error',fail);resolve()})
   })
   try{await open(n)}catch(err){if(err.code!=='EADDRINUSE')throw err;await open(0)}
   port=server.address().port
  }}
}
module.exports={create,write,id}
