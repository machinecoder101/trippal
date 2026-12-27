const groupKinds=()=>t(['家庭','朋友','工作','学习','兴趣','自定义'],['Family','Friends','Work','Study','Hobbies','Custom'])
function kindIndex(g){return Number.isInteger(g.kind)&&g.kind>=0&&g.kind<6?g.kind:5}
function groupKind(g){if(g.kind==null)return t('banban 群','banban group');return groupKinds()[kindIndex(g)]+t('群',' group')}
function groupGreeting(g){return t(['家庭聚餐、日常开支，@banban 一起安排','聚会投票、活动分账，@banban 就能帮忙','会议安排、方案投票，随时 @banban','约自习、选课题，随时 @banban','组织活动、选时间，随时 @banban','在群里 @banban，回复全群可见'][kindIndex(g)],'Mention @banban for group plans, polls and expenses.')}
const dailyKey=()=> 'banban.todos.v1.'+(account.signed?'user.'+account.id:'guest')
const memoryTasks=new Map()
function readSavedItems(){
 let key=dailyKey()
 if(memoryTasks.has(key))return memoryTasks.get(key)
 try{let a=JSON.parse(localStorage.getItem(key));if(Array.isArray(a))return a.filter(x=>x&&typeof x.name==='string'&&typeof x.when==='string')}catch{}
 return []
}
function readDaily(){return readSavedItems().filter(item=>item.kind!=='info')}
function savedInfo(){return readSavedItems().filter(item=>item.kind==='info')}
function saveDaily(tasks){saveItems([...tasks,...savedInfo()])}
function saveItems(a){
 const k=dailyKey()
 try{localStorage.setItem(k,JSON.stringify(a));memoryTasks.delete(k)}catch{memoryTasks.set(k,a);tip(t('无法写入本机，仅本次有效','Session only'))}
 const old=$('daily')
 if(old)old.outerHTML=dailyHome()
}
function shotBtn(compact=false){return act(icon('scan',18)+t(compact?'截图':'处理截图',compact?'Screenshots':'Process screenshots'),'showShotChat()','chip extractShot')}
function taskRows(all){
 let rows=readDaily().map((v,i)=>({...v,i})).filter(v=>all||!v.done).sort((a,b)=>Number(!!a.done)-Number(!!b.done)||(a.when||'9999').localeCompare(b.when||'9999'))
 return rows.slice(0,all?undefined:2).map(v=>'<div class="taskRow '+(v.done?'checked':'')+'"><button class="toggleTask" aria-label="'+t(v.done?'恢复':'完成',v.done?'Restore':'Complete')+'" onclick="flipTask('+v.i+','+all+')">'+(v.done?icon('check',15):'')+'</button><button class="taskName" onclick="'+(v.mail?'mailDetail':'editTask')+'('+v.i+')">'+esc(v.name)+(v.mail?'<small>'+esc(mailStatus(v))+'</small>':'')+(v.when?'<small>'+esc(v.when.replace('T',' '))+'</small>':'')+'</button></div>').join('')
}
function dailyHome(){
 let a=readDaily(),n=a.filter(x=>!x.done).length
 return '<section id="daily">'+conversationBrief()+delegationHome()+latestShotCard()+'<div class="between">'+act(icon('list',19)+t('待办事项','Tasks')+' <span>'+n+'</span>'+icon('next',14),'showDaily()','taskTitle')+'</div>'+(taskRows(false)||act(a.length?t('全部完成，查看记录','All done · View history'):t('暂无待办','No pending tasks'),'showDaily()','taskEmpty'))+'</section>'
}
function showInfo(){
 const entries=savedInfo()
 const rows=entries.map((item,i)=>'<div class="infoItem"><span>'+esc(item.name)+'</span>'+act(t('删除','Delete'),'removeInfo('+i+')','bare')+'</div>')
 modal(t('信息收藏','Saved info'),rows.join('')||'<p>'+t('从截图提取的地址、编号等资料会保存在这里。','Addresses, codes and other saved details appear here.')+'</p>')
}
function removeInfo(i){
 const entries=savedInfo()
 entries.splice(i,1)
 saveItems([...readDaily(),...entries])
 showInfo()
}
function flipTask(i,all){const a=readDaily();if(!a[i])return;a[i].done=!a[i].done;saveDaily(a);if(all)showDaily()}
function todoFullPage(body){
 $('app').innerHTML='<main class="todoFullscreen"><header class="todoFullHeader"><button class="todoBack" type="button" aria-label="'+t('返回首页','Back home')+'" onclick="closeTodoPage()">'+icon('back',21)+'</button><h1>'+t('待办事项','Tasks')+'</h1><span></span></header>'+body+'</main>'
 document.body.style.overflow=''
}
function closeTodoPage(){render()}
function todoTaskRows(history=false){
 const rows=readDaily().map((v,i)=>({...v,i})).filter(v=>history?v.done:!v.done).sort((a,b)=>(a.when||'9999').localeCompare(b.when||'9999'))
 return rows.map(v=>'<div class="todoTaskRow '+(v.done?'checked':'')+'"><button class="todoToggle" aria-label="'+t(v.done?'恢复':'完成',v.done?'Restore':'Complete')+'" onclick="todoFlip('+v.i+')">'+(v.done?icon('check',14):'')+'</button><button class="todoTaskMain" onclick="editTask('+v.i+')"><span>'+esc(v.name)+'</span>'+(v.when?'<small>'+esc(v.when.replace('T',' '))+'</small>':'')+(v.source==='截图'?'<em class="todoSourceMark">'+icon('scan',11)+t('截图','Screenshot')+'</em>':'')+'</button><button class="todoTaskDelete" aria-label="'+t('删除待办','Delete task')+'" onclick="event.stopPropagation();todoDelete('+v.i+')">'+icon('close',15)+'</button></div>').join('')
}
function todoScreenshotRows(){
 const rows=readDaily().map((v,i)=>({...v,i})).filter(v=>v.source==='截图')
 return rows.map(v=>'<button class="todoShotRow" onclick="editTask('+v.i+')"><span class="todoShotIcon">'+icon('scan',17)+'</span><span><b>'+esc(v.name)+'</b>'+(v.when?'<small>'+esc(v.when.replace('T',' '))+'</small>':'')+'</span><i>›</i></button>').join('')
}
function todoComposer(){
 return '<form id="todoComposer" class="composer todoComposer"><button type="button" aria-label="'+t('处理截图','Process screenshots')+'" onclick="showShotChat()">'+glyph('camera')+'</button><textarea id="todoInput" rows="1" autocomplete="off" placeholder="'+t('告诉 banban 你要做什么…','Tell banban what you need to do…')+'" aria-label="'+t('添加待办','Add a task')+'"></textarea><button type="button" class="todoVoice" aria-label="'+t('语音输入','Voice input')+'" onclick="tip(\''+t('按住说话功能会在 App 中启用','Hold-to-talk will be available in the app')+'\')">'+glyph('sound')+'</button><button type="button" aria-label="'+t('手动添加','Add manually')+'" onclick="todoFocusInput()">'+glyph('plus')+'</button><button type="submit" class="send" aria-label="'+t('发送','Send')+'">'+icon('up',21)+'</button></form>'
}
let todoChatMessages=[]
function todoChatRows(){
 return todoChatMessages.map(m=>'<div class="todoChatMessage '+(m.who==='user'?'mine':'assistant')+'">'+(m.who==='assistant'?'<img src="'+assistantAvatarSource()+'" alt="">':'')+'<div><small>'+t(m.who==='user'?'你':'banban',m.who==='user'?'You':'banban')+'</small><div class="todoChatBubble">'+m.text+'</div></div></div>').join('')
}
function todoWorkspace(){
 const all=readDaily(),pending=all.filter(v=>!v.done).length,shotRows=todoScreenshotRows()
 const intro='<div class="todoChatMessage assistant"><img src="'+assistantAvatarSource()+'" alt=""><div><small>banban</small><div class="todoChatBubble">'+t('把要做的事情直接告诉我。我会帮你记下、安排时间，也会把截图里提取出的事项放在这里。','Tell me what needs to be done. I will save it, schedule it, and keep screenshot-derived tasks here.')+'</div></div></div>'
 const list='<section class="todoPanel"><div class="todoPanelHead"><div><h2>'+t('接下来要做','Up next')+'</h2><p>'+t(pending+' 件待处理 · 仅保存在本机',''+pending+' pending · Stored on this device')+'</p></div><button class="todoPanelAction" onclick="showShotChat()">'+icon('scan',16)+t('从截图提取','From screenshot')+'</button></div><div class="todoTaskList">'+(todoTaskRows()||'<p class="todoEmpty">'+t('还没有待办，直接在下面告诉 banban。','No tasks yet. Tell banban below.')+'</p>')+'</div></section>'
 const history=all.some(v=>v.done)?'<section class="todoPanel todoHistoryPanel"><div class="todoPanelHead"><div><h2>'+t('以前的待办事项','Previous tasks')+'</h2><p>'+t('已完成的事项会保留在这里，向上滑动继续查看','Completed tasks stay here for reference')+'</p></div><span class="todoPanelCount">'+all.filter(v=>v.done).length+'</span></div><div class="todoTaskList">'+todoTaskRows(true)+'</div></section>':''
 const shots='<section class="todoPanel todoShotPanel"><div class="todoPanelHead"><div><h2>'+t('截图里生成的','From screenshots')+'</h2><p>'+t('banban 提取出的待办会自动归档在这里','Tasks extracted by banban appear here')+'</p></div><span class="todoPanelCount">'+readDaily().filter(v=>v.source==='截图').length+'</span></div><div class="todoShotList">'+(shotRows||'<p class="todoEmpty">'+t('处理截图后，生成的事项会出现在这里。','Tasks from processed screenshots will appear here.')+'</p>')+'</div></section>'
 todoFullPage('<section class="todoChat"><div class="todoChatLog">'+(todoChatRows()||intro)+'</div>'+list+history+shots+todoComposer()+'</section>')
 const form=$('todoComposer'),input=$('todoInput')
 if(form)form.onsubmit=e=>{e.preventDefault();todoChatSend(input.value)}
 if(input)input.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();todoChatSend(input.value)}}
}
function showDaily(){todoChatMessages=[];todoWorkspace()}
function todoFocusInput(){const input=$('todoInput');if(input){input.focus();input.placeholder=t('说一句，我来帮你记下…','Say it and I will save it…')}}
function todoChatSend(raw){
 const text=String(raw||'').trim();if(!text)return
 const name=text.replace(/^(帮我|请|添加|记下|创建|安排|待办)\s*/,'').replace(/[。！!]+$/,'').trim()||text
 saveDaily([{name,when:parseWhen(text),done:false},...readDaily()])
 todoChatMessages.push({who:'user',text:esc(text)},{who:'assistant',text:t('记下了。我会把它放进你的待办。','Got it. I added it to your tasks.')})
 todoWorkspace()
}
function todoFlip(i){const a=readDaily();if(!a[i])return;a[i].done=!a[i].done;saveDaily(a);todoWorkspace()}
function todoDelete(i){const a=readDaily();if(!a[i])return;a.splice(i,1);saveDaily(a);todoWorkspace()}
function taskFields(x){
 return '<div class="taskFields"><input aria-label="'+t('事项','Task')+'" class="todoText" placeholder="'+t('要做什么？','Task')+'" maxlength="240" value="'+esc(x.name)+'"><input aria-label="'+t('时间','Due time')+'" class="todoWhen" type="datetime-local" value="'+esc(x.when)+'"></div>'
}
function editTask(i){
 const v=readDaily()[i]||{name:'',when:''}
 modal(t('编辑待办','Edit task'),taskFields(v)+caseHistory(v)+'<small>'+t('时间可留空，暂不发送系统通知。','Time optional. No system alerts.')+'</small>'+act(t('保存','Save'),'storeTasks('+i+')')+(i<0?'':act(t('删除待办','Delete'),'deleteTask('+i+')','outline')))
}
function deleteTask(i){let a=readDaily();a.splice(i,1);saveDaily(a);showDaily()}
function storeTasks(i){
 let fields=[...document.querySelectorAll('.taskFields')].filter(x=>!x.querySelector('input[type=checkbox]')||x.querySelector('input[type=checkbox]').checked)
 let a=readDaily(),selected=fields.map(x=>({name:x.querySelector('.todoText').value.trim(),when:x.querySelector('.todoWhen').value}))
 if(!selected.length||selected.some(v=>!v.name))return tip(t('请填写或勾选要保存的事项','Select a task and enter a title'))
 if(i>=0){if(!a[i])return showDaily();Object.assign(a[i],selected[0])}
 else a.unshift(...selected.map(x=>({...x,done:false})))
 saveDaily(a);closeSheet();tip(t('已保存到待办事项','Tasks saved'))
}
const shotArchiveKey=()=> 'banban.screenshots.v1.'+(account.signed?'user.'+account.id:'guest')
function readShotArchive(){
 try{const items=JSON.parse(localStorage.getItem(shotArchiveKey())||'[]');return Array.isArray(items)?items.filter(x=>x&&typeof x.text==='string'):[]}catch{return []}
}
function saveShotArchive(text){
 const clean=text.trim();if(!clean)return
 const items=readShotArchive().filter(x=>x.text!==clean)
 items.unshift({id:crypto.randomUUID?.()||String(Date.now()),text:clean,time:Date.now()})
 try{localStorage.setItem(shotArchiveKey(),JSON.stringify(items.slice(0,300)))}catch{localStorage.setItem(shotArchiveKey(),JSON.stringify(items.slice(0,80)))}
}
let shotChatMessages=[],shotChatOpen=false
const shotPermissionKey=()=> 'banban.screenshots.permission.v1.'+(account.signed?'user.'+account.id:'guest')
const shotPermissionGranted=()=>localStorage.getItem(shotPermissionKey())==='granted'
let shotLibraryFiles=[]
function closeShotChat(){shotChatOpen=false;shotChatMessages=[];render()}
function shotFullPage(title,body){$('app').innerHTML='<main class="shotFullscreen"><header class="shotFullHeader"><button class="shotBack" type="button" aria-label="'+t('返回首页','Back home')+'" onclick="closeShotChat()">'+icon('next',22)+'</button><h1>'+title+'</h1><span></span></header>'+body+'</main>';document.body.style.overflow=''}
function shotChatRows(){
 return shotChatMessages.map(m=>'<div class="mailChatMessage '+(m.who==='user'?'mine':'assistant')+'">'+(m.who==='assistant'?'<img src="'+assistantAvatarSource()+'" alt="">':'')+'<div><small>'+t(m.who==='user'?'你':'banban',m.who==='user'?'You':'banban')+'</small><div class="mailChatBubble">'+m.text+'</div></div></div>').join('')
}
function shotComposer(){
 return '<form id="shotChatForm" class="composer shotChatComposer mailComposer"><button type="button" aria-label="'+t('添加截图','Add screenshot')+'" onclick="importShot()">'+glyph('camera')+'</button><textarea id="shotChatInput" rows="1" autocomplete="off" placeholder="'+t('告诉 banban 你想从截图里找什么…','Tell banban what to find in your screenshots…')+'" aria-label="'+t('询问截图内容','Ask about screenshots')+'"></textarea><button type="button" class="shotChatMode" aria-label="'+t('切换键盘','Switch keyboard')+'">'+glyph('keyboard')+'</button><button type="button" aria-label="'+t('更多','More')+'" onclick="shotWorkspace(\'permission\')">'+glyph('plus')+'</button><button type="submit" class="send" aria-label="'+t('发送','Send')+'">'+icon('up',21)+'</button></form>'
}
function shotStartCard(){
 return '<div class="mailStartCard"><div><b>'+t('你只需要给我一次授权','You only authorize once')+'</b><p>'+t('连接后我会自动读取最新截图，提取待办、时间、地址和重要信息。你不用再一张张手动上传。','After connecting, I will read new screenshots, extract tasks, dates, addresses and important details. You will not need to upload them one by one.')+'</p></div><button class="primary" onclick="connectShotLibrary()">'+t('连接我的相册','Connect my photos')+'</button></div>'
}
function shotPermissionCard(){
 return '<div class="mailPermission shotPermissionChat"><div class="mailPermissionTitle"><span class="mailProviderMark">'+glyph('camera')+'</span><div><b>'+t('连接我的相册','Connect my photos')+'</b><small>'+t('授权一次，后续持续整理截图','Authorize once for continuous screenshot organization')+'</small></div></div><div class="mailScope"><label><input type="checkbox" checked disabled> '+t('读取最新截图和图片文字','Read recent screenshots and image text')+'</label><label><input type="checkbox" checked disabled> '+t('提取待办、时间和重要信息','Extract tasks, dates and important details')+'</label><label><input type="checkbox" checked disabled> '+t('建立可搜索的截图历史','Build a searchable screenshot history')+'</label></div><small>'+t('只会读取你选择的图片。浏览器原型会一次选择多张图片，正式 App 接入系统相册权限。','Only the images you choose are read. This prototype selects multiple images once. The native app will use system photo permissions.')+'</small><input id="shotLibraryInput" type="file" accept="image/*" multiple hidden><button class="primary" onclick="authorizeShotLibrary()">'+t('授权并开始整理截图','Authorize and organize screenshots')+'</button><button class="bare" onclick="shotWorkspace(\'welcome\')">'+t('返回','Back')+'</button></div>'
}
function shotProcessingCard(){
 return '<div class="mailProcessing"><span class="statusDot"></span><div><b>'+t('banban 正在读取最新截图…','banban is reading your latest screenshots…')+'</b><small>'+t('读取 → 识别文字 → 提取待办 → 建立可搜索记录','Read → recognize text → extract tasks → build searchable history')+'</small></div><div class="mailProgress"><i></i><i></i><i></i><i></i></div></div>'
}
function shotQuick(stage){
 if(stage==='welcome')return '<div class="mailChatQuick"><button type="button" onclick="connectShotLibrary()">'+t('连接我的相册','Connect my photos')+'</button></div>'
 if(stage==='processing')return ''
 return '<div class="mailChatQuick"><button type="button" onclick="shotChatQuick(\'analyze\')">'+t('分析最新截图','Analyze latest')+'</button><button type="button" onclick="shotChatQuick(\'search\')">'+t('搜索截图历史','Search history')+'</button><button type="button" onclick="importShot()">'+t('添加一张截图','Add a screenshot')+'</button></div>'
}
function shotWorkspace(stage='welcome'){
 shotChatOpen=true
 const connected=shotPermissionGranted()||stage==='processing'
 const initial='<div class="mailChatMessage assistant"><img src="'+assistantAvatarSource()+'" alt=""><div><small>banban</small><div class="mailChatBubble">'+(connected?t('相册已连接。你可以让我分析最新截图，也可以直接搜索过去截图里的信息。','Your photo library is connected. Ask me to analyze the latest screenshot or search information from past screenshots.'):t('把截图交给我就好。我会自动读取最新截图，提取待办、重要信息和可搜索的内容。以后你只需要继续截图，不用再手动上传。','Give me your screenshots. I will read the latest one, extract tasks and important information, and make everything searchable. You only need to keep taking screenshots.') )+'</div></div></div>'
 const body='<section class="mailChat shotChat"><div class="mailChatIntro"><img src="'+assistantAvatarSource()+'" alt=""><div><h2>'+t('banban 处理我的截图','banban handles my screenshots')+'</h2><p>'+t('一次授权，持续整理。你只在需要决定时出现。','One authorization. Continuous organization. You step in only when a decision is needed.')+'</p></div><span class="mailLive">● '+(connected?t('持续整理中','Organizing'):t('未连接','Not connected'))+'</span></div><div id="shotChatLog" class="mailChatLog">'+(shotChatRows()||initial)+'</div>'+shotQuick(stage)+(stage==='welcome'?shotStartCard():stage==='permission'?shotPermissionCard():stage==='processing'?shotProcessingCard():'')+shotComposer()+'</section>'
 shotFullPage(t('处理截图','Screenshots'),body)
 const form=$('shotChatForm'),input=$('shotChatInput')
 if(form)form.onsubmit=e=>{e.preventDefault();shotChatSend(input.value)}
}
function connectShotLibrary(){shotWorkspace('permission')}
function authorizeShotLibrary(){
 const input=$('shotLibraryInput');if(!input)return
 input.onchange=()=>{
  const files=[...input.files].filter(file=>file.type.startsWith('image/'))
  if(!files.length)return
  shotLibraryFiles=files.sort((a,b)=>b.lastModified-a.lastModified)
  localStorage.setItem(shotPermissionKey(),'granted')
  shotChatMessages=[{who:'assistant',text:t('相册已授权。我会自动读取最新截图，并把需要行动的事情整理出来。','Photo library connected. I will read the latest screenshot and organize anything that needs action.')}]
  shotWorkspace('processing')
  setTimeout(()=>readShot(shotLibraryFiles[0]),850)
 }
 input.click()
}
function shotHistoryRows(query=''){
 const q=query.trim().toLowerCase(),items=readShotArchive().filter(item=>!q||item.text.toLowerCase().includes(q))
 return items.map(item=>'<button class="shotChatResult" data-shot-id="'+esc(item.id)+'"><small>'+new Date(item.time).toLocaleDateString('zh-CN')+'</small><b>'+esc(item.text.split('\n').find(Boolean)?.slice(0,90)||'截图')+'</b><span>'+esc(item.text.replace(/\s+/g,' ').slice(0,150))+'</span></button>').join('')
}
function renderShotChat(){shotWorkspace(shotPermissionGranted()?'connected':'welcome');document.querySelectorAll('.shotChatResult').forEach(row=>row.onclick=()=>{const item=readShotArchive().find(x=>x.id===row.dataset.shotId);if(item)showExtractedShot(item.text,null)})}
function showShotChat(){shotChatMessages=[];shotChatOpen=true;shotWorkspace(shotPermissionGranted()?'connected':'welcome')}
function shotChatQuick(action){
 if(action==='analyze'){
  const latest=shotLibraryFiles[0]
  if(latest){shotChatMessages.push({who:'assistant',text:t('好，我先处理最新截图，把里面需要行动的事情提取出来。','I will process the latest screenshot and extract anything that needs action.')});renderShotChat();setTimeout(()=>readShot(latest),120);return}
  shotChatMessages.push({who:'assistant',text:t('相册已经授权。之后你保存新截图时，我会自动读取最新一张并整理成待办。现在也可以点输入框右侧的相机，临时补充一张截图。','Your photo library is connected. I will read new screenshots as you save them and turn them into tasks. You can also use the camera button to add one now.')});renderShotChat();return
 }
 shotChatMessages.push({who:'assistant',text:t('你可以问我“之前截图里的订单号是什么”或“找有地址的截图”，我会从历史记录里找。','Ask “what was the order number in my screenshots?” or “find the screenshot with an address.” I will search your history.')});renderShotChat()
}
function shotChatSend(raw){
 const text=String(raw||'').trim();if(!text)return
 shotChatMessages.push({who:'user',text:esc(text)})
 const searchWords=/搜索|找|之前|历史|哪张|哪一个|订单|地址|餐厅|酒店|号码|信息|search|find|history|order|address/i
 const actionWords=/分析|提取|待办|任务|最新截图|生成|analy[sz]e|extract|task/i
 if(actionWords.test(text)&&!searchWords.test(text)||/最新截图/.test(text)){
  shotChatMessages.push({who:'assistant',text:t('我来处理最新截图，并把需要做的事情整理成待办。','I will process the latest screenshot and turn actionable items into tasks.')});renderShotChat();setTimeout(()=>importShot(),0);return
 }
 const query=text.replace(/请|帮我|搜索|找一下|找出|截图里|截图中的|历史截图|信息|search|find/gi,'').trim()
 const rows=shotHistoryRows(query)
 shotChatMessages.push({who:'assistant',text:rows?(t('我找到这些截图。点开任意一条，我会继续帮你提取。','I found these screenshots. Open one and I can extract more from it.')+'<div class="shotChatResults">'+rows+'</div>'):t('我没有找到相关截图。你可以换个关键词，或者让我分析最新截图。','I could not find a matching screenshot. Try another keyword or ask me to analyze the latest screenshot.')})
 renderShotChat()
}
function showShotSearch(query=''){showShotChat();if(query)shotChatSend(query)}
const shotSessions=new Map()
function latestShotCard(){
 const session=shotSessions.get(dailyKey())
 if(!session?.pending)return ''
 return '<article class="latestShot"><small>'+t(session.demo?'最新截图 · 示例':'最新截图',session.demo?'Latest screenshot · Sample':'Latest screenshot')+'</small><p>'+esc(session.text.split('\n').find(x=>x.trim())||t('请核对截图文字','Review screenshot text'))+'</p><div>'+act(t('查看提取结果','Review results'),'reviewLatestShot()','soft')+act(t('帮我回复','Draft reply'),'openChatHelp(shotSessions.get(dailyKey()).text,1)','outline')+act(t('忽略','Dismiss'),'dismissLatestShot()','bare')+'</div></article>'
}
function refreshLatestShot(){if($('daily'))$('daily').outerHTML=dailyHome()}
function dismissLatestShot(){let s=shotSessions.get(dailyKey());if(s){s.pending=false;refreshLatestShot()}}
function reviewLatestShot(){
 const s=shotSessions.get(dailyKey());if(!s?.pending)return
 showExtractedShot(s.text,null)
}
function importShot(){
 if(!shotPermissionGranted())return shotWorkspace('welcome')
 const input=document.createElement('input');input.type='file';input.accept='image/*';input.multiple=true
 input.onchange=()=>{const files=[...input.files].filter(file=>file.type.startsWith('image/'));if(!files.length)return;shotLibraryFiles=files.sort((a,b)=>b.lastModified-a.lastModified);readShot(shotLibraryFiles[0])}
 input.click()
}
function disconnectShots(){shotSessions.delete(dailyKey());closeShotChat();refreshLatestShot()}
function demoLatestShot(){
 shotSessions.set(dailyKey(),{demo:true,pending:true,text:t('周六下午三点一起去看展吗？\n地点：上海当代艺术博物馆','Want to see an exhibition on Saturday at 3 pm?\nLocation: Power Station of Art')})
 closeShotChat();refreshLatestShot()
}
async function connectShots(){
 const key=dailyKey()
 try{
  const directory=await window.showDirectoryPicker({mode:'read',id:'banban-screenshots'})
  if(key!==dailyKey())return
  shotSessions.set(key,{directory,last:'',busy:false})
  closeShotChat();await checkLatestShot()
 }catch(e){if(e.name!=='AbortError')tip(t('此浏览器无法连接文件夹，可手动选图或体验示例','Folder unavailable. Choose an image or try the preview.'))}
}
async function checkLatestShot(){
 const key=dailyKey(),s=shotSessions.get(key)
 if(!s?.directory||s.busy||document.hidden)return
 s.busy=true
 const active=()=>shotSessions.get(key)===s&&key===dailyKey()
 try{
  let newest
  for await(const entry of s.directory.values()){
   if(entry.kind!=='file'||!/[.](png|jpe?g|webp)$/i.test(entry.name))continue
   const file=await entry.getFile()
   if(!newest||file.lastModified>newest.lastModified)newest=file
  }
  if(!newest){if(!s.last&&active())tip(t('等待第一张截图','Waiting for a screenshot'));return}
  const id=[newest.name,newest.lastModified,newest.size].join('|')
  if(id===s.last||!active())return
  const img=new Image()
  const text=await recognizeShot(newest,img,active)
  if(!active())return
  s.last=id;s.text=text.trim();s.pending=true;refreshLatestShot()
 }catch{if(active())tip(t('无法读取截图文件夹，请重新连接','Unable to read the folder. Please reconnect.'))}
 finally{s.busy=false}
}
window.addEventListener('focus',()=>{if(document.getElementById('daily'))checkLatestShot()})
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&document.getElementById('daily'))checkLatestShot()})
document.addEventListener('paste',e=>{if(!$('shotFile')&&!($('daily')&&!$('overlay').innerHTML&&!document.querySelector('dialog[open]')))return;let f=e.clipboardData.files[0];if(f?.type.startsWith('image/')){e.preventDefault();readShot(f)}})
function sampleShot(){
 let a=document.createElement('canvas');a.width=1080;a.height=480
 let g=a.getContext('2d');g.fillStyle='#eff4ff';g.fillRect(0,0,1080,480)
 g.fillStyle='white';g.fillRect(42,48,996,380);g.fillStyle='#162748';g.font='44px sans-serif'
 t(['明天上午10点开产品会','会议地点：静安嘉里中心','订单号：BB2086'],['Send the proposal at 14:00','Location: Jing An Kerry Centre','Order ID: BB2086']).forEach((x,i)=>g.fillText(x,94,145+105*i))
 a.toBlob(readShot)
}
let ocrLoad
function getOCR(){
 return window.banbanOCR|| (ocrLoad??=new Promise((resolve,reject)=>{
 let script=document.createElement('script');script.src='vendor/ocr.js';script.onload=()=>resolve(window.banbanOCR);script.onerror=()=>{ocrLoad=null;reject()};document.head.append(script)
 }))
}
async function workerRecognize(){
 self.onmessage=async({data})=>{
 try{
 const bytes=s=>Uint8Array.from(atob(s),v=>v.charCodeAt(0))
 const m=await TesseractCore({wasmBinary:bytes(data.wasm),TesseractProgress:()=>{}})
 for(const k of ['chi_sim','eng'])m.FS.writeFile('/'+k+'.traineddata',bytes(data[k]))
 const api=new m.TessBaseAPI()
 if(api.Init(null,data.lang,1,null)!==0)throw Error('Init')
 m.FS.writeFile('/input',data.png)
 if(api.SetImageFile(1,0)===1)throw Error('Input')
 api.SetPageSegMode(6)
 self.postMessage({text:api.GetUTF8Text()})
 }catch(e){self.postMessage({error:String(e)})}
 }
}
async function readShot(f,onText){
 const key=dailyKey()
 shotChatOpen=true
 shotFullPage(t('截图提取','Screenshot'),'<section class="shotReading"><img id="shotPreview" alt=""><div id="reading">'+t('banban 正在本机识别文字…','Reading on this device…')+'</div>'+act(t('取消','Cancel'),'closeShotChat()','outline')+'</section>')
 const img=$('shotPreview')
 const text=await recognizeShot(f,img,()=>img.isConnected&&key===dailyKey())
 if(!img.isConnected||key!==dailyKey())return
 if(onText){onText(text.trim());return}
 showExtractedShot(text,img)
}
async function recognizeShot(f,img,active){
 const url=URL.createObjectURL(f);img.src=url
 let worker,link,text='',timer,monitor
 try{
 await img.decode()
 let a=document.createElement('canvas'),scale=Math.min(2,2600/Math.max(img.naturalWidth,img.naturalHeight),1280/img.naturalWidth)
 a.width=img.naturalWidth*scale;a.height=img.naturalHeight*scale
 let ctx=a.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,a.width,a.height);ctx.drawImage(img,0,0,a.width,a.height)
 let {core,...data}=await getOCR()
 if(!active())return ''
 link=URL.createObjectURL(new Blob([core,'\n;('+workerRecognize.toString()+')()'],{type:'text/javascript'}))
 worker=new Worker(link)
 const png=new Uint8Array(await (await new Promise(r=>a.toBlob(r))).arrayBuffer())
 text=await new Promise((resolve,reject)=>{
 worker.onmessage=({data:d})=>d.error?reject(Error(d.error)):resolve(d.text)
 worker.onerror=reject;timer=setTimeout(reject,45000);monitor=setInterval(()=>{if(!active())reject()},400)
 worker.postMessage({...data,lang:en?'eng+chi_sim':'chi_sim+eng',png})
 })
 }catch(e){if(e)console.warn('OCR',e)}
 finally{clearTimeout(timer);clearInterval(monitor);worker?.terminate();if(link)URL.revokeObjectURL(link);URL.revokeObjectURL(url)}
 return text
}
function showExtractedShot(text,img){
 saveShotArchive(text)
 let lines=text.split(/\n|[；。]/).map(x=>x.replace(/([\u3400-\u9fff])\s+(?=[\u3400-\u9fff\d])/g,'$1').replace(/(\d)\s+(?=[点时月日分])/g,'$1').trim()).filter(x=>x.length>=3&&!/^\d{1,2}[:：]\d\d$/.test(x)).slice(0,60)
 const rows=(lines.length?lines:['']).map(name=>{
   const category=screenshotCategory(name)
   const isTask=category==='task'
   return '<div class="extractItem"><div class="between"><label class="chooseTask"><input class="keepItem" type="checkbox" '+(category||!name?'checked':'')+'>'+t('保存','Keep')+'</label><select class="itemKind" aria-label="'+t('保存类型','Save as')+'" onchange="toggleExtractionTime(this)"><option value="task" '+(isTask?'selected':'')+'>'+t('待办事项','Task')+'</option><option value="info" '+(!isTask?'selected':'')+'>'+t('信息收藏','Saved info')+'</option></select></div><textarea class="extractText" aria-label="'+t('提取内容','Extracted text')+'">'+esc(name)+'</textarea><input class="todoWhen" type="datetime-local" aria-label="'+t('待办时间','Task time')+'" value="'+parseWhen(name)+'" '+(isTask?'':'hidden')+'></div>'
 })
 const hasTask=lines.some(x=>screenshotCategory(x)==='task'||parseWhen(x))
 const primary=hasTask?'task':'save'
 const actionLabel={task:t('生成待办','Create a task'),save:t('保存起来','Save for later')}
 const actionCopy={task:t('提取时间和下一步，放进首页待办','Extract the date and next action into your homepage'),save:t('把地址、订单号和商品信息保存下来','Keep useful details for later')}
 const actionButton=key=>'<button type="button" class="shotAction '+(key===primary?'recommended ':'')+'" data-shot-action="'+key+'"><b>'+actionLabel[key]+'</b><small>'+actionCopy[key]+'</small></button>'

 const preview=lines.filter(Boolean).slice(0,4).map(x=>'<div>'+esc(x)+'</div>').join('')
 shotChatOpen=true
 shotFullPage(t('截图对话','Screenshot chat'),'<section class="shotExtractChat"><div class="shotChatMessage assistant"><img src="'+assistantAvatarSource()+'" alt=""><div><small>banban</small><div class="shotChatBubble">'+t('我看完这张截图了。下面这些内容可能需要你行动或留存：','I read this screenshot. These are the parts that may need action or saving:')+'<div class="shotExtractPreview">'+(preview||t('暂时没有读到清晰文字。','I could not read clear text yet.'))+'</div></div></div></div><div class="shotDecision"><p>'+t('你想让我先做什么？','What should I do first?')+'</p>'+actionButton('task')+actionButton('save')+'</div><details><summary>'+(img?t('查看原图和识别文字','Source image & text'):t('查看识别文字','Recognized text'))+'</summary><div id="sourceShot"></div><pre class="ocrText">'+esc(text)+'</pre></details><section class="extractEditor"><small>'+t('识别结果 · 可编辑','Recognized text · Editable')+'</small>'+rows.join('')+'</section><div class="between taskSave">'+act(t('换一张','Replace'),'importShot()','outline')+act(t('保存所选','Save selected'),'saveExtraction()')+'</div></section>')
 if(img)$('sourceShot').append(img)
 if(readDaily().some(x=>!x.done)){
  const attach=document.createElement('button');attach.className='soft';attach.textContent='补充到已有事项'
  attach.onclick=()=>{const lines=[...document.querySelectorAll('.extractItem')].filter(row=>row.querySelector('.keepItem').checked).map(row=>row.querySelector('.extractText').value.trim()).filter(Boolean);if(lines.length)attachMaterial('截图',lines.join('\n'));else tip('请先勾选内容')}
  $('sourceShot').before(attach)
 }
 document.querySelectorAll('[data-shot-action]').forEach(button=>button.onclick=()=>{
  const action=button.dataset.shotAction
  document.querySelectorAll('.keepItem').forEach(input=>input.checked=true)
  document.querySelectorAll('.itemKind').forEach(select=>{select.value=action==='task'?'task':'info';toggleExtractionTime(select)})
  saveExtraction()
 })
}
function toggleExtractionTime(select){
 select.closest('.extractItem').querySelector('.todoWhen').hidden=select.value!=='task'
}
function screenshotCategory(text){
 if(/^(?:会议地点|地址|地点|电话|邮箱|订单号|预约号|取件码|航班号|停车位|金额|营业时间|location|address|order id|phone|email|booking ref)\s*[:：]/i.test(text))return 'info'
 if(/开会|开产品会|会议通知|安排|提醒|准备|提交|联系|发送|缴费|记得|截止|参加|见面|领取|取快递|报名|别忘|\b(call|book|send|meet|submit|bring|pay)\b/i.test(text)||parseWhen(text))return 'task'
 if(/地址|地点|中心|大厦|订单|编号|取件码|票号|车位|航班|电话|酒店|预约号|营业时间|\d{5,}|https?:|@|\b(address|reference|order|code|hotel|street)\b/i.test(text))return 'info'
 return ''
}
function saveExtraction(){
 const marked=[...document.querySelectorAll('.extractItem')].filter(row=>row.querySelector('.keepItem').checked)
 const entries=marked.map(row=>{
   const kind=row.querySelector('.itemKind').value
   return {kind,name:row.querySelector('.extractText').value.trim(),when:kind==='task'?row.querySelector('.todoWhen').value:'',done:false,source:'截图'}
 })
 if(!entries.length||entries.some(item=>!item.name))return tip(t('请勾选并填写要保存的内容','Select items with text'))
 saveItems([...entries,...readSavedItems()])
 closeShotChat()
 const tasks=entries.filter(item=>item.kind==='task').length
 tip(t('已保存 '+tasks+' 条待办，'+(entries.length-tasks)+' 条信息','Saved '+tasks+' tasks and '+(entries.length-tasks)+' details'))
}
function parseWhen(s){
 s=s.replace(/\s+/g,'').replace(/：/g,':')
 let m=s.match(/(\d{1,2})(?:[:点时](\d\d)?)(半)?/)
 if(!m)return ''
 let h=+m[1],min=m[3]?30:+(m[2]||0)
 if(/下午|晚上|今晚|明晚|中午|pm/i.test(s)&&h<12)h+=12
 if(h>23||min>59)return ''
 let d=new Date(),md=s.match(/(?:(\d{4})年)?(\d{1,2})月(\d{1,2})[日号]/),week=s.match(/(下)?(?:周|星期)([日一二三四五六天])/)
 if(md){d.setFullYear(+(md[1]||d.getFullYear()),+md[2]-1,+md[3]);if(d.getMonth()!==+md[2]-1||d.getDate()!==+md[3])return ''}
 else if(week){let a='一二三四五六日天'.indexOf(week[2]),delta=Math.min(a,6)-(d.getDay()+6)%7;d.setDate(d.getDate()+delta+(week[1]||delta<0?7:0))}
 else if(/后天|明天|明早|明晚|tomorrow/i.test(s))d.setDate(d.getDate()+(/后天/.test(s)?2:1))
 else if(!/今天|今晚|今早|today/i.test(s))return ''
 d.setHours(h,min,0,0);return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,16)
}

function caseHistory(item){
 return (item?.materials||[]).map(m=>'<div class="chatQuote"><small>'+esc(m.source)+'</small><p>'+esc(m.text)+'</p></div>').join('')
}
function attachMaterial(source,text){
 const tasks=readDaily()
 const choices=tasks.map((task,i)=>task.done?'':'<option value="'+i+'">'+esc(task.name)+'</option>').join('')
 if(!choices)return tip(t('先在首页创建一条待办','Create a task first'))
 modal(t('补充到已有事项','Attach to a task'),'<div class="chatQuote"><small>'+esc(source)+'</small><p>'+esc(text)+'</p></div><label>选择事项<select id="attachTarget">'+choices+'</select></label><button class="primary" id="attachConfirm">保存到这条事项</button>')
 $('attachConfirm').onclick=()=>{
  const i=+$('attachTarget').value,current=readDaily()
  if(!current[i]||JSON.stringify(current[i])!==JSON.stringify(tasks[i]))return tip('事项有变动，请重新选择')
  current[i].materials??=[];current[i].materials.push({source,text,time:Date.now()});saveDaily(current);closeSheet();tip('已补充到同一条事项')
 }
}
