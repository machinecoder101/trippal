// Authentication UI. A trusted first-party adapter is required to authorize a session.
const account=(()=>{
let userInfo=null,flow='login',origin='',method='',region='',entry='',accepted=false,expanded=false,challenge=null,busy=false,epoch=0,clock
const api=window.banbanAuth
let pendingName='',portraitChoice=0
const channels=['wechat','apple','phone','email','google']
const label=k=>({wechat:t('微信','WeChat'),apple:'Apple',google:'Google',phone:t('手机号','Phone'),email:t('邮箱','Email')})[k]
const svg=body=>'<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">'+body+'</svg>'
const logos={
wechat:svg('<path fill="white" d="M10 2C4.8 2 1 5.6 1 9.6c0 2.3 1.2 4.2 3.2 5.7l-.8 2.8 3.3-1.6 2.1.4C6.6 10.6 12.6 6.5 18 7.4 16.8 4.1 13.7 2 10 2"/><ellipse cx="16.2" cy="14.4" rx="7.3" ry="6.2" fill="white"/><path d="m18 19 4 3-1-4" fill="white"/><g fill="#07884c"><circle cx="6.5" cy="8" r="1"/><circle cx="12.6" cy="8" r="1"/><circle cx="13.7" cy="13.3" r=".9"/><circle cx="18.7" cy="13.3" r=".9"/></g>'),
apple:svg('<path fill="white" d="M17 1q.3 4-4.8 5Q12 2 17 1M12 7C5 3 0 11 6 20c3 5 4 1 7 1s4 4 8-5q-6-4-.8-8Q17 4 12 7"/>'),
google:svg('<path fill="#4285f4" d="M22 10h-10v4h6q-.4 2-2.3 3.2l3.5 2.7Q23 16 22 10"/> <path fill="#34a853" d="M19.2 19.9Q9 27 2.5 16.5l3.6-2.7Q9 20 15.7 17.2Z"/><path fill="#fbbc05" d="M2.5 16.5q-2.1-4.5 0-9l3.6 2.7q-.6 2 0 3.6Z"/><path fill="#ea4335" d="M2.5 7.5Q9-3 19.3 4.3L16 7.4Q10 3.5 6.1 10.2Z"/>'),
phone:svg('<g stroke="currentColor" stroke-width="1.8" fill="none"><rect x="5" y="2" width="14" height="20" rx="3"/><path d="M10 18h4"/></g>'),
email:svg('<g stroke="currentColor" stroke-width="1.8" fill="none"><rect x="2" y="4" width="20" height="16" rx="4"/><path d="m3 6 9 7 9-7"/></g>')}
const button=(x,fn,c='primary')=>act(x,'account.'+fn,c)
const row=(x,y,fn)=>button('<span>'+x+'</span><small>'+y+'</small>'+icon('next',15),fn,'authRow')
const title=()=>origin==='join'?t('登录后继续入群','Sign in to join'):origin==='create'?t('登录后继续建群','Sign in to create a group'):t('登录或注册','Sign in or sign up')
const unavailable=()=>t('账号服务暂未开放，可继续使用游客模式。','Sign-in is unavailable. You can continue as a guest.')
const online=()=>!!api?.methods?.includes(method)
function reset(){pendingName='';clearInterval(clock);epoch++;busy=false;entry='';challenge=null;accepted=false;origin='';expanded=false;flow='login'}
function screen(name,html,back){
clearInterval(clock);epoch++;busy=false
$('overlay').className='accountLayer'
modal((back?button(icon('back',17)+t('返回','Back'),back,'authBack'):'')+name,html+'<small role="alert" id="authError"></small>')
let sheet=$('overlay').firstElementChild
sheet.setAttribute('aria-label',sheet.querySelector('h2').textContent||title())
sheet.querySelector('.between>button').onclick=leave
sheet.tabIndex=-1;sheet.focus({preventScroll:true})
sheet.onkeydown=e=>{
if(e.key!=='Tab')return
let f=[...sheet.querySelectorAll('button:not(:disabled),input,select,a')].filter(n=>n.offsetWidth)
if(e.shiftKey&&document.activeElement===f[0]){e.preventDefault();f.at(-1).focus()}
else if(!e.shiftKey&&document.activeElement===f.at(-1)){e.preventDefault();f[0].focus()}
}
}
function error(x){if($('authError'))$('authError').textContent=x}
function entryPoint(){
let u=userInfo
return button('<span class="authFace">'+(u?(['','🌿','⛵','🌙','☀️'][u.avatarIndex]||avatar()):icon('user',20))+'</span><span><b>'+ (u?esc(u.nickname):t('登录 / 注册','Sign in / Sign up'))+'</b><small>'+(u?'banban ID · '+esc(u.id):t('管理账号与登录方式','Account and sign-in options'))+'</small></span>'+icon('next',18),u?'hub()':'start()','accountEntry')
}
function start(source=''){
let before=source==='create'?$('roomName')?.value:source==='join'?$('joinName')?.value:''
closeSheet();pendingName=before||'';origin=source;region=en?'US':'CN';login()
}
function login(){
flow='login';challenge=null;entry=''
let apple=/iPhone|iPad|Mac/.test(navigator.userAgent)
let order=en?(apple?['apple','google','email','phone','wechat']:['google','email','phone','apple','wechat']):apple?['wechat','apple','phone','email','google']:['wechat','phone','email','apple','google']
if(api?.last&&order.includes(api.last))order=[api.last,...order.filter(v=>v!==api.last)]
let name=origin==='join'&&invitation?readInviteName(invitation[4]):''
let text=name?esc(name):t('你的 AI 旅行搭子','Your AI travel companion')
screen('',`<div class="authHero">${avatar()}<h1>${title()}</h1><p>${text}</p></div>
<div class="methods">${order.slice(0,expanded?5:3).map(k=>button(logos[k]+(en?'Continue with '+label(k):label(k)+'登录'),"choose('"+k+"')",'method '+k)).join('')}</div>
${button((expanded?t('收起','Show less'):t('其他登录方式','More options'))+icon(expanded?'up':'down',15),'expand()','authLink')}
${api?`<div class="consent"><input id="accept" type="checkbox" ${accepted?'checked':''} onchange="account.agree(this.checked)" aria-label="${t('同意条款','Agree to terms')}"><span>${t('我已阅读并同意','I agree to the ')}${button(t('《用户协议》','Terms'),"legal(false)",'inlineLink')}${t('和',' and ')}${button(t('《隐私政策》','Privacy Policy'),"legal(true)",'inlineLink')}</span></div>`:''}
${!api?'<small class="authNotice">'+unavailable()+'</small>':''}
<div class="between">${button(t('无法登录？','Need help?'),'recover()','authLink')}${button(origin?t('返回继续','Go back'):t('先以游客使用','Continue as guest'),'leave()','authLink')}</div>`)
}
function leave(){
let from=origin,name=pendingName
closeSheet()
if(from==='join')joinPrompt()
if(from==='create')createGroup()
let field=from==='join'?$('joinName'):from==='create'?$('roomName'):null
if(field&&name){field.value=name;field.dispatchEvent(new Event('input'))}
}
function legal(privacy){
let href=privacy?api?.privacyURL:api?.termsURL
if(href&&new URL(href,location.href).origin===location.origin)return window.open(href,'_blank','noopener')
screen(privacy?t('隐私说明','Privacy'):t('使用说明','Terms'),'<p>'+ (privacy?t('本页输入的号码或邮箱仅用于本地格式检查。账号服务开放前不会提交这些信息。开启本机保存后，同行群和私聊文字会保存在当前浏览器中。','Your phone or email is checked locally and is not submitted while sign-in is unavailable. Local saving keeps group and direct messages on this device.'):t('游客可使用本页旅行工具。页面提醒可能延迟，紧急情况请直接联系当地紧急服务。','Guests may use the travel tools. Reminders can be delayed. Contact local emergency services directly in an emergency.'))+'</p><small>'+t('正式协议及政策将在账号服务开放前公布。','Full terms and privacy policy will be available before sign-in opens.')+'</small>','login()')
}
function recover(){
screen(t('找回账号','Account recovery'),'<h3>'+t('在海外收不到短信？','Can’t receive a text abroad?')+'</h3><p>'+t('用已绑定的邮箱或其他登录方式找回同一个 banban ID。请勿把验证码交给他人。','Use a linked email or sign-in method. Never share your verification code.')+'</p>'+button(t('使用已绑定的邮箱','Use linked email'),"choose('email','recover')")+button(t('选择其他登录方式','More sign-in methods'),'all()','outline')+'<small>'+t('如果仍有已登录的设备，可前往「账号与安全」绑定备用方式。','On a signed-in device, add a backup method in Account security.')+'</small>','login()')
}
function choose(k,purpose='login'){
method=k;flow=purpose;entry='';challenge=null
if(k==='phone'||k==='email')return contact()
if(!online())return error(unavailable())
if(!accepted&&flow==='login')return error(t('请先阅读并同意协议及隐私政策','Review and accept the terms first.'))
run('authorize',{method,flow,origin,accepted},complete)
}
function contact(){
let phone=method==='phone',back=flow==='link'?'security()':flow==='recover'?'recover()':'login()'
screen(flow==='link'?t('绑定','Link ')+label(method):flow==='recover'?t('邮箱找回','Recover by email'):label(method)+t('登录',' sign-in'),
`<p>${phone?t('请选择手机号码所属的国家或地区。','Select the region of your phone number.'):t('输入可以收取验证码的邮箱。','Enter an email where you can receive a code.')}</p>
<form class="stack" onsubmit="event.preventDefault();account.send()"><div class="contactField">${phone?'<button type="button" onclick="account.regions()">+'+libphonenumber.getCountryCallingCode(region)+icon('down',15)+'</button>':''}<input id="identity" autocomplete="${phone?'tel-national':'email'}" type="${phone?'tel':'email'}" required maxlength="${phone?24:254}" value="${esc(entry)}" placeholder="${phone?t('手机号码','Phone number'):t('邮箱地址','Email address')}" aria-label="${label(method)}" oninput="account.validate()"></div>
<small id="format"></small>${api&&!accepted&&flow==='login'?'<label class="consent"><input id="accept" type="checkbox" onchange="account.agree(this.checked)">'+t('同意登录页所列用户协议与隐私政策','Accept the terms and privacy policy on the sign-in page')+'</label>':''}<button class="primary" id="requestCode" disabled>${t('获取验证码','Send code')}</button></form>
${online()?'':'<small class="authNotice">'+unavailable()+'</small>'}
${button(t('换一种方式','Use another method'),back,'authLink')}`,back)
validate()
}
function validate(){
let n=$('identity'),v=n.value.trim(),value=''
if(method==='phone'){
let p=libphonenumber.parsePhoneNumberFromString(v,region)
if(/^[+()\d\s-]+$/.test(v)&&p?.isPossible()&&p.countryCallingCode===libphonenumber.getCountryCallingCode(region))value=p.number
}else if(n.validity.valid&&/\S+@\S+\.\S+/.test(v))value=v
$('format').textContent=v&&!value?t('请检查输入格式及地区','Check the format and region'):''
$('requestCode').disabled=!value||!online()||busy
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
if(!api)return error(unavailable())
if(busy)return
busy=true;let id=epoch
let btn=document.querySelector('.accountLayer .primary')
error(t('正在处理…','Working…'))
if(btn)btn.disabled=true
try{
let response=await api[operation](data)
if(id===epoch)done(response)
}catch(e){
if(id!==epoch)return
let msg={expired:t('验证码已过期，请重新获取','Code expired. Request a new one.'),invalid:t('验证码不正确，请重新输入','Incorrect code. Try again.'),limited:t('操作频繁，请稍后再试','Too many attempts. Try later.'),conflict:t('该方式已关联其他账号，请更换','Already linked to another account.'),cancelled:t('已取消授权','Authorization cancelled')}
error(msg[e.code]||t('连接失败，请稍后重试','Connection failed. Try again.'))
}finally{if(id===epoch){busy=false;if(btn)btn.disabled=false;if($('identity'))validate()}}
}
function send(){
let value=validate()
if(!value||!online())return
entry=val('identity')
if(!accepted&&flow==='login')return error(t('请先阅读并同意协议及隐私政策','Please accept the terms first.'))
issue(value)
}
function issue(value){
run('sendCode',{method,flow,value,accepted},r=>{challenge={...r,value};code()})
}
function code(){
screen(t('输入验证码','Enter code'),'<p>'+t('验证码已发送至 ','We sent a code to ')+esc(challenge.masked)+'</p><form class="stack" onsubmit="event.preventDefault();account.verify()"><input id="otp" aria-label="'+t('六位验证码','Six-digit code')+'" autocomplete="one-time-code" inputmode="numeric" maxlength="6" pattern="[0-9]{6}" required oninput="account.digits()" placeholder="······"><button id="verify" disabled class="primary">'+t('验证并继续','Verify and continue')+'</button></form><button class="authLink" id="resend" onclick="account.retry()"></button>'+button(t('更换','Change ')+label(method),'contact()','authLink'),'contact()')
function tick(){let n=Math.max(0,Math.ceil((challenge.retryAt-Date.now())/1000));$('resend').textContent=t('重新发送','Resend')+(n?' ('+n+'s)':'');$('resend').disabled=n>0}
tick();clock=setInterval(tick,1000)
}
function complete(u){
userInfo=u
if(flow==='link')return security()
if(u.newUser)return edit()
finish()
}
function finish(){
nickname=userInfo.nickname
let source=origin
if(source)return leave()
closeSheet();render();tip(t('已登录','Signed in'))
}
function backup(){
screen(t('出境前检查','Before you travel'),'<div class="authHero">'+avatar()+'</div><h3>'+t('换了 SIM 卡，也能找回伴伴','Keep access when you change SIMs')+'</h3><p>'+t('你目前只绑定了手机。建议在出发前绑定邮箱，收不到短信时也能登录。','Only your phone is linked. Add an email in case you lose SMS access abroad.')+'</p>'+button(t('绑定邮箱','Link email'),"choose('email','link')")+button(t('稍后再说','Later'),'hub()','outline'))
}
function edit(){
portraitChoice=userInfo.avatarIndex||0
screen(t('个人资料','Your profile'),'<div class="profilePick" id="profilePick">'+avatarChoices()+'</div>'+field('accountName',t('昵称','Nickname'),userInfo.nickname||hostName(),14)+'<label>'+t('常用语言','Preferred language')+'<select id="accountLang"><option value="zh">简体中文</option><option value="en">English</option></select></label>'+button(t('保存并继续','Save and continue'),'saveProfile()'),userInfo.newUser?'':'hub()')
$('accountLang').value=userInfo.language||(en?'en':'zh')
}
function avatarChoices(){
return ['🌊','🌿','⛵','🌙','☀️'].map((x,i)=>'<button aria-pressed="'+(i===portraitChoice)+'" aria-label="'+t('头像','Avatar')+' '+(i+1)+'" onclick="account.selectAvatar('+i+')">'+(i?x:avatar())+'</button>').join('')
}
function saveProfile(){
let name=val('accountName')
if(!name||reserved(name))return error(t('请更换昵称','Choose a different name'))
run('profile',{nickname:name,language:val('accountLang'),avatarIndex:portraitChoice},u=>{let first=userInfo.newUser;userInfo=u;nickname=u.nickname;first?finish():hub()})
}
function hub(){
screen(t('个人设置','Settings'),entryPoint().replace('account.hub()','account.edit()')+(userInfo.links.phone&&Object.keys(userInfo.links).length===1?button(t('出境前检查 · 添加备用登录方式','Before travelling · Add a backup'),'backup()','soft'):'')+row(t('个人资料','Profile'),'','edit()')+row(t('账号与安全','Account security'),'','security()')+row(t('登录设备','Signed-in devices'),'','devices()')+row(t('退出登录','Sign out'),'',"confirmAction('logout')")+row(t('注销账号','Delete account'),'',"confirmAction('delete')"))
}
function security(){
let links=userInfo.links
screen(t('账号与安全','Account security'),(Object.keys(links).length<2?'<p class="authNotice">'+t('出国后可能收不到短信，建议绑定备用登录方式。','Link a backup method before travelling in case SMS is unavailable.')+'</p>':'')+channels.map(k=>row(label(k),esc(links[k]||t('去绑定','Link')),links[k]?"unlink('"+k+"')":"choose('"+k+"','link')")).join('')+'<small>'+t('至少保留一种可用的登录方式。','Keep at least one sign-in method.')+'</small>','hub()')
}
function devices(){
screen(t('登录设备','Devices'),userInfo.devices.map((v,i)=>row(esc(v.name),v.current?t('当前设备','This device'):t('移除','Remove'),v.current?'hub()':"confirmAction('revoke',"+i+")")).join(''),'hub()')
}
function confirmAction(kind,i){
let title={logout:t('退出登录','Sign out'),delete:t('注销账号','Delete account'),unlink:t('解除绑定','Unlink'),revoke:t('移除设备','Remove device')}[kind]
let info=kind==='delete'?t('注销将移除账号及个人数据。共享群记录的处理以隐私政策为准。请先导出需要保留的资料。','Deletion removes your account and personal data. See the privacy policy for shared records. Export your data first.'):kind==='revoke'?esc(userInfo.devices[i].name):kind==='unlink'?label(i):t('此设备将退出账号。','You’ll be signed out on this device.')
screen(title,'<p>'+info+'</p><small>'+t('敏感操作需重新验证身份。','Sensitive actions require reauthentication.')+'</small>'+button(title,"perform('"+kind+"','"+(i??'')+"')",'primary danger')+button(t('取消','Cancel'),'hub()','outline'))
}
function perform(kind,i){
run('manage',{kind,target:kind==='revoke'?userInfo.devices[i].id:i},u=>{
if(kind==='logout'||kind==='delete'){remember=false;try{localStorage.removeItem(resumeKey)}finally{location.replace(location.pathname+location.search);location.reload()}return}
userInfo=u;kind==='revoke'?devices():security()
})
}
return {selectAvatar(i){portraitChoice=i;$('profilePick').innerHTML=avatarChoices()},backup,start,login,entryPoint,leave,legal,recover,choose,contact,regions,filter,validate,send,reset,edit,saveProfile,hub,security,devices,confirmAction,perform,
agree:v=>accepted=v,expand(){expanded=!expanded;login()},all(){expanded=true;login()},pick(c){region=c;contact()},
digits(){let n=$('otp');n.value=n.value.replace(/\D/g,'');$('verify').disabled=n.value.length!==6||busy},
verify(){if(/^\d{6}$/.test(val('otp')))run('verify',{challengeId:challenge.id,code:val('otp')},complete)},
retry(){if(Date.now()>=challenge.retryAt)issue(challenge.value)},
unlink(k){if(Object.keys(userInfo.links).length<2)return error(t('请先绑定另一种登录方式','Link a backup method first'));confirmAction('unlink',k)},
get required(){return !!api&&!userInfo},get signed(){return !!userInfo},
init(){if(api?.session){userInfo=api.session;nickname=userInfo.nickname;}if(location.hash==='#login')userInfo?hub():start()}
}
})()

