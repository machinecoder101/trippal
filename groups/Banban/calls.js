 (()=>{
  const dlg=document.createElement('dialog'),badge=document.createElement('button')
  dlg.id='calls';badge.id='callBack';badge.hidden=true;document.body.append(dlg,badge)
  const I=(k,s=20)=>icon(k,s)
  const B=(id,label,cls='pill')=>'<button type="button" class="'+cls+'" data-e="'+id+'">'+label+'</button>'
  const flex=(s,cl='')=>'<div class="flex '+cl+'">'+s+'</div>'
  const panel=s=>'<div class="panel">'+s+'</div>'
  const hint=s=>'<div class="hint">'+s+'</div>'
  const hero=(a,b='',cl='')=>'<div class="hero '+cl+'">'+avatar()+'<h1>'+a+'</h1><small>'+b+'</small></div>'
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
  let state='home',job=false,timer,start,elapsed=0,task='',contact='',record=null
  const clock=x=>String(Math.floor(x/60)).padStart(2,'0')+':'+String(x%60).padStart(2,'0')
  const open=()=>{badge.hidden=true;if(!dlg.open)dlg.showModal();draw()}
  const close=()=>{dlg.close();badge.hidden=!job&&!['done','fail'].includes(state);update()}
  const update=()=>{badge.textContent='模拟 · '+(state==='done'?'查看通话结果':job?'通话进行中':'返回任务')+'  ›'}
  const jump=s=>{state=s;if(dlg.open)draw();else update()}
  const startTask=()=>{task='';contact='';record=null;jump('home')}
  window.callDemo=()=>{if(!job&&['done','fail'].includes(state)&&!badge.hidden)return open();if(!job)startTask();open()}
  badge.onclick=open
  dlg.oncancel=e=>{e.preventDefault();close()}
  function summarize(){
   const who=contact||'对方',what=task||'把这件事说明白并拿到明确答复'
  return '<div class="bubble">我会联系 <b>'+esc(who)+'</b>，帮你完成：<br>'+esc(what)+'<br><small>我会先说明自己是 AI 助理，遇到付款、费用或需要你决定的事情会停下来问你。</small></div>'
  }
  function draw(){
   let title='帮我打电话',body='',foot='',back='home'
   if(state==='home'){
    body=hero('你想让我联系谁？','直接告诉我对象和目的，banban 会先帮你整理清楚。')+'<div class="callChat"><div class="bubble">你好。你可以这样告诉我：<br>“帮我联系物业，问一下明天能不能上门维修。”</div></div>'+panel('<label class="callField"><span>联系人或平台</span><input id="callContact" value="'+esc(contact)+'" placeholder="例如：物业、客服、学校、银行"></label><label class="callField"><span>你希望我完成什么</span><textarea id="callTask" rows="4" maxlength="240" placeholder="告诉 banban 要说什么、问什么或解决什么…">'+esc(task)+'</textarea></label>')
    foot=hint('你只需要说清楚目标，banban 会自动整理。')+B('review','让 banban 总结','cta')
   }else if(state==='review'){
    title='确认这通电话';back='home'
    body=hero('我准备这样做','确认后，banban 就会直接开始沟通。')+summarize()
    foot=flex(B('edit','继续修改','link')+B('dial','开始打电话','cta'),'spread')
   }else if(state==='dial'){
    title='正在连接';back='exit'
    body='<div class="dial">'+hero('正在联系对方','banban 正在拨号…')+panel('<div class="info">'+esc(contact||'对方')+'<br>'+esc(task)+'</div>')+'</div>'
    foot=hint('你可以离开页面，完成后 banban 会回来告诉你结果。')+B('hang','取消','pill danger')
   }else if(state==='live'){
    title='banban 正在沟通';back='exit'
    body=hero('正在替你说话','通话中 · <span id="clock">'+clock(elapsed)+'</span>','live')+panel('<div class="bubble">banban：你好，我是 AI 助理。<br>'+esc(task)+'</div><div class="private">只在需要你做决定时打断你。</div>')
    foot=hint('banban 正在处理这通电话。')+B('hang','结束通话','pill danger')
   }else if(state==='done'||state==='fail'){
    title='通话结果';back='exit'
    body=hero(state==='fail'?'暂时没有接通':'已经沟通完成',state==='fail'?'可以稍后重试。':'banban 已经把结果整理好了。')+panel('<div class="info"><b>'+esc(contact||'对方')+'</b><br>'+esc(record?.text||'对方已经收到你的请求，稍后会回复。')+'</div>')+panel('<div class="info">通话摘要<br>'+esc(task)+'</div>')
    foot=flex(B('again','再打一次','link')+B('exit','完成','cta'),'spread')
   }
   dlg.innerHTML='<article><nav>'+B(back,I(back==='exit'?'down':'back'),'ic')+'<strong>'+title+'</strong><span class="status">'+(state==='live'?'通话中':'模拟体验')+'</span></nav><main class="'+(state==='review'?'compact':'')+'">'+body+'</main><div class="foot">'+foot+'</div></article>'
  }
  function review(){
   contact=document.getElementById('callContact')?.value.trim()||''
   task=document.getElementById('callTask')?.value.trim()||''
   if(!contact||!task){document.querySelector('#calls .foot .hint').textContent='请先告诉我联系人和你希望完成的事情。';return}
   jump('review')
  }
  function dial(){
   job=true;start=Date.now();jump('dial')
   clearTimeout(timer);timer=setTimeout(()=>{start=Date.now();jump('live');timer=setTimeout(()=>finish(),5000)},1300)
  }
  function finish(){job=false;elapsed=Math.floor((Date.now()-start)/1000);record={text:'对方已听完 banban 的说明。具体回复会在这里继续汇总。'};jump('done')}
  dlg.onclick=e=>{
   const action=e.target.closest('[data-e]')?.dataset.e;if(!action)return
   if(action==='review')return review()
   if(action==='edit')return jump('home')
   if(action==='dial')return dial()
   if(action==='hang'){clearTimeout(timer);job=false;return jump('done')}
   if(action==='again')return startTask()
   if(action==='exit')return close()
  }
  dlg.oninput=e=>{if(e.target.id==='callContact')contact=e.target.value;if(e.target.id==='callTask')task=e.target.value}
  setInterval(()=>{if(state==='live'&&dlg.open&&start){elapsed=Math.floor((Date.now()-start)/1000);const el=document.getElementById('clock');if(el)el.textContent=clock(elapsed)}},500)
  if(location.search.includes('demo=call')&&typeof account!=='undefined'&&!account.required)callDemo()
 })()
 
