function smsShortcut(){
 return act('<span aria-hidden="true" style="color:#4378d4">▣</span>'+t('处理短信','SMS'),'openSms()','chip')
}
function openSms(){
 modal(t('处理短信','SMS'),`<div class="batchHelp"><div class="chatHero"><img src="fluffy.png" alt=""><div><h3>${t('让我帮你处理全部短信','Let me handle all your texts')}</h3><p>${t('授权后，我会扫描全部短信，提取重要信息、验证码、安排和风险提醒。','After you authorize, I will scan all texts and extract important information, codes, plans and risk alerts.')}</p></div></div>
 <div class="permissionCard"><b>${t('本次授权范围','Permission scope')}</b><span>${t('读取短信 · 提取信息 · 创建待办 · 标记风险','Read texts · extract information · create tasks · flag risks')}</span><small>${t('需要发送或回复时仍会让你确认。','You review before anything is sent.')}</small></div>
 ${act(t('授权 banban 处理全部短信','Authorize banban to process all texts'),'authorizeSms()','primary')}
 ${act(t('先体验一组示例短信','Preview with sample texts'),'smsBatchDemo()','soft')}
 </div>`)
}
function authorizeSms(){smsBatchDemo(true)}
function smsBatchDemo(authorized=false){
 modal(t('短信处理结果','Text results'),`<div class="batchHelp"><div class="batchStatus"><span class="statusDot"></span><b>${authorized?t('已授权，正在处理全部短信…','Authorized. Processing all texts…'):t('示例短信已处理完成','Sample texts processed')}</b><small>${t('扫描 36 条短信 · 已整理 36 条','36 texts scanned · 36 organized')}</small></div>
 <div class="batchStats"><div><b>4</b><span>${t('验证码','Codes')}</span></div><div><b>6</b><span>${t('已提取待办','Tasks found')}</span></div><div><b>2</b><span>${t('风险提醒','Risk alerts')}</span></div></div>
 <div class="batchSection"><h3>${t('banban 已经帮你整理','banban organized')}</h3><div class="batchRow"><span class="batchIcon task">✓</span><div><b>${t('明天下午 3 点取快递','Collect package tomorrow at 3 PM')}</b><small>${t('已加入首页待办','Added to homepage tasks')}</small></div><button class="batchLink" onclick="showDaily()">${t('查看','View')}</button></div><div class="batchRow"><span class="batchIcon urgent">!</span><div><b>${t('2 条短信可能涉及诈骗','2 texts may be suspicious')}</b><small>${t('建议先不要点击链接','Avoid opening links for now')}</small></div><button class="batchLink" onclick="tip('已打开风险短信')">${t('查看','Review')}</button></div></div>
 <div class="batchSection"><h3>${t('你可以让我继续做','What I can do next')}</h3><div class="batchActions">${act(t('生成全部回复草稿','Draft all replies'),'tip(\'已生成 2 封回复草稿\')','soft')}${act(t('查看重要短信','View important texts'),'tip(\'已筛出 8 条重要短信\')','soft')}</div></div>
 <small>${t('banban 会持续整理新短信，发送前会征求你的确认。','banban keeps organizing new texts and asks before sending.')}</small></div>`)
}
function prepareSms(sample){
 const original=sample?t('快递通知：你的包裹明天下午 3 点送达，请准备好取件。','Delivery notice: your package arrives tomorrow at 3 PM.'):''
 const goal=sample?t('提醒我明天下午 3 点取快递。','Remind me to collect the package tomorrow at 3 PM.'):''
 modal(t('处理一条短信','Handle a text'),`<form id="smsForm" class="chatHelp">
 <label>${t('短信内容','Text message')}<textarea id="smsOriginal" required rows="4">${esc(original)}</textarea></label>
 <label>${t('你希望我做什么？','What should I do?')}<textarea id="smsGoal" required rows="2">${esc(goal)}</textarea></label>
 <small>${t('短信只保存在本机原型中。确认后，我会把重要信息加入首页待办。','Saved on this device in the prototype. I will add important information to your homepage tasks.')}</small>
 <button class="primary">${t('提取信息并加入待办','Extract and add to tasks')}</button></form>`)
 $('smsForm').onsubmit=e=>{
  e.preventDefault()
  const original=$('smsOriginal').value.trim(),goal=$('smsGoal').value.trim()
  if(!original||!goal)return tip(t('请填写短信内容和处理要求','Enter the message and what to do'))
  saveDaily([{name:t('短信待办','SMS task'),original,goal,when:'',sms:true,done:false},...readDaily()])
  closeSheet();tip(t('已提取短信信息并加入首页待办','Extracted and added to tasks'))
 }
}
