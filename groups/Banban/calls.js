 (()=>{
  const dlg=document.createElement('dialog'),badge=document.createElement('button')
  dlg.id='calls';badge.id='callBack';badge.hidden=true;document.body.append(dlg,badge)
  const I=(k,s=20)=>icon(k,s)
  const B=(id,label,cls='pill')=>'<button type="button" class="'+cls+'" data-e="'+id+'">'+label+'</button>'
  const panel=s=>'<div class="panel">'+s+'</div>'
  const hint=s=>'<div class="hint">'+s+'</div>'
  const hero=(a,b='',cl='')=>'<div class="hero '+cl+'">'+avatar()+'<h1>'+a+'</h1><small>'+b+'</small></div>'
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
  let state='chat',messages=[],draft='',phone='',goal='',timer,start,elapsed=0,job=false
  const clock=x=>String(Math.floor(x/60)).padStart(2,'0')+':'+String(x%60).padStart(2,'0')
  const open=()=>{badge.hidden=true;if(!dlg.open)dlg.showModal();draw()}
  const close=()=>{dlg.close();badge.hidden=!job&&state!=='result';update()}
  const update=()=>{badge.textContent='模拟 · '+(state==='result'?'查看通话结果':job?'通话进行中':'返回任务')+'  ›'}
  const reset=()=>{state='chat';messages=[];draft='';phone='';goal='';job=false;timer=null;draw()}
  const append=(who,text)=>messages.push({who,text})
  window.callDemo=()=>{if(!job&&state==='result'&&!badge.hidden)return open();if(!job)reset();open()}
  badge.onclick=open
  dlg.oncancel=e=>{e.preventDefault();close()}
  function summary(){return '<div class="summaryRow"><span>目标号码</span><b>'+esc(phone)+'</b></div><div class="summaryRow"><span>要完成的事</span><b>'+esc(goal)+'</b></div><small>我会先说明自己是 AI 助理。遇到付款、费用或需要你决定的事情，我会暂停并问你。</small>'}
  function chatBody(){
   const rows=messages.map(m=>'<div class="tag '+(m.who==='user'?'right':'')+'">'+(m.who==='user'?'你':'banban')+'</div><div class="bubble '+(m.who==='user'?'mine':'')+'">'+m.text+'</div>').join('')
   return '<div class="callChat">'+rows+'</div>'
  }
  function draw(){
   let title='帮我打电话',body='',foot='',back='exit'
   if(state==='chat'){
    if(!messages.length)append('assistant','你好。把目标电话号码和你想完成的事情告诉我，我会先帮你整理。比如：<br>“<b>+1 415 555 0188</b>，帮我问客服订单什么时候送到。”')
    body=hero('把这件事交给 banban','你说清楚，banban 负责沟通。')+chatBody()+panel('<form id="callChatForm" class="callComposer"><textarea id="callDraft" rows="2" maxlength="300" placeholder="继续告诉 banban 号码或要完成的事…">'+esc(draft)+'</textarea><button class="send" aria-label="发送">'+I('up')+'</button></form>')
    foot=hint('号码和任务都确认后，才会请求授权。')
   }else if(state==='authorize'){
    title='确认并授权';back='chat'
    body=hero('banban 已经整理好了','确认一次，电话就会马上开始。')+panel('<div class="bubble">我会按下面的内容替你沟通。<div class="summary">'+summary()+'</div></div>')
    foot=hint('授权只针对这一次电话，点击后立即启动。')+B('authorize','授权并开始通话','cta')
   }else if(state==='dial'){
    title='正在连接';back='exit'
    body='<div class="dial">'+hero('正在联系对方','banban 正在拨号…')+panel('<div class="info"><b>'+esc(phone)+'</b><br>'+esc(goal)+'</div>')+'</div>'
    foot=hint('完成后 banban 会回来告诉你结果。')+B('hang','取消','pill danger')
   }else if(state==='live'){
    title='banban 正在沟通';back='exit'
    body=hero('正在替你说话','通话中 · <span id="clock">'+clock(elapsed)+'</span>','live')+panel('<div class="bubble">banban：你好，我是你的 AI 助理。<br>'+esc(goal)+'</div><div class="private">banban 会在需要你决定时暂停。</div>')
    foot=B('hang','结束通话','pill danger')
   }else if(state==='result'){
    title='通话结果';back='exit'
    body=hero('已经沟通完成','banban 把结果整理好了。')+panel('<div class="info"><b>'+esc(phone)+'</b><br>对方已听完 banban 的说明，后续回复会继续汇总到这里。</div>')+panel('<div class="info">通话目标<br>'+esc(goal)+'</div>')
    foot=B('again','再打一次','link')+B('exit','完成','cta')
   }
   dlg.innerHTML='<article><nav>'+B(back,I(back==='exit'?'down':'back'),'ic')+'<strong>'+title+'</strong><span class="status">'+(state==='live'?'通话中':'模拟体验')+'</span></nav><main>'+body+'</main><div class="foot">'+foot+'</div></article>'
  }
  function send(){
   const input=document.getElementById('callDraft'),text=input?.value.trim()||''
   if(!text)return
   draft='';append('user',esc(text))
   const match=text.match(/(?:\+?\d[\d ()-]{6,}\d)/)
   if(match)phone=match[0].trim()
   const currentGoal=text.replace(phone,'').replace(/[，,。.!！?？]/g,' ').replace(/^(帮我|请|麻烦帮我|打电话给)/,'').trim()
   if(currentGoal)goal=goal?goal+'；'+currentGoal:currentGoal
   if(!phone){
    append('assistant',goal?'我记下了这件事。为了开始通话，还需要目标电话号码。':'我可以帮你沟通。先告诉我目标电话号码，以及你希望我帮你完成什么。')
    state='chat';draw();return
   }
   if(!goal){
    append('assistant','号码我记下了。你希望我打过去帮你完成什么？说清楚目标就可以。')
    state='chat';draw();return
   }
   append('assistant',summary())
   state='authorize';draw()
  }
  function authorize(){job=true;start=Date.now();state='dial';draw();clearTimeout(timer);timer=setTimeout(()=>{start=Date.now();state='live';draw();timer=setTimeout(()=>{job=false;state='result';draw()},5000)},1300)}
  dlg.addEventListener('submit',e=>{e.preventDefault();send()})
 dlg.onclick=e=>{const a=e.target.closest('[data-e]')?.dataset.e;if(!a)return;if(a==='authorize')return authorize();if(a==='again')return reset();if(a==='hang'){clearTimeout(timer);job=false;state='result';draw();return}if(a==='exit')return close();if(a==='chat'){state='chat';return draw()}}
  dlg.oninput=e=>{if(e.target.id==='callDraft')draft=e.target.value}
  setInterval(()=>{if(state==='live'&&dlg.open&&start){elapsed=Math.floor((Date.now()-start)/1000);const el=document.getElementById('clock');if(el)el.textContent=clock(elapsed)}},500)
  if(location.search.includes('demo=call')&&typeof account!=='undefined'&&!account.required)callDemo()
 })()
 
