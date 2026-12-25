const root=document.querySelector('#cardApp')
const storageKey='banban.card.demo.v1'
const freshId=()=>crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('').replace(/^(........)(....)(....)(....)(.*)$/,'$1-$2-$3-$4-$5')
const load=()=>JSON.parse(localStorage.getItem(storageKey)||'null')
let model=load()||{name:'Tim',key:freshId(),policy:'open',requests:{}}
const persist=()=>localStorage.setItem(storageKey,JSON.stringify(model))
persist()
const hash=new URLSearchParams(location.hash.slice(1))
let liveSession=null
const live=hash.get('live')
const external=!!live||hash.has('visit')||hash.has('request')
let page=live||hash.has('visit')?'visit':hash.has('request')?'track':'owner'
let current=hash.get('request'),channel='留言'
const escapeHtml=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const button=(action,title,style='cta')=>'<button class="'+style+'" data-action="'+action+'">'+title+'</button>'
const address=(param,value)=>location.href.split('#')[0]+'#'+param+'='+encodeURIComponent(value)
const requestLink=()=>address('request',current)
const localTime=ms=>new Date(ms-new Date(ms).getTimezoneOffset()*60000).toISOString().slice(0,16)
const display=ms=>new Date(ms).toLocaleString('zh-CN',{month:'long',day:'numeric',weekday:'short',hour:'2-digit',minute:'2-digit'})
function qr(){const q=qrcode(0,'M');q.addData(liveSession?.visit||address('visit',model.key));q.make();return q.createSvgTag(4,16)}
function face(name,description){return '<div class="face"><img src="fluffy.png" alt=""><h1>'+escapeHtml(name)+' 的 banban</h1><small>'+description+'</small></div>'}
function status(r){return {pending:'等待主人回复',proposed:'等待访客确认',confirmed:'双方已确认',declined:'已婉拒'}[r.state]}
function summary(r){return '<section class="panel"><span class="status">'+status(r)+'</span><h1 class="title">'+escapeHtml(r.topic)+'</h1><div class="row"><small>参与人</small><b>'+escapeHtml(model.name)+'、'+escapeHtml(r.guest)+'</b></div><div class="row"><small>预计时长</small><b>'+r.minutes+' 分钟</b></div>'+(r.time?'<p class="times">'+display(r.time)+'</p>':'')+'</section>'}
function input(label,id,value='',type='text',max=60){return '<label>'+label+'<input required id="'+id+'" type="'+type+'" maxlength="'+max+'" value="'+escapeHtml(value)+'"></label>'}
function form(fields,submit){return '<form class="panel">'+fields+'<button class="cta">'+submit+'</button></form>'}
let selectedTime=0,rescheduleId=null
function bookingRules(){return model.booking||{start:13,end:17,minutes:30,buffer:15}}
function availableTimes(except=null){
 const rules=bookingRules(),choices=[]
 for(let day=0;day<14&&choices.length<6;day++){
  const date=new Date()
  date.setDate(date.getDate()+day)
  if(!date.getDay()||date.getDay()===6)continue
  let count=0
  for(let minute=rules.start*60;minute+rules.minutes<=rules.end*60&&count<2;minute+=rules.minutes+rules.buffer){
   date.setHours(0,minute,0,0)
   const start=+date
   if(start<=Date.now())continue
   const busy=Object.values(model.requests).some(r=>r.id!==except&&['confirmed','proposed'].includes(r.state)&&start<r.time+(r.minutes+rules.buffer)*60000&&start+(rules.minutes+rules.buffer)*60000>r.time)
   if(!busy){choices.push(start);count++}
  }
 }
 return choices
}
function visitorSlots(){
 const rules=bookingRules()
 const slots=availableTimes(rescheduleId)
 const cards=slots.map(time=>button('slot:'+time,'<small>'+new Date(time).toLocaleDateString('zh-CN',{weekday:'short',month:'numeric',day:'numeric'})+'</small><b>'+new Date(time).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false})+'</b>','slot')).join('')
 return '<section class="bookingHero"><img src="fluffy.png" alt=""><small>私人预约助手</small><h1>和 '+escapeHtml(model.name)+' 约个时间</h1><p>'+rules.minutes+' 分钟 · 一对一会面</p></section><section class="panel"><h2>选个方便的时间</h2><small>你的当地时间 · '+escapeHtml(Intl.DateTimeFormat().resolvedOptions().timeZone)+'</small><div class="slotGrid">'+(cards||'近期暂无可选时间')+'</div></section>'+button('assistant','时间都不合适？告诉 banban','soft')+button('message','直接留言','link')
}
function ruleFields(){
 const r=bookingRules()
 const pick=(name,id,values,current,suffix)=>'<label>'+name+'<select id="'+id+'">'+values.map(v=>'<option value="'+v+'" '+(v===current?'selected':'')+'>'+v+suffix+'</option>').join('')+'</select></label>'
 return '<h2>工作日可约时段</h2><div class="ruleGrid">'+pick('开始','startHour',Array.from({length:24},(_,i)=>i),r.start,' 点')+pick('结束','endHour',Array.from({length:24},(_,i)=>i+1),r.end,' 点')+pick('每次会面','slotMinutes',[15,20,30,45,60],r.minutes,' 分钟')+pick('会面间隔','slotBuffer',[0,5,10,15,30],r.buffer,' 分钟')+'</div>'
}
const threadKey=()=> 'banban.visitor.thread.'+(live||model.key)
function readThread(){return JSON.parse(sessionStorage.getItem(threadKey())||'[]')}
function appendTurn(who,text,action=''){
 const turns=readThread()
 turns.push({who,text,action})
 sessionStorage.setItem(threadKey(),JSON.stringify(turns))
}
function visitorConversation(){
 const name=escapeHtml(model.name),turns=readThread()
 const messages=turns.map((turn,index)=>'<div class="talkBubble '+(turn.who==='guest'?'mine':'')+'">'+escapeHtml(turn.text)+(index===turns.length-1&&turn.action==='slots'?button('times','看可约时间','talkAction'):index===turns.length-1&&turn.action==='relay'?button('relay','确认转达','talkAction'):'')+'</div>').join('')
 return '<section class="visitorTalk"><div class="talkIdentity"><img src="fluffy.png" alt=""><h1>'+name+' 的 banban</h1><small>私人 AI 助理</small></div><div class="talkLog" role="log"><div class="talkBubble">你好，我是 '+name+' 的私人助理。找 '+name+' 有什么事？</div>'+messages+'</div><div class="talkBottom">'+(!turns.length?'<div class="talkChoices">'+button('chatBook','想约个时间','soft')+button('chatNote','帮我捎句话','soft')+'</div>':'')+'<form id="visitorInput"><input id="visitorWords" required maxlength="500" aria-label="给 banban 发消息" placeholder="和 '+name+' 的 banban 说句话…" autocomplete="off"><button aria-label="发送消息">↑</button></form></div></section>'
}
function visitorSays(words){
 if(!words)return
 const previous=readThread().at(-1)
 appendTurn('guest',words)
 if(words==='帮我捎句话')appendTurn('assistant','好，你想告诉 '+model.name+' 什么？可以在消息里留下你的称呼。','note')
 else if(!live&&previous?.action!=='note'&&/约|见面|喝咖啡|碰面|方便的时间/.test(words))appendTurn('assistant','我可以帮你看看 '+model.name+' 开放的时段。如果时间不合适，也可以留下你的安排。','slots')
 else if(/^(你好|嗨|hi|hello)[！!.。 ]*$/i.test(words))appendTurn('assistant','你好呀。你可以跟我说想约的时间，或者让我给 '+model.name+' 带句话。')
 else appendTurn('assistant','要把你刚才这句话原样留给 '+model.name+' 吗？','relay')
 render()
 document.querySelector('.talkBottom')?.scrollIntoView({block:'nearest'})
}
function ownerBrief(){
 const today=new Date().toDateString()
 const notes=(liveSession?liveSession.notes:(model.notes||[])).filter(n=>new Date(n.time).toDateString()===today)
 const groups=new Map()
 for(const note of notes){
  const sentences=note.text.split(/(?<=[。！？!?；;])|\n/).map(s=>s.trim()).filter(Boolean)
  const lead=sentences.find(s=>/确认|审批|决定|能否|可否|是否|可以吗|请问|[?？]/.test(s))||sentences.find(s=>/合作|项目|报价|预约|周[一二三四五六日]|发票|合同|方案|截止/.test(s))||sentences[0]||note.text
  const category=note.reply?'已回复':/确认|审批|决定|能否|是否|请问|[?？]/.test(lead)?'等你答复':/见面|约|周[一二三四五六日].*方便/.test(lead)?'约见意向':/合作|项目|报价/.test(lead)?'合作线索':'信息更新'
  if(!groups.has(category))groups.set(category,[])
  groups.get(category).push({note,lead})
 }
 const sections=['等你答复','约见意向','合作线索','信息更新','已回复'].filter(key=>groups.has(key)).map(key=>{
  const entries=groups.get(key)
  return '<h3>'+key+' <small>'+entries.length+'</small></h3>'+entries.map(({note,lead})=>'<details class="digestItem"><summary>'+escapeHtml(lead)+'</summary><small>'+display(note.time)+' · 访客原话</small><p>'+escapeHtml(note.text)+'</p>'+(note.reply?'<p>你的回复 · '+escapeHtml(note.reply)+'</p>':liveSession?button('locate:'+note.id,'去回复','link'):'')+'</details>').join('')
 }).join('')
 return '<section class="panel brief"><small>'+new Date().toLocaleDateString('zh-CN',{month:'long',day:'numeric'})+'</small><h2>今日简报</h2><p>'+(notes.length?'收到 '+notes.length+' 条转达'+(liveSession?'，其中 '+notes.filter(n=>!n.reply).length+' 条尚未回复':''):'今天还没有访客转达留言。')+'</p>'+sections+'</section>'
}
function render(){
 const name=escapeHtml(model.name),r=model.requests[current]
 let body='',title='',tools=''
 if(!external)tools=button('owner','我的 banban','link')
 if(page==='owner'){
 title='我的 banban';tools=liveSession?'':button('settings','联系设置','link')
 body='<section class="pass">'+face(model.name,'把我分享给朋友，他们就能来和我聊。')+'<div class="qr">'+qr()+'<small>'+(model.policy==='paused'?'已暂停接收请求':'扫码和我的 banban 聊天')+'</small></div></section>'+button('share','分享我的 banban')+'<div class="actions">'+button('download','保存二维码','soft')+button('visit','预览访客视角','soft')+'</div>'
 body=ownerBrief()+body
 if(liveSession)body+=button('refreshInbox','刷新收件箱','soft')+liveSession.notes.map(n=>'<section class="panel"><small>访客留言</small><p>'+escapeHtml(n.text)+'</p>'+(n.reply?'<small>已回复 · '+escapeHtml(n.reply)+'</small>':'<label>回复给朋友<input maxlength="500" id="reply-'+n.id+'"></label>'+button('answer:'+n.id,'发送回复'))+'</section>').join('')
 if(model.notes?.length)body+='<h2>访客留言</h2>'+model.notes.map(note=>'<section class="panel"><small>'+display(note.time)+'</small><p>'+escapeHtml(note.text)+'</p></section>').join('')
 const entries=Object.values(model.requests).reverse()
 if(entries.length)body+='<h2>会面与请求</h2>'+entries.map(v=>button('open:'+v.id,'<span>'+escapeHtml(v.topic)+'<small>'+escapeHtml(v.guest)+' · '+status(v)+'</small></span>›','entry')).join('')
 }else if(page==='share'){
 title='分享给朋友'
 const invitation=shareInvitation()
 const text=encodeURIComponent([invitation.text,invitation.url].filter(Boolean).join(' '))
 body='<section class="panel">'+face(model.name,'选择聊天应用，再选择好友发送。')+'</section><div class="shareTargets">'+
 [['WhatsApp','https://wa.me/?text='+text],['LINE','https://line.me/R/share?text='+text],['信息','sms:?body='+text]].map(([label,href])=>'<a class="soft" target="_blank" rel="noopener noreferrer" href="'+href+'">'+label+'</a>').join('')+'</div>'+button('owner','返回我的 banban','link')
 if(location.protocol==='file:')body+='<small>本地预览分享邀请文字。跨设备联系需要上线访客页面和请求服务。</small>'
 }else if(page==='settings'){
 title='联系设置';body=form(input('对外显示的称呼','ownerName',model.name,'text',20)+ruleFields()+'<label>谁能发起请求<select id="policy"><option value="open">获得链接或二维码的人</option><option value="paused" '+(model.policy==='paused'?'selected':'')+'>暂停接收新请求</option></select></label>','保存设置')+button('rotate','更换联系二维码','soft')
 }else if(page==='visit'||page==='times'||page==='compose'){
 title='访客视角'
 if(hash.has('visit')&&hash.get('visit')!==model.key)body='<section class="panel">此联系链接在当前设备无效。请向对方索取新的链接。</section>'
 else if(model.policy==='paused')body='<section class="panel">主人已暂停接收新请求。</section>'
 else if(page==='visit'){title='和 banban 聊聊';body=visitorConversation()}
 else if(page==='times')body=visitorSlots()
 else body=form('<h2>'+channel+'</h2>'+input('你的称呼','guest','小林','text',20)+input('想安排什么？','topic','聊聊产品方案')+'<label>预计时长<select id="duration"><option>30</option><option>15</option><option>60</option></select>分钟</label><label>方便的时间或补充说明<textarea id="availability" maxlength="300">下周二或周四下午方便。</textarea></label>','发送给 '+name+' 的 banban')
 }else if(page==='book'){
 title=rescheduleId?'确认改期':'确认会面'
 body='<section class="bookingHero"><img src="fluffy.png" alt=""><h1>'+display(selectedTime)+'</h1><p>'+bookingRules().minutes+' 分钟 · 和 '+name+' 会面</p></section>'+form(input('怎么称呼你？','bookingGuest',model.requests[rescheduleId]?.guest||'','text',20),'确认这个时间')+button('times','重新选时间','link')
 }else if(!r)body='<section class="panel">当前设备找不到这件事项，请核对回访链接。</section>'
 else if(page==='invite'||page==='group'){
 title=page==='invite'?'邀请一起参与':'多人事项预览'
 body=summary(r)+(page==='invite'?form(input('邀请谁参与','third','设计师','text',20)+'<small>共享上面的议题、参与人、时长与时间。原留言仅对双方可见。</small>','创建共享事项预览'):'<section class="panel"><h2>群 banban · 参与进度</h2><div class="row"><b>'+escapeHtml(r.third)+'</b><small>待本人确认</small></div><small>本机演示，邀请尚未发送。</small></section>')
 }else if(page==='ownerReply'){
 title=model.name+' 的私人 banban';body=summary(r)+'<section class="panel"><small>'+escapeHtml(r.guest)+' · '+escapeHtml(r.channel)+'</small><p>'+escapeHtml(r.note||'希望与你确认时间。')+'</p></section>'
 if(r.state==='pending'||r.state==='proposed'){
 const d=new Date();d.setDate(d.getDate()+((4-d.getDay()+7)%7||7));d.setHours(15,0,0,0)
 body+=form(input('提议时间（本地时间）','when',localTime(r.time||+d),'datetime-local')+'<small>可修改示例时间后发给对方。</small>','发出这个时间')+button('decline','婉拒请求','link')
 }
 if(r.state==='confirmed')body+=button('calendar','加入日程','soft')+button('invite','邀请一起参与')
 body+=button('track','以访客视角查看','soft')
 }else{
 title='我的事项';body=summary(r)
 if(r.state==='proposed')body+=button('accept','确认这个时间')+form('<label>其他方便的时间<input required id="alternative" maxlength="160" placeholder="例如：周五下午三点"></label>','建议换个时间')
 if(r.state==='confirmed')body+=button('calendar','加入日程')+button('reschedule','换个时间','soft')
 body+=button('returnLink','复制本次回访链接','soft')
 if(!external)body+=button('ownerReply','体验 '+name+' 的私人确认页','soft')
 }
 root.innerHTML='<header>'+(live||liveSession?'<span class="brand">banban</span>':'<a href="index.html#guest">‹ banban</a>')+'<strong>'+escapeHtml(title)+'</strong>'+tools+'</header>'+body+'<p id="notice" role="status"></p><p class="quiet">'+(live||liveSession?'同 Wi-Fi 体验 · 消息保留到服务重启':'本机交互原型 · 使用示例资料')+'</p>'
}
const go=next=>{page=next;render();scrollTo(0,0)}
async function copy(value){try{await navigator.clipboard.writeText(value);notice('链接已复制')}catch{notice(value)}}
function shareInvitation(){
 const title='和 '+model.name+' 的 banban 聊聊'
 if(/^https?:$/.test(location.protocol))return {title,text:'这是我的私人助理，打开就能和它聊天。',url:liveSession?.visit||address('visit',model.key)}
 return {title,text:title+'。把你方便的时段发给我，我让 banban 来安排。'}
}
function notice(s){document.querySelector('#notice').textContent=s}
function update(record,changes){Object.assign(record,changes);persist();render()}
root.addEventListener('click',async e=>{
 const a=e.target.closest('[data-action]')?.dataset.action;if(!a)return
 model=load()||model
 const r=model.requests[current]
 if(a==='visit'&&liveSession&&page==='owner'){window.open(liveSession.visit,'_blank','noopener');return}
 if(a.startsWith('locate:')){document.getElementById('reply-'+a.slice(7))?.focus();return}
 if(a==='refreshInbox')return loadLiveOwner()
 if(a.startsWith('answer:')&&liveSession){
  const id=a.slice(7),text=document.getElementById('reply-'+id).value.trim()
  if(!text)return
  try{await mailbox(new URL(liveSession.visit).hash.slice(6),{id,text,owner:true});await loadLiveOwner()}catch{notice('发送失败，请重试')}
  return
 }
 if(['chatBook','chatNote','relay','times'].includes(a)){
  if(model.policy==='paused'||(hash.has('visit')&&hash.get('visit')!==model.key))return go('visit')
  if(a==='times')return go('times')
  if(a!=='relay')return visitorSays(a==='chatBook'?'想约个时间':'帮我捎句话')
  const turns=readThread()
  if(turns.at(-1)?.action!=='relay')return
  const note=turns.at(-2).text
  if(live){
   const id=turns.at(-1).id||freshId()
   turns.at(-1).id=id;sessionStorage.setItem(threadKey(),JSON.stringify(turns))
   try{await mailbox(live,{id,text:note})}catch{return notice('转达失败，请检查连接后重试。')}
   appendTurn('assistant','已转达给 Tim。他的回复会出现在这里。','sent:'+id);return render()
  }
  model.notes=[{text:note,time:Date.now()},...(model.notes||[])];persist()
  appendTurn('assistant','这句话已放进 '+model.name+' 的访客留言。')
  return render()
 }
 if(a==='reschedule'&&r?.state==='confirmed'){rescheduleId=r.id;return go('times')}
 if(a.startsWith('slot:')){selectedTime=Number(a.slice(5));return go('book')}
 if(a==='owner')rescheduleId=null
 if(a==='assistant'||a==='message'){channel=a==='assistant'?'私人 banban 代为转达':'访客留言';return go('compose')}
 if(a.startsWith('open:')){current=a.slice(5);return go('ownerReply')}
 if(a==='accept'&&r?.state==='proposed')return update(r,{state:'confirmed'})
 if(a==='decline')return update(r,{state:'declined',time:null})
 if(a==='returnLink')return copy(requestLink())
 if(a==='share'){
 if(navigator.share){
  try{await navigator.share(shareInvitation());return}
  catch(error){if(error.name==='AbortError')return}
 }
 return go('share')
 }
 if(a==='calendar'&&r?.state==='confirmed'){
 const timestamp=ms=>new Date(ms).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'')
 const title=r.topic.replace(/\\/g,'\\\\').replace(/[;,]/g,c=>'\\'+c).replace(/[\r\n]+/g,' ')
 const content=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//banban//Meetings//ZH','BEGIN:VEVENT','UID:'+r.id+'@banban','DTSTAMP:'+timestamp(Date.now()),'DTSTART:'+timestamp(r.time),'DTEND:'+timestamp(r.time+r.minutes*60000),'SUMMARY:'+title,'END:VEVENT','END:VCALENDAR'].join('\r\n')
 const link=document.createElement('a'),url=URL.createObjectURL(new Blob([content],{type:'text/calendar'}));link.href=url;link.download='banban 会面.ics';link.click();setTimeout(()=>URL.revokeObjectURL(url),1500);return
 }
 if(a==='download'){const link=document.createElement('a');const url=URL.createObjectURL(new Blob([qr()],{type:'image/svg+xml'}));link.href=url;link.download='banban 联系二维码.svg';link.click();setTimeout(()=>URL.revokeObjectURL(url),1500);return}
 if(a==='rotate'){if(confirm('更换后，之前的联系链接和二维码会失效。继续吗？')){model.key=freshId();persist();go('owner')}return}
 if(['owner','settings','visit','track','ownerReply','invite'].includes(a))go(a)
})
root.addEventListener('submit',e=>{
 e.preventDefault();model=load()||model
 const field=id=>document.getElementById(id).value.trim(),r=model.requests[current]
 if(page==='visit'&&e.target.id==='visitorInput'){
  if(model.policy==='paused'||(hash.has('visit')&&hash.get('visit')!==model.key))return render()
  return visitorSays(field('visitorWords'))
 }
 if(page==='settings'){if(!field('ownerName'))return;const start=+field('startHour'),end=+field('endHour');if(end<=start)return notice('结束时间需要晚于开始时间');model.booking={start,end,minutes:+field('slotMinutes'),buffer:+field('slotBuffer')};model.name=field('ownerName');model.policy=field('policy');persist();return go('owner')}
 if(page==='book'){
  if(!field('bookingGuest'))return
  if(model.policy==='paused'||(hash.has('visit')&&hash.get('visit')!==model.key)||!availableTimes(rescheduleId).includes(selectedTime)){go('visit');return notice('可约时间有变化，请重新选择')}
  current=rescheduleId||freshId()
  model.requests[current]={...model.requests[current],id:current,state:'confirmed',topic:model.requests[current]?.topic||'一对一会面',guest:field('bookingGuest'),minutes:bookingRules().minutes,time:selectedTime,channel:'直接预约'}
  rescheduleId=null;persist();return go('track')
 }
 if(page==='compose'){
 if(model.policy==='paused'||(hash.has('visit')&&hash.get('visit')!==model.key))return go('visit')
 if(!field('topic')||!field('guest'))return
 current=freshId()
 model.requests[current]={id:current,state:'pending',guest:field('guest'),topic:field('topic'),minutes:Number(field('duration')),note:field('availability'),channel}
 persist();return go('track')
 }
 if(page==='ownerReply'&&['pending','proposed'].includes(r.state)){const time=new Date(field('when')).getTime();if(!(time>Date.now()))return notice('请选择未来的时间');return update(r,{time,state:'proposed'})}
 if(page==='track'&&r.state==='proposed'&&field('alternative'))return update(r,{note:field('alternative'),state:'pending',time:null})
 if(page==='invite'&&r.state==='confirmed'&&field('third')){r.third=field('third');persist();go('group')}
})
window.addEventListener('storage',e=>{if(e.key===storageKey){model=load()||model;render()}})
render()

async function mailbox(key,data){
 const result=await fetch('/mailbox?invite='+encodeURIComponent(key),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
 if(!result.ok)throw Error('Mailbox unavailable')
}
async function loadLiveOwner(){
 try{const response=await fetch('/session');if(!response.ok)return;const session=await response.json();if(session.visit){liveSession=session;if(model.name!=='Tim'){model.name='Tim';persist()}render()}}catch{}
}
async function checkReplies(){
 if(document.hidden||page!=='visit')return
 for(const turn of readThread().filter(t=>t.action?.startsWith('sent:'))){
  const id=turn.action.slice(5)
  if(readThread().some(t=>t.action==='received:'+id))continue
  try{const response=await fetch('/mailbox?invite='+encodeURIComponent(live)+'&thread='+encodeURIComponent(id));if(!response.ok)continue
   const data=await response.json()
   if(data.reply&&!readThread().some(t=>t.action==='received:'+id)){
    appendTurn('assistant','Tim 回复：'+data.reply,'received:'+id)
    if(document.getElementById('visitorWords')?.value)continue
    render()
   }
  }catch{}
 }
}
if(live){checkReplies();setInterval(checkReplies,1800)}
else if(!external&&location.hostname==='127.0.0.1')loadLiveOwner()
