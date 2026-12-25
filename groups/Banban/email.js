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
 modal(t('处理邮件','Email'),`<div class="batchHelp"><div class="chatHero"><img src="fluffy.png" alt=""><div><h3>${t('让我帮你处理全部邮件','Let me handle your inbox')}</h3><p>${t('授权后，我会扫描全部邮件，整理重要内容、待回复事项和需要你决定的事情。','After you authorize, I will scan your inbox and organize important messages, replies and decisions.')}</p></div></div>
 <div class="permissionCard"><b>${t('本次授权范围','Permission scope')}</b><span>${t('读取邮件 · 提取信息 · 生成草稿 · 创建待办','Read emails · extract information · draft replies · create tasks')}</span><small>${t('发送邮件前仍会让你确认。','You review before anything is sent.')}</small></div>
 ${act(t('授权 banban 处理全部邮件','Authorize banban to process all email'),'authorizeEmail()','primary')}
 ${act(t('先体验一组示例邮件','Preview with sample emails'),'emailBatchDemo()','soft')}
 </div>`)
}
function authorizeEmail(){emailBatchDemo(true)}
function emailBatchDemo(authorized=false){
 modal(t('邮件处理结果','Inbox results'),`<div class="batchHelp"><div class="batchStatus"><span class="statusDot"></span><b>${authorized?t('已授权，正在处理全部邮件…','Authorized. Processing your inbox…'):t('示例邮件已处理完成','Sample inbox processed')}</b><small>${t('扫描 48 封邮件 · 已整理 48 封','48 emails scanned · 48 organized')}</small></div>
 <div class="batchStats"><div><b>3</b><span>${t('需要你回复','Need reply')}</span></div><div><b>5</b><span>${t('已提取待办','Tasks found')}</span></div><div><b>40</b><span>${t('已归档摘要','Summaries')}</span></div></div>
 <div class="batchSection"><h3>${t('需要你处理的事情','Things needing you')}</h3><div class="batchRow"><span class="batchIcon urgent">!</span><div><b>${t('退款进度需要确认','Refund follow-up needs review')}</b><small>${t('banban 已准备好回复草稿','banban prepared a reply draft')}</small></div><button class="batchLink" onclick="prepareMail(true)">${t('查看','Review')}</button></div><div class="batchRow"><span class="batchIcon task">✓</span><div><b>${t('周五前跟进 2 封邮件','2 follow-ups due before Friday')}</b><small>${t('已加入首页待办','Added to homepage tasks')}</small></div><button class="batchLink" onclick="showDaily()">${t('查看','View')}</button></div></div>
 <div class="batchSection"><h3>${t('你可以让我继续做','What I can do next')}</h3><div class="batchActions">${act(t('生成全部回复草稿','Draft all replies'),'tip(\'已生成 3 封回复草稿\')','soft')}${act(t('查看重要邮件','View important emails'),'tip(\'已筛出 3 封重要邮件\')','soft')}</div></div>
 <small>${t('banban 会持续整理新邮件，发送前会征求你的确认。','banban keeps organizing new mail and asks before sending.')}</small></div>`)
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
