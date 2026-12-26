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
