const root=document.querySelector('#cardApp')
const storageKey='banban.card.demo.v1'
const freshId=()=>crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('').replace(/^(........)(....)(....)(....)(.*)$/,'$1-$2-$3-$4-$5')
const load=()=>JSON.parse(localStorage.getItem(storageKey)||'null')
let model=load()||{name:'Tim',key:freshId(),policy:'open',requests:{}}
const persist=()=>localStorage.setItem(storageKey,JSON.stringify(model))
persist()
const hash=new URLSearchParams(location.hash.slice(1))
let liveSession=null,liveSlots=[],guestReady=false
const live=hash.get('live')
let invitePreview=null
const external=!!live||hash.has('invite')||hash.has('visit')||hash.has('request')
let page=hash.has('invite')?'invite':live||hash.has('visit')?'visit':hash.has('request')?'track':location.hash==='#manage'?'manage':'owner'
let current=hash.get('request'),channel='留言'
const escapeHtml=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const button=(action,title,style='cta')=>'<button class="'+style+'" data-action="'+action+'">'+title+'</button>'
const cardIcon=k=>({up:'M12 19V5M6.5 10.5 12 5l5.5 5.5',camera:'M4 8.5h4l1.4-2h5.2l1.4 2H20v10.5H4Z'}[k]||'')
const cardGlyph=k=>window.BanbanIconSvg(k,24,'currentColor')
const backButton=()=>'<a class="cardBack" href="index.html#guest" aria-label="返回首页" title="返回首页">'+cardGlyph('back')+'</a>'
function toggleCardComposer(button){
 const form=button.closest('.cardComposer'),input=form?.querySelector('textarea'),hold=form?.querySelector('.hold'),send=form?.querySelector('.send')
 if(!form||!input||!hold||!send)return
 const keyboard=input.hidden
 input.hidden=!keyboard;hold.hidden=keyboard;send.hidden=!keyboard||!input.value.trim()
 if(keyboard)input.focus()
}
function cardComposerInput(input){
 const form=input.closest('.cardComposer'),send=form?.querySelector('.send')
 if(send)send.hidden=!input.value.trim()
}
const address=(param,value)=>location.href.split('#')[0]+'#'+param+'='+encodeURIComponent(value)
const requestLink=()=>address('request',current)
const shareUrl=()=>{
 if(liveSession?.visit)return liveSession.visit
 const params=new URLSearchParams({invite:model.key,name:model.name,assistant:assistantAvatarName(),avatar:assistantAvatarId(),ownerAvatar:ownerAvatarId()})
 return location.href.split('#')[0]+'#'+params.toString()
}
const localTime=ms=>new Date(ms-new Date(ms).getTimezoneOffset()*60000).toISOString().slice(0,16)
const display=ms=>new Date(ms).toLocaleString('zh-CN',{month:'long',day:'numeric',weekday:'short',hour:'2-digit',minute:'2-digit'})
function qr(){const q=qrcode(0,'M');q.addData(shareUrl());q.make();return q.createSvgTag(4,16)}
const humanAvatarIds=new Set(Array.from({length:12},(_,index)=>'human_'+(index+1).toString().padStart(2,'0')))
const humanAvatarNames=['Alex','Mia','Leo','Zoe','Kai','Ava','Noah','Lily','Theo','Emma','Luna','Max']
const avatarFile=id=>id+'.png'
const assistantAvatarId=()=>{
 if(invitePreview?.avatar&&humanAvatarIds.has(invitePreview.avatar))return invitePreview.avatar
 const stored=localStorage.getItem('banban.assistant.avatar')
 return humanAvatarIds.has(stored)?stored:'human_01'
}
const assistantAvatarName=()=>invitePreview?.assistant||humanAvatarNames[Number(assistantAvatarId().slice(-2))-1]||'Alex'
const assistantAvatarSource=()=>{
 if(invitePreview?.avatar&&humanAvatarIds.has(invitePreview.avatar))return 'avatars/'+avatarFile(invitePreview.avatar)
 const custom=localStorage.getItem('banban.assistant.avatar.custom')
 if(custom)return custom
 return 'avatars/'+avatarFile(assistantAvatarId())
}
const ownerAvatarId=()=>{const id=localStorage.getItem('banban.owner.avatar');return humanAvatarIds.has(id)?id:''}
const ownerAvatarSource=()=>localStorage.getItem('banban.owner.avatar.custom')||(ownerAvatarId()?'avatars/'+avatarFile(ownerAvatarId()):'')
if(hash.has('invite')||hash.has('visit'))invitePreview={key:hash.get('invite')||hash.get('visit'),name:hash.get('name')||model.name,assistant:hash.get('assistant')||'',avatar:hash.get('avatar')||'',ownerAvatar:hash.get('ownerAvatar')||''}
function face(name,description){return '<div class="face"><div class="faceKicker">PERSONAL AI ASSISTANT</div><div class="faceAvatarRow"><img src="'+assistantAvatarSource()+'" alt="'+assistantAvatarName()+'"><button class="faceAvatarEdit" data-action="editAvatar" aria-label="更换 banban 头像">'+cardGlyph('edit')+'</button></div><h1>'+escapeHtml(assistantAvatarName())+' · banban</h1><strong class="faceRole">'+escapeHtml(name)+' 的个人 AI 助理</strong><p class="faceDescription">'+description+'</p></div>'}
function qrVisual(){return '<div class="qrVisual"><div class="qrBadge"><img src="'+assistantAvatarSource()+'" alt="'+assistantAvatarName()+'"></div>'+qr()+'</div>'}
async function assetDataUrl(source){
 if(source.startsWith('data:'))return source
 const response=await fetch(new URL(source,location.href))
 if(!response.ok)throw Error('avatar asset unavailable')
 const blob=await response.blob()
 return await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob)})
}
function downloadBlob(blob,filename){const link=document.createElement('a'),url=URL.createObjectURL(blob);link.href=url;link.download=filename;link.click();setTimeout(()=>URL.revokeObjectURL(url),1500)}
async function saveBusinessCard(){
 try{
  const avatar=await assetDataUrl(assistantAvatarSource())
  const qrMarkup=qr().replace(/^<svg[^>]*>/,'').replace(/<\/svg>\s*$/,'')
  const name=escapeHtml(assistantAvatarName()),owner=escapeHtml(model.name)
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="720" height="1040" viewBox="0 0 720 1040"><defs><linearGradient id="top" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#f1f5ff"/><stop offset="1" stop-color="#e1ecff"/></linearGradient><clipPath id="avatarClip"><circle cx="360" cy="178" r="96"/></clipPath><clipPath id="badgeClip"><circle cx="360" cy="548" r="32"/></clipPath></defs><rect width="720" height="1040" rx="38" fill="#fff"/><path d="M38 0h644a38 38 0 0 1 38 38v455H0V38A38 38 0 0 1 38 0Z" fill="url(#top)"/><text x="360" y="58" text-anchor="middle" fill="#7890b2" font-size="15" font-weight="700" letter-spacing="2.4" font-family="Arial,sans-serif">PERSONAL AI ASSISTANT</text><circle cx="360" cy="178" r="104" fill="#fff"/><image href="${avatar}" x="264" y="82" width="192" height="192" preserveAspectRatio="xMidYMid slice" clip-path="url(#avatarClip)"/><text x="360" y="336" text-anchor="middle" fill="#18283f" font-size="42" font-weight="750" font-family="Arial,'PingFang SC',sans-serif">${name} · banban</text><text x="360" y="380" text-anchor="middle" fill="#385b91" font-size="22" font-weight="650" font-family="Arial,'PingFang SC',sans-serif">${owner} 的个人 AI 助理</text><text x="360" y="424" text-anchor="middle" fill="#5a6e88" font-size="19" font-family="Arial,'PingFang SC',sans-serif">扫码后，朋友可以直接和 ${name} 聊天。</text><path d="M0 493H720" stroke="#c6d4e8" stroke-width="2" stroke-dasharray="7 8"/><rect x="148" y="548" width="424" height="365" rx="30" fill="#f4f7ff" stroke="#e4ebf8" stroke-width="2"/><rect x="246" y="602" width="228" height="228" rx="16" fill="#fff"/>${qrMarkup.replace(/<path/g,'<g transform="translate(246 602) scale(0.889)"><path').replace(/\/>\s*$/,'/></g>')}<circle cx="360" cy="548" r="38" fill="#fff" stroke="#fff" stroke-width="8"/><image href="${avatar}" x="328" y="516" width="64" height="64" preserveAspectRatio="xMidYMid slice" clip-path="url(#badgeClip)"/><text x="360" y="874" text-anchor="middle" fill="#315793" font-size="22" font-weight="650" font-family="Arial,'PingFang SC',sans-serif">扫码和 ${name} 聊聊</text><text x="360" y="954" text-anchor="middle" fill="#5a6e88" font-size="17" font-family="Arial,'PingFang SC',sans-serif">这是 ${name} 的专属二维码</text></svg>`
  const source=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml;charset=utf-8'})),image=new Image()
  image.onload=()=>{const canvas=document.createElement('canvas');canvas.width=1440;canvas.height=2080;const context=canvas.getContext('2d');context.fillStyle='#fff';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(image,0,0,canvas.width,canvas.height);canvas.toBlob(blob=>{if(blob)downloadBlob(blob,'banban-'+assistantAvatarName()+'-名片.png');else downloadBlob(new Blob([svg],{type:'image/svg+xml'}),'banban-'+assistantAvatarName()+'-名片.svg')},'image/png');URL.revokeObjectURL(source)}
  image.onerror=()=>{URL.revokeObjectURL(source);downloadBlob(new Blob([svg],{type:'image/svg+xml'}),'banban-'+assistantAvatarName()+'-名片.svg')}
  image.src=source
 }catch{notice('名片保存失败，请稍后再试')}
}
function status(r){return {pending:'等待主人回复',proposed:'等待访客确认',confirmed:'双方已确认',declined:'已婉拒'}[r.state]}
function summary(r){return '<section class="panel"><span class="status">'+status(r)+'</span><h1 class="title">'+escapeHtml(r.topic)+'</h1><div class="row"><small>参与人</small><b>'+escapeHtml(model.name)+'、'+escapeHtml(r.guest)+'</b></div><div class="row"><small>预计时长</small><b>'+r.minutes+' 分钟</b></div>'+(r.time?'<p class="times">'+display(r.time)+'</p>':'')+'</section>'}
function input(label,id,value='',type='text',max=60){return '<label>'+label+'<input required id="'+id+'" type="'+type+'" maxlength="'+max+'" value="'+escapeHtml(value)+'"></label>'}
function form(fields,submit){return '<form class="panel">'+fields+'<button class="cta">'+submit+'</button></form>'}
let selectedTime=0,rescheduleId=null
function bookingRules(){return model.booking||{start:13,end:17,minutes:30,buffer:15}}
function availableTimes(except=null){
 if(live)return liveSlots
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
 return '<section class="bookingHero"><img src="'+assistantAvatarSource()+'" alt=""><small>私人预约助手</small><h1>和 '+escapeHtml(model.name)+' 约个时间</h1><p>'+rules.minutes+' 分钟 · 一对一会面</p></section><section class="panel"><h2>选个方便的时间</h2><small>你的当地时间 · '+escapeHtml(Intl.DateTimeFormat().resolvedOptions().timeZone)+'</small><div class="slotGrid">'+(cards||'近期暂无可选时间')+'</div></section>'+button('assistant','时间都不合适？告诉 banban','soft')+button('message','直接留言','link')
}
function ruleFields(){
 const r=bookingRules()
 const pick=(name,id,values,current,suffix)=>'<label>'+name+'<select id="'+id+'">'+values.map(v=>'<option value="'+v+'" '+(v===current?'selected':'')+'>'+v+suffix+'</option>').join('')+'</select></label>'
 return '<h2>工作日可约时段</h2><div class="ruleGrid">'+pick('开始','startHour',Array.from({length:24},(_,i)=>i),r.start,' 点')+pick('结束','endHour',Array.from({length:24},(_,i)=>i+1),r.end,' 点')+pick('每次会面','slotMinutes',[15,20,30,45,60],r.minutes,' 分钟')+pick('会面间隔','slotBuffer',[0,5,10,15,30],r.buffer,' 分钟')+'</div>'
}
const visitorKey='banban.case.'+(live||model.key)
const caseId=hash.get('case')||localStorage.getItem(visitorKey)||freshId()
localStorage.setItem(visitorKey,caseId)
const threadKey=()=>visitorKey+'.'+caseId
const guestKey=threadKey()+'.guest'
function readThread(){return JSON.parse(localStorage.getItem(threadKey())||'[]')}
function appendTurn(who,text,action=''){
 const turns=readThread()
 turns.push({who,text,action})
 localStorage.setItem(threadKey(),JSON.stringify(turns))
}
function visitorConversation(){
 const name=escapeHtml(model.name),assistant=escapeHtml(assistantAvatarName()),turns=readThread()
 const messages=turns.map((turn,index)=>'<div class="talkBubble '+(turn.who==='guest'?'mine':'')+'">'+escapeHtml(turn.text)+(index===turns.length-1&&(turn.action==='slots'||(turn.action?.startsWith('owner:')&&turn.text.includes('请在这里选择')))?button('times','看可约时间','talkAction'):index===turns.length-1&&turn.action==='relay'?button('relay','确认转达','talkAction'):'')+'</div>').join('')
 const quickActions='<div class="talkChoices" aria-label="快捷操作">'+button('chatBook','想约个时间','soft')+button('chatNote','帮我捎句话','soft')+'</div>'
 return '<section class="visitorTalk"><div class="talkIdentity"><img src="'+assistantAvatarSource() +'" alt="'+assistant+'"><h1>'+assistant+' · banban</h1><small>私人 AI 助理</small></div><div class="talkLog" role="log"><div class="talkBubble">你好，我是 '+assistant+'。找 '+name+' 有什么事？</div>'+messages+'</div><div class="talkBottom">'+quickActions+'<form id="visitorInput" class="composer cardComposer"><button type="button" aria-label="拍照">'+cardGlyph('camera')+'</button><textarea id="visitorWords" required maxlength="500" aria-label="给 banban 发消息" placeholder="和 '+assistant+' 说句话…" autocomplete="off" oninput="cardComposerInput(this)"></textarea><button type="button" aria-label="切换输入模式" onclick="toggleCardComposer(this)">'+cardGlyph('sound')+'</button><button type="button" aria-label="更多">'+cardGlyph('plus')+'</button><button class="send" hidden aria-label="发送消息">'+cardGlyph('up')+'</button></form></div></section>'
}
function inviteLanding(){
 const assistant=escapeHtml(assistantAvatarName()),owner=escapeHtml(invitePreview?.name||model.name)
 const ownerAvatar=invitePreview?.ownerAvatar&&humanAvatarIds.has(invitePreview.ownerAvatar)?'avatars/'+avatarFile(invitePreview.ownerAvatar):ownerAvatarSource()
 const ownerMark=ownerAvatar?'<img src="'+ownerAvatar+'" alt="'+owner+'">':'<span class="inviteOwnerInitial" aria-label="未设置头像"></span>'
 return '<section class="inviteLanding"><div class="inviteEyebrow">A PERSONAL INVITATION</div><div class="inviteFrom"><div class="inviteOwnerAvatar">'+ownerMark+'<span class="inviteOwnerOnline"></span></div><div class="inviteFromCopy"><small>邀请人</small><strong>'+owner+'</strong><span>邀请你认识他的 banban</span></div></div><div class="inviteConnector" aria-hidden="true">↓</div><div class="inviteAvatar"><img src="'+assistantAvatarSource()+'" alt="'+assistant+'"><span class="inviteOnline"></span></div><p class="inviteOverline">'+assistant+' · banban</p><h1>直接和 '+assistant+' 聊</h1><p class="inviteIntro">这是 '+owner+' 的个人 AI 助理。它认识 '+owner+' 的习惯，也能替你们传话、安排事情。下载后，你会直接进入这个对话。</p><div class="inviteTeaser"><div class="inviteTeaserHead"><img src="'+assistantAvatarSource()+'" alt=""><span><b>'+assistant+' · banban</b><small>已为你准备好</small></span><i></i></div><div class="inviteTeaserBubble">你好，我是 '+assistant+'。<br>下载 banban 后，直接告诉我你想和 '+owner+' 说什么。</div></div><div class="invitePreview"><div class="invitePreviewDot"></div><span>专属邀请 · 不需要搜索，打开就是 '+assistant+'.banban</span></div><button class="cta inviteDownload" data-action="downloadApp">下载 banban，开始和 '+assistant+' 聊天</button><p class="inviteFootnote">打开 App 后会自动进入这个对话</p><div class="inviteBenefits"><span>传话给 '+owner+'</span><span>约个时间</span><span>继续聊天</span></div><button class="inviteLearn" data-action="inviteLearn">先看看这是怎么工作的</button></section>'
}
async function visitorSays(words){
 if(!words)return
 const previous=readThread().at(-1)
 appendTurn('guest',words)
 if(previous?.action==='name'){
  localStorage.setItem(guestKey,words.slice(0,20))
  return sendRelay(previous.note,previous.event)
 }
 const explicit=/^(请转达|请告诉|帮我转达|请帮我转达)/.test(words)
 if(explicit)return startRelay(words)
 if(words==='帮我捎句话')appendTurn('assistant','好，你想告诉 '+model.name+' 什么？可以在消息里留下你的称呼。','note')
 else if(model.auto!==false&&!(model.ask??'报价、合同').split(/[、,，]/).some(k=>k.trim()&&words.includes(k.trim()))&&previous?.action!=='note'&&/约|见面|喝咖啡|碰面|方便的时间/.test(words))appendTurn('assistant','我可以帮你看看 '+model.name+' 开放的时段。如果时间不合适，也可以留下你的安排。','slots')
 else if(/^(你好|嗨|hi|hello)[！!.。 ]*$/i.test(words))appendTurn('assistant','你好呀。你可以跟我说想约的时间，或者让我给 '+model.name+' 带句话。')
 else if(previous?.action==='note')return startRelay(words)
 else appendTurn('assistant','要把你刚才这句话原样留给 '+model.name+' 吗？','relay')
 render()
 document.querySelector('.talkBottom')?.scrollIntoView({block:'nearest'})
}
async function startRelay(note){
 const event=freshId(),guest=localStorage.getItem(guestKey)||note.match(/(?:我是|我叫)([^，。！,\s]{1,8})/)?.[1]
 if(!guest){
  const turns=readThread();turns.push({who:'assistant',text:'我怎么向 '+model.name+' 称呼你？',action:'name',note,event})
  localStorage.setItem(threadKey(),JSON.stringify(turns));return render()
 }
 localStorage.setItem(guestKey,guest);return sendRelay(note,event)
}
async function sendRelay(text,event){
 const guest=localStorage.getItem(guestKey)
 try{
  if(live)await mailbox(live,{id:caseId,guest,text,event})
  else{
   model=load()||model;model.notes??=[]
   let note=model.notes.find(n=>n.id===caseId)
   if(!note){note={id:caseId,guest,history:[]};model.notes.unshift(note)}
   note.history.push({who:'guest',text,time:Date.now(),event});Object.assign(note,{time:Date.now(),text,done:false,reply:''});persist()
  }
  appendTurn('assistant','已转达给 '+model.name+'。本人的回复会出现在这里。','sent:'+event)
  render()
 }catch{notice('暂时无法转达，请检查连接后再试。')}
}
function render(){
 const name=escapeHtml(model.name),r=model.requests[current]
 let body='',title='',tools=''
 if(!external)tools=button('owner',cardGlyph('user')+'<span>我的 banban</span>','topAction')
 if(page==='owner'){
 title='我的 banban';tools=button('manage',cardGlyph('settings')+'<span>管理我的 banban</span>','topAction')
 body='<section class="pass">'+face(model.name,'扫码后，朋友可以直接和 '+escapeHtml(assistantAvatarName())+' 聊天。')+'<div class="qr"><div class="shareCodeLabel">扫码和 '+escapeHtml(assistantAvatarName())+' 聊聊</div>'+qrVisual()+'<small>'+(model.policy==='paused'?'已暂停接收请求':'这是 '+escapeHtml(assistantAvatarName())+' 的专属二维码')+'</small></div></section>'+button('share','分享我的 banban')+'<div class="actions">'+button('download','保存名片','soft')+button('visit','预览访客视角','soft')+'</div>'
 body+='<a class="soft" href="index.html#guest">回首页处理来访</a>'
 const entries=Object.values(model.requests).reverse()
 if(entries.length)body+='<h2>会面与请求</h2>'+entries.map(v=>button('open:'+v.id,'<span>'+escapeHtml(v.topic)+'<small>'+escapeHtml(v.guest)+' · '+status(v)+'</small></span>›','entry')).join('')
 }else if(page==='share'){
 title='分享给朋友'
 const invitation=shareInvitation()
 const text=encodeURIComponent([invitation.text,invitation.url].filter(Boolean).join(' '))
 body='<section class="shareCard"><div class="shareIdentity">'+face(model.name,'扫码后，朋友可以直接和 '+escapeHtml(assistantAvatarName())+' 聊天。')+'</div><div class="shareCode"><div class="shareCodeLabel">扫码和 '+escapeHtml(assistantAvatarName())+' 聊聊</div>'+qrVisual()+'<small>这是 '+escapeHtml(assistantAvatarName())+' 的专属二维码</small></div>'+button('shareNow','分享给朋友','cta')+'<div class="shareActions">'+button('download','保存名片','soft')+button('copyShare','复制链接','soft')+'</div></section><section class="shareApps"><h2>选择分享方式</h2><p>打开常用的聊天应用，选择要发送的朋友。</p><div class="shareTargets">'+
 [['WhatsApp','https://wa.me/?text='+text],['LINE','https://line.me/R/share?text='+text],['信息','sms:?body='+text]].map(([label,href])=>'<a class="soft" target="_blank" rel="noopener noreferrer" href="'+href+'">'+label+'</a>').join('')+'</div></section>'+button('owner','返回我的 banban','link')
 if(location.protocol==='file:')body+='<small>本地预览分享邀请文字。跨设备联系需要上线访客页面和请求服务。</small>'
 }else if(page==='manage'&&!external){
 title='管理我的 banban';tools=button('owner',cardGlyph('back')+'<span>我的 banban</span>','topAction');body=memoryPage()
 }else if(page==='settings'&&!external){
 title='接待与预约';tools=button('manage','返回管理','link');body=form(input('对外显示的称呼','ownerName',model.name,'text',20)+'<label>访客想约时间时<select id="directBook"><option value="yes">直接提供可约时段</option><option value="no" '+(model.auto===false?'selected':'')+'>先问我</option></select></label><label>这些话题先问我<input id="askFirst" maxlength="100" value="'+escapeHtml(model.ask??'报价、合同')+'" placeholder="用顿号分隔"></label>'+ruleFields()+'<label>谁能发起请求<select id="policy"><option value="open">获得链接或二维码的人</option><option value="paused" '+(model.policy==='paused'?'selected':'')+'>暂停接收新请求</option></select></label>','保存设置')+(liveSession?'':button('rotate','更换联系二维码','soft'))
 }else if(page==='invite'){
 title='邀请你和 banban 聊聊';body=inviteLanding()
 }else if(page==='visit'||page==='times'||page==='compose'){
 title='访客视角'
 if(live&&!guestReady)body='<section class="panel">正在连接私人助理…</section>'
 else if(hash.has('visit')&&hash.get('visit')!==model.key&&!invitePreview)body='<section class="panel">此联系链接在当前设备无效。请向对方索取新的链接。</section>'
 else if(model.policy==='paused')body='<section class="panel">主人已暂停接收新请求。</section>'
 else if(page==='visit'){title='和 banban 聊聊';body=visitorConversation()+(live&&readThread().length?button('keepThread','保存私人回访链接','link'):'')}
 else if(page==='times')body=visitorSlots()
 else body=form('<h2>'+channel+'</h2>'+input('你的称呼','guest','小林','text',20)+input('想安排什么？','topic','聊聊产品方案')+'<label>预计时长<select id="duration"><option>30</option><option>15</option><option>60</option></select>分钟</label><label>方便的时间或补充说明<textarea id="availability" maxlength="300">下周二或周四下午方便。</textarea></label>','发送给 '+name+' 的 banban')
 }else if(page==='book'){
 title=rescheduleId?'确认改期':'确认会面'
 body='<section class="bookingHero"><img src="'+assistantAvatarSource() +'" alt=""><h1>'+display(selectedTime)+'</h1><p>'+bookingRules().minutes+' 分钟 · 和 '+name+' 会面</p></section>'+form(input('怎么称呼你？','bookingGuest',model.requests[rescheduleId]?.guest||'','text',20),'确认这个时间')+button('times','重新选时间','link')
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
 root.innerHTML='<header>'+backButton()+'<strong>'+escapeHtml(title)+'</strong>'+tools+'</header>'+body+'<p id="notice" role="status"></p><p class="quiet">'+(live||liveSession?'同 Wi-Fi 体验':'本机交互原型 · 使用示例资料')+'</p>'
}
let memoryDraft='',memorySource='',editingMemory='',memoryQuery='',managePrompt=''
const memoryPrefix='banban.owner-memory.v1.'
function memories(){
 return Object.keys(localStorage).filter(k=>k.startsWith(memoryPrefix)).map(k=>JSON.parse(localStorage.getItem(k))).sort((a,b)=>b.updated-a.updated)
}
function memoryRows(){
 const rows=memories().filter(m=>(m.text+' '+m.source).toLowerCase().includes(memoryQuery.toLowerCase()))
 return rows.map(m=>'<details class="memoryRow"><summary><small>'+escapeHtml(m.source||'我的交代')+'</small><strong>'+escapeHtml(m.text.split('\n').find(Boolean)?.slice(0,70)||'记忆')+'</strong></summary><p>'+escapeHtml(m.text)+'</p><div>'+button('memoryEdit:'+m.id,'编辑','link')+button('memoryRemove:'+m.id,'忘记这条','link')+'</div></details>').join('')||'<p class="hint">'+(memoryQuery?'没有找到相关记忆。':'记下第一条交代后，会收在这里。')+'</p>'
}
function memoryPage(){
 const count=memories().length
 const rows=memories().slice(0,4).map(m=>'<div class="manageBubble mine">'+escapeHtml(m.text)+'</div>').join('')
 const prompt=managePrompt?'<div class="manageBubble">好呀。'+escapeHtml(managePrompt)+'</div>':''
 return '<section class="manageChat"><div class="manageHero"><img src="'+assistantAvatarSource()+'" alt=""><h1>管理我的 banban</h1><p>把你的偏好、时间和常用说法告诉我，我会一直记住。</p></div><div class="manageLog" role="log"><div class="manageBubble">你好，我可以帮你管理自己的长期记忆。你可以直接告诉我想让我记住的事。</div>'+rows+prompt+'</div><div class="manageComposer"><div class="manageQuick">'+button('manageTime','设定我的时间','quick')+button('managePhrase','设定常用语','quick')+button('memoryFile','导入资料','quick')+'</div><form id="memoryForm" class="composer cardComposer"><input hidden id="memoryFile" type="file" accept=".txt,.md,.markdown,.csv"><button type="button" aria-label="拍照">'+cardGlyph('camera')+'</button><textarea id="memoryText" '+(memoryDraft?'':'hidden')+' required placeholder="和我的 banban 说句话…" oninput="cardComposerInput(this)">'+escapeHtml(memoryDraft)+'</textarea><button type="button" aria-label="切换输入模式" onclick="toggleCardComposer(this)">'+cardGlyph('sound')+'</button><button type="button" id="hold" class="hold" '+(memoryDraft?'hidden':'')+'>按住说话</button><button type="button" aria-label="更多">'+cardGlyph('plus')+'</button><button class="send" '+(memoryDraft?'':'hidden')+' aria-label="发送">'+cardGlyph('up')+'</button></form><small>你的内容仅自己可见 · 已记住 '+count+' 条</small></div></section>'
}
root.addEventListener('input',e=>{
 if(e.target.id==='memoryText')memoryDraft=e.target.value
 if(e.target.id==='memorySearch'){memoryQuery=e.target.value;document.getElementById('memoryRows').innerHTML=memoryRows()}
})
root.addEventListener('change',async e=>{
 if(e.target.id!=='memoryFile'||external)return
 const file=e.target.files[0]
 if(!file)return
 if(!/\.(txt|md|markdown|csv)$/i.test(file.name)||file.size>512*1024)return notice('请选择 512 KB 以内的文本文件。')
 try{
  const text=(await file.text()).trim()
  if(!text)return notice('文件里没有文字。')
  if(page!=='manage')return
  if(memoryDraft.trim()&&!confirm('用文件内容替换当前草稿？'))return
  memoryDraft=text;memorySource=file.name;editingMemory='';render()
 }catch{notice('无法读取文件，可以直接粘贴文字。')}
})
const go=next=>{page=next;render();scrollTo(0,0)}
async function copy(value){try{await navigator.clipboard.writeText(value);notice('链接已复制')}catch{notice(value)}}
function shareInvitation(){
 const title='和 '+assistantAvatarName()+' 聊聊'
 return {title,text:'这是 '+assistantAvatarName()+'，打开邀请页后下载 banban，就能直接和它聊天。',url:shareUrl()}
}
function notice(s){document.querySelector('#notice').textContent=s}
let voiceRecognition=null
function startVoice(targetId){
 const Speech=window.SpeechRecognition||window.webkitSpeechRecognition
 if(!Speech)return notice('当前浏览器暂不支持语音输入')
 voiceRecognition=new Speech();voiceRecognition.lang='zh-CN';voiceRecognition.interimResults=true
 voiceRecognition.onresult=e=>{const text=Array.from(e.results).map(r=>r[0].transcript).join('');const field=document.getElementById(targetId);if(field){field.value=text;field.dispatchEvent(new Event('input',{bubbles:true}))}}
 voiceRecognition.onerror=()=>notice('没有听清，请再试一次')
 voiceRecognition.start()
}
function stopVoice(){if(voiceRecognition){voiceRecognition.stop();voiceRecognition=null}}
function update(record,changes){Object.assign(record,changes);persist();render()}
root.addEventListener('pointerdown',e=>{if(e.target.closest('#hold'))startVoice(page==='manage'?'memoryText':'visitorWords')})
root.addEventListener('pointerup',e=>{if(e.target.closest('#hold'))stopVoice()})
root.addEventListener('click',async e=>{
 const a=e.target.closest('[data-action]')?.dataset.action;if(!a)return
 model=load()||model
 const r=model.requests[current]
 if(page==='manage'&&!external){
  if(a==='memoryFile')return document.getElementById('memoryFile').click()
  if(a==='manageTime'){managePrompt='请告诉我你通常什么时候方便处理事情，例如工作日 9 点到 18 点。';memoryDraft='我的常用时间是：';render();return}
  if(a==='managePhrase'){managePrompt='请告诉我你希望我经常使用的表达方式，例如“先简短回复，再给出下一步”。';memoryDraft='我的常用语是：';render();return}
  if(a.startsWith('memoryEdit:')||a.startsWith('memoryRemove:')){
   const id=a.split(':')[1],m=memories().find(row=>row.id===id)
   if(!m)return render()
   if(a.startsWith('memoryEdit:')){editingMemory=id;memoryDraft=m.text;memorySource=m.source;render();return document.getElementById('memoryText').focus()}
   if(confirm('让 banban 忘记这条记忆？')){localStorage.removeItem(memoryPrefix+id);if(editingMemory===id){editingMemory='';memoryDraft='';memorySource=''}render()}
   return
  }
 }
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
  if(model.policy==='paused'||(hash.has('visit')&&hash.get('visit')!==model.key&&!invitePreview))return go('visit')
  if(a==='times'){if(live)await syncVisitor();return go('times')}
  if(a!=='relay')return visitorSays(a==='chatBook'?'想约个时间':'帮我捎句话')
  const turns=readThread()
  if(turns.at(-1)?.action!=='relay')return
  const note=turns.at(-2).text
  return startRelay(note)
 }
 if(a==='reschedule'&&r?.state==='confirmed'){rescheduleId=r.id;return go('times')}
 if(a.startsWith('slot:')){selectedTime=Number(a.slice(5));return go('book')}
 if(a==='owner')rescheduleId=null
 if(live&&(a==='assistant'||a==='message')){appendTurn('assistant','告诉我你的安排，我可以替你转达。','note');return go('visit')}
 if(a==='assistant'||a==='message'){channel=a==='assistant'?'私人 banban 代为转达':'访客留言';return go('compose')}
 if(a.startsWith('open:')){current=a.slice(5);return go('ownerReply')}
 if(a==='accept'&&r?.state==='proposed')return update(r,{state:'confirmed'})
 if(a==='decline')return update(r,{state:'declined',time:null})
 if(a==='keepThread')return copy(location.href.split('#')[0]+'#live='+encodeURIComponent(live)+'&case='+caseId)
 if(a==='returnLink')return copy(requestLink())
 if(a==='share')return go('share')
 if(a==='downloadApp'){
  const key=invitePreview?.key||model.key
  const ownerAvatar=invitePreview?.ownerAvatar||ownerAvatarId()
  const params=new URLSearchParams({invite:key,assistant:assistantAvatarName(),avatar:assistantAvatarId(),ownerAvatar,name:invitePreview?.name||model.name})
  localStorage.setItem('banban.pending.invite',JSON.stringify({key,assistant:assistantAvatarName(),avatar:assistantAvatarId(),ownerAvatar,name:invitePreview?.name||model.name,time:Date.now()}))
  location.href='index.html?'+params.toString()+'#guest';return
 }
 if(a==='inviteLearn')return notice('打开 banban 后会直接进入 '+assistantAvatarName()+'.banban 的聊天')
 if(a==='shareNow'){
  if(navigator.share){
   try{await navigator.share(shareInvitation());return}
   catch(error){if(error.name==='AbortError')return}
  }
  return copy(shareUrl())
 }
 if(a==='copyShare')return copy(shareUrl())
 if(a==='editAvatar')return location.href='index.html?avatar=1#guest'
 if(a==='calendar'&&r?.state==='confirmed'){
 const timestamp=ms=>new Date(ms).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'')
 const title=r.topic.replace(/\\/g,'\\\\').replace(/[;,]/g,c=>'\\'+c).replace(/[\r\n]+/g,' ')
 const content=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//banban//Meetings//ZH','BEGIN:VEVENT','UID:'+r.id+'@banban','DTSTAMP:'+timestamp(Date.now()),'DTSTART:'+timestamp(r.time),'DTEND:'+timestamp(r.time+r.minutes*60000),'SUMMARY:'+title,'END:VEVENT','END:VCALENDAR'].join('\r\n')
 const link=document.createElement('a'),url=URL.createObjectURL(new Blob([content],{type:'text/calendar'}));link.href=url;link.download='banban 会面.ics';link.click();setTimeout(()=>URL.revokeObjectURL(url),1500);return
 }
 if(a==='download')return saveBusinessCard()
 if(a==='rotate'){if(confirm('更换后，之前的联系链接和二维码会失效。继续吗？')){model.key=freshId();persist();go('owner')}return}
 if(['owner','manage','settings','visit','track','ownerReply','invite'].includes(a))go(a)
})
root.addEventListener('submit',async e=>{
 e.preventDefault();model=load()||model
 const field=id=>document.getElementById(id).value.trim(),r=model.requests[current]
 if(page==='manage'&&e.target.id==='memoryForm'&&!external){
  const text=field('memoryText')
  if(!text)return
  const id=editingMemory||freshId()
  try{localStorage.setItem(memoryPrefix+id,JSON.stringify({id,text,source:memorySource,updated:Date.now()}))}catch{return notice('本机存储空间不足，请缩短内容或删除旧资料。')}
  memoryDraft='';editingMemory='';memorySource='';memoryQuery='';managePrompt='';render();notice('已记入长期记忆');return
 }
 if(page==='visit'&&e.target.id==='visitorInput'){
  if(model.policy==='paused'||(hash.has('visit')&&hash.get('visit')!==model.key))return render()
  return visitorSays(field('visitorWords'))
 }
 if(page==='settings'){if(!field('ownerName'))return;const start=+field('startHour'),end=+field('endHour');if(end<=start)return notice('结束时间需要晚于开始时间');model.booking={start,end,minutes:+field('slotMinutes'),buffer:+field('slotBuffer')};model.name=field('ownerName');model.policy=field('policy');model.auto=field('directBook')==='yes';model.ask=field('askFirst')
 if(liveSession){try{const {name,policy,auto,ask,booking}=model;const r=await fetch('/profile',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,policy,auto,ask,booking})});if(!r.ok)throw Error()}catch{return notice('保存失败，请重试')}}
 persist();return go('manage')}
 if(page==='book'){
  if(!field('bookingGuest'))return
  if(model.policy==='paused'||(hash.has('visit')&&hash.get('visit')!==model.key)||!availableTimes(rescheduleId).includes(selectedTime)){go('visit');return notice('可约时间有变化，请重新选择')}
  if(live){
   try{await mailbox(live,{id:caseId,guest:field('bookingGuest'),slot:selectedTime,text:'确认会面',event:freshId()})}catch{await syncVisitor();go('times');return notice('时段可能已变动，请重新选择')}
   localStorage.setItem(guestKey,field('bookingGuest'));appendTurn('assistant','已约定 '+display(selectedTime)+'，会面已记入主人的会话。');return go('visit')
  }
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
 try{const response=await fetch('/session');if(!response.ok)return;const session=await response.json();if(session.visit){liveSession=session;Object.assign(model,session.profile||{});persist();render()}}catch{}
}
async function syncVisitor(){
 const res=await fetch('/mailbox?invite='+encodeURIComponent(live)+'&thread='+encodeURIComponent(caseId))
 if(!res.ok)throw Error('Invite unavailable')
 const data=await res.json()
 Object.assign(model,data.profile);persist();liveSlots=data.slots||[]
 const turns=readThread()
 for(const m of data.history||[]){
  if(m.who==='owner'&&!turns.some(t=>t.action==='owner:'+m.time))turns.push({who:'assistant',text:model.name+' 回复：'+m.text,action:'owner:'+m.time})
  else if(m.who==='guest'&&hash.has('case')&&!turns.some(t=>t.who==='guest'&&t.text===m.text))turns.push({who:'guest',text:m.text})
 }
 const changed=turns.length!==readThread().length
 localStorage.setItem(threadKey(),JSON.stringify(turns))
 if(!guestReady||changed){guestReady=true;if(page==='visit'){const draft=document.getElementById('visitorWords')?.value;render();if(draft&&document.getElementById('visitorWords')){document.getElementById('visitorWords').value=draft;document.getElementById('visitorWords').focus()}}}
}
if(live){
 syncVisitor().catch(()=>notice('无法连接，请核对邀请或稍后刷新。'))
 setInterval(()=>{if(!document.hidden&&page==='visit')syncVisitor().catch(()=>{})},2500)
}else if(!external&&location.hostname==='127.0.0.1')loadLiveOwner()
