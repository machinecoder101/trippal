let mailFlowState={connected:false,provider:'',stage:'welcome',permissions:{read:true,send:false},messages:[],queueIndex:null}

function emailShortcut(compact=false){
 return act(icon('mail',18,'#337b74')+t(compact?'邮件':'处理邮件','Email'),'openEmail()','chip')
}
function mailStatus(item){
 if(item.done)return t('已完成','Completed')
 if(item.reply)return t('收到回信 · 等你决定','Reply received · Review')
 if(item.when&&new Date(item.when)<=new Date())return t('已到跟进时间','Follow-up due')
 return t('等待回信','Waiting for a reply')
}
function mailScreen(title,body){
 $('app').innerHTML='<main class="mailFullscreen"><header class="mailFullHeader"><button class="mailBack" type="button" aria-label="'+t('返回首页','Back home')+'" onclick="closeEmail()">'+icon('next',22)+'</button><h1>'+title+'</h1><button class="mailHeaderAction" type="button" aria-label="'+t('权限设置','Permissions')+'" onclick="mailPermissions()">'+icon('settings',18)+'</button></header>'+body+'</main>'
 document.body.style.overflow=''
}
function closeEmail(){mailFlowState.stage='welcome';mailFlowState.messages=[];mailFlowState.queueIndex=null;render()}
function mailChatRows(){
 return mailFlowState.messages.map(m=>'<div class="mailChatMessage '+(m.who==='user'?'mine':'assistant')+'">'+(m.who==='assistant'?'<img src="'+assistantAvatarSource()+'" alt="">':'')+'<div><small>'+t(m.who==='user'?'你':'banban',m.who==='user'?'You':'banban')+'</small><div class="mailChatBubble">'+m.text+'</div></div></div>').join('')
}
function mailComposer(){
 return '<form id="mailChatForm" class="composer shotChatComposer mailComposer"><button type="button" class="shotChatMode" aria-label="'+t('切换键盘','Switch keyboard')+'">'+glyph('keyboard')+'</button><textarea id="mailChatInput" rows="1" autocomplete="off" placeholder="'+t('告诉 banban 你希望今天怎么处理邮件…','Tell banban how to handle today’s inbox…')+'" aria-label="'+t('询问邮件处理','Ask about email')+'"></textarea><button type="button" aria-label="'+t('添加附件','Add attachment')+'" onclick="mailAttachment()">'+glyph('camera')+'</button><button type="button" aria-label="'+t('更多','More')+'" onclick="mailPermissions()">'+glyph('plus')+'</button><button type="submit" class="send" aria-label="'+t('发送','Send')+'">'+icon('up',21)+'</button></form>'
}
function mailWorkspace(stage='welcome',index=null){
 mailFlowState.stage=stage;mailFlowState.queueIndex=index
 const intro=stage==='welcome'?'<div class="mailChatMessage assistant"><img src="'+assistantAvatarSource()+'" alt=""><div><small>banban</small><div class="mailChatBubble">'+t('把整个收件箱交给我就好。我会先读完、归纳重点、提取待办和风险，再把真正需要你决定的动作交给你。','Give me the whole inbox. I will read, organize, extract tasks and risks, then bring you only the decisions that need you.')+'</div></div></div>':mailChatRows()
 const body='<section class="mailChat"><div class="mailChatIntro"><img src="'+assistantAvatarSource()+'" alt=""><div><h2>'+t('banban 管理我的邮件','banban manages my email')+'</h2><p>'+t('一次授权，持续处理。你只在需要决定时出现。','One authorization. Continuous processing. You step in only when a decision is needed.')+'</p></div><span class="mailLive">● '+(mailFlowState.connected?t('持续整理中','Organizing'):t('未连接','Not connected'))+'</span></div><div id="mailChatLog" class="mailChatLog">'+intro+'</div>'+mailQuick(stage)+(stage==='welcome'?mailStartCard():stage==='permission'?mailPermissionCard():stage==='processing'?mailProcessingCard():stage==='digest'?mailDigestCard():stage==='review'?mailReviewCard(index):stage==='activity'?mailActivityCard():'')+mailComposer()+'</section>'
 mailScreen(t('处理邮件','Email'),body)
 const form=$('mailChatForm'),input=$('mailChatInput');if(form)form.onsubmit=e=>{e.preventDefault();mailChatSend(input.value)}
}
function mailQuick(stage){
 if(stage==='welcome')return '<div class="mailChatQuick"><button type="button" onclick="connectEmail(\'Gmail\')">'+t('连接我的 Gmail','Connect Gmail')+'</button></div>'
 if(stage==='digest')return '<div class="mailChatQuick"><button type="button" onclick="mailChatSend(\'处理今天最重要的邮件\')">'+t('处理今天最重要的','Handle top priorities')+'</button><button type="button" onclick="mailChatSend(\'告诉我今天的待办\')">'+t('只看待办','Show tasks')+'</button><button type="button" onclick="mailChatSend(\'查看处理记录\')">'+t('查看处理记录','View activity')+'</button></div>'
 return '<div class="mailChatQuick"><button type="button" onclick="mailChatSend(\'继续处理全部邮件\')">'+t('继续处理全部邮件','Keep processing inbox')+'</button><button type="button" onclick="mailPermissions()">'+t('管理权限','Manage permissions')+'</button></div>'
}
function mailStartCard(){
 return '<div class="mailStartCard"><div><b>'+t('你只需要给我一次授权','You only authorize once')+'</b><p>'+t('连接后我会自动处理整批邮件，默认只读，不会自动发送、删除或移动。','After connecting, I process the whole inbox. Read-only by default. I never send, delete or move mail automatically.')+'</p></div><button class="primary" onclick="connectEmail(\'Gmail\')">'+t('连接邮箱','Connect inbox')+'</button></div>'
}
function mailPermissionCard(){
 const provider=esc(mailFlowState.provider||'Gmail')
 return '<div class="mailPermission"><div class="mailPermissionTitle"><span class="mailProviderMark">'+(provider==='Outlook'?'O':'G')+'</span><div><b>'+t('连接 '+provider,'Connect '+provider)+'</b><small>'+t('授权一次，后续持续整理','Authorize once for continuous organization')+'</small></div></div><div class="mailScope"><label><input type="checkbox" checked disabled> '+t('读取收件箱和邮件正文','Read inbox and message content')+'</label><label><input type="checkbox" checked disabled> '+t('读取附件名称和日历信息','Read attachment names and calendar details')+'</label><label><input type="checkbox" '+(mailFlowState.permissions.send?'checked':'')+' onchange="mailFlowState.permissions.send=this.checked"> '+t('允许 banban 代你发送邮件','Allow banban to send email for you')+'</label></div><small>'+t('发送权限默认关闭。任何发送、删除或移动动作都会在执行前再次确认。','Send permission is off by default. Sending, deleting or moving always requires confirmation.')+'</small><button class="primary" onclick="authorizeEmail(\''+provider+'\')">'+t('授权并开始处理全部邮件','Authorize and process inbox')+'</button><button class="bare" onclick="mailWorkspace(\'welcome\')">'+t('返回','Back')+'</button></div>'
}
function mailProcessingCard(){
 return '<div class="mailProcessing"><span class="statusDot"></span><div><b>'+t('banban 正在处理全部邮件…','banban is processing the whole inbox…')+'</b><small>'+t('读取 → 归纳 → 提取待办 → 判断风险 → 准备需要你确认的动作','Read → organize → extract tasks → detect risk → prepare decisions')+'</small></div><div class="mailProgress"><i></i><i></i><i></i><i></i></div></div>'
}
function mailDigestCard(){
 return '<div class="mailDigest"><div class="mailDigestTop"><div><small>'+esc(mailFlowState.provider||t('示例邮箱','Sample inbox'))+' · '+t('刚刚更新','updated just now')+'</small><h2>'+t('我已经处理完今天的收件箱','I finished processing today’s inbox')+'</h2></div><span class="mailLive">● '+t('持续整理中','Organizing')+'</span></div><div class="mailDigestStats"><div><b>3</b><span>'+t('需要你决定','Need your decision')+'</span></div><div><b>5</b><span>'+t('已生成待办','Tasks created')+'</span></div><div><b>40</b><span>'+t('已归纳邮件','Summarized')+'</span></div></div><div class="mailDigestSummary"><b>'+t('今天我替你做完了','Done for you today')+'</b><p>'+t('48 封邮件已完成首轮整理。3 件事需要你决定，其他邮件我已归档到摘要里。','48 emails are organized. 3 decisions need you. The rest are summarized for you.')+'</p></div><div class="mailQueue"><button class="mailQueueRow urgent" onclick="reviewMailQueue(0)"><span>!</span><div><b>'+t('退款进度需要确认','Refund status needs review')+'</b><small>'+t('草稿已准备好 · 商家客服','Draft ready · Merchant support')+'</small></div><i>›</i></button><button class="mailQueueRow" onclick="reviewMailQueue(1)"><span>↗</span><div><b>'+t('会议时间冲突，需要改期','Meeting conflict needs rescheduling')+'</b><small>'+t('已找到两个可用时段','Two open slots found')+'</small></div><i>›</i></button><button class="mailQueueRow" onclick="reviewMailQueue(2)"><span>⚠</span><div><b>'+t('付款链接可能需要核验','Payment link may need verification')+'</b><small>'+t('风险提醒 · 先检查发件人','Risk alert · Check sender first')+'</small></div><i>›</i></button></div><div class="mailDigestFoot"><small>'+t('我会继续自动整理新邮件。你可以随时在这里告诉我处理规则。','I will keep organizing new mail. Tell me your rules here anytime.')+'</small><button class="soft" onclick="showDaily()">'+t('查看首页待办','View homepage tasks')+'</button></div></div>'
}
function mailReviewCard(index){
 const items=[{title:t('退款进度需要确认','Refund status needs review'),from:t('商家客服','Merchant support'),summary:t('退款预计周五前到账。我已经写好一封简短回复，你确认后我再发送。','The refund should arrive by Friday. I drafted a short reply and will send it only after you confirm.'),draft:t('你好，我会在周五前核对到账情况。如果没有收到，我会再次联系。谢谢。','Thanks. I will check the refund by Friday and follow up if it has not arrived.')},{title:t('会议时间冲突，需要改期','Meeting conflict needs rescheduling'),from:'Nora · 会议邀请',summary:t('同一时间已有日程。我找到两个可用时段，准备好改期回复。','You already have another event. I found two open slots and prepared a rescheduling reply.'),draft:t('你好，这个时间我有安排。周四 15:00 或周五 10:30 是否方便？','I have another commitment at that time. Would Thursday at 3 PM or Friday at 10:30 AM work?')},{title:t('付款链接可能需要核验','Payment link may need verification'),from:t('未知发件人','Unknown sender'),summary:t('邮件包含付款链接，发件人信息与历史记录不一致。我建议先不打开，也不回复。','This email contains a payment link, but the sender differs from your history. I recommend not opening or replying yet.'),draft:''}][index]||null
 if(!items)return mailWorkspace('digest')
 return '<article class="mailDecision"><div class="mailReviewMeta"><span class="batchIcon '+(index===2?'urgent':'task')+'">'+(index===2?icon('alert',17):icon('mail',17))+'</span><div><b>'+items.title+'</b><small>'+items.from+' · '+t('需要你决定','Decision needed')+'</small></div></div><div class="mailChatMessage assistant"><img src="'+assistantAvatarSource()+'" alt=""><div><small>banban</small><div class="mailChatBubble">'+items.summary+'</div></div></div>'+(items.draft?'<label for="mailDraft">'+t('准备发送的草稿','Draft ready to send')+'</label><textarea id="mailDraft" rows="4">'+esc(items.draft)+'</textarea><div class="mailDecisionActions"><button class="primary" onclick="approveMail('+index+')">'+t('确认并发送','Approve and send')+'</button><button class="outline" onclick="mailDraftEdit()">'+t('继续修改','Keep editing')+'</button></div>':'<div class="riskNotice"><b>'+t('建议暂不操作','Pause before acting')+'</b><p>'+items.summary+'</p></div><button class="outline" onclick="markMailSafe('+index+')">'+t('标记为已核验','Mark as checked')+'</button>')+'<button class="bare" onclick="mailWorkspace(\'digest\')">'+t('返回邮件摘要','Back to digest')+'</button></article>'
}
function mailActivityCard(){
 return '<div class="mailActivity"><div class="mailActivityRow"><span>✓</span><div><b>'+t('读取并归纳 48 封邮件','Read and summarized 48 emails')+'</b><small>'+t('刚刚 · 自动完成','Just now · Completed automatically')+'</small></div></div><div class="mailActivityRow"><span>✓</span><div><b>'+t('创建 5 条首页待办','Created 5 homepage tasks')+'</b><small>'+t('刚刚 · 等待你处理','Just now · Waiting for you')+'</small></div></div><div class="mailActivityRow pending"><span>!</span><div><b>'+t('保留 3 个需要你确认的动作','Held 3 actions for your approval')+'</b><small>'+t('发送权限仍由你掌控','You still control send permission')+'</small></div></div></div>'
}
function openEmail(){mailWorkspace(mailFlowState.connected?'digest':'welcome')}
function connectEmail(provider='Gmail'){mailFlowState.provider=provider;mailWorkspace('permission')}
function authorizeEmail(provider='Gmail'){mailFlowState.provider=provider;mailFlowState.connected=true;mailWorkspace('processing');setTimeout(()=>mailWorkspace('digest'),850)}
function emailBatchDemo(){authorizeEmail('示例邮箱')}
function emailInbox(){mailWorkspace('digest')}
function reviewMailQueue(index){mailWorkspace('review',index)}
function approveMail(index){mailFlowState.messages.push({who:'assistant',text:t('我已记录你的确认。原型中不会真正发送邮件，正式接入后我会在这里执行并留下活动记录。','I recorded your approval. This prototype does not send real email. Once connected, I will execute it here and keep an activity record.')});mailWorkspace('activity')}
function markMailSafe(index){mailFlowState.messages.push({who:'assistant',text:t('已标记为已核验。我会把这类发件人加入你的安全记录。','Marked as checked. I will add this sender pattern to your safety history.')});mailWorkspace('activity')}
function mailDraftEdit(){const box=$('mailDraft');if(box){box.focus();box.select()}}
function mailPermissions(){mailWorkspace('permission')}
function mailAttachment(){tip(t('邮件附件入口已准备，正式接入后可直接交给 banban 读取。','Attachment intake is ready. With a live connection, banban can read it directly.'))}
function mailChatSend(raw){
 const text=String(raw||'').trim();if(!text)return
 mailFlowState.messages.push({who:'user',text:esc(text)})
 if(/权限|授权|permission/i.test(text)){mailFlowState.messages.push({who:'assistant',text:t('可以。我会保留只读权限，发送、删除和移动仍然需要你确认。','Sure. I will keep read-only access. Sending, deleting and moving still require your confirmation.')});mailWorkspace('permission');return}
 if(/最重要|处理全部|继续处理|process|priority/i.test(text)){mailFlowState.messages.push({who:'assistant',text:t('好，我会处理完整收件箱，只把需要你决定的动作留下。','I will process the full inbox and leave only decisions for you.')});mailFlowState.connected=true;mailWorkspace('processing');setTimeout(()=>mailWorkspace('digest'),850);return}
 if(/待办|task/i.test(text)){mailFlowState.messages.push({who:'assistant',text:t('今天从邮件里提取了 5 条待办，已经放到首页。你可以直接打开查看。','I extracted 5 tasks from today’s mail and placed them on the homepage.')});mailWorkspace('digest');showDaily();return}
 if(/记录|活动|activity/i.test(text)){mailWorkspace('activity');return}
 mailFlowState.messages.push({who:'assistant',text:t('明白。我会把这条要求当作今天的处理规则，只在需要你决定时打扰你。','Got it. I will use that as today’s handling rule and interrupt you only when a decision is needed.')});mailWorkspace(mailFlowState.connected?'digest':'welcome')
}
function mailConnection(){openEmail()}
function prepareMail(sample){
 const title=sample?t('退款进度','Refund status'):''
 const original=sample?t('商家客服：退款申请已受理，预计周五前原路退回。','Merchant support: Your refund should arrive by Friday.'):' '
 const goal=sample?t('周五前还没收到退款，就帮我跟进。','Follow up on Friday if the refund has not arrived.'):' '
 modal(t('跟进一封邮件','Follow an email'),'<form id="mailForm" class="chatHelp"><label>'+t('邮件主题','Subject')+'<input id="mailTitle" required maxlength="160" value="'+esc(title)+'"></label><label>'+t('邮件原文','Email text')+'<textarea id="mailOriginal" required rows="2">'+esc(original)+'</textarea></label><label>'+t('要我跟进什么？','What should I follow up on?')+'<textarea id="mailGoal" required rows="2">'+esc(goal)+'</textarea></label><button class="primary">'+t('加入首页待办','Add to tasks')+'</button></form>')
 $('mailForm').onsubmit=e=>{e.preventDefault();const name=$('mailTitle').value.trim(),original=$('mailOriginal').value.trim(),goal=$('mailGoal').value.trim();if(!name||!original||!goal)return tip(t('请填写主题、原文和跟进要求','Enter the subject, email and follow-up request'));saveDaily([{name,original,goal,when:'',mail:true,sample,done:false},...readDaily()]);closeSheet();tip(t('已加入首页待办','Added to tasks'))}
}
function mailDetail(index){
 const tasks=readDaily(),item=tasks[index]
 if(!item?.mail)return showDaily()
 mailFlowState.connected=true;mailFlowState.messages=[{who:'assistant',text:esc(item.goal)}];mailWorkspace('review',0)
}
