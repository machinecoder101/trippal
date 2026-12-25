const root=document.querySelector('#cardApp')
const storageKey='banban.card.demo.v1'
const freshId=()=>crypto.randomUUID()
const load=()=>JSON.parse(localStorage.getItem(storageKey)||'null')
let model=load()||{name:'Tim',key:freshId(),policy:'open',requests:{}}
const persist=()=>localStorage.setItem(storageKey,JSON.stringify(model))
persist()
const hash=new URLSearchParams(location.hash.slice(1))
const external=hash.has('visit')||hash.has('request')
let page=hash.has('visit')?'visit':hash.has('request')?'track':'owner'
let current=hash.get('request'),channel='留言'
const escapeHtml=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const button=(action,title,style='cta')=>'<button class="'+style+'" data-action="'+action+'">'+title+'</button>'
const address=(param,value)=>location.href.split('#')[0]+'#'+param+'='+encodeURIComponent(value)
const requestLink=()=>address('request',current)
const localTime=ms=>new Date(ms-new Date(ms).getTimezoneOffset()*60000).toISOString().slice(0,16)
const display=ms=>new Date(ms).toLocaleString('zh-CN',{month:'long',day:'numeric',weekday:'short',hour:'2-digit',minute:'2-digit'})
function qr(){const q=qrcode(0,'M');q.addData(address('visit',model.key));q.make();return q.createSvgTag(4,16)}
function face(name,description){return '<div class="face"><img src="fluffy.png" alt=""><h1>'+escapeHtml(name)+' 的 banban</h1><small>'+description+'</small></div>'}
function status(r){return {pending:'等待主人回复',proposed:'等待访客确认',confirmed:'双方已确认',declined:'已婉拒'}[r.state]}
function summary(r){return '<section class="panel"><span class="status">'+status(r)+'</span><h1 class="title">'+escapeHtml(r.topic)+'</h1><div class="row"><small>参与人</small><b>'+escapeHtml(model.name)+'、'+escapeHtml(r.guest)+'</b></div><div class="row"><small>预计时长</small><b>'+r.minutes+' 分钟</b></div>'+(r.time?'<p class="times">'+display(r.time)+'</p>':'')+'</section>'}
function input(label,id,value='',type='text',max=60){return '<label>'+label+'<input required id="'+id+'" type="'+type+'" maxlength="'+max+'" value="'+escapeHtml(value)+'"></label>'}
function form(fields,submit){return '<form class="panel">'+fields+'<button class="cta">'+submit+'</button></form>'}
function render(){
 const name=escapeHtml(model.name),r=model.requests[current]
 let body='',title='',tools=''
 if(!external)tools=button('owner','我的 banban','link')
 if(page==='owner'){
 title='我的 banban';tools=button('settings','联系设置','link')
 body='<section class="pass">'+face(model.name,'约我见面，可以联系我的 banban。')+'<div class="qr">'+qr()+'<small>'+(model.policy==='paused'?'已暂停接收请求':'扫码联系我的 banban')+'</small></div></section>'+button('share','分享我的 banban')+'<div class="actions">'+button('download','保存二维码','soft')+button('visit','预览访客视角','soft')+'</div>'
 const entries=Object.values(model.requests).reverse()
 if(entries.length)body+='<h2>收到的请求</h2>'+entries.map(v=>button('open:'+v.id,'<span>'+escapeHtml(v.topic)+'<small>'+escapeHtml(v.guest)+' · '+status(v)+'</small></span>›','entry')).join('')
 }else if(page==='settings'){
 title='联系设置';body=form(input('对外显示的称呼','ownerName',model.name,'text',20)+'<label>谁能发起请求<select id="policy"><option value="open">获得链接或二维码的人</option><option value="paused" '+(model.policy==='paused'?'selected':'')+'>暂停接收新请求</option></select></label>','保存设置')+button('rotate','更换联系二维码','soft')
 }else if(page==='visit'||page==='compose'){
 title='访客视角'
 if(hash.has('visit')&&hash.get('visit')!==model.key)body='<section class="panel">此联系链接在当前设备无效。请向对方索取新的链接。</section>'
 else if(model.policy==='paused')body='<section class="panel">主人已暂停接收新请求。</section>'
 else if(page==='visit')body='<section class="pass">'+face(model.name,'你想找 '+name+' 安排什么？')+'</section>'+button('assistant','让我的 banban 联系')+button('message','直接留言','soft')
 else body=form('<h2>'+channel+'</h2>'+input('你的称呼','guest','小林','text',20)+input('想安排什么？','topic','聊聊产品方案')+'<label>预计时长<select id="duration"><option>30</option><option>15</option><option>60</option></select>分钟</label><label>方便的时间或补充说明<textarea id="availability" maxlength="300">下周二或周四下午方便。</textarea></label>','发送给 '+name+' 的 banban')
 }else if(!r)body='<section class="panel">当前设备找不到这件事项，请核对回访链接。</section>'
 else if(page==='invite'||page==='group'){
 title=page==='invite'?'邀请一起参与':'多人事项预览'
 body=summary(r)+(page==='invite'?form(input('邀请谁参与','third','设计师','text',20)+'<small>共享上面的议题、参与人、时长与时间。原留言仅对双方可见。</small>','创建共享事项预览'):'<section class="panel"><h2>群 banban · 参与进度</h2><div class="row"><b>'+escapeHtml(r.third)+'</b><small>待本人确认</small></div><small>本机演示，邀请尚未发送。</small></section>')
 }else if(page==='ownerReply'){
 title=model.name+' 的私人 banban';body=summary(r)+'<section class="panel"><small>'+escapeHtml(r.guest)+' · '+escapeHtml(r.channel)+'</small><p>'+escapeHtml(r.note||'希望与你确认时间。')+'</p></section>'
 if(r.state==='pending'||r.state==='proposed'){
 const d=new Date();d.setDate(d.getDate()+((4-d.getDay()+7)%7||7));d.setHours(15,0,0,0)
 body+=form(input('提议时间（本地时间）','when',localTime(r.time||+d),'datetime-local')+'<small>可修改示例时间后发给对方。</small>','发出这个时间')+button('decline','婉拒请求','link')
 }
 if(r.state==='confirmed')body+=button('calendar','加入日程','soft')+button('invite','邀请一起参与')
 body+=button('track','以访客视角查看','soft')
 }else{
 title='我的事项';body=summary(r)
 if(r.state==='proposed')body+=button('accept','确认这个时间')+form('<label>其他方便的时间<input required id="alternative" maxlength="160" placeholder="例如：周五下午三点"></label>','建议换个时间')
 if(r.state==='confirmed')body+=button('calendar','加入日程')
 body+=button('returnLink','复制本次回访链接','soft')
 if(!external)body+=button('ownerReply','体验 '+name+' 的私人确认页','soft')
 }
 root.innerHTML='<header><a href="index.html#guest">‹ banban</a><strong>'+escapeHtml(title)+'</strong>'+tools+'</header>'+body+'<p id="notice" role="status"></p><p class="quiet">本机交互原型 · 使用示例资料</p>'
}
const go=next=>{page=next;render();scrollTo(0,0)}
async function copy(value){try{await navigator.clipboard.writeText(value);notice('链接已复制')}catch{notice(value)}}
function notice(s){document.querySelector('#notice').textContent=s}
function update(record,changes){Object.assign(record,changes);persist();render()}
root.addEventListener('click',async e=>{
 const a=e.target.closest('[data-action]')?.dataset.action;if(!a)return
 model=load()||model
 const r=model.requests[current]
 if(a==='assistant'||a==='message'){channel=a==='assistant'?'私人 banban 代为转达':'访客留言';return go('compose')}
 if(a.startsWith('open:')){current=a.slice(5);return go('ownerReply')}
 if(a==='accept'&&r?.state==='proposed')return update(r,{state:'confirmed'})
 if(a==='decline')return update(r,{state:'declined',time:null})
 if(a==='returnLink')return copy(requestLink())
 if(a==='share'){
 const url=address('visit',model.key)
 if(navigator.share&&location.protocol!=='file:'){try{await navigator.share({title:model.name+' 的 banban',url});return}catch(error){if(error.name==='AbortError')return}}
 return copy(url)
 }
 if(a==='calendar'&&r?.state==='confirmed'){
 const timestamp=ms=>new Date(ms).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'')
 const title=r.topic.replace(/\\/g,'\\\\').replace(/[;,]/g,c=>'\\'+c).replace(/[\r\n]+/g,' ')
 const content=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//banban//Meetings//ZH','BEGIN:VEVENT','UID:'+r.id+'@banban','DTSTAMP:'+timestamp(Date.now()),'DTSTART:'+timestamp(r.time),'DTEND:'+timestamp(r.time+r.minutes*60000),'SUMMARY:'+title,'END:VEVENT','END:VCALENDAR'].join('\r\n')
 const link=document.createElement('a'),url=URL.createObjectURL(new Blob([content],{type:'text/calendar'}));link.href=url;link.download='banban 会面.ics';link.click();setTimeout(()=>URL.revokeObjectURL(url),1500);return
 }
 if(a==='download'){const link=document.createElement('a');const url=URL.createObjectURL(new Blob([qr()],{type:'image/svg+xml'}));link.href=url;link.download='banban 联系二维码.svg';link.click();setTimeout(()=>URL.revokeObjectURL(url),1500);return}
 if(a==='rotate'){if(confirm('更换后，之前的联系链接和二维码会失效。继续吗？')){model.key=freshId();persist();go('owner')}return}
 if(['owner','settings','visit','track','ownerReply','invite'].includes(a))go(a)
})
root.addEventListener('submit',e=>{
 e.preventDefault();model=load()||model
 const field=id=>document.getElementById(id).value.trim(),r=model.requests[current]
 if(page==='settings'){if(!field('ownerName'))return;model.name=field('ownerName');model.policy=field('policy');persist();return go('owner')}
 if(page==='compose'){
 if(model.policy==='paused'||(hash.has('visit')&&hash.get('visit')!==model.key))return go('visit')
 if(!field('topic')||!field('guest'))return
 current=freshId()
 model.requests[current]={id:current,state:'pending',guest:field('guest'),topic:field('topic'),minutes:Number(field('duration')),note:field('availability'),channel}
 persist();return go('track')
 }
 if(page==='ownerReply'&&['pending','proposed'].includes(r.state)){const time=new Date(field('when')).getTime();if(!(time>Date.now()))return notice('请选择未来的时间');return update(r,{time,state:'proposed'})}
 if(page==='track'&&r.state==='proposed'&&field('alternative'))return update(r,{note:field('alternative'),state:'pending',time:null})
 if(page==='invite'&&r.state==='confirmed'&&field('third')){r.third=field('third');persist();go('group')}
})
window.addEventListener('storage',e=>{if(e.key===storageKey){model=load()||model;render()}})
render()
