function emailShortcut(){
 return act('<span aria-hidden="true" style="color:#337b74">✉</span>'+t('处理邮件','Email'),'openEmail()','chip')
}
function mailStatus(item){
 if(item.done)return t('已完成','Completed')
 if(item.reply)return t('收到回信 · 等你决定','Reply received · Review')
 if(item.when&&new Date(item.when)<=new Date())return t('已到跟进时间','Follow-up due')
 return t('等待回信','Waiting for a reply')
}
function openEmail(){
 modal(t('处理邮件','Email'),`<div class="mailFlow"><div class="mailFlowHead"><span class="mailStep active">1</span><span></span><span class="mailStep">2</span><span></span><span class="mailStep">3</span><span></span><span class="mailStep">4</span></div><div class="mailHero"><img src="fluffy.png" alt=""><div><h3>${t('让 banban 管理你的收件箱','Let banban manage your inbox')}</h3><p>${t('连接一次，banban 会持续整理新邮件，提取待办、风险和需要你决定的事项。','Connect once. banban keeps organizing new messages, tasks, risks and decisions.')}</p></div></div>
 <div class="mailProviders"><button onclick="connectEmail('Gmail')"><b>G</b><span>Gmail<small>${t('连接 Gmail 收件箱','Connect Gmail inbox')}</small></span><i>›</i></button><button onclick="connectEmail('Outlook')"><b class="outlook">O</b><span>Outlook<small>${t('连接 Outlook 收件箱','Connect Outlook inbox')}</small></span><i>›</i></button><button onclick="connectEmail('其他邮箱')"><b class="other">@</b><span>${t('其他邮箱','Other email')}<small>${t('使用邮箱地址和授权登录','Use email and authorization')}</small></span><i>›</i></button></div>
 <div class="permissionCard"><b>${t('banban 会做什么','What banban will do')}</b><span>${t('读取邮件 · 提取信息 · 归纳重点 · 生成草稿 · 创建待办','Read · extract · summarize · draft replies · create tasks')}</span><small>${t('发送、删除和移动邮件前都会让你确认。','You review before sending, deleting or moving mail.')}</small></div>
 ${act(t('先体验一组示例邮件','Preview with sample emails'),'connectEmail(\'示例邮箱\')','soft')}</div>`)
}
function connectEmail(provider){
 modal(t('连接邮箱','Connect inbox'),`<div class="mailFlow"><div class="mailFlowHead"><span class="mailStep done">✓</span><span></span><span class="mailStep active">2</span><span></span><span class="mailStep">3</span><span></span><span class="mailStep">4</span></div><div class="mailConnectCard"><b>${t('连接 '+provider,'Connect '+provider)}</b><p>${t('授权 banban 读取收件箱，用于整理重点、生成草稿和创建待办。','Authorize banban to read your inbox to organize, draft and create tasks.')}</p><label class="mailCheck"><input type="checkbox" checked> ${t('读取收件箱和邮件正文','Read inbox and message content')}</label><label class="mailCheck"><input type="checkbox" checked> ${t('读取附件名称和日历信息','Read attachment names and calendar details')}</label><label class="mailCheck"><input type="checkbox"> ${t('允许 banban 代你发送邮件','Allow banban to send email for you')}</label><small>${t('发送权限默认关闭，随时可以在设置中撤销。','Send permission is off by default and can be revoked anytime.')}</small></div>${act(t('授权并开始整理','Authorize and organize'),'authorizeEmail(\''+provider+'\')','primary')} ${act(t('返回','Back'),'openEmail()','bare')}</div>`)
}
function authorizeEmail(provider='示例邮箱'){emailBatchDemo(true,provider)}
function emailBatchDemo(authorized=false,provider='示例邮箱'){
 modal(t('正在整理收件箱','Organizing inbox'),`<div class="mailFlow"><div class="mailFlowHead"><span class="mailStep done">✓</span><span></span><span class="mailStep done">✓</span><span></span><span class="mailStep active">3</span><span></span><span class="mailStep">4</span></div><div class="batchStatus"><span class="statusDot"></span><b>${authorized?t('banban 正在整理全部邮件…','banban is organizing your inbox…'):t('正在处理示例邮件…','Processing sample inbox…')}</b><small>${t('正在提取重点、待办和需要确认的动作','Extracting priorities, tasks and actions for review')}</small></div><div class="mailScanRows"><span>✓ ${t('识别发件人和主题','Identify senders and subjects')}</span><span>✓ ${t('提取日期、金额和待办','Extract dates, amounts and tasks')}</span><span>✓ ${t('判断风险和回复优先级','Rank risk and reply priority')}</span></div><button class="primary" onclick="emailInbox('${provider}')">${t('查看整理结果','View organized inbox')}</button></div>`)
}
function emailInbox(provider='示例邮箱'){
 modal(t('收件箱已整理','Inbox organized'),`<div class="mailFlow"><div class="mailFlowHead"><span class="mailStep done">✓</span><span></span><span class="mailStep done">✓</span><span></span><span class="mailStep done">✓</span><span></span><span class="mailStep active">4</span></div><div class="mailInboxHead"><div><small>${esc(provider)} · ${t('刚刚更新','updated just now')}</small><h2>${t('今天先处理这 3 件事','Handle these 3 things first')}</h2></div><span class="mailLive">● ${t('持续整理中','Organizing')}</span></div><div class="mailStats"><div><b>3</b><span>${t('需要你决定','Your decision')}</span></div><div><b>5</b><span>${t('已生成待办','Tasks created')}</span></div><div><b>40</b><span>${t('已归纳邮件','Summarized')}</span></div></div><div class="mailTabs"><button class="active">${t('待处理 3','To review 3')}</button><button>${t('待办 5','Tasks 5')}</button><button>${t('全部 48','All 48')}</button></div><div class="mailQueue"><button class="mailQueueRow urgent" onclick="reviewMailQueue(0)"><span>!</span><div><b>${t('退款进度需要确认','Refund status needs review')}</b><small>${t('banban 已准备回复草稿 · 商家客服','Draft ready · Merchant support')}</small></div><i>›</i></button><button class="mailQueueRow" onclick="reviewMailQueue(1)"><span>↗</span><div><b>${t('会议时间冲突，需要改期','Meeting conflict needs rescheduling')}</b><small>${t('已提取时间 · 建议两个可用时段','Time extracted · Two slots suggested')}</small></div><i>›</i></button><button class="mailQueueRow" onclick="reviewMailQueue(2)"><span>⚠</span><div><b>${t('付款链接可能需要核验','Payment link may need verification')}</b><small>${t('风险提醒 · 先检查发件人','Risk alert · Check sender first')}</small></div><i>›</i></button></div><div class="mailInboxActions">${act(t('先处理待确认事项','Review priority items'),'reviewMailQueue(0)','primary')}${act(t('查看首页待办','View homepage tasks'),'showDaily()','soft')}</div><small>${t('banban 会继续整理新邮件。发送、删除和移动邮件前会让你确认。','banban keeps organizing new mail. You review before sending, deleting or moving.')}</small></div>`)
}
function reviewMailQueue(index){
 const items=[{title:t('退款进度需要确认','Refund status needs review'),from:t('商家客服','Merchant support'),summary:t('退款预计周五前到账，是否需要回复确认？','Refund is expected by Friday. Do you want to reply?'),draft:t('你好，我会在周五前核对到账情况。如果没有收到，我会再次联系。谢谢。','Thanks. I will check the refund by Friday and follow up if it has not arrived.')},{title:t('会议时间冲突，需要改期','Meeting conflict needs rescheduling'),from:'Nora · 会议邀请',summary:t('同一时间已有日程，banban 找到两个可用时段。','You already have another event. banban found two available slots.'),draft:t('你好，这个时间我有安排。周四 15:00 或周五 10:30 是否方便？','I have another commitment at that time. Would Thursday at 3 PM or Friday at 10:30 AM work?')},{title:t('付款链接可能需要核验','Payment link may need verification'),from:t('未知发件人','Unknown sender'),summary:t('邮件包含付款链接，发件人信息与历史记录不一致。','The email contains a payment link and the sender differs from your history.'),draft:''}][index]||null
 if(!items)return emailInbox()
 modal(items.title,`<div class="mailReview"><div class="mailReviewMeta"><span class="batchIcon ${index===2?'urgent':'task'}">${index===2?'⚠':'✉'}</span><div><b>${items.from}</b><small>${t('由 banban 从收件箱提取','Extracted by banban')}</small></div></div><div class="replyAdvice"><b>${t('banban 的判断','banban’s read')}</b><p>${items.summary}</p></div>${items.draft?`<label>${t('建议回复草稿','Suggested reply')}</label><textarea id="mailDraft" rows="4">${esc(items.draft)}</textarea><div class="mailReviewActions">${act(t('保存草稿','Save draft'),'tip(\'已保存草稿\')','soft')}${act(t('加入待办','Add to task'),'prepareMail(true)','outline')}</div>`:`<div class="riskNotice"><b>${t('建议暂不操作','Pause before acting')}</b><p>${items.summary}</p></div>`}${act(t('返回收件箱','Back to inbox'),'emailInbox()','bare')}</div>`)
}
function mailConnection(){
 modal(t('连接邮箱','Connect inbox'),'<p>'+t('当前原型支持粘贴邮件。自动接收转发和同步回信需要接入邮箱服务。','Paste email in this prototype. Forwarding and reply sync require an email provider connection.')+'</p>'+act(t('粘贴邮件开始跟进','Paste an email'),'prepareMail(false)'))
}
function prepareMail(sample){
 const title=sample?t('退款进度','Refund status'):''
 const original=sample?t('商家客服：退款申请已受理，预计周五前原路退回。','Merchant support: Your refund should arrive by Friday.'):''
 const goal=sample?t('周五前还没收到退款，就帮我跟进。','Follow up on Friday if the refund has not arrived.'):''
 const friday=new Date()
 friday.setDate(friday.getDate()+(5-friday.getDay()+7)%7)
 friday.setHours(17,0,0,0)
 if(friday<=new Date())friday.setDate(friday.getDate()+7)
 const date=sample?new Date(friday.getTime()-friday.getTimezoneOffset()*60000).toISOString().slice(0,16):''
 modal(t('跟进一封邮件','Follow an email'),`<form id="mailForm" class="chatHelp">
 <label>${t('邮件主题','Subject')}<input id="mailTitle" required maxlength="160" value="${esc(title)}"></label>
 <label>${t('邮件原文','Email text')}<textarea id="mailOriginal" required rows="2">${esc(original)}</textarea></label>
 <label>${t('要我跟进什么？','What should I follow up on?')}<textarea id="mailGoal" required rows="2">${esc(goal)}</textarea></label>
 <label>${t('跟进时间','Follow up at')}<input id="mailWhen" required type="datetime-local" value="${date}"></label>
 <small>${t('邮件和提醒保存在本机，到期可在首页查看。','Saved on this device. Check the homepage for due items.')}</small>
 ${readDaily().some(x=>!x.done)?'<button type="button" class="soft" id="attachEmail">补充到已有事项</button>':''}
 <button class="primary">${t('加入首页待办','Add to tasks')}</button></form>`)
 if($('attachEmail'))$('attachEmail').onclick=()=>{const text=$('mailOriginal').value.trim();if(text)attachMaterial('邮件',text);else tip('请填写邮件原文')}
 $('mailForm').onsubmit=e=>{
  e.preventDefault()
  const name=$('mailTitle').value.trim(),original=$('mailOriginal').value.trim(),goal=$('mailGoal').value.trim()
  if(!name||!original||!goal)return tip(t('请填写主题、原文和跟进要求','Enter the subject, email and follow-up request'))
  saveDaily([{name,original,goal,when:$('mailWhen').value,mail:true,sample,done:false},...readDaily()])
  closeSheet();tip(t('已加入首页待办','Added to tasks'))
 }
}
function mailDetail(index){
 const tasks=readDaily(),item=tasks[index]
 if(!item?.mail)return showDaily()
 modal(esc(item.name),`<div class="chatHelp"><div class="replyAdvice"><b>${mailStatus(item)}</b><p>${esc(item.goal)}</p><small>${esc(item.when.replace('T',' '))}</small></div>
 ${caseHistory(item)}<details><summary>${t('邮件原文','Original email')}</summary><p>${esc(item.original)}</p></details>
 ${item.reply?'<div class="chatQuote"><small>'+t('最新回信','Latest reply')+'</small><p>'+esc(item.reply)+'</p></div>':''}
 ${item.done?'':`<label for="mailReply">${t('补充最新回信','Add a reply')}</label><textarea id="mailReply" rows="2"></textarea>
 ${item.sample?act(t('填入示例回信','Use sample reply'),"document.getElementById('mailReply').value=this.dataset.reply",'bare'):''}
 <button class="primary" id="updateMail">${t('更新这条待办','Update this task')}</button>`}
 <button id="mailFinish" class="outline">${item.done?t('重新跟进','Reopen'):t('标记完成','Mark complete')}</button></div>`)
 const sampleButton=document.querySelector('#overlay button[data-reply],#overlay .chatHelp .bare')
 if(sampleButton)sampleButton.dataset.reply=t('商家客服：退款已发出，请核对到账记录。','The refund was issued. Please check your statement.')
 if($('updateMail'))$('updateMail').onclick=()=>{
  const reply=$('mailReply').value.trim()
  if(!reply)return tip(t('请填写回信内容','Enter the reply'))
  item.reply=reply;saveDaily(tasks);mailDetail(index)
 }
 $('mailFinish').onclick=()=>{item.done=!item.done;saveDaily(tasks);closeSheet()}
}
