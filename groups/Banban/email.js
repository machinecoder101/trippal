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
 modal(t('处理邮件','Email'),`<div class="chatHelp"><div class="chatHero"><img src="fluffy.png" alt=""><h3>${t('哪封邮件需要我跟进？','Which email needs a follow-up?')}</h3></div>
 ${act(t('粘贴邮件开始跟进','Paste an email'),'prepareMail(false)','primary')}
 ${act(t('试用退款邮件','Try a refund email'),'prepareMail(true)','soft')}
 </div>`)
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
