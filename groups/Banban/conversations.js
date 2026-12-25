let visitorNotes=[]
let visitorSession=null
const localCard=()=>JSON.parse(localStorage.getItem('banban.card.demo.v1')||'{}')
async function loadVisitors(){
 visitorNotes=localCard().notes||[]
 if(location.hostname==='127.0.0.1'){
  try{
   const response=await fetch('/session',{cache:'no-store'})
   if(response.ok){visitorSession=await response.json();visitorNotes=visitorSession.notes}
  }catch{}
 }
 if($('daily'))$('daily').outerHTML=dailyHome()
 if(listing&&$('roomRows'))$('roomRows').innerHTML=roomRows()
}
function visitorEntries(){
 return visitorNotes.flatMap((note,i)=>{
  const name=note.guest||note.text.match(/(?:我是|我叫)([^，。！,\s]{1,8})(?:[，。！,\s]|$)/)?.[1]||t('访客','Guest')
  if(![name,note.text,note.reply].join(' ').toLowerCase().includes(groupSearch.trim().toLowerCase()))return []
  const title=note.reply?t('你已回复','Replied'):t('等你回复','Needs a reply')
  return [{time:note.time,html:act('<span class="visitorAvatar">'+icon('user',23)+'</span><span class="roomDetails"><span><b>'+esc(name)+'</b><time>'+relativeDay(note.time)+'</time></span><span class="snippet">'+title+' · '+esc(note.reply||note.text)+'</span></span>','visitorDetail('+i+')','roomRow')}]
 })
}
function memoryReference(text){
 const terms=[...text.toLowerCase().matchAll(/[a-z0-9]{3,}|(?=([\u3400-\u9fff]{2}))/g)].map(m=>m[1]||m[0])
 const matches=Object.keys(localStorage).filter(k=>k.startsWith('banban.owner-memory.v1.')).map(k=>JSON.parse(localStorage.getItem(k))).map(m=>({m,score:new Set(terms.filter(x=>m.text.toLowerCase().includes(x))).size})).filter(r=>r.score>0).sort((a,b)=>b.score-a.score).slice(0,2)
 return matches.length?'<details><summary>参考我的记忆 · 仅自己可见</summary>'+matches.map(({m})=>'<small>'+esc(m.source||'我的交代')+'</small><p>'+esc(m.text.slice(0,400))+'</p>').join('')+'</details>':''
}
function visitorDetail(i){
 const note=visitorNotes[i]
 const history=note.history||[{who:'guest',text:note.text},...(note.reply?[{who:'owner',text:note.reply}]:[])]
 modal(esc(note.guest||t('访客会话','Visitor conversation')),history.map(m=>'<div class="chatQuote"><small>'+t(m.who==='owner'?'你本人':'访客',m.who==='owner'?'You':'Visitor')+'</small><p>'+esc(m.text)+'</p></div>').join('')+
 memoryReference(note.text)+'<label>'+t('以我的身份回复','Reply as yourself')+'<textarea id="inboxReply" maxlength="500"></textarea></label>'+act(t('发送回复','Reply'),'replyVisitor('+i+')')+
 (visitorSession?.profile?act(t('提供可约时间','Offer times'),'offerVisitorTimes('+i+')','soft'):'')+
 (!note.done?act(t('标记办妥','Mark resolved'),'replyVisitor('+i+',true)','outline'):'')+
 act(t('邀请其他人一起聊','Invite others to a group'),'visitorGroup('+i+')','soft'))
}
async function offerVisitorTimes(i){
 const key=new URL(visitorSession.visit).hash.slice(6)
 const r=await fetch('/mailbox?invite='+encodeURIComponent(key))
 if(!r.ok)return tip('无法读取时段')
 const data=await r.json()
 if(!data.slots?.length)return tip('当前没有开放时段')
 $('inboxReply').value='我方便的时间是 '+data.slots.slice(0,2).map(v=>new Date(v).toLocaleString()).join(' 或 ')+'。请在这里选择。'
 $('inboxReply').focus()
}
async function replyVisitor(i,complete=false){
 const note=visitorNotes[i],text=complete?'已办妥':$('inboxReply').value.trim()
 if(!text)return
 if(visitorSession){
  const token=new URL(visitorSession.visit).hash.slice(6)
  try{const r=await fetch('/mailbox?invite='+encodeURIComponent(token),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({owner:true,id:note.id,text,complete})});if(!r.ok)throw Error()}catch{return tip(t('发送失败，请重试','Could not send. Try again.'))}
 }else{
  const card=localCard(),item=card.notes?.find(n=>note.id?n.id===note.id:n.time===note.time&&n.text===note.text)
  if(!item)return
  if(complete)item.done=true
  else{item.history??=[{who:'guest',text:item.text}];item.history.push({who:'owner',text,time:Date.now()});item.reply=text}
  localStorage.setItem('banban.card.demo.v1',JSON.stringify(card))
 }
 closeSheet();await loadVisitors();tip(complete?'已办妥':'已回复')
}
function visitorGroup(i){
 const note=visitorNotes[i]
 const existing=rooms().findIndex(g=>g.visitorSource===(note.id||note.time))
 if(existing>=0)return enterGroup(existing)
 modal(t('邀请其他人一起聊','Invite others'),'<form class="stack" id="inviteVisitorGroup"><label>'+t('群聊议题','Shared topic')+'<input required maxlength="28" id="sharedTopic"></label><label>'+t('给群成员的第一句话','First group message')+'<textarea required maxlength="500" id="sharedMessage"></textarea></label><small>'+t('群成员只会看到你在这里填写的内容。建好后可选择邀请谁。','Only the text you enter here will be shared. Invite people after creation.')+'</small><button class="primary">'+t('确认建群并邀请','Create group and invite')+'</button></form>')
 const topic=(note.history?.find(m=>m.who==='guest')?.text||note.text).includes('合作')?'合作讨论':'一起商量时间'
 $('sharedTopic').value=topic
 $('sharedMessage').value='我们在这里一起确认'+topic+'的安排。'
 $('inviteVisitorGroup').onsubmit=e=>{
  e.preventDefault()
  const name=$('sharedTopic').value.trim(),message=$('sharedMessage').value.trim()
  if(!name||!message)return
  const now=Date.now()
  rooms().push({name,visitorSource:note.id||note.time,people:[hostName()],chat:[[0,message,now]],plans:[],created:now})
  enterGroup(rooms().length-1);invite()
 }
}
function conversationBrief(){
 const items=[]
 visitorNotes.forEach((n,i)=>{
  if(n.done)return
  const linked=rooms().findIndex(g=>g.visitorSource===(n.id||n.time))
  const original=n.history?.find(m=>m.who==='guest')?.text||n.text
  const label=esc(n.guest||'访客')+' · '+esc(original)+(original!==n.text?'<small>补充：'+esc(n.text)+'</small>':'')
  items.push(act(label,linked<0?'visitorDetail('+i+')':'enterGroup('+linked+')','bare'))
 })
 rooms().forEach((g,i)=>{if(unseen(g)&&!visitorNotes.some(n=>(n.id||n.time)===g.visitorSource))items.push(act(esc(g.name)+' · '+esc(recent(g)),'enterGroup('+i+')','bare'))})
 return items.length?'<section class="conversationBrief"><b>等你决定 · '+items.length+'</b>'+items.join('')+'</section>':''
}
window.addEventListener('focus',()=>{if(!$('overlay')?.innerHTML)loadVisitors()})
setInterval(()=>{if(!document.hidden&&!$('overlay')?.innerHTML&&($('daily')||listing))loadVisitors()},8000)
