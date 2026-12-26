function openChatHelp(initialText='',initialMode=0){
 const choices=t(['帮我开场','接着回复','联系客服'],['Start a chat','Write a reply','Contact support'])
 const examples=t(['刚在 Tinder 匹配，想从照片里的小狗聊起。','对方说：周末想去看展，你有兴趣吗？','黑色 M 码周五前能送到吗？'],['We matched on Tinder. Their profile has a dog.','They asked if I wanted to see an exhibition this weekend.','Can the black size M arrive by Friday?'])
 const context=['',initialText,'']
 let mode=initialMode
 function setup(){
  modal(t('帮我聊天','Help me chat'),`<div class="chatHelp">
  <div class="chatHero"><img src="${assistantAvatarSource()}" alt=""><h3>${t('想跟谁聊？','Who’s on your mind?')}</h3></div>
  <div class="chatModes">${choices.map((x,i)=>`<button aria-pressed="${mode===i}">${x}</button>`).join('')}</div>
  <label for="chatContext">${mode===1?t('想回复哪句话？可删改识别文字','Which message needs a reply? Edit the text below.'):t('聊聊对方，或贴一段对话','Describe the person or paste a conversation')}</label>
  <textarea id="chatContext" rows="3" placeholder="${esc(examples[mode])}">${esc(context[mode])}</textarea>
  <div class="chatExtras"><button id="chatUpload">${t('＋ 聊天截图','＋ Screenshot')}</button><button id="chatSample">${t('试用示例','Try the example')}</button></div>
  <input hidden id="chatImage" type="file" accept="image/*">
  <button class="primary" id="chatGenerate">${t('帮我拟一句','Draft a message')}</button></div>`)
  const box=$('chatContext'),generate=$('chatGenerate')
  function sync(){context[mode]=box.value;generate.disabled=!box.value.trim()}
  box.oninput=sync;sync()
  document.querySelectorAll('.chatModes button').forEach((button,i)=>button.onclick=()=>{mode=i;setup()})
  $('chatSample').onclick=()=>{box.value=examples[mode];sync();box.focus()}
  $('chatUpload').onclick=()=>$('chatImage').click()
  function importImage(file){
   readShot(file,text=>{if(mode===0&&!context[0].trim())mode=1;if(text)context[mode]=[context[mode],text].filter(Boolean).join('\n');setup();if(!text)tip(t('没读到文字，可以直接输入','No text found. Type the context instead.'))})
  }
  $('chatImage').onchange=e=>{if(e.target.files[0])importImage(e.target.files[0])}
  box.onpaste=e=>{const file=e.clipboardData.files[0];if(file?.type.startsWith('image/')){e.preventDefault();importImage(file)}}
  generate.onclick=()=>review(context[mode].trim())
 }
 function review(source){
  if(mode===1)return showReplyChoices(source,setup)
  const drafts=[
   /狗|dog|puppy/i.test(source)?t('照片里的小狗叫什么？它看镜头的时候好认真。','What’s your dog’s name? Such a serious pose for the camera!'):t('嗨，很高兴认识你！最近有什么让你特别开心的小事吗？','Hey, nice to meet you! What’s made you smile lately?'),
   /展|exhibition/i.test(source)?t('听起来不错！你想看哪个展？','That sounds interesting! Which exhibition did you have in mind?'):t('想多听你说一点，你是怎么想的？','I’d love to hear more. What do you think?'),
   t('你好，想请你帮忙确认一下。','Hello, could you help me with this? ')+source
  ]
  modal(t('聊天草稿','Chat draft'),`<div class="chatHelp">
  <div class="chatQuote"><small>${choices[mode]}</small><p>${esc(source)}</p></div>
  <label for="chatDraft">${t('可以这样说','You could say')}</label><textarea class="draftBubble" id="chatDraft" rows="4">${esc(drafts[mode])}</textarea>
  <small>${t('本地示例草稿，可编辑后复制到聊天软件。','Local sample draft. Edit and copy into your chat app.')}</small>
  <button class="primary" id="chatCopy">${t('复制这句话','Copy message')}</button><button id="chatBack">${t('调整背景','Edit context')}</button></div>`)
  const box=$('chatDraft'),copy=$('chatCopy');box.oninput=()=>copy.disabled=!box.value.trim()
  copy.onclick=async()=>{try{await navigator.clipboard.writeText(box.value);tip(t('已复制，可以去聊天了','Copied to clipboard'))}catch{box.focus();box.select();tip(t('已选中文字，请复制','Text selected. Copy it now.'))}}
  $('chatBack').onclick=setup
 }
 setup()
}

function showReplyChoices(source,back){
 const message=source.trim().split(/\n/).filter(Boolean).at(-1).replace(/\s+/g,' ')
 let advice,options
 if(/累|心烦|压力|难受|难过|焦虑|tired|stressed|upset/i.test(message)){
  advice=t('先回应对方此刻的感受，再给对方选择要不要多说。','Acknowledge the feeling and leave room for them to share more.')
  options=t([['关心一点','听起来今天挺难熬的。想跟我说说吗？'],['给点空间','你先歇会儿吧。等你想聊了，我们再慢慢说。'],['问问需要','你现在更想找个人听你说说，还是一起想想办法？']],[['Show care','Sounds like today was rough. Want to tell me about it?'],['Give space','Take a breather. We can talk whenever you feel like it.'],['Ask what helps','Would it help to vent, or would you like to think it through together?']])
 }else if(/展|一起|有空|有兴趣|要不要|约|join|weekend|exhibition|free to/i.test(message)){
  advice=t('先回应邀请，再表明自己的意愿。时间还没定时，可以先问细节。','Acknowledge the invitation, then say what works for you.')
  options=t([['感兴趣',/展/.test(message)?'好呀，你想看哪个展？我看看时间。':'好呀，你打算什么时候去？'],['先问细节','谢谢你想到我！大概是什么时间？我看看能不能安排。'],['婉拒邀请','谢谢你约我呀，这次我就不参加啦。祝你玩得开心！']],[['Interested','Sounds fun! What did you have in mind?'],['Ask for details','Thanks for thinking of me! What time were you considering?'],['Decline kindly','Thanks for inviting me. I’ll sit this one out, but have a lovely time!']])
 }else{
  advice=t('看看对方最后一句想表达什么。意思拿不准时，先请对方多说一点。','Focus on the last message. If the meaning is unclear, ask a short follow-up.')
  options=t([['自然接话','嗯，你接着说，我想多听一点。'],['问清楚些','我想确认一下，你最在意的是哪一点？'],['稍后细聊','我看到了，想认真想一下再回你，可以吗？']],[['Keep talking','Go on, I’d like to hear more.'],['Clarify','What part matters most to you? I want to understand.'],['Take time','I saw your message. Can I take a little time to think it over?']])
 }
 let current=0
 function renderChoice(){
  modal(t('帮我回复','Help me reply'),`<div class="chatHelp">
   <div class="chatQuote"><small>${t('对话原文','Conversation')}</small><p>${esc(source)}</p></div>
   <div class="replyAdvice"><b>${t('接话建议','How to respond')}</b><p>${esc(advice)}</p></div>
   <div class="between"><label for="chatDraft">${esc(options[current][0])}</label><small>${current+1} / ${options.length}</small></div>
   <textarea class="draftBubble" id="chatDraft" rows="3">${esc(options[current][1])}</textarea>
   <div class="chatExtras"><button id="olderReply" ${current===0?'disabled':''}>${t('上一版','Previous')}</button><button id="anotherReply" ${current===options.length-1?'disabled':''}>${t('换一种说法','Another option')}</button></div>
   <button class="primary" id="copyReply">${t('复制这句话','Copy message')}</button>
   <small>${t('本地示例 · 可以编辑后复制','Local examples · Edit before copying')}</small>
   <button id="chatBack">${t('调整对话原文','Edit conversation')}</button></div>`)
  const box=$('chatDraft'),copy=$('copyReply')
  copy.disabled=!box.value.trim()
  box.oninput=()=>{options[current][1]=box.value;copy.disabled=!box.value.trim()}
  $('olderReply').onclick=()=>{current--;renderChoice()}
  $('anotherReply').onclick=()=>{current++;renderChoice()}
  copy.onclick=async()=>{try{await navigator.clipboard.writeText(box.value);tip(t('已复制','Copied'))}catch{box.focus();box.select();tip(t('已选中文字，请复制','Text selected. Copy it now.'))}}
  $('chatBack').onclick=back
 }
 renderChoice()
}

const delegatedChats=new Map()
function delegationHome(){
 const job=delegatedChats.get(dailyKey())
 if(!job)return ''
 return '<article class="latestShot"><small>'+t('网页聊天委托 · 本次预览','Web chat task · Preview')+'</small><p>'+esc(job.goal)+'</p>'+act(t('查看委托','View task'),'delegateChat()','soft')+'</article>'
}
function delegateChat(){
 const key=dailyKey(),existing=delegatedChats.get(key)
 if(existing)return delegationStatus(existing)
 const job={goal:'',page:'',recipient:'',auto:true,stage:'ready'}
 function form(){
  modal(t('帮我聊天','Delegate a chat'),`<form id="delegateForm" class="chatHelp">
  <div class="chatHero"><img src="${assistantAvatarSource()}" alt=""><h3>${t('把什么事交给我？','What shall I handle?')}</h3></div>
  <label for="delegateGoal">${t('希望聊出什么结果？','What outcome do you want?')}</label>
  <textarea id="delegateGoal" required maxlength="800" placeholder="${t('帮我问清黑色 M 码周五前能不能送到','Find out if the black size M can arrive by Friday')}">${esc(job.goal)}</textarea>
  <label for="delegatePage">${t('在哪个网页聊？','Which webpage?')}</label><input id="delegatePage" type="url" required placeholder="https://…" value="${esc(job.page)}">
  <label for="delegateRecipient">${t('和谁聊？','Who is the conversation with?')}</label><input id="delegateRecipient" required maxlength="100" placeholder="${t('商家客服或联系人名称','Store support or contact name')}" value="${esc(job.recipient)}">
  <button class="primary">${t('下一步 · 确认权限','Next · Review access')}</button>
  <button type="button" id="delegateExample" class="bare">${t('试试客服示例','Try a support example')}</button></form>`)
  $('delegateExample').onclick=()=>{Object.assign(job,{goal:t('帮我确认黑色 M 码周五前能否送到。','Check whether the black size M can arrive by Friday.'),page:'https://shop.example/chat/order-1024',recipient:t('订单 1024 的商家客服','Support for order 1024')});form()}
  $('delegateForm').onsubmit=e=>{
   e.preventDefault()
   const url=new URL($('delegatePage').value)
   if(!['http:','https:'].includes(url.protocol)||url.username||url.password)return tip(t('请填写网页的 http 或 https 地址','Enter an http or https webpage URL'))
   Object.assign(job,{goal:$('delegateGoal').value.trim(),page:url.href,recipient:$('delegateRecipient').value.trim()})
   if(job.goal&&job.recipient)access()
  }
 }
 function access(){
  modal(t('授权这次聊天','Authorize this task'),`<div class="chatHelp">
   <div class="chatQuote"><small>${esc(job.recipient)}</small><p>${esc(job.page)}</p></div><p>${esc(job.goal)}</p>
   <label for="delegateScope">${t('允许 banban 做什么？','What can banban do?')}</label>
   <select id="delegateScope"><option value="auto">${t('读取这段对话，代我发送和追问','Read, send and follow up in this conversation')}</option><option value="review">${t('读取这段对话，每次发送前问我','Read this conversation and ask before each send')}</option></select>
   <small>${t('权限仅用于本次任务，结束或撤回时失效。当前为本地演示。','Access ends when the task ends or you revoke it. Local preview.')}</small>
   <button id="delegateStart" class="primary">${t('授权并预览执行','Authorize and preview')}</button><button id="delegateBack" class="bare">${t('修改任务','Edit task')}</button></div>`)
  $('delegateScope').value=job.auto?'auto':'review'
  $('delegateBack').onclick=form
  $('delegateStart').onclick=()=>{job.auto=$('delegateScope').value==='auto';job.stage=job.auto?'waiting':'ready';delegatedChats.set(key,job);refreshLatestShot();delegationStatus(job)}
 }
 form()
}
function delegationStatus(job){
 const sample=job.page==='https://shop.example/chat/order-1024'&&/黑色 M 码周五|black size M can arrive by Friday/.test(job.goal)&&/1024/.test(job.recipient)
 const finished=job.stage==='done'
 const status=!sample?t('等待连接网页','Awaiting website connection'):finished?t('已完成 · 授权已结束','Completed · Access ended'):job.stage==='waiting'?t('等待对方回复','Waiting for a reply'):job.auto?t('已授权代发','Sending authorized'):t('等待你确认首条消息','First message needs approval')
 const opening=sample?t('你好，请问黑色 M 码现在有货吗？如果今天下单，周五前能送到吗？','Is the black size M in stock, and can it arrive by Friday?'):job.goal
 modal(t('委托进度 · 演示','Task progress · Demo'),`<div class="chatHelp">
 <div class="chatQuote"><small>${esc(job.recipient)} · ${esc(new URL(job.page).host)}</small><p>${esc(job.goal)}</p></div>
 <b>${status}</b><small>${t('仅模拟此网页中的对话，真实账号尚未连接。','Simulated conversation. No live account connected.')}</small>
 ${sample?'<div class="replyAdvice"><b>banban</b><p>'+esc(opening)+'</p></div>':''}
 ${finished?'<div class="chatQuote"><small>'+t('示例客服回复','Sample support reply')+'</small><p>'+t('黑色 M 码有货，今天可以发货，周五送达暂时无法保证。','In stock. Ships today, but Friday delivery is not guaranteed.')+'</p></div>':''}
 ${!sample?'<p>'+t('此网页尚未接入。可在原网页查看指定的聊天对象。','This site is not connected yet. Open the original page to find the conversation.')+'</p><a target="_blank" rel="noopener noreferrer" href="'+esc(job.page)+'">'+t('打开指定网页','Open webpage')+'</a>':''}
 ${sample&&!finished?'<button id="progressDemo" class="primary">'+(job.stage==='waiting'?t('查看示例答复','View sample reply'):job.auto?t('预览代发','Preview sending'):t('确认这句并模拟发送','Approve and simulate sending'))+'</button>':''}
 ${readDaily().some(x=>!x.done)?'<button class="soft" id="attachWeb">补充到已有事项</button>':''}
 <button id="endDelegate" class="outline">${finished?t('收起并结束','Close task'):t('撤回授权并结束','Revoke and end task')}</button></div>`)
 if($('attachWeb'))$('attachWeb').onclick=()=>attachMaterial('网页聊天 · 演示',finished?'黑色 M 码有货，今天可以发货，周五送达暂时无法保证。':job.goal+' · '+status)
 if($('progressDemo'))$('progressDemo').onclick=()=>{job.stage=job.stage==='waiting'?'done':'waiting';delegationStatus(job)}
 $('endDelegate').onclick=()=>{delegatedChats.delete(dailyKey());refreshLatestShot();closeSheet()}
}
