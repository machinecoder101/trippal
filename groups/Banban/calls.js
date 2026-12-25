(()=>{
  const dlg=document.createElement('dialog'),badge=document.createElement('button')
  dlg.id='calls';badge.id='callBack';badge.hidden=true;document.body.append(dlg,badge)
  const I=(k,s=20)=>icon(k,s)
  const B=(id,label,cls='pill')=>'<button type="button" class="'+cls+'" data-e="'+id+'">'+label+'</button>'
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
  let state='chat',messages=[],draft='',phone='',goal='',timer,start,elapsed=0,job=false
  const clock=x=>String(Math.floor(x/60)).padStart(2,'0')+':'+String(x%60).padStart(2,'0')
  const open=()=>{badge.hidden=true;if(!dlg.open)dlg.showModal();draw()}
  const close=()=>{dlg.close();badge.hidden=!job&&state!=='result';update()}
  const update=()=>{badge.textContent='模拟 · '+(state==='result'?'查看通话结果':job?'通话进行中':'返回任务')+'  ›'}
  const reset=()=>{clearTimeout(timer);state='chat';messages=[];draft='';phone='';goal='';job=false;timer=null;elapsed=0;draw()}
  const append=(who,text)=>messages.push({who,text})
  window.callDemo=()=>{if(!job&&state==='result'&&!badge.hidden)return open();if(!job)reset();open()}
  badge.onclick=open
  dlg.oncancel=e=>{e.preventDefault();close()}

  function summary(){
    return '<div class="summaryRow"><span>目标号码</span><b>'+esc(phone)+'</b></div><div class="summaryRow"><span>通话任务</span><b>'+esc(goal)+'</b></div><small>我会先说明自己是 AI 助理。遇到付款、费用或需要你决定的事情，我会暂停并问你。</small>'
  }
  function collection(){
    if(!phone&&!goal)return ''
    return '<section class="collection"><div class="collectionHead"><b>我已经记下</b><span>可以继续补充</span></div><div class="collectionRows">'+(phone?'<div><span>电话号码</span><b>'+esc(phone)+'</b></div>':'')+(goal?'<div><span>要完成的事</span><b>'+esc(goal)+'</b></div>':'')+'</div></section>'
  }
  function chatBody(){
    const rows=messages.map(m=>'<div class="callMessage '+(m.who==='user'?'mine':'assistant')+'">'+(m.who==='assistant'?'<div class="messageAvatar">'+avatar()+'</div>':'')+'<div class="messageContent"><small>'+(m.who==='user'?'你':'banban')+'</small><div class="bubble">'+m.text+'</div></div></div>').join('')
    return '<div class="callChat" role="log">'+rows+'</div>'+collection()
  }
  function composer(){
    return '<form id="callChatForm" class="callComposer"><button type="button" class="voice" data-e="voice" aria-label="语音输入">'+I('mic',20)+'</button><textarea id="callDraft" rows="1" maxlength="300" placeholder="告诉 banban 号码或要完成的事…">'+esc(draft)+'</textarea><button class="send" aria-label="发送">'+I('up',21)+'</button></form>'
  }
  function screenHero(title,subtitle,cl=''){
    return '<div class="screenHero '+cl+'"><div class="screenAvatar">'+avatar()+'</div><h1>'+title+'</h1><p>'+subtitle+'</p></div>'
  }
  function draw(){
    let title='帮我打电话',body='',foot='',back='exit',status='对话中'
    if(state==='chat'){
      if(!messages.length)append('assistant','你好。先把要处理的事情告诉我。电话号码可以一起发，也可以稍后补充。')
      body='<div class="callIntro"><div class="introAvatar">'+avatar()+'</div><div><b>把这件事交给 banban</b><p>你负责交代，我负责沟通。</p></div></div>'+chatBody()
      foot='<div class="composerHint">号码和任务都确认后，我会先给你总结，再请求一次授权。</div>'+composer()
    }else if(state==='authorize'){
      title='确认这通电话';back='chat';status='待授权'
      body='<div class="confirmIntro"><div class="confirmIcon">'+I('check',22)+'</div><div><h1>我已经整理好了</h1><p>确认一次，banban 就会马上开始。</p></div></div><section class="confirmCard"><div class="confirmLead">我会按下面的内容替你沟通</div><div class="summary">'+summary()+'</div></section>'
      foot='<div class="composerHint">授权只针对这一次电话，点击后立即启动。</div>'+B('authorize','授权并开始通话','cta')
    }else if(state==='dial'){
      title='正在连接';back='exit';status='准备中'
      body=screenHero('正在联系对方','banban 正在拨号…','dialScreen')+'<section class="liveTask"><span>通话任务</span><b>'+esc(goal)+'</b><small>'+esc(phone)+'</small></section>'
      foot='<div class="composerHint">完成后 banban 会回来告诉你结果。</div>'+B('hang','取消','pill danger')
    }else if(state==='live'){
      title='banban 正在沟通';back='exit';status='通话中'
      body=screenHero('正在替你说话','通话中 · <span id="clock">'+clock(elapsed)+'</span>','liveScreen')+'<section class="liveTask"><span>正在完成</span><b>'+esc(goal)+'</b><small>'+esc(phone)+'</small></section><div class="private">banban 会在需要你决定时暂停。</div>'
      foot=B('hang','结束通话','pill danger')
    }else if(state==='result'){
      title='通话结果';back='exit';status='已完成'
      body=screenHero('已经沟通完成','banban 把结果整理好了。','resultScreen')+'<section class="resultCard"><div><span>通话对象</span><b>'+esc(phone)+'</b></div><div><span>完成的事</span><b>'+esc(goal)+'</b></div><p>对方已听完 banban 的说明，后续回复会继续汇总到这里。</p></section>'
      foot=B('again','再打一次','link')+B('exit','完成','cta')
    }
    dlg.innerHTML='<article><nav>'+B(back,I(back==='exit'?'down':'back'),'ic')+'<div class="navTitle"><strong>'+title+'</strong><small>'+status+'</small></div><span class="status">模拟体验</span></nav><main>'+body+'</main><div class="foot">'+foot+'</div></article>'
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
    append('assistant','我明白了。号码和任务都齐了，我先帮你确认一次。')
    state='authorize';draw()
  }
  function authorize(){job=true;start=Date.now();state='dial';draw();clearTimeout(timer);timer=setTimeout(()=>{start=Date.now();state='live';draw();timer=setTimeout(()=>{job=false;state='result';draw()},5000)},1300)}
  function voice(){
    const Speech=window.SpeechRecognition||window.webkitSpeechRecognition
    if(!Speech){const note=document.querySelector('#calls .composerHint');if(note)note.textContent='当前浏览器不支持语音输入，请直接打字。';return}
    const recognition=new Speech();recognition.lang='zh-CN';recognition.interimResults=false;recognition.onresult=e=>{const input=document.getElementById('callDraft');if(input){input.value=Array.from(e.results).map(r=>r[0].transcript).join('');input.focus()}};recognition.start()
  }
  dlg.addEventListener('submit',e=>{e.preventDefault();send()})
  dlg.onclick=e=>{const a=e.target.closest('[data-e]')?.dataset.e;if(!a)return;if(a==='authorize')return authorize();if(a==='again')return reset();if(a==='voice')return voice();if(a==='hang'){clearTimeout(timer);job=false;state='result';draw();return}if(a==='exit')return close();if(a==='chat'){state='chat';return draw()}}
  dlg.oninput=e=>{if(e.target.id==='callDraft')draft=e.target.value}
  setInterval(()=>{if(state==='live'&&dlg.open&&start){elapsed=Math.floor((Date.now()-start)/1000);const el=document.getElementById('clock');if(el)el.textContent=clock(elapsed)}},500)
  if(location.search.includes('demo=call')&&typeof account!=='undefined'&&!account.required)callDemo()
})()
