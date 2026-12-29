'use strict'
const $=x=>document.getElementById(x),app=$('app'),dlg=$('dlg'),notice=$('notice')
const cloud=!!window.FINAL_API,demo=!cloud&&location.protocol==='file:',key=location.hash.slice(1).split('.')[0]||(demo?'admin':'screen'),uid=()=>crypto.randomUUID()
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const num=i=>String(i+1).padStart(2,'0'),brand='<img class="mark" src="assets/mark.webp">',pet='<img class="pet" src="assets/singer.png">'
const logo='<div class="logos"><img src="assets/group.webp"><img src="assets/culture.webp"></div>'
let tag='',s,match,ips=[],last='',busy=false,draft='',target=-1,oldPK='',base=location.href.split('#')[0]
onhashchange=()=>location.reload()
async function api(p,signal){
 if(demo&&navigator.locks)return navigator.locks.request('sing-table',()=>requestState(p))
 return requestState(p,signal)
}
async function requestState(p,signal){
 const r=await deskQuery('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({tag,...p,key}),signal})
 const a=await r.json()
 if(a.error)throw Error(a.error)
 return a
}
const sync=window.stageRequests(async(p,signal)=>{
 busy=true
 try{
  const a=await api(p,signal)
  if(signal?.aborted)return
  notice.hidden=true
  if(a.same)return
  if(p.op==='vote'&&a.voteError){
   edits.delete(p.i);last=''
  }
  ips=a.ips||[]
  const fresh=JSON.stringify(a.data)
  if(fresh!==last||match!==a.match){
   if(match!==a.match){edits.clear();target=-1;draft='';chosen=0;resetTools()}
   if(p.op==='pk'||p.op==='close'){draft='';target=-1}
   s=a.data;match=a.match
   if(dlg.open&&$('finalPublish')&&(s.pk?.public||!s.pk))dlg.close()
   const role=s.keys?'admin':s.judge?'judge':'screen'
   document.body.className=role
   if(role==='screen'){screenView();fitNames();stageReady()}
   else if(role==='admin'){control();refreshInvites()}
   else judge()
   last=fresh
  }
  tag=a.tag||''
  if(p.op==='vote'&&a.voteError)alert(a.voteError)
  if(p.op==='rotateJudge'){if(dlg.open)dlg.close();openJudgeAccess()}
  if(p.op==='clearScores')popup('评分已重置','<p>所有分数和踢馆记录已清空，原评委入口可继续使用。</p>')
 }catch(e){
  if(signal?.aborted)return
  if(p.op==='vote'&&edits.has(p.i)){
   tag=''
   if(/入口已失效/.test(e.message)){
    window.stageInviteClosed=true;edits.clear();app.replaceChildren();last='';s=null
   }else{
    edits.get(p.i).status='待重试'
    judge()
   }
   notice.hidden=false;notice.textContent=e.message
   return
  }
  if(p.op==='clearScores'){tag='';popup('重置未确认','<p>'+esc(e.message)+'</p><p>请核对后台最新评分状态。</p>')}else if(p.op==='publish'){tag='';popup('暂未公布','<p>'+esc(e.message)+'</p>')}else if(p.op)alert(e.message+'。请核对页面状态。')
  else{if(/入口已失效/.test(e.message)){window.stageInviteClosed=true;app.innerHTML='';last='';s=null;edits.clear();if(dlg.open)dlg.close()}notice.hidden=false;notice.textContent=window.isStagePhone||/入口/.test(e.message)?e.message:'连接中断，正在重连…'}
 }finally{busy=false}
})
function send(op,params={},question){
 const p={op,match,rev:s.rev,...params}
 if(!question||confirm(question))sync(p)
}
function stageSong(r,cls){
 const t=r.song?.trim()
 if(!t||/^(待确认|待定|选曲待定|未确认|暂无|待补充|待填写|待公布|未定|暂无歌曲|[-—]+)$/.test(t))return ''
 return '<div class="'+cls+'">'+track(r)+'</div>'
}
function screenView(){
 const m=s.pk
 if(m){
  const phase=m.id+(m.out||'')
  if(phase+JSON.stringify([m.guest,m.defender])===oldPK)return
  oldPK=phase+JSON.stringify([m.guest,m.defender])
  const card=(r,guest)=>`<div class="side ${guest?'challenger':'defender'}"><small>${guest?'踢馆选手':'守擂方'}</small>${face(r)}<div>${esc(r.name)}</div>${stageSong(r,'track')}</div>`
  const won=m.out==='踢馆成功'
  const cards=m.out?card(won?m.guest:m.defender,won):card(m.guest,true)+'<strong>PK</strong>'+card(m.defender,false)
  app.innerHTML=`${logo}${brand}<section class="duel${m.out?' outcome':''}"><div class="burst"></div><h1>${m.out||'踢馆挑战'}</h1><div class="versus">${cards}</div></section>`
  return
 }
 oldPK=''
 if(s.results){
  const rows=s.rows.slice(),n=rows.length
  const label=r=>(r.tied?'并列第 '+r.rank+' 名':s.podium?awardLabels[r.rank-1]:'第 '+r.rank+' 名')
  const flip=r=>r.name&&r.rank===s.latest?' turning':''
  const blank='<div class="veil">✦</div>'
  const info=r=>face(r)+'<div class="who"><div>'+esc(r.name)+'</div>'+stageSong(r,'piece')+'</div><strong>'+r.score+'</strong>'
  const item=r=>`<div class="entry${flip(r)}">${r.name?'<i>'+label(r)+'</i>'+info(r):blank}</div>`
  const card=r=>`<section class="awardCard award${r.rank||0}${flip(r)}">${r.name?'<b>'+label(r)+'</b>'+info(r)+'<div class="winnerPet"></div>':blank}</section>`
  if(s.podium&&n===3)[rows[0],rows[1]]=[rows[1],rows[0]]
  const cols=s.podium?(n<=4?n:Math.ceil(n/2)):n<=7?1:2
  const lines=Math.ceil(n/cols)
  app.innerHTML=logo+brand+`<div class="awardStage"><header><h1>${esc(s.eventName)}</h1><b>${s.podium?'三强揭晓':'决赛揭晓'}</b></header><div class="${s.podium?'awardDeck':'board finalList'}" style="--n:${lines};--cols:${cols};--scale:${Math.min(1,3/cols,1/lines)}">${rows.map(s.podium?card:item).join('')}</div></div>`
  return
 }
 const count=Math.ceil(s.rows.length/2)
 app.innerHTML=`${logo}${brand}<div class="stage"><header><h1>${esc(s.eventName)}</h1><b>${s.full?"全榜成绩":"实时评分榜"}</b></header>
 <div class="board" style="--n:${Math.max(count,4)}">${s.rows.map((r,i)=>`<div class="entry ${s.live===i?'live':''}"><i>${num(r.no-1)}</i>${face(r)}<div class="boardName"><div style="font-size:${Math.min(1,4.4/r.name.length)}em">${esc(r.name)}${r.promoted?'<small class="stagePromoted">踢馆晋榜</small>':''}</div>${stageSong(r,'song')}</div><strong class="${r.score==='??.??'?'pending':''}">${r.score}</strong></div>`).join('')}</div>
 <footer>按出场顺序展示</footer></div>`
}
document.addEventListener('dblclick',()=>{if(document.body.className==='screen')document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()})
const portraits=Object.create(null)
function track(r){return !r.song||r.song==='待确认'?'待确认':'《'+esc(r.song)+'》'}
// Original photo width, face center x/y and crop width in preview pixels.
const frames=Object.create(null)
function face(r){
 const frame=!r.photo&&frames[r.name.replace(/\s/g,'').replaceAll('／','/')]
 let crop=''
 if(frame){
  const [w,x,y,size]=frame
  crop='style="position:absolute;width:'+100*w/size+'%;height:auto;max-width:none;left:'+(50-100*x/size)+'%;top:'+(50-100*y/size)+'%;"'
 }
 const photo=r.photo??portraits[r.name.replace(/\s/g,'').replaceAll('／','/')]
 return `<span style="position:relative" class="face ${/[／/]/.test(r.name)?'duo':''}">${photo?`<img ${crop} src="${esc(photo)}" alt="">`:esc(Array.from(r.name)[0])}</span>`
}
function singer(r,i){
 return `<i>${num(i)}</i>${face(r)}<div class="singer"><b>${esc(r.name)}</b>${r.guest?'<small class="badge">踢馆选手</small>':''}<div class="song">${track(r)}</div></div>`
}
const edits=new Map()
function saveStatus(){
 const t=$('saveStatus')
 if(!t)return
 const all=[...edits.values()]
 t.textContent=all.some(x=>x.status==='分数无效')?'请修正标出的无效分数':all.some(x=>x.status==='保存中')?'保存中…':all.length?'有分数尚未保存':s.rows.some(r=>r.score!=null)?'已填分数均已保存':''
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&s?.judge)for(const [i] of edits)$('pt'+i)?.onblur?.()
})
function judge(){
 const active=document.activeElement,focus=active?.id,caret=active?.selectionStart
 if(focus?.startsWith('pt'))active.onblur=null
 const done=s.rows.filter(r=>!r.excluded&&r.score!=null).length
 app.innerHTML=`<div class="phone sheet">${brand}<h1>${esc(s.eventName)}</h1><section>${pet}<b>尊敬的${esc(s.judge)}${s.judge.startsWith('评委')?'':'评委'}老师</b>
 <p class="kind">请核对姓名，逐项确认评分是否已保存</p><p>已填 ${done} / ${s.rows.filter(r=>!r.excluded).length}　满分 100 分，最多两位小数</p>
 ${s.testing?'<p class="kind">投屏测试中，评分已暂停</p>':''}<p class="hint">停止输入 1.5 秒或切换分数格即保存，未上场请留空</p>
 <div class="scorehead"><span>出场选手</span><span>我的评分</span></div>
 ${s.rows.map(r=>`<div class="scoreline ${r.guest?'guest':''}">${singer(r,r.i)}<div class="cell"><input aria-label="${esc(r.name)}的评分" id="pt${r.i}" inputmode="decimal" enterkeyhint="next" autocomplete="off" placeholder="—" maxlength="6" ${r.locked?'disabled':''}><small id="ok${r.i}"></small></div></div>`).join('')}
 <button type="button" id="flushScores">确认保存已填分数</button><p id="saveStatus" role="status"></p></section></div>`
 $('flushScores').onmousedown=e=>e.preventDefault()
 $('flushScores').onclick=()=>{
  for(const [i] of edits)$('pt'+i)?.onblur?.()
  saveStatus()
 }
 for(const [pos,r] of s.rows.entries()){
  const el=$('pt'+r.i),note=$('ok'+r.i),d=edits.get(r.i)
  if(d&&(r.locked||r.version!==d.version)){
   edits.delete(r.i)
   if(!r.locked&&r.score!==Math.round(Number(d.value.replace(/[。．,，]/g,'.'))*100))alert(r.name+' 的评分已更新，请核对。')
  }
  const saved=r.score==null?'':(r.score/100).toFixed(2)
  function display(){
   const entry=edits.get(r.i)
   note.textContent=entry?entry.status:r.excluded?'本曲已屏蔽':r.locked?'已锁定':saved?'✓ 已保存':'待评分'
   note.className=entry?'dirty':saved?'good':''
   scoreRetry(note,el,r,entry)
  }
  el.value=edits.get(r.i)?.value??saved;el.readOnly=edits.get(r.i)?.status==='保存中';display()
  el.oninput=()=>{
   if(el.value===saved)edits.delete(r.i)
   else edits.set(r.i,{value:el.value,version:r.version,status:'未保存'})
   display();saveStatus()
   const item=edits.get(r.i)
   if(item&&el.value.trim())setTimeout(()=>{
    if(edits.get(r.i)===item&&item.status==='未保存')$('pt'+r.i)?.onblur?.()
   },1500)
  }
  el.onfocus=()=>el.select()
  el.onblur=()=>{
   const change=edits.get(r.i)
   if(!change||change.status==='保存中')return
   const score=el.value.trim().replace(/[。．,，]/g,'.')
   if(!score){edits.delete(r.i);el.value=saved;display();saveStatus();return}
   if(!/^\d{1,3}(\.\d{1,2})?$/.test(score)||+score>100){change.status='分数无效';display();saveStatus();return}
   if(Math.round(+score*100)===r.score){edits.delete(r.i);el.value=saved;display();saveStatus();return}
   change.status='保存中';el.readOnly=true;display();saveStatus()
   send('vote',{i:r.i,version:r.version,score})
  }
  el.onkeydown=e=>{
   if(e.key==='Enter'){
    e.preventDefault()
    const next=s.rows.slice(pos+1).find(x=>!x.locked)
    if(next)$('pt'+next.i).focus();else el.blur()
   }
  }
 }
 saveStatus()
 if(focus?.startsWith('pt')&&$(focus)&&!$(focus).disabled){
  $(focus).focus({preventScroll:true})
  if(caret!=null)$(focus).setSelectionRange(caret,caret)
 }
}
function btn(label,action,c='',disabled=false){return `<button class="${c}" onclick="${action}" ${disabled?'disabled':''}>${label}</button>`}
function ruleName(){
 return s.rule==='trim'?'决赛 · 去掉一个最高分和一个最低分':'普通均分'
}
function ruleOptions(){
 return '<div class="rules"><label>计分规则<select id="rule"><option value="mean">普通均分 · 全部有效评分</option><option value="trim" '+(s.rule==='trim'?'selected':'')+'>决赛 · 去掉一个最高分和一个最低分</option></select></label>'+
 '<p>去高低分至少需 3 位有效评委。启用后固定规则，缺分不计最终成绩。</p>'+
 '<label><input type="checkbox" '+(s.hideAll?'checked':'')+' id="hideAll"> 实时榜完全隐藏分数</label>'+
 '<label><input type="checkbox" '+(s.showAllFinal?'checked':'')+' id="allFinal"> 揭晓时也显示第四名以后的得分</label></div>'
}
function detail(r,i){
 const locked=r.locked||stageHolding(s)||s.testing
 const parts=s.judges.map((j,x)=>{
  const reason=r.excluded?.[x]
  let tools=''
  if(!locked){
   if(!reason&&r.v[x]!=null)tools+=btn('退回',"send('return',{j:"+x+",i:"+i+",version:"+(r.ver?.[x]||0)+"},'退回该评委的这一格分数？')",'text')
   tools+=btn(reason?'恢复':'屏蔽','reviewExclusion('+i+','+x+')','text')
  }
  return '<div class="line reviewRow '+(reason?'excluded':'')+'"><span>'+esc(j)+'</span><b>'+(r.v[x]==null?'待填':fmt(r.v[x]))+'</b><div>'+tools+'</div>'+(reason?'<small>本曲已屏蔽 · '+esc(reason)+'</small>':'')+'</div>'
 })
 return '<div class="detail"><h3>'+esc(r.name)+'<em>'+(avg(r,s)==null?progress(r,s)+' 已交':fmt(avg(r,s))+' 分')+'</em></h3>'+parts.join('')+'</div>'
}
function reviewExclusion(i,j){
 const r=s.rows[i],exclude=!r.excluded?.[j],verb=exclude?'屏蔽':'恢复'
 const snapshot={i,j,version:r.ver?.[j]||0,exclude,match}
 const score=r.v[j]==null?'尚未提交':fmt(r.v[j])+' 分'
 const disabled=exclude&&validVotes(r,s).eligible.length<=(s.rule==='trim'?3:1)
 popup('仅'+verb+'本曲评分','<h3>'+esc(r.name)+'　·　'+esc(s.judges[j])+'</h3><p>原始分数　'+score+'</p>'+
  (disabled?'<p>本曲至少需保留 '+(s.rule==='trim'?3:1)+' 位有效评委，不能再屏蔽。</p>':
  (exclude?'<p>保留原始分，暂停收取该格。此评委在其他曲目的评分不变。</p><label>屏蔽原因<input id="reason" maxlength="100" placeholder="请记录现场裁定原因"></label>':'<p>原因为「'+esc(r.excluded[j])+'」。恢复后重新计入，若未交分则需等候该评委补交。</p>')+
  '<button id="confirmExclusion">确认'+verb+'</button>'))
 if(disabled)return
 $('confirmExclusion').onclick=()=>{
  const reason=$('reason')?.value.trim()
  if(exclude&&!reason){$('reason').focus();return}
  dlg.close()
  send('exclusion',{...snapshot,reason})
 }
}
function auditCSV(rows){
 rows.push([],['计分规则',ruleName()],['实时榜',s.hideAll?'完全隐藏':'部分隐藏'],['揭晓得分',s.showAllFinal?'全部名次':'仅前三名'])
 if(s.audit?.length){
  rows.push([],['处理时间','操作','选手','评委','当时原始分','屏蔽原因'])
  for(const e of s.audit)rows.push([new Date(e.at).toLocaleString('zh-CN',{hour12:false}),e.excluded?'屏蔽':'恢复',s.rows[e.i].name,s.judges[e.j],e.score==null?'未交':fmt(e.score),e.reason])
 }
}

let chosen=0,toolsOpen=false,reviewing=false
function resetTools(){toolsOpen=reviewing=false}
function scoreTools(open){
 toolsOpen=open
 $('scoreTools').hidden=!open
 $('toggleScoreTools').setAttribute('aria-expanded',open)
}
function reviewTools(open){
 reviewing=open
 $('scoreDetails').classList.toggle('reviewing',open)
 $('toggleReview').setAttribute('aria-expanded',open)
 $('toggleReview').textContent=open?'完成更正':'更正评分'
}
function control(){
 const m=s.pk,selected=target<0?s.rows.findIndex(x=>!x.guest&&!x.locked):target
 const focused=document.activeElement?.id==='challenger',at=focused?$('challenger').selectionStart:0
 const pkOpen=$('pkSetup')?.open
 if(!s.rows[chosen])chosen=0
 app.innerHTML=`<nav>${brand}<div><h2>评分管理</h2>${demo?'单机演练':'现场控台 · 仅工作人员可见'}</div>
 ${s.testing?btn('结束测试并清空测试分数','toggleTest()','pink'):btn('导入节目','loadCast()','light')+btn('名单设置','setup()','light')}
 <button type="button" id="judgeAccess">评委入口</button>${btn('导出成绩','csv()','light')}
 <button type="button" class="light" id="toggleScoreTools" aria-expanded="false" aria-controls="scoreTools" ${s.testing||s.sealedAt?'hidden':''}>测试与重置</button>
 <div id="scoreTools" hidden>
 ${btn('投屏效果测试','toggleTest()','light')+btn('单独重置评委','selectJudge()','light')}
 <button type="button" id="clearScores">重置评分</button>
 </div></nav>
 ${s.testing?'<section class="testFlag">投屏测试中 · 正式评分暂停</section>':''}${stagePanel()}<div class="grid"><section><h2>实时评分总表 <small>${s.rows.filter(x=>avg(x,s)!=null).length} / ${s.rows.length} 已完成</small></h2>
 <p><b>${ruleName()}</b> · ${s.hideAll?"完全隐藏":"部分隐藏"}<br>点选节目核对评分。缺分时显示已交人数与有效评委数。</p>
 ${lineup(s).map(i=>{const x=s.rows[i];return `<div class="line pick ${x.guest?'guest':''} ${chosen===i?'focus':''}" data-row="${i}" tabindex="0">${singer(x,i)}${chosen===i&&!s.sealedAt?btn('资料',`event.stopPropagation();editProfile(${i})`,'text'):''}<b>${avg(x,s)==null?progress(x,s):fmt(avg(x,s))}</b></div>`}).join('')}</section>
 <div><section id="scoreDetails"><h2>${m?'踢馆对决':'评分明细'}<button id="toggleReview" class="text right" aria-expanded="false" aria-controls="scoreRows">更正评分</button></h2><div id="scoreRows">
 ${m?[m.ci,m.index].map(i=>detail(s.rows[i],i)).join('')+`<p>${s.out?(m.public?'大屏已公布 · ':'仅后台 · ')+s.out:missingScores()}</p>${m.public?btn('返回评分榜',"finishPK()"):'<button id="reviewPK" type="button" class="pink">'+(s.out?'确认公布结果':'核对缺分')+'</button>' +btn('取消对决',"finishPK()",'light')}`:detail(s.rows[chosen],chosen)}</div></section>
 ${m||s.sealedAt||stageHolding(s)?'':`<section><details id="pkSetup" ${pkOpen?'open':''}><summary>发起踢馆</summary><label>踢馆方<input id="challenger" list="pool" value="${esc(draft)}" oninput="draft=this.value" placeholder="选择或输入踢馆者姓名" maxlength="32"></label><datalist id="pool">${s.rows.filter(x=>x.guest&&!x.locked).map(x=>`<option value="${esc(x.name)}">`).join('')}</datalist>
 <label>守擂方<select id="defender" onchange="target=+this.value">${s.rows.map((x,i)=>x.guest||x.locked?'':`<option value="${i}" ${selected===i?'selected':''}>${num(i)}　${esc(x.name)}</option>`).join('')}</select></label><p>沿用总表中双方已填成绩。平分守擂成功。</p>${btn('大屏切入 PK','challenge()','pink',selected<0)}</details></section>`}
 ${s.history.length?`<section><h2>踢馆记录</h2>${s.history.map(h=>`<p>${h.rows.map(x=>esc(x.name)+' '+fmt(avg(x,s))).join(' PK ')} · ${h.out}</p>`).join('')}</section>`:''}</div></div>`
 if(m&&!m.public)$('reviewPK').addEventListener('click',publishPK)
 for(const row of app.querySelectorAll('[data-row]')){
  row.onclick=()=>{chosen=+row.dataset.row;resetTools();control()}
  row.onkeydown=e=>{
   if(e.target!==row||!['Enter',' '].includes(e.key))return
   e.preventDefault();row.click()
   app.querySelector('.pick.focus')?.focus({preventScroll:true})
  }
 }
 scoreTools(toolsOpen&&!s.testing&&!s.sealedAt)
 $('toggleScoreTools').onclick=()=>scoreTools(!toolsOpen)
 $('scoreTools').addEventListener('click',e=>{if(e.target.closest('button'))scoreTools(false)})
 $('toggleReview').hidden=!!s.sealedAt||!app.querySelector('.reviewRow button')
 reviewTools(reviewing&&!$('toggleReview').hidden)
 $('toggleReview').onclick=()=>reviewTools(!reviewing)
 $('clearScores').addEventListener('click',reviewClearScores)
 $('judgeAccess').addEventListener('click',openJudgeAccess)
 if(s.sealedAt)readonlyScore()
 if(focused&&$('challenger')){$('challenger').focus();$('challenger').setSelectionRange(at,at)}
}
const awardLabels=['冠军','亚军','季军']
function stagePanel(){
 const t=s.stage,board=finalBoard(s),missing=board.filter(x=>x.value==null).length
 const label=!t?'进入揭晓界面':!t.left?'已全部揭晓':t.left===t.cut&&!t.top?'进入三强专场':t.left===(t.top?t.cut:t.order.length)?'揭晓':'揭晓下一组'
 const note=s.pk?'请结束当前对决':board.length<3?'至少需要三组选手才能揭晓':missing?'还差 '+missing+' 组评分，收齐后可揭晓':!t?'共 '+board.length+' 组上榜，含踢馆成功选手':t.left?'还有 '+t.left+' 组选手未揭晓':'冠军已揭晓'
 const canReveal=!s.pk&&!missing&&board.length>=3&&t?.left!==0
 return `<section class="stageTools"><div><strong>决赛公示</strong><p>${note}</p></div><div class="stageActions">${canReveal?btn(label,'reviewStage()','pink'):''}${t?btn('回退一步',"send('rewind')",'light')+btn('恢复隐藏分数',"send('maskBoard',{},'结束揭晓并返回隐藏分数的评分榜？')",'light'):''}</div></section>`
}
let castProfiles=[]
async function loadCast(){
 try{
  const data=await api({cast:true})
  if(!data.cast?.length)return alert('请先在活动流程中添加「节目」页，并填写参与人员的姓名或团队名。')
  setup();castProfiles=data.cast
  $('ns').value=data.cast.map(r=>r.name).join('\n')
  $('gs').value=''
  $('ns').closest('label').insertAdjacentHTML('beforebegin','<p>已从节目页读取参与人员、节目名和首张照片。确认新建会清空本场分数并重发评委入口。</p>')
 }catch(e){alert(e.message)}
}
function reviewStage(){
 if(s.stage)return send('advance')
 const board=awardedScores(s)
 if(!board.some((x,i)=>board[i-1]?.value===x.value))return send('startReveal')
 const rev=s.rev
 popup('核对同分名次','<p>可保留并列，或在同分组内调整顺序后确定独立名次。</p><div id="ordered"></div><button id="ties" class="light">保留并列</button><button id="manual">按此顺序揭晓</button>')
 function paintOrder(){
  $('ordered').replaceChildren(...board.map((row,i)=>{
   const el=document.createElement('p')
   el.textContent=(i+1)+'　'+s.rows[row.i].name+'　'+fmt(row.value)+'　'
   if(board[i-1]?.value===row.value){
    const b=document.createElement('button')
    b.textContent='上移';b.onclick=()=>{[board[i],board[i-1]]=[board[i-1],row];paintOrder()};el.append(b)
   }
   return el
  }))
 }
 paintOrder()
 for(const id of ['manual','ties'])$(id).onclick=()=>{dlg.close();send('startReveal',{rev,order:id==='manual'?board.map(r=>r.i):undefined})}
}

function toggleTest(){
 if(s.testing)send('endTest',{},'清空全部测试评分及测试进度，恢复测试前的正式现场？')
 else send('startTest')
}
function selectJudge(){
 const rev=s.rev,game=match
 popup('单独重置评委','<p>选中后只清空该评委的整列评分，二维码不变。</p>'+s.judges.map((name,j)=>`<button class="light" data-clear="${j}">${esc(name)} · 已填 ${s.rows.filter(r=>r.v[j]!=null).length} 项</button>`).join(''))
 dlg.querySelectorAll('[data-clear]').forEach(b=>b.onclick=()=>{
  const j=+b.dataset.clear
  if(confirm('确认清空 '+s.judges[j]+' 的所有评分？其余评委分数保留。'+(s.history.some(h=>h.public)||s.pk?.public?'已公布的踢馆结果将撤回，补分后需重新发起并公布。':'')+(s.stage?'将退出揭晓。':''))){
   dlg.close();send('clearJudge',{j,rev,match:game})
  }
 })
}
function missingScores(){
 return [s.pk.ci,s.pk.index].map(i=>{
  const row=s.rows[i],names=s.judges.filter((_,j)=>!row.excluded?.[j]&&row.v[j]==null)
  return names.length?esc(row.name)+' 还缺 '+names.map(esc).join('、')+' 的评分':''
 }).filter(Boolean).join('<br>')
}
async function publishPK(){
 if(!s.pk||s.pk.public)return
 const id=s.pk.id,game=match
 try{
  const a=await api({tag:undefined})
  if(!a.same&&a.match===game&&a.data.pk?.id===id&&!a.data.pk.public){
   s=a.data;last=JSON.stringify(s);tag=a.tag||'';control()
  }else if(!a.same){tag='';return}
 }catch{popup('无法核对最新评分','<p>请检查连接后重试，尚未公布。</p>');return}
 if(game!==match||s.pk?.id!==id||s.pk.public)return
 const missing=missingScores()
 if(missing||!s.out){
  popup('本场评分尚未收齐','<p>'+missing+'</p><button id="retryPair">重新核对</button>')
  $('retryPair').onclick=()=>{dlg.close();publishPK()}
  return
 }
 const snapshot=JSON.stringify(s.pk.rows)
 const rows=[s.pk.ci,s.pk.index].map((i,n)=>'<p>'+(n?'守擂方':'踢馆方')+'　'+esc(s.rows[i].name)+'　'+fmt(avg(s.rows[i],s))+' 分</p>').join('')
 popup('确认公布结果',rows+'<h2>'+s.out+'</h2><p>大屏只显示胜负。公布后双方评分将锁定。</p><button class="pink" id="finalPublish" type="button">立即公布</button>')
 $('finalPublish').onclick=()=>{
  if(game!==match||id!==s.pk?.id||s.pk.public||snapshot!==JSON.stringify(s.pk.rows)){
   dlg.close();popup('评分有变化','<p>请重新核对后再公布。</p>');return
  }
  $('finalPublish').disabled=true
  dlg.close()
  send('publish',{pk:id,snapshot})
 }
}
function finishPK(){send('close',{pk:s.pk.id,published:s.pk.public},s.pk.public?'':'取消本次踢馆？双方分数会保留。')}
function editProfile(i){
 const r=s.rows[i],id=match
 let photo=r.photo
 popup((r.guest?'踢馆选手 · ':'选手 · ')+esc(r.name),`<div id="portrait">${face(r)}</div><label>头像<input type="file" id="pic" accept="image/*"></label><button id="clearPic" class="light">移除头像</button><label>选曲<input id="song" maxlength="60" value="${esc(r.song||'待确认')}" placeholder="填写歌名，无需书名号"></label><button id="savePic">保存资料</button>`)
 const save=$('savePic'),area=$('portrait')
 $('clearPic').onclick=()=>{photo='';$('pic').value='';area.innerHTML=face({...r,photo})}
 $('pic').onchange=async e=>{
  const f=e.target.files[0];if(!f)return
  save.disabled=true
  try{
   const img=await createImageBitmap(f),canvas=document.createElement('canvas'),w=Math.min(img.width,img.height)
   canvas.width=canvas.height=256
   canvas.getContext('2d').drawImage(img,(img.width-w)/2,(img.height-w)/2,w,w,0,0,256,256)
   photo=canvas.toDataURL('image/jpeg',.83);img.close()
   area.innerHTML=face({...r,photo})
  }catch{alert('无法读取照片，请选择 JPG 或 PNG 图片')}
  finally{save.disabled=false}
 }
 save.onclick=()=>{if(match===id)send('profile',{i,photo,song:$('song').value});dlg.close()}
}
function challenge(){
 const i=+$('defender').value,name=$('challenger').value.trim()
 send('pk',{i,name},`${name} 踢馆 ${s.names[i]}，立即切换投屏？`)
}
function popup(title,body){
 dlg.innerHTML=btn('关闭','dlg.close()','light right')+'<h2>'+title+'</h2>'+body
 dlg.showModal()
}
function setup(){castProfiles=[];
 popup('新建场次',`<p>每行一人，按出场顺序。踢馆选手请单独填写，确定对阵后自动排到守擂者后面。</p><div class="pair"><label>常规选手（1–16 人）<textarea id="ns" rows="10">${esc(s.names.join('\n'))}</textarea></label><label>评委（1–20 人）<textarea id="js" rows="10">${esc(s.judges.join('\n'))}</textarea></label></div><label>踢馆选手（选填，每行一位，最多 16 人）<textarea id="gs" rows="4">${esc(s.rows.filter(x=>x.extra).map(x=>x.name).join('\n'))}</textarea></label>${ruleOptions()}<p>新场次会清空当前得分，所有评委需要重新扫码。请先导出旧成绩。</p>${btn('启用新名单','resetGame()','pink')}`)
}
function reviewClearScores(){
 const rev=s.rev,game=match
 const count=s.rows.reduce((n,r)=>n+Object.keys(r.v).length,0)
 popup('重置本场评分？',`<p>将清空 <b>${count}</b> 条评分、均分和 <b>${s.history.length}</b> 条踢馆记录，解除锁定。${s.pk?'当前 PK 也会结束。':''}投屏将返回初始评分榜。</p>
 <p>同时清除单曲屏蔽与处理记录。保留计分规则、名单、头像、歌曲和评委入口。重置前自动备份。</p>
 <button type="button" id="abortClear" class="light" autofocus>取消</button>
 <button type="button" id="csvBeforeClear" class="light">导出成绩</button>
 <button type="button" id="doClear" class="pink">确认重置评分</button>`)
 $('abortClear').onclick=()=>dlg.close()
 $('csvBeforeClear').onclick=csv
 $('doClear').onclick=()=>{
  $('doClear').disabled=true;dlg.close()
  if(rev!==s.rev||match!==game){popup('未重置','<p>场次或评分已更新，请重新核对。</p>');return}
  send('clearScores',{rev,match:game})
 }
}
function resetGame(){
 if($('rule').value==='trim'&&$('js').value.split('\n').filter(t=>t.trim()).length<3){alert('去高低分至少需要 3 位评委');return}
 if(!confirm('确认按「'+$('rule').selectedOptions[0].textContent+'」新建场次并清空本场评分？'))return
 send('reset',{names:$('ns').value,judges:$('js').value,guests:$('gs').value,profiles:castProfiles,rule:$('rule').value,hideAll:$('hideAll').checked,showAllFinal:$('allFinal').checked})
 dlg.close()
}
// Used only by the web edition's authenticated manager frame.
let displayedInvites=''
function openJudgeAccess(){
 popup('独立评委入口','<p id="inviteMessage"></p><div id="inviteTools"></div><div id="codes"></div>')
 displayedInvites=''
 refreshInvites()
}
function rotateJudge(j){
 if(!confirm('确认更换「'+s.judges[j]+'」的二维码？此评委的旧链接将失效，已交分数保留。'))return
 dlg.close();send('rotateJudge',{j})
}
function refreshInvites(){
 const codes=$('codes')
 if(!dlg.open||!codes||!s.keys)return
 const key=JSON.stringify([s.mobileState,s.mobileLinks,s.keys])
 if(key===displayedInvites)return
 displayedInvites=key
 codes.replaceChildren()
 const tools=$('inviteTools')
 tools.replaceChildren()
 const add=(slot,label,action)=>{
  const b=document.createElement('button')
  b.type='button';b.className='light';b.textContent=label;b.onclick=action
  slot.append(b)
  return b
 }
 const ready=s.mobileState==='online'
 $('inviteMessage').textContent=ready?'每位评委只扫自己的码。可用手机流量或 Wi-Fi，入口请单独发送给本人。':
  s.mobileState==='off'?'开启手机连接后，每位评委都会有自己的二维码。也可在本机单独录入。':
  s.mobileState==='retry'?'手机连接中断，正在重连。已保存的分数会保留。':'正在准备手机入口…'
 if(s.mobileState==='off')add(tools,'开启手机连接',async()=>{
  await window.parent.enableStagePhones?.()
  sync()
 })
 s.keys.forEach((local,i)=>{
  const row=document.createElement('div'),title=document.createElement('b')
  title.textContent=s.judges[i];row.append(title)
  const url=s.mobileLinks?.[i]
  if(url){
   const canvas=document.createElement('canvas')
   canvas.setAttribute('aria-label',s.judges[i]+'的专属评分二维码')
   row.append(canvas)
   QR.toCanvas(canvas,url,{width:224,margin:4})
   const anchor=document.createElement('a')
   anchor.href=url;anchor.target='_blank';anchor.rel='noopener noreferrer';anchor.textContent='打开专属评分页'
   row.append(anchor)
   const copy=add(row,'复制专属链接',async()=>{
    try{await navigator.clipboard.writeText(url);copy.textContent='已复制';setTimeout(()=>copy.textContent='复制专属链接',1600)}
    catch{prompt('请复制此评委的专属链接',url)}
   })
   add(row,'保存二维码',async()=>{
    const canvas=document.createElement('canvas')
    await QR.toCanvas(canvas,url,{width:1080,margin:4})
    const a=document.createElement('a')
    a.href=canvas.toDataURL('image/png');a.download='评委入口-'+s.judges[i]+'.png';a.click()
   })
   add(row,'更换二维码',()=>rotateJudge(i))
  }else if(ready){
   const note=document.createElement('small')
   note.textContent='正在生成新码…';row.append(note)
  }
  add(row,'本机录入',()=>{
   const win=window.open('./index.html?v=0.8.1-preview.1-web.4#'+local,'_blank','popup,width=520,height=810')
   if(!win)alert('请允许控台打开本机评委窗口')
  })
  codes.append(row)
 })
}

function csv(){
 let rows=[['环节','选手','选曲','均分',...s.judges,'结果']]
 function add(r,t,out=''){rows.push([t,r.name,s.rows.find(x=>x.name===r.name)?.song||'待确认',fmt(avg(r,s)),...s.judges.map((_,i)=>(r.excluded?.[i]?'已屏蔽 ':'')+(r.v[i]==null?'未交':fmt(r.v[i]))),out])}
 lineup(s).forEach(i=>add(s.rows[i],s.rows[i].guest?'踢馆选手':num(i)))
 ;[...s.history,...(s.pk?[s.pk]:[])].forEach((h,i)=>h.rows.forEach((r,j)=>add(r,'PK '+(i+1)+(j?' 守擂':' 踢馆'),h.out||s.out||'待收齐')))
 const ranked=s.stage?.order?s.stage:s.lastRanking;if(ranked){rows.push([],['最终名次','选手','选曲','均分']);ranked.order.forEach((idx,i)=>{const r=s.rows[idx];rows.push([ranked.ranks[i],r.name,r.song,fmt(avg(r,s))])})}
 auditCSV(rows)
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(v=>'"'+String(v).replace(/^[=+\-@]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n')],{type:'text/csv'}))
 a.download='比赛评分明细.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
// Only a transport failure leaves a draft to retry. A confirmed refusal
// comes with the current server snapshot and is handled separately in sync().
function scoreRetry(note,el,row,entry){
 if(entry?.status!=='待重试')return
 const b=document.createElement('button')
 b.type='button';b.className='scoreRetry'
 b.textContent='未保存 · 重试'
 b.setAttribute('aria-label','重试保存'+row.name+'的评分')
 b.onmousedown=e=>e.preventDefault()
 b.onclick=()=>{
  if(edits.get(row.i)!==entry||entry.status!=='待重试'||el.disabled||el.readOnly)return
  // Reuse the regular validation, original version and in-flight guard.
  el.onblur()
 }
 note.replaceChildren(b)
}
if(window.isStagePhone){
 notice.hidden=false;notice.textContent='正在连接评分控台…'
 const refresh=()=>{if(!document.hidden&&!window.stageInviteClosed)sync()}
 window.addEventListener('online',refresh)
 document.addEventListener('visibilitychange',refresh)
 window.addEventListener('stage-judge-change',refresh)
 function check(){
  if(window.stageInviteClosed)return
  if(!busy)refresh()
  setTimeout(check,window.stagePushActive()?12000:4700)
 }
 setTimeout(check,4700)
}else window.watchStageDesk(()=>sync())
sync()



{
 const query=new URLSearchParams(location.search),custom=document.createElement('style')
 custom.textContent=(query.has('own')?'html,body.screen,html.public body,.public main,#public,body.projection{background:transparent!important}':'')+
  (query.get('logo')==='0'?'.logos{display:none!important}':'')+
  (query.get('brand')==='0'?'.mark{display:none!important}':'')
 document.head.append(custom)
}
async function stageReady(){
 if(window.parent===window||window.firstPaintSent)return
 window.firstPaintSent=true
 await document.fonts.ready
 await Promise.allSettled(Array.from(document.images,img=>img.src?img.decode():null))
 requestAnimationFrame(()=>requestAnimationFrame(()=>parent.postMessage({type:'stage:painted'},'*')))
}

function fitNames(){
 if(!document.body.classList.contains('screen'))return
 for(const el of document.querySelectorAll('header h1,.awardDeck .who')){
  el.style.fontSize=''
  let size=parseFloat(getComputedStyle(el).fontSize)
  const width=el.matches('h1')?innerWidth*.49:el.parentElement.clientWidth*.94
  for(let i=0;i<4&&el.scrollWidth>width+1;i++){
   size*=width/el.scrollWidth
   el.style.fontSize=size+'px'
  }
 }
}
addEventListener('resize',fitNames)

function readonlyScore(){
 for(const b of app.querySelectorAll('button,select,input'))if(b.textContent.trim()!=='导出成绩')b.disabled=true
 const title=app.querySelector('h2')
 if(title)title.textContent='已封存 · 只读'
}
