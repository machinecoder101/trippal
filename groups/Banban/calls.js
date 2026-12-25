(()=>{
const dlg=document.createElement('dialog'),badge=document.createElement('button')
dlg.id='calls';badge.id='callBack';badge.hidden=true;document.body.append(dlg,badge)
const data=[
 ['暹罗小馆','订今晚的晚餐','food','+66 2 XXX 0186','สวัสดีค่ะ ร้านอาหารสยามค่ะ','您好，这里是暹罗小馆。'],
 ['河畔酒店','问能否延迟退房','bed','+66 2 XXX 0239','สวัสดีค่ะ โรงแรมริมน้ำค่ะ','您好，这里是河畔酒店前台。'],
 ['接机司机','确认机场见面地点','car','+66 8X XXX 3260','สวัสดีครับ ผมเป็นคนขับรถครับ','您好，我是接机司机。'],
 ['花园餐厅','体验无人接听与重试','food','+66 2 XXX 2370','',''],
 ['附近的泰餐厅','按顺序联系，找到就停','list','最多联系 3 家','สวัสดีค่ะ','您好，这里是暹罗小馆。'],
 ['暹罗小馆回电','体验来电代接','phone','+66 2 XXX 0186','สวัสดีค่ะ','您好，能提前 15 分钟到店吗？']]
const I=(k,s=20)=>icon(k,s),B=(id,label,cls='pill')=>'<button type="button" class="'+cls+'" data-e="'+id+'">'+label+'</button>',flex=(s,cl='')=>'<div class="flex '+cl+'">'+s+'</div>',panel=s=>'<div class="panel">'+s+'</div>',sub=s=>'<h2>'+s+'</h2>',hint=s=>'<div class="hint">'+s+'</div>',hero=(a,b='',cl='')=>'<div class="hero '+cl+'">'+avatar()+'<h1>'+a+'</h1><small>'+b+'</small></div>',row=(a,b)=>'<div class="line"><span class="label">'+a+'</span><b>'+b+'</b></div>',go=(id,s)=>B(id,s,'cta'),line=(i,a,b,k,id)=>B(id,'<i class="logo i'+i+'">'+I(k)+'</i><span>'+a+'<small>'+b+'</small></span>'+I('next',16),'line'),wave='<span class="wave">'+[0,2,4,1,3].map(i=>'<i style="animation-delay:-.'+i+'s"></i>').join('')+'</span>'
let prior='live',state='home',id=0,d,timer,start,elapsed,job=false,raw=false,mode='',messages=[],draftMsg='',photoUrl='',historyList=[],record,from='',failed=false,stage=0
const time=()=>Math.min(180,Math.floor((Date.now()-start)/1000)),clock=x=>String(Math.floor(x/60)).padStart(2,'0')+':'+String(x%60).padStart(2,'0')
const list=()=>data.map((r,i)=>line(i,r[0],r[1],r[2],'pick'+i)).join('')
function open(){badge.hidden=true;if(!dlg.open)dlg.showModal();draw()}
function hide(){dlg.close();badge.hidden=!job&&!['done','fail','stop'].includes(state);update()}
function update(){badge.textContent='模拟 · '+(state==='done'?'查看通话结果':state==='fail'?'未接通，查看详情':state==='stop'?'任务已结束':state==='decision'?'有新选择，请确认时间':job?d.name+' · '+(state==='dial'?'拨号中':clock(time())):'返回任务')+'  ›'}
function jump(s){state=s;if(dlg.open)draw();else update()}
function init(i){id=i;d={name:data[i][0],tel:data[i][3],time:'19:00',n:'2',who:'Tim',policy:'先问我',note:'',task:data[i][1],lang:'泰语'};mode='';messages=[];draftMsg='';failed=false;raw=false;stage=0;record=null;jump('confirm')}
window.callDemo=i=>{if(!job&&['done','fail','stop'].includes(state)&&!badge.hidden)return open();if(!job){if(i!=null)init(i);else {state='home';record=null}}open()}
badge.onclick=open
dlg.oncancel=e=>{e.preventDefault();hide()}
const dinner=()=>[0,3,4].includes(id)
function brief(){return dinner()?'今晚 '+d.time+'，'+d.n+' 人用餐':d.task}
function finish(s,txt){clearTimeout(timer);job=false;elapsed=start?clock(time()):'00:00';record={...d,txt,s,elapsed,id,msg:messages.slice(),summary:brief()};historyList.unshift(record);jump(s)}
function delay(ms,fn){clearTimeout(timer);timer=setTimeout(function tick(){
 if(['hang','take'].includes(state)||mode){timer=setTimeout(tick,400);return}
 fn()
},ms)}
function dial(){
 job=true;stage=0;start=Date.now();jump('dial')
 delay(2200,()=>{
 if(id===3&&!failed){failed=true;start=Date.now();return finish('fail','暂时无人接听，未产生费用。')}
 start=Date.now();jump('live')
 delay(4500,()=>{stage=1;if(state==='live'&&!draftMsg)jump('live')
 delay(5500,()=>{
 if(id===1)return finish('done','前台表示可免费延迟至 14:00，需在退房当天向前台登记。')
 if(id===2)return finish('done','司机在到达层 3 号门内侧，举着写有 Tim 的接机牌。')
 if(id===5)return finish('done','餐厅询问能否提前 15 分钟到店，尚未承诺。')
 if(!dinner())return finish('stop','自定义任务仅演示流程，未获得真实回复。')
 if(d.policy==='只问，不预约')return finish('done','已询问可用座位，没有下单。')
 if(d.time==='19:00'&&d.policy==='先问我'){stage=2;return jump('decision')}
 if(d.time==='19:00')d.time='19:30'
 confirmSeat()
 })})
 })
}
function confirmSeat(){stage=3;jump('live');delay(3200,()=>finish('done','店员已复述并确认预约。无需押金，请提前 5 分钟到店。'))}
function talk(){
 let ask=dinner()?'想预约今晚 '+d.time+' 的 '+d.n+' 人座位。':esc(d.task)
 let r=data[id]||['','','','','สวัสดีค่ะ','您好。']
 let say=(who,s,th,mine=false)=>'<div class="tag '+(mine?'right':'')+'">'+who+'</div><div class="bubble '+(mine?'mine':'')+'">'+s+(raw&&th?'<br><small>'+th+'</small>':'')+'</div>'
 let html=say('对方',id===3?'您好，这里是花园餐厅。':r[5],r[4])
 if(id!==5)html+=say('banban','您好，我是 AI 助手。'+(d.policy==='只问，不预约'?'只想咨询有没有座位。':ask),dinner()&&d.policy!=='只问，不预约'?'ขอจองโต๊ะ '+d.n+' คน เวลา '+d.time+' น.':'',true)
 if(messages.some(x=>x.includes('儿童座椅'))&&dinner())html+=say('banban','请问能提供儿童座椅吗？','มีเก้าอี้เด็กไหมคะ',true)+say('对方','有的，到店时可以向服务员索取。','มีค่ะ');if(stage>=1&&stage<3)html+=say('对方','请稍等，我确认一下。','รอสักครู่นะคะ')
 if(stage===2)html+=say('对方','七点已满，七点半或八点可以吗？','หนึ่งทุ่มเต็มแล้วค่ะ')
 if(stage===3)html+=say('banban','再确认一下，今晚 '+d.time+'，'+d.n+' 位，预约人 '+esc(d.who)+'，对吗？','',true)
 return html+messages.map(x=>'<div class="private">'+esc(x)+'</div>').join('')
}
function draw(){
 let title='帮我打电话',body='',foot='',back='home',r=data[id],tag='模拟体验',cta=(s)=>go('dial',I('phone')+s)
 switch(state){
 case 'home':
 back='exit'
 body=hero('想让我联系谁？','发来截图，或直接告诉我你想做什么。')+
 '<div class="bar">'+I('search')+'<input id="findcall" placeholder="搜索商家、酒店或输入号码">'+B('manual',I('next'),'ic')+'</div>'+
 flex(B('camera',glyph('camera')+'拍照')+B('image',I('plus',16)+'截图')+B('manual',I('list',16)+'填写'),'options')+
 (historyList.length?sub('本次体验记录')+panel(historyList.slice(0,3).map((v,i)=>line(0,esc(v.name),v.s==='fail'?'未接通':v.s==='stop'?'已结束':'查看结果','phone','rec'+i)).join('')):'')+
 sub('试试这些场景')+'<div class="panel" id="callList">'+list()+'</div>'
 foot=hint('仅演示交互，不拨号、不上传资料、不扣费。')+go('pick0','体验一次餐厅预约 '+I('next',17))
 break
 case 'confirm':
 title='确认电话'
 body=hero(id===5?'餐厅正在回电':dinner()?'帮你'+(d.policy==='只问，不预约'?'询问座位':'预约晚餐'):'帮你联系'+(id===2?'司机':'对方'),'曼谷当地时间 · 使用'+d.lang+'沟通')+
 panel(line(id,esc(d.name),esc(d.tel),r?.[2]||'phone','home'))+
 flex(sub('这次要做的事')+B('edit','修改要求','link'),'spread')+
 panel((dinner()?row('时间','今晚 '+d.time)+row('人数',d.n+' 人')+row('预约姓名',esc(d.who)): '<div class="info">'+esc(d.task)+'</div>')+(d.note?'<div class="info">'+esc(d.note)+'</div>':''))+
 (dinner()?sub('如果没有位置')+panel(['先问我','前后 30 分钟都可以','只问，不预约'].map((p,i)=>B('p'+i,'<span>'+p+'</span>'+(p===d.policy?'<b class="blue">'+I('check')+'</b>':''),'line')).join('')):'')+
 '<div class="info label">banban 会说明 AI 身份。涉及费用或额外个人信息时，先征求你的同意。</div>'
 foot=hint('模拟电话 · 最多 3 分钟 · 费用 ¥0.00')+cta(id===5?'让 banban 接听':id===4?'按顺序联系 3 家':'让 banban 去打')
 break
 case 'edit':case 'manual':{
 let edit=state==='edit';title=edit?'修改要求':'填写联系信息';back=edit?'confirm':'home'
 let field=(k,s,val)=>sub(s)+'<input class="edit" id="'+k+'" maxlength="60" value="'+esc(val)+'">'
 body=(photoUrl&&!edit?'<img class="pic" src="'+photoUrl+'">'+hint('图片仅供本地查看，请手动填写号码和需求。'):'')+
 (edit&&dinner()?sub('今晚 · 曼谷时间')+'<select id="at">'+['18:30','19:00','19:30','20:00','20:30'].map(x=>'<option '+(x===d.time?'selected':'')+'>'+x+'</option>').join('')+'</select>'+field('count','人数（1 至 12）',d.n)+field('who','预约姓名',d.who):edit?'':field('biz','联系人或商家','')+field('num','电话号码',from))+
 sub(edit&&dinner()?'补充要求':'通话目的')+'<textarea id="request" rows="3" maxlength="140" placeholder="告诉 banban 要问什么…">'+esc(edit?(dinner()?d.note:d.task):draft)+'</textarea>'+hint('自定义内容仅用于预览，不会发送给商家。')
 foot='<div id="err" class="hint"></div>'+go('save','确认要求');break}
 case 'dial':
 title='正在连接';back='exit'
 body='<div class="dial">'+hero(id===5?'正在接听…':id===4?'正在联系第 1 家…':'正在拨号…',esc(d.name)+'  '+esc(d.tel))+panel('<div class="info">'+esc(brief())+'</div>')+'</div>'
 foot=hint('留在本页体验，或返回首页等待模拟通知。')+flex(B('exit','后台进行')+B('hang','取消','pill danger'));break
 case 'decision':case 'live':case 'take':case 'hang':{
 back='exit';title=esc(d.name);tag='模拟 · <span id="clock">'+clock(time())+'</span>'
 body=hero(state==='decision'&&!mode?'需要你确认时间':stage===3?'正在核对预约':mode||'正在用泰语沟通',wave+(stage===2?'对方正在等你的答复':esc(brief())),'live')
 if(state==='decision'&&!mode)body+=panel('<p class="info">今晚 19:00 已满。以下时间还有 '+d.n+' 人座位，想订几点？</p>'+flex(go('a','19:30')+go('b','20:00'))+B('none','不订了，礼貌结束','line'))
 if(state==='take')body+=panel(line(1,'实时翻译通话','模拟你说中文，对方听到泰语','phone','trans')+line(2,'直接通话','预览本人接管状态','user','direct')+B('return','返回','line'))
 if(state==='hang')body+=panel('<div class="info">确定结束本次模拟通话？未获确认的预约不会视为成功。</div>'+flex(B('return','继续通话')+B('none','结束','pill danger')))
 if(d.note)body+='<div class="private">补充要求 · '+esc(d.note)+'</div>';if(id===4)body+=panel(row('01 花园餐厅','未接通')+row('02 河畔餐厅','已满座')+row('03 暹罗小馆','沟通中'))
 body+=flex('<b>实时字幕</b>'+B('raw',raw?'仅看中文':'查看泰语原文','link'),'spread')+talk()
 if(!['hang','take'].includes(state)){
 foot='<div class="bar"><input id="whisper" maxlength="100" value="'+esc(draftMsg)+'" placeholder="'+(mode?'模拟本人发言…':'悄悄告诉 banban…')+'">'+B('send',I('up'),'ic blue')+'</div>'+hint(mode?'模拟接管 · 麦克风未开启':'仅 banban 可见 · 模拟回复按预设剧情进行')+flex(B(mode?'give':'take',mode?'交还 banban':'我来接听')+B('hang','结束通话','pill danger'))
 }break}
 case 'done':case 'fail':case 'stop':{
 let v=record,book=v.s==='done'&&[0,3,4].includes(v.id)&&v.policy!=='只问，不预约'
 title='通话结果'
 body=hero(v.s==='fail'?'暂时无人接听':v.s==='stop'?'任务已结束':book?'已经帮你订好啦！':'收到回复啦','模拟结果 · 未产生真实预约或费用')+
 panel('<div class="line"><i class="logo i0">'+I(data[v.id]?.[2]||'phone')+'</i><b>'+esc(v.id===4?'暹罗小馆':v.name)+'</b></div>'+
 (book?row('到店时间','今晚 '+v.time+' · 曼谷')+row('人数',v.n+' 人')+row('预约姓名',esc(v.who)):'')+
 '<div class="info">'+esc(v.txt)+'</div>')+
 (v.s==='fail'?sub('下一步')+panel(line(0,'现在重试','模拟第二次接通','phone','retry')+line(1,'换一家餐厅','查看其他联系对象','search','home')):'')+
 sub('通话详情')+panel(row('模拟时长',v.elapsed)+row('本次费用','¥0.00')+(v.msg.length?'<div class="info">'+v.msg.map(esc).join('<br>')+'</div>':''))+
 (book?B('copy','复制预约信息，分享给朋友','line blue'):'')+'<div class="hint" id="copied"></div>'
 foot=(typeof readDaily==='function'&&readDaily().some(x=>!x.done)?B('attachResult','补充到已有事项','pill'):'')+go('exit','完成，返回首页')+hint(B('home','再体验一次','link'));break}
 }
 dlg.innerHTML='<article><nav>'+B(back,I(back==='exit'?'down':'back'),'ic')+'<strong>'+title+'</strong><span class="status">'+tag+'</span></nav><main class="'+(state==='confirm'?'compact':'')+'">'+body+'</main><div class="foot">'+foot+'</div></article>'
 if(state==='live'&&messages.length&&!mode)dlg.querySelector('main').scrollTop=9999
}
function manual(){from=$('findcall')?.value||'';jump('manual')}
function save(){
 let q=$('request').value.trim(),err=s=>$('err').textContent=s
 if(state==='manual'){
 let tel=$('num').value.trim()
 if(!/^[+\d ()-]{5,25}$/.test(tel)||!q)return err('请填写示例电话号码和通话目的')
 let name=$('biz').value.trim()||'自定义联系人'
 init(6);Object.assign(d,{name,tel,task:q})
 }else if(dinner()){
 if(!/^([1-9]|1[0-2])$/.test($('count').value.trim())||!$('who').value.trim())return err('请填写 1 至 12 人和预约姓名')
 Object.assign(d,{time:$('at').value,n:$('count').value.trim(),who:$('who').value.trim(),note:q})
 }else if(q)d.task=q;else return err('请填写通话目的')
 jump('confirm')
}
function action(k){
 if(k.startsWith('pick'))return init(+k.slice(4))
 if(k.startsWith('rec')){record=historyList[+k.slice(3)];return jump(record.s)}
 if(/^p\d$/.test(k)){d.policy=['先问我','前后 30 分钟都可以','只问，不预约'][+k[1]];let m=dlg.querySelector('main').scrollTop;draw();dlg.querySelector('main').scrollTop=m;return}
 if(k==='take'||k==='hang')prior=state
 switch(k){
 case 'exit':if(!job){state='home';record=null}return hide()
 case 'image':case 'camera':{
 const file=document.createElement('input');file.type='file';file.accept='image/*';if(k==='camera')file.capture='environment'
 file.onchange=()=>{if(file.files[0]){if(photoUrl)URL.revokeObjectURL(photoUrl);photoUrl=URL.createObjectURL(file.files[0]);manual()}}
 file.click();return}
 case 'manual':photoUrl='';return manual()
 case 'save':return save()
 case 'retry':{let v=record;init(v.id);d={...v};failed=true;return dial()}
 case 'dial':return dial()
 case 'raw':raw=!raw;return draw()
 case 'return':return jump(prior)
 case 'none':return finish('stop','已停止联系，没有确认预约。')
 case 'a':case 'b':d.time=k==='a'?'19:30':'20:00';return confirmSeat()
 case 'direct':case 'trans':case 'give':mode=k==='direct'?'本人直接通话':k==='trans'?'双向翻译中':'';return jump(stage===2?'decision':'live')
 case 'attachResult':dlg.close();return attachMaterial('电话 · 模拟结果',record.name+' · '+record.txt)
 case 'send':if(!draftMsg.trim())return;if(!mode&&/不订了|停止任务|取消预约|结束通话/.test(draftMsg))return action('hang');messages.push((mode?'本人模拟发言 · ':'banban 已收到 · ')+draftMsg.trim());draftMsg='';return draw()
 case 'copy':navigator.clipboard.writeText('【模拟预约】'+(record.id===4?'暹罗小馆':record.name)+' · '+record.summary+' · '+record.who).then(()=>$('copied').textContent='已复制模拟预约信息').catch(()=>$('copied').textContent='请手动复制上面的信息');return
 default:jump(k)
 }
}
dlg.onclick=e=>{let b=e.target.closest('[data-e]');if(b)action(b.dataset.e)}
dlg.oninput=e=>{
 if(e.target.id==='whisper')draftMsg=e.target.value
 if(e.target.id==='findcall'){
 let q=e.target.value.trim()
 $('callList').innerHTML=data.map((v,i)=>v.join('').includes(q)?line(i,v[0],v[1],v[2],'pick'+i):'').join('')||B('manual','使用输入的号码或商家','line')
 }}
dlg.onkeydown=e=>{e.stopPropagation();if(!e.isComposing&&e.key==='Enter'){if(e.target.id==='whisper')action('send');if(e.target.id==='findcall')action('manual')}}
setInterval(()=>{if(!job)return;if(time()>=180)return finish('stop','已达模拟时长上限，未确认结果。');if($('clock')&&dlg.open)$('clock').textContent=clock(time());if(!dlg.open)update()},500)
if(location.search.includes('demo=call')&&!account.required)callDemo()
})()
