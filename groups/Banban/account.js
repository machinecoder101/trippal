// Authentication UI. A trusted first-party adapter is required to authorize a session.
const account=(()=>{
const api=window.banbanAuth
const demoMode=!api&&location.hostname==='127.0.0.1'&&location.port==='4881'
const demoUser=(overrides={})=>({id:'demo-1234',maskedPhone:'1234',phoneVerified:true,authMethod:'sms',newUser:true,nickname:'',avatarIndex:0,language:'zh',devices:[{id:'demo-device',name:'当前浏览器',current:true}],...overrides})
const demoAuth=demoMode?{
 termsURL:location.href+'#demo-terms',privacyURL:location.href+'#demo-privacy',
 async sendCode({phone}){if(phone!=='1234'){let e=new Error('demo only');e.code='demoOnly';throw e}return {id:'demo-challenge',masked:'1234',retryAt:Date.now()}},
 async verify({challengeId,code}){if(challengeId==='demo-challenge'&&code==='1234')return demoUser();let e=new Error('invalid');e.code='invalid';throw e},
 async profile({nickname,language,avatarIndex}){return demoUser({newUser:false,nickname,language,avatarIndex})},
 async manage(){return demoUser({newUser:false})}
}:null
const backend=api||demoAuth
let guest=false,userInfo=null,region='CN',entry='',accepted=false,challenge=null,busy=false,epoch=0,clock,portraitChoice=0,pendingProfileAvatar='',profileStep=0
const valid=u=>u?.phoneVerified===true&&['sms','gmail','apple','line','linkedin','wechat'].includes(u.authMethod)&&!!u.id&&!!u.maskedPhone
const ready=()=>valid(userInfo)&&!userInfo.newUser
const online=()=>typeof backend?.sendCode==='function'&&typeof backend.verify==='function'&&!!backend.termsURL&&!!backend.privacyURL
const unavailable=()=>t('登录服务暂未连接，可先使用游客模式。','Sign-in service is not connected. Continue as a guest.')
const providers=[
 {id:'gmail',label:'Gmail',sub:'使用 Google 账号登录',en:'Continue with Google',tone:'google'},
 {id:'apple',label:'Apple',sub:'使用 Apple 账号登录',en:'Continue with Apple',tone:'apple'},
 {id:'line',label:'LINE',sub:'使用 LINE 账号登录',en:'Continue with LINE',tone:'line'},
 {id:'linkedin',label:'LinkedIn',sub:'使用 LinkedIn 账号登录',en:'Continue with LinkedIn',tone:'linkedin'},
 {id:'wechat',label:'微信',sub:'使用微信账号登录',en:'Continue with WeChat',tone:'wechat'}
]
const providerLogo=id=>({
 gmail:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#EA4335" d="M3.2 5.2A2.2 2.2 0 0 1 5.4 3h13.2a2.2 2.2 0 0 1 2.2 2.2v13.6a2.2 2.2 0 0 1-2.2 2.2H5.4a2.2 2.2 0 0 1-2.2-2.2Z"/><path fill="#fff" d="M5.1 7.1 12 12.4l6.9-5.3v2.5L12 15 5.1 9.6Z"/><path fill="#C5221F" d="M5.1 18.7V9.6L12 15l6.9-5.4v9.1L12 13.4Z" opacity=".28"/></svg>',
 apple:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.8 12.8c0-2.2 1.8-3.3 1.9-3.4-1-1.5-2.7-1.7-3.3-1.7-1.4-.2-2.7.8-3.4.8-.7 0-1.8-.8-2.9-.8-1.5 0-2.9.9-3.7 2.2-1.6 2.7-.4 6.7 1.1 8.9.8 1.1 1.6 2.3 2.8 2.3 1.1 0 1.6-.7 2.9-.7s1.7.7 2.9.7c1.2 0 2-.1 2.8-1.2.9-1.2 1.3-2.4 1.3-2.5-.1 0-2.4-.9-2.4-4.6ZM14.8 6.4c.6-.8 1-1.8.9-2.9-.9 0-2 .6-2.6 1.4-.6.7-1 1.7-.9 2.7 1 .1 2-.5 2.6-1.2Z"/></svg>',
 line:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 3C6.5 3 2 6.6 2 11.1c0 2.7 1.5 5.1 4 6.6L5 21l3.8-2.1c1 .3 2.1.4 3.2.4 5.5 0 10-3.6 10-8.2S17.5 3 12 3Z"/><text x="12" y="14.2" text-anchor="middle" font-size="5.2" font-weight="800" fill="#fff" font-family="Arial,sans-serif">LINE</text></svg>',
 linkedin:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="2.5" width="19" height="19" rx="2.4" fill="currentColor"/><text x="12" y="16.2" text-anchor="middle" font-size="10.5" font-weight="800" fill="#fff" font-family="Arial,sans-serif">in</text></svg>',
 wechat:'<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13 4C7.5 4 3 7.6 3 12.1c0 2.4 1.4 4.6 3.7 6L6 21l3.4-1.9c1.1.3 2.1.4 3.2.4 5.5 0 10-3.3 10-7.5S18.5 4 13 4Z"/><path fill="#fff" d="M9 11.5a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4Zm7 0a1.2 1.2 0 1 0 0-2.4 1.2 1.2 0 0 0 0 2.4Z"/></svg>'
}[id]||'')
const providerButton=p=>button('<span class="providerMark '+p.tone+'">'+providerLogo(p.id)+'</span><span><b>'+p.label+'</b><small>'+t(p.sub,p.en)+'</small></span>'+icon('next',17),'socialLogin(\''+p.id+'\')','socialEntry')
const profileAvatarKey=()=> 'banban.profile.avatar.'+(userInfo?.id||'guest')
const savedProfileAvatar=()=>localStorage.getItem(profileAvatarKey())||''
const ownerAvatarKey='banban.owner.avatar'
const ownerAvatarCustomKey='banban.owner.avatar.custom'
const button=(x,fn,c='primary')=>act(x,'account.'+fn,c)
const row=(x,y,fn)=>button('<span>'+x+'</span><small>'+y+'</small>'+icon('next',15),fn,'authRow')
const title=()=>!guest&&invitation?t('加入 banban 群','Join a banban group'):t('手机号登录','Sign in by phone')
function reset(){clearInterval(clock);epoch++;busy=false;entry='';challenge=null;accepted=false}
function screen(name,html,back){
clearInterval(clock);epoch++;busy=false
$('overlay').className=ready()?'accountLayer':'accountLayer phoneGate'
modal((back?button(icon('back',17)+t('返回','Back'),back,'authBack'):'')+name,html+'<small role="alert" id="authError"></small>')
let sheet=$('overlay').firstElementChild
sheet.setAttribute('aria-label',sheet.querySelector('h2').textContent||title())
let close=sheet.querySelector('.between>button')
if(ready()||guest)close.onclick=leave
else close.remove()
sheet.tabIndex=-1;sheet.focus({preventScroll:true})
sheet.onkeydown=e=>{
if(e.key!=='Tab')return
let f=[...sheet.querySelectorAll('button:not(:disabled),input,select,a')].filter(n=>n.offsetWidth)
if(e.shiftKey&&document.activeElement===f[0]){e.preventDefault();f.at(-1).focus()}
else if(!e.shiftKey&&document.activeElement===f.at(-1)){e.preventDefault();f[0].focus()}
}
}
function error(x){if($('authError'))$('authError').textContent=x}
function skip(){
if(busy||userInfo)return
let first=!guest
guest=true
closeSheet()
if(first&&invitation)joinPrompt()
else render()
}
function entryPoint(){
if(guest){const name=localStorage.getItem('banban.owner.name')||'Tim';return button('<span class="authFace">'+icon('user',20)+'</span><span><b>'+esc(name)+'</b><small>'+t('我的账户 · 手机号登录','My account · Sign in by phone')+'</small></span>'+icon('next',18),'contact()','accountEntry')}
let u=userInfo
let custom=savedProfileAvatar(),face=custom?'<img class="accountAvatarImage" src="'+esc(custom)+'" alt="">':'<img class="accountAvatarImage" src="avatars/human_'+String((u.avatarIndex||0)+1).padStart(2,'0')+'.png" alt="">'
return button('<span class="authFace">'+face+'</span><span><b>'+esc(u.nickname)+'</b><small>'+t('我的账户','My account')+'</small></span>'+icon('next',18),'hub()','accountEntry')
}
function leave(){
if(ready()||guest)return closeSheet()
if(valid(userInfo))return edit()
contact()
}
function language(){
en=!en;document.documentElement.lang=en?'en':'zh-CN'
if(!entry)region=en?'US':'CN'
contact()
}
function legal(privacy){
let href=privacy?backend?.privacyURL:backend?.termsURL
if(href&&new URL(href,location.href).origin===location.origin)return window.open(href,'_blank','noopener')
error(t('暂时无法打开，请稍后重试','Unavailable. Please try again later.'))
}
function recover(){
screen(t('收不到验证码？','No code?'),'<p>'+t('请核对区号和手机号，检查短信拦截设置。出境后请确认原号码仍可接收漫游短信。','Check your calling code, number and spam filter. Abroad, make sure your SIM can receive roaming texts.')+'</p><p>'+t('如果号码已停用，请联系运营商恢复号码。请勿向他人透露验证码。','If your SIM is inactive, contact your mobile carrier. Never share a verification code.')+'</p>'+button(t('返回手机号登录','Back to phone sign-in'),'contact()'),'contact()')
}
function emergency(){
screen(t('紧急联络','Emergency contacts'),'<h3>'+t('泰国','Thailand')+'</h3><p>'+t('医疗急救 1669 · 报警 191','Ambulance 1669 · Police 191')+'</p><h3>'+t('中国大陆','Mainland China')+'</h3><p>'+t('医疗急救 120 · 报警 110','Ambulance 120 · Police 110')+'</p><small>'+t('请按实际所在地直接拨号。此页面不会代为呼救。','Dial the number for your location yourself. This page does not place calls.')+'</small>','contact()')
}
function contact(){
challenge=null
let name=!guest&&invitation?readInviteName(invitation[4]):''
screen('',`<div class="authSteps"><b class="active">1</b><i></i><b>2</b></div><div class="authHero">${avatar()}<h1>${t('选择登录方式','Choose a sign-in method')}</h1><p>${name?esc(name):t('先用一个账号开始','Start with one account')}</p></div>
<div class="socialLogin"><div class="socialHeading"><span>${t('第一步 · 选择一个账号','Step 1 · Choose an account')}</span><i></i></div>${providers.map(providerButton).join('')}</div>
${online()?`<div class="consent"><input id="accept" type="checkbox" ${accepted?'checked':''} onchange="account.agree(this.checked)" aria-label="${t('同意条款','Agree to terms')}"><span>${t('我已阅读并同意','I agree to the ')}${button(t('《用户协议》','Terms'),"legal(false)",'inlineLink')}${t('和',' and ')}${button(t('《隐私政策》','Privacy Policy'),"legal(true)",'inlineLink')}</span></div>`:'<small class="authNotice">'+unavailable()+'</small>'}
<small class="authRequired">${t('下一步还需要验证手机号。两步都完成后才会创建 banban 账号。','Phone verification is required next. Your banban account is created after both steps.')}</small>
<div class="between">${button(t('紧急联络','Emergency contacts'),'emergency()','authLink')}${guest?button(t('返回继续使用','Return to app'),'skip()','authLink'):''}</div>`)
if(guest&&online())document.querySelector('.authHero p').textContent=t('登录会结束游客使用，请先保存所需资料。','Signing in ends guest access.')
if(!guest)document.querySelector('.phoneGate .sheet>.between').innerHTML=button(t('English','简体中文'),'language()','authLink')
}
function socialLogin(provider){
 if(busy)return
 if(!accepted&&online())return error(t('请先阅读并同意协议及隐私政策','Please accept the terms first.'))
 if(typeof backend?.authorize!=='function'&&typeof backend?.oauth!=='function')return error(t('该登录服务暂未连接，请稍后再试。','This sign-in service is not connected yet.'))
 busy=true;error(t('正在打开授权…','Opening authorization…'))
 let fn=typeof backend.authorize==='function'?backend.authorize:backend.oauth
 Promise.resolve(fn.call(backend,{provider,scopes:provider==='gmail'?['openid','profile','email']:['openid','profile']})).then(r=>{if(!r)return;providerProfile={...r,authMethod:provider};entry=providerProfile.phone||providerProfile.phoneNumber||'';contactPhone(provider)}).catch(e=>error(e?.code==='cancelled'?t('已取消授权','Authorization cancelled'):t('授权失败，请稍后重试','Authorization failed. Try again.'))).finally(()=>{busy=false})
}
function contactPhone(provider){
 screen(t('验证手机号','Verify phone number'),`<div class="authSteps"><b class="done">1</b><i></i><b class="active">2</b></div><div class="authHero compact">${avatar()}<h1>${t('验证你的手机号','Verify your phone')}</h1><p>${t('这是注册 banban 的第二步','Step 2 of creating your banban account')}</p></div><div class="socialIdentity"><span class="providerMark ${providerProfile?.authMethod||provider}">${providerLogo(providerProfile?.authMethod||provider)}</span><div><b>${esc(providerProfile?.name||provider)}</b><small>${t('姓名和头像已获取','Name and avatar received')}</small></div></div><form class="stack" onsubmit="event.preventDefault();account.send()"><div class="contactField"><button type="button" onclick="account.regions()">+${libphonenumber.getCountryCallingCode(region)}${icon('down',15)}</button><input id="identity" autocomplete="tel-national" type="tel" required maxlength="24" value="${esc(entry)}" placeholder="${t('请输入手机号','Phone number')}" aria-label="${t('手机号','Phone number')}" oninput="account.validate()"></div><small id="format"></small><small class="whyPhone">${icon('shield',16,'#087850')}${t('手机号只用于验证账号，不会展示给其他人。','Your phone verifies the account and is never shown to others.')}</small><button class="primary" id="requestCode" disabled>${t('发送验证码并继续','Send code and continue')}</button></form>${button(t('返回选择登录方式','Back to sign-in methods'),'contact()','authLink')}`,'contact()')
 validate()
}

function validate(){
let v=val('identity'),value=''
entry=v
let p=libphonenumber.parsePhoneNumberFromString(v,region)
if(demoMode&&v.trim()==='1234')value='1234'
else if(/^[+()\d\s-]+$/.test(v)&&p?.isPossible()&&p.countryCallingCode===libphonenumber.getCountryCallingCode(region))value=p.number
$('format').textContent=v&&!value?t('请核对手机号及区号','Check your phone number and calling code'):''
$('requestCode').disabled=!value||!online()||busy||(!accepted&&!demoMode)
return value
}
function regions(){
entry=val('identity')
screen(t('国家或地区','Country or region'),'<input type="search" aria-label="Search" oninput="account.filter(this.value)" placeholder="'+t('搜索地区、英文名称或区号','Region, ISO code or calling code')+'"><div id="codes"></div>','contact()')
filter('')
}
function filter(q){
let all=libphonenumber.getCountries(),popular=['CN','HK','MO','TW','SG','MY','TH','US','JP','KR','GB'],names=new Intl.DisplayNames([en?'en':'zh-CN'],{type:'region'}),english=new Intl.DisplayNames(['en'],{type:'region'})
let list=all.filter(c=>([names.of(c),english.of(c),c,'+'+libphonenumber.getCountryCallingCode(c)].join(' ')).toLowerCase().includes(q.trim().toLowerCase())).sort((a,b)=>names.of(a).localeCompare(names.of(b),en?'en':'zh'))
let item=c=>button('<span>'+esc(names.of(c))+'</span><small>+'+libphonenumber.getCountryCallingCode(c)+'</small>'+(c===region?icon('check',16):''),"pick('"+c+"')",'authRow')
$('codes').innerHTML=(!q?'<small>'+t('常用地区','Popular')+'</small>'+popular.map(item).join('')+'<small>'+t('全部地区','All regions')+'</small>':'')+(list.map(item).join('')||t('没有匹配的地区','No matching region'))
}

async function run(operation,data,done){
if(!backend)return error(unavailable())
if(busy)return
busy=true;let id=epoch
let btn=document.querySelector('.accountLayer .primary')
error(t('正在处理…','Working…'))
if(btn)btn.disabled=true
try{
let response=await backend[operation](data)
if(id===epoch)done(response)
}catch(e){
if(id!==epoch)return
let msg={expired:t('验证码已过期，请重新获取','Code expired. Request a new one.'),invalid:t('验证码不正确，请重新输入','Incorrect code. Try again.'),limited:t('操作频繁，请稍后再试','Too many attempts. Try later.'),conflict:t('该号码已关联其他账号，请核对','Already linked to another account.'),cancelled:t('已取消授权','Authorization cancelled'),demoOnly:t('演示模式请填写 1234','Use 1234 in demo mode')}
error(msg[e.code]||t('连接失败，请稍后重试','Connection failed. Try again.'))
}finally{if(id===epoch){busy=false;if(btn)btn.disabled=false;if($('identity'))validate()}}
}
function send(){
let value=validate()
if(!value||!online())return
entry=val('identity')
if(!accepted&&!demoMode)return error(t('请先阅读并同意协议及隐私政策','Please accept the terms first.'))
issue(value)
}
function issue(value){
run('sendCode',{phone:value,accepted,provider:providerProfile?.authMethod,providerUserId:providerProfile?.id,providerProfile},r=>{challenge={...r,value};code()})
}
function code(){
let length=demoMode?4:6
screen(t('输入验证码','Enter code'),'<p>'+t('验证码已发送至 ','We sent a code to ')+esc(challenge.masked)+(demoMode?' · '+t('演示验证码 1234','Demo code 1234'):'')+'</p><form class="stack" onsubmit="event.preventDefault();account.verify()"><input id="otp" aria-label="'+t(demoMode?'四位演示验证码':'六位验证码',demoMode?'Four-digit demo code':'Six-digit code')+'" autocomplete="one-time-code" inputmode="numeric" maxlength="'+length+'" pattern="[0-9]{'+length+'}" required oninput="account.digits()" placeholder="'+(demoMode?'1234':'······')+'"><button id="verify" disabled class="primary">'+t('验证并继续','Verify and continue')+'</button></form><button class="authLink" id="resend" onclick="account.retry()"></button>'+button(t('修改手机号','Edit phone number'),'contact()','authLink'),'contact()')
function tick(){let n=Math.max(0,Math.ceil((challenge.retryAt-Date.now())/1000));$('resend').textContent=t('重新发送','Resend')+(n?' ('+n+'s)':'');$('resend').disabled=n>0}
tick();clock=setInterval(tick,1000)
}
function complete(u){
u={...providerProfile,...u,authMethod:u?.authMethod||providerProfile?.authMethod||'sms'}
if(!valid(u))return error(t('手机号尚未验证，请重试','Phone verification required. Try again.'))
if(guest){guest=false;location.reload();return}
userInfo=u
if(u.newUser)return onboarding(0)
finish()
}
function finish(){
if(!ready())return contact()
closeSheet()
restoreSession()
nickname=userInfo.nickname
if(invitation)joinPrompt()
else render()
}
function edit(){
portraitChoice=userInfo.avatarIndex||0
pendingProfileAvatar=savedProfileAvatar()
if(userInfo.newUser)return onboarding(0)
screen(t('个人资料','Your profile'),'<div class="profilePick" id="profilePick">'+avatarChoices()+'</div>'+field('accountName',t('昵称','Nickname'),userInfo.nickname||hostName(),14)+'<label>'+t('常用语言','Preferred language')+'<select id="accountLang"><option value="zh">简体中文</option><option value="en">English</option></select></label>'+button(t('保存并继续','Save and continue'),'saveProfile()'),'hub()')
$('accountLang').value=userInfo.language||(en?'en':'zh')
}
function avatarChoices(){
let names=['Alex','Mia','Leo','Zoe','Kai','Ava','Noah','Lily','Theo','Emma','Luna','Max']
return names.map((name,i)=>'<button aria-pressed="'+(!pendingProfileAvatar&&i===portraitChoice)+'" aria-label="'+t('头像','Avatar')+' '+name+'" onclick="account.selectAvatar('+i+')"><img class="profileChoiceImage" src="avatars/human_'+String(i+1).padStart(2,'0')+'.png" alt="'+name+'"><small>'+name+'</small></button>').join('')
}
function nextProfileStep(){
 let name=String(val('accountName')||'').trim()
 if(!name||reserved(name))return error(t('请换一个昵称','Choose a different name'))
 userInfo.nickname=name
 onboarding(1)
}
function onboarding(step=0){
 profileStep=step
 const name=userInfo?.nickname||''
 if(step===0){
  screen(t('欢迎来到 banban','Welcome to banban'),'<div class="onboardingIntro"><div class="onboardingDots"><i class="active"></i><i></i></div><div class="authHero">'+avatar()+'<h1>'+t('先认识一下你','Let’s get to know you')+'</h1><p>'+t('给自己起一个名字，banban 会用它称呼你。','Choose a name and banban will use it to talk to you.')+'</p></div><label class="onboardingField"><span>'+t('你的名字','Your name')+'</span><input id="accountName" maxlength="40" autocomplete="name" value="'+esc(name)+'" placeholder="'+t('例如 Alex','For example, Alex')+'" aria-label="'+t('你的名字','Your name')+'"></label>'+button(t('继续','Continue'),'nextProfileStep()')+'</div>')
  $('accountName').focus()
  return
 }
 screen(t('完善你的 banban','Finish your banban'),'<div class="onboardingIntro"><div class="onboardingDots"><i class="done"></i><i class="active"></i></div><div class="authHero"><div class="onboardingAvatar" id="onboardingAvatar">'+profilePreview()+'</div><h1>'+t('选一个你的头像','Choose your avatar')+'</h1><p>'+t('你可以选择一个头像，也可以上传自己的照片。以后随时能更换。','Choose an avatar or upload your own photo. You can change it anytime.')+'</p></div><div class="profilePick" id="profilePick">'+avatarChoices()+'</div><label class="profileUpload">'+icon('camera',17)+t('上传我的头像','Upload my photo')+'<input id="profileAvatarFile" type="file" accept="image/png,image/jpeg,image/webp" onchange="account.previewAvatar(this)"></label><label class="onboardingLanguage">'+t('常用语言','Preferred language')+'<select id="accountLang"><option value="zh">简体中文</option><option value="en">English</option></select></label>'+button(t('完成设置，进入 banban','Finish and enter banban'),'saveProfile()')+button(t('返回上一步','Back'),'onboarding(0)','authLink')+'</div>','onboarding(0)')
 $('accountLang').value=en?'en':'zh'
}
function profilePreview(){
 if(pendingProfileAvatar)return '<img class="profileUploadAvatar" src="'+esc(pendingProfileAvatar)+'" alt="">'
 return '<img class="profileUploadAvatar" src="avatars/human_'+String(portraitChoice+1).padStart(2,'0')+'.png" alt="">'
}
function previewAvatar(input){
 const file=input?.files?.[0];if(!file)return
 if(!/^image\/(png|jpeg|webp)$/.test(file.type))return error(t('请选择 JPG、PNG 或 WebP 图片','Choose a JPG, PNG or WebP image'))
 const reader=new FileReader();reader.onload=()=>{pendingProfileAvatar=String(reader.result||'');if($('onboardingAvatar'))$('onboardingAvatar').innerHTML=profilePreview();if($('profilePick'))$('profilePick').innerHTML=avatarChoices()};reader.readAsDataURL(file)
}
function saveProfile(){
let name=String($('accountName')?.value||userInfo?.nickname||'').trim()
if(!name||reserved(name))return error(t('请更换昵称','Choose a different name'))
run('profile',{nickname:name,language:val('accountLang'),avatarIndex:portraitChoice},u=>{
if(!valid(u)||u.newUser)return error(t('资料未保存，请重试','Could not save your profile'))
let first=userInfo.newUser;userInfo=u;nickname=u.nickname
try{
 localStorage.setItem('banban.owner.name',u.nickname)
 localStorage.setItem('banban.nickname',u.nickname)
 if(pendingProfileAvatar){
  localStorage.setItem(profileAvatarKey(),pendingProfileAvatar)
  localStorage.setItem(ownerAvatarCustomKey,pendingProfileAvatar)
  localStorage.removeItem(ownerAvatarKey)
 }else{
  localStorage.removeItem(profileAvatarKey())
  localStorage.removeItem(ownerAvatarCustomKey)
  localStorage.setItem(ownerAvatarKey,'human_'+String((u.avatarIndex??portraitChoice)+1).padStart(2,'0'))
 }
}catch{}
first?finish():hub()
})
}
function hub(){
screen(t('个人设置','Settings'),entryPoint().replace('account.hub()','account.edit()')+row(t('个人资料','Profile'),'','edit()')+row(t('账号与安全','Account security'),'','security()')+row(t('登录设备','Signed-in devices'),'','devices()')+row(t('退出登录','Sign out'),'',"confirmAction('logout')")+row(t('注销账号','Delete account'),'',"confirmAction('delete')"))
}
function security(){
screen(t('账号与安全','Account security'),'<h3>'+esc(userInfo.maskedPhone)+'</h3><small>'+t('手机号已验证 · 唯一登录方式','Verified phone · SMS sign-in only')+'</small><p class="authNotice">'+t('手机号不会展示给 banban 群成员。','Group members cannot see it.')+'</p>','hub()')
}
function devices(){
screen(t('登录设备','Devices'),userInfo.devices.map((v,i)=>row(esc(v.name),v.current?t('当前设备','This device'):t('移除','Remove'),v.current?'hub()':"confirmAction('revoke',"+i+")")).join(''),'hub()')
}
function confirmAction(kind,i){
let title={logout:t('退出登录','Sign out'),delete:t('注销账号','Delete account'),revoke:t('移除设备','Remove device')}[kind]
let info=kind==='delete'?t('注销将移除账号及个人数据。共享群记录的处理以隐私政策为准。请先导出需要保留的资料。','Deletion removes your account and personal data. See the privacy policy for shared records. Export your data first.'):kind==='revoke'?esc(userInfo.devices[i].name):t('此设备将退出账号。','You’ll be signed out on this device.')
screen(title,'<p>'+info+'</p><small>'+t('敏感操作需重新验证身份。','Sensitive actions require reauthentication.')+'</small>'+button(title,"perform('"+kind+"','"+(i??'')+"')",'primary danger')+button(t('取消','Cancel'),'hub()','outline'))
}
function perform(kind,i){
run('manage',{kind,target:kind==='revoke'?userInfo.devices[i].id:i},u=>{
if(kind==='logout'||kind==='delete'){remember=false;try{localStorage.removeItem(resumeKey())}finally{location.replace(location.pathname+location.search);location.reload()}return}
if(!valid(u))return error(t('请重新验证','Please verify again'));userInfo=u;kind==='revoke'?devices():security()
})
}
return {skip,socialLogin,contactPhone,selectAvatar(i){portraitChoice=i;pendingProfileAvatar='';if($('profilePick'))$('profilePick').innerHTML=avatarChoices();if($('onboardingAvatar'))$('onboardingAvatar').innerHTML=profilePreview()},onboarding,nextProfileStep,previewAvatar,entryPoint,leave,legal,recover,contact,regions,filter,validate,send,reset,edit,saveProfile,hub,security,devices,confirmAction,perform,language,emergency,
agree(v){accepted=v;validate()},pick(c){region=c;contact()},
digits(){let n=$('otp');n.value=n.value.replace(/\D/g,'');$('verify').disabled=n.value.length!==(demoMode?4:6)||busy},
verify(){let code=val('otp');if(new RegExp('^\\d{'+(demoMode?4:6)+'}$').test(code))run('verify',{challengeId:challenge.id,code,provider:providerProfile?.authMethod,providerUserId:providerProfile?.id},complete)},
retry(){if(Date.now()>=challenge.retryAt)issue(challenge.value)},
get required(){return !guest&&!ready()},get signed(){return ready()},
get id(){return ready()?userInfo.id:null},
init(){
en=invitation?invitation[3]==='1':!navigator.language.toLowerCase().startsWith('zh')
document.documentElement.lang=en?'en':'zh-CN'
region=en?'US':'CN'
if(valid(backend?.session))return complete(backend.session)
if(location.hash==='#guest')return skip()
contact()
}
}
})()
