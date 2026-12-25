function smsShortcut(){
 return act('<span aria-hidden="true" style="color:#4378d4">▣</span>'+t('处理短信','SMS'),'openSms()','chip')
}
function openSms(){
 modal(t('处理短信','SMS'),`<div class="chatHelp"><div class="chatHero"><img src="fluffy.png" alt=""><h3>${t('哪条短信需要我处理？','Which text should I handle?')}</h3></div>
 ${act(t('粘贴短信开始处理','Paste a text message'),'prepareSms(false)','primary')}
 ${act(t('试用一条重要通知','Try an important notice'),'prepareSms(true)','soft')}
 <small>${t('我可以提取验证码、时间、地址和待办，也可以帮你准备回复。','I can extract codes, times, places and tasks, and prepare a reply.')}</small></div>`)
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
