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
function shotBtn(){return act(icon('search',18)+t('截图','Screenshots'),'showShotSearch()','chip extractShot')}
function taskRows(all){
 let rows=readDaily().map((v,i)=>({...v,i})).filter(v=>all||!v.done).sort((a,b)=>Number(!!a.done)-Number(!!b.done)||(a.when||'9999').localeCompare(b.when||'9999'))
 return rows.slice(0,all?undefined:2).map(v=>'<div class="taskRow '+(v.done?'checked':'')+'"><button class="toggleTask" aria-label="'+t(v.done?'恢复':'完成',v.done?'Restore':'Complete')+'" onclick="flipTask('+v.i+','+all+')">'+(v.done?icon('check',15):'')+'</button><button class="taskName" onclick="'+(v.mail?'mailDetail':'editTask')+'('+v.i+')">'+esc(v.name)+(v.mail?'<small>'+esc(mailStatus(v))+'</small>':'')+(v.when?'<small>'+esc(v.when.replace('T',' '))+'</small>':'')+'</button></div>').join('')
}
function dailyHome(){
 let a=readDaily(),n=a.filter(x=>!x.done).length
 return '<section id="daily">'+conversationBrief()+delegationHome()+latestShotCard()+'<div class="between">'+act(icon('list',19)+t('待办事项','Tasks')+' <span>'+n+'</span>'+icon('next',14),'showDaily()','taskTitle')+act(t('搜索截图','Search screenshots')+icon('next',14),'showShotSearch()','infoLink')+'</div>'+(taskRows(false)||act(a.length?t('全部完成，查看记录','All done · View history'):t('暂无待办','No pending tasks'),'showDaily()','taskEmpty'))+'</section>'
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
function showDaily(){
 modal(t('待办事项','Tasks'),'<div class="between"><small>'+t('仅本机保存，不发到群里','On this device only')+'</small>'+shotBtn()+'</div><section class="allTasks">'+(taskRows(true)||'<p>'+t('还没有待办，选一张截图试试。','Import a screenshot to get started.')+'</p>')+'</section>'+act(t('手动添加','Add manually'),'editTask(-1)','outline'))
}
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
function showShotSearch(query=''){
 const items=readShotArchive(),q=query.trim().toLowerCase()
 const rows=items.filter(item=>!q||item.text.toLowerCase().includes(q)).map(item=>'<button class="shotSearchRow" data-shot-id="'+esc(item.id)+'"><small>'+new Date(item.time).toLocaleDateString('zh-CN')+'</small><b>'+esc(item.text.split('\n').find(Boolean)?.slice(0,90)||'截图')+'</b><span>'+esc(item.text.replace(/\s+/g,' ').slice(0,150))+'</span></button>').join('')
 modal(t('搜索截图','Search screenshots'),'<div class="shotSearch"><div class="shotSearchIntro"><img src="fluffy.png" alt=""><div><h2>你的截图，会被 banban 记住</h2><p>搜索聊天、订单、地址和活动信息。</p></div></div><input id="shotSearchInput" type="search" placeholder="搜索截图里的内容" value="'+esc(query)+'" aria-label="搜索截图里的内容"><div class="shotSearchRows">'+(rows||'<p class="hint">'+(q?'没有找到相关截图。':'还没有截图，先添加一张。')+'</p>')+'</div>'+act(t('添加最新截图','Add a screenshot'),'importShot()','primary')+'</div>')
 $('shotSearchInput').oninput=e=>showShotSearch(e.target.value)
 document.querySelectorAll('.shotSearchRow').forEach(row=>row.onclick=()=>{const item=items.find(x=>x.id===row.dataset.shotId);if(item)showExtractedShot(item.text,null)})
}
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
 const linked=shotSessions.has(dailyKey())
 modal(t('截图提取','Screenshots'),'<div class="shotEntry">'+icon('list',32)+'<h2>'+t('回来就能看最新截图','Your latest screenshot, ready')+'</h2><p>'+t('连接截图文件夹后，本页会在你返回时自动提取最新一张图。','Connect a screenshots folder. When you return to this tab, it reads the newest image.')+'</p></div>'+
 (linked?act(t('关闭自动提取','Disconnect'),'disconnectShots()','outline'):(window.showDirectoryPicker?act(t('连接截图文件夹','Connect screenshots folder'),'connectShots()'):'')+act(t('体验自动提取示例','Preview automatic extraction'),'demoLatestShot()','soft'))+
 '<input id="shotFile" type="file" hidden accept="image/*" onchange="if(this.files[0])readShot(this.files[0])">'+act(t('手动选择一张','Choose one manually'),"document.getElementById('shotFile').click()",'outline')+
 '<small>'+t('网页仅在本次打开期间读取已选文件夹，图片在本机识别。','This tab reads the chosen folder for this session. Recognition runs locally.')+'</small>')
}
function disconnectShots(){shotSessions.delete(dailyKey());refreshLatestShot();closeSheet()}
function demoLatestShot(){
 shotSessions.set(dailyKey(),{demo:true,pending:true,text:t('周六下午三点一起去看展吗？\n地点：上海当代艺术博物馆','Want to see an exhibition on Saturday at 3 pm?\nLocation: Power Station of Art')})
 closeSheet();refreshLatestShot()
}
async function connectShots(){
 const key=dailyKey()
 try{
  const directory=await window.showDirectoryPicker({mode:'read',id:'banban-screenshots'})
  if(key!==dailyKey())return
  shotSessions.set(key,{directory,last:'',busy:false})
  closeSheet();await checkLatestShot()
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
 modal(t('截图提取','Screenshot'),'<img id="shotPreview" alt=""><div id="reading">'+t('banban 正在本机识别文字…','Reading on this device…')+'</div>'+act(t('取消','Cancel'),'closeSheet()','outline'))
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

 modal(t('截图想做什么？','What should banban do with this screenshot?'),'<div class="shotDecision"><p>'+t('我识别到了内容，先选择要留下的结果。','I found some content. Choose what you want to keep.')+'</p>'+actionButton('task')+actionButton('save')+'</div><details><summary>'+(img?t('查看原图和识别文字','Source image & text'):t('查看识别文字','Recognized text'))+'</summary><div id="sourceShot"></div><pre class="ocrText">'+esc(text)+'</pre></details><section class="extractEditor"><small>'+t('识别结果 · 可编辑','Recognized text · Editable')+'</small>'+rows.join('')+'</section><div class="between taskSave">'+act(t('换一张','Replace'),'importShot()','outline')+act(t('保存所选','Save selected'),'saveExtraction()')+'</div>')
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
   return {kind,name:row.querySelector('.extractText').value.trim(),when:kind==='task'?row.querySelector('.todoWhen').value:'',done:false}
 })
 if(!entries.length||entries.some(item=>!item.name))return tip(t('请勾选并填写要保存的内容','Select items with text'))
 saveItems([...entries,...readSavedItems()])
 closeSheet()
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
