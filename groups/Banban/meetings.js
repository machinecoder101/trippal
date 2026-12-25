function roomSize(g) {
  return g.people.length + t(' 位成员 · 1 位群 banban',' members · 1 group assistant')
}
function groupRecords() {
  const labels=t(['投票记录','已定日程','群聊','共同支出','聊天图片'],['Polls','Plans','Chat','Expenses','Media'])
  modal(t('群记录','Group records'),[0,1,3,4].map(i=>act(labels[i],'closeSheet();tab('+i+')','outline')).join(''))
}
function newMeeting() {
  modal(t('约个时间','Find a time'),field('meetTitle',t('想约大家做什么？','Activity'))+
    [0,1].map(i=>'<label>'+t('候选时间 ','Option ')+(i+1)+'<input id="slot'+i+'" type="datetime-local"></label>').join('')+
    '<small>'+t('按发起人所在时区填写，成员看到当地时间。','Times appear in each member’s time zone.')+'</small>'+
    act(t('发到群里','Share with group'),'publishMeeting()'))
}
function publishMeeting() {
  const title=val('meetTitle'),slots=[0,1].map(i=>new Date(val('slot'+i)).getTime())
  if(!title||slots.some(n=>!Number.isFinite(n)||n<=Date.now())||slots[0]===slots[1])
    return tip(t('请填写主题和两个不同的未来时间','Enter a title and two different future times'))
  submitMeetingAction({op:'create',id:token(),title,slots})
}
function submitMeetingAction(data) {
  if(!sendAction('meeting',data))applyMeeting(group,person,data)
  closeSheet()
  tab(2)
}
function applyMeeting(g,who,data) {
  if(!data||!Number.isInteger(who)||!g.people[who]||!/^[a-f0-9]{32}$/.test(data.id))return false
  const existing=g.chat.find(m=>m[4]?.meeting?.id===data.id)
  if(data.op==='create'){
    if(existing||typeof data.title!=='string'||!data.title.trim()||data.title.length>50||
      !Array.isArray(data.slots)||data.slots.length!==2||data.slots.some(n=>!Number.isSafeInteger(n)||n<=Date.now()||n>8640000000000000)||data.slots[0]===data.slots[1])return false
    addChat(g,who,data.title,null,{meeting:{id:data.id,slots:data.slots,answers:{},final:null}})
    return true
  }
  if(!existing)return false
  const meeting=existing[4].meeting
  if(meeting.final!==null)return false
  if(data.op==='reply'&&Number.isInteger(data.mask)&&data.mask>=0&&data.mask<=3){
    meeting.answers[who]={mask:data.mask,assistant:data.assistant===true}
    return true
  }
  if(data.op==='finish'&&existing[0]===who&&[0,1].includes(data.slot)&&
      Object.values(meeting.answers).some(a=>a.mask&(1<<data.slot))){
    meeting.final=data.slot
    return true
  }
  return false
}
function meetingSlot(ms){
  return new Date(ms).toLocaleString(en?'en-US':'zh-CN',{month:'short',day:'numeric',weekday:'short',hour:'2-digit',minute:'2-digit',hour12:false})
}
function dateTile(ms) {
  const date=new Date(ms)
  const month=date.toLocaleDateString(en?'en-US':'zh-CN',{month:'short'})
  return '<span class="dateTile"><small>'+month+'</small><b>'+date.getDate()+'</b></span>'
}
function slotVotes(meeting,slot){
  return Object.values(meeting.answers).filter(answer=>answer.mask&(1<<slot)).length
}
function optionRow(ms,slot,meeting){
  const votes=slotVotes(meeting,slot)
  const day=new Date(ms).toLocaleDateString(en?'en-US':'zh-CN',{weekday:'long'})
  const time=new Date(ms).toLocaleTimeString(en?'en-GB':'zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false})
  const own=meeting.answers[person]?.mask&(1<<slot)
  return `<div class="optionRow">${dateTile(ms)}<div class="optionData"><div><strong>${day}　${time}</strong><small>${votes}${t(' 人可以',' available')}</small></div><progress max="${group.people.length}" value="${votes}"></progress></div>${own?icon('check',15):''}</div>`
}
function meetingCard(index) {
  const [owner,title,,,event]=group.chat[index],m=event.meeting
  const final=m.final!==null
  const count=Object.keys(m.answers).length
  const items=m.slots.map((ms,i)=>optionRow(ms,i,m)).join('')
  const saved=final&&readDaily().some(task=>task.meetingId===m.id)
  return '<article class="meetCard"><div class="meetBy">'+avatar()+t('群 banban','Group assistant')+'<small>'+esc(group.people[owner])+t(' 发起',' started')+'</small></div><div class="meetingState">'+(final?t('时间已定','Time confirmed'):t('正在征集时间','Finding a time'))+'</div><h2>'+esc(title)+'</h2>'+
    (final?'<strong class="meetFinal">'+icon('check',17)+meetingSlot(m.slots[m.final])+'</strong>':items)+
    '<div class="meetFoot">'+act(count+'/'+group.people.length+t(' 已答复',' replied'),'meetingDetail('+index+')','link')+
    (final?act(saved?t('查看我的待办','View my tasks'):t('加入我的待办','Save to tasks'),saved?'showDaily()':'saveMeetingTask('+index+')','soft'):
    act(m.answers[person]?t('修改答复','Edit reply'):t('我的答复','Reply'),'replyMeeting('+index+',false)','primary'))+'</div>'+
    (!final&&owner===person&&Object.values(m.answers).some(a=>a.mask)?act(t('选定最终时间','Choose final time'),'finalMeeting('+index+')','meetLink'):'')+'</article>'
}
function meetingDetail(index){
  const m=group.chat[index][4].meeting
  modal(t('成员答复','Responses'),group.people.map((name,i)=>{
    const a=m.answers[i]
    const states=a?m.slots.filter((_,j)=>a.mask&(1<<j)).map(meetingSlot).join(' / ')||t('均不方便','Unavailable'):t('待答复','Pending')
    return '<div class="meetPerson">'+portrait(group,i)+'<div class="meetDetail"><b>'+esc(name)+'</b><small>'+states+'</small></div><span>'+(!a?t('待答复','Pending'):a.assistant?t('banban 代转','Via assistant'):t('本人答复','Direct'))+'</span></div>'
  }).join(''))
}
function replyMeeting(index,assistant){
  const m=group.chat[index][4].meeting
  if(m.final!==null)return meetingDetail(index)
  const previousSelection=$('attend0')&&$('attend1')?(Number($('attend0').checked)+2*Number($('attend1').checked)):m.answers[person]?.mask||0
  const tasks=assistant?readDaily().filter(v=>!v.done&&v.when):[]
  modal(assistant?t('我的私人 banban','My assistant'):t('我的答复','My reply'),
    (assistant?'<div class="botAbout privateCheck">'+avatar()+'<span><b>'+t('只有你能看到','Only visible to you')+'</b><small>'+t('已核对本机待办。转达时只分享你选的时间。','Local tasks checked. Share only the times you select.')+'</small>'+'</span></div>':'')+
    m.slots.map((time,i)=>{
      const conflicts=tasks.filter(v=>new Date(v.when).getTime()===time)
      const detail=assistant?(conflicts.length?conflicts.map(v=>esc(v.name)).join('、'):t('该时刻没有已记录的待办','No task recorded at this time')):''
      return '<label class="meetChoice"><input type="checkbox" id="attend'+i+'" '+(previousSelection&(1<<i)?'checked':'')+'><span>'+meetingSlot(time)+'<small>'+detail+'</small></span></label>'
    }).join('')+'<small>'+t('勾选你能参加的时间。都不勾选表示均不方便。','Check times you can attend. Leave both blank if unavailable.')+'</small>'+
    (assistant?'':act(t('让我的 banban 帮我核对','Check with my assistant'),'replyMeeting('+index+',true)','outline'))+
    act(assistant?t('授权 banban 转达所选答复','Authorize this reply'):t('确认答复','Confirm reply'),'sendMeetingReply('+index+','+assistant+')'))
}
function sendMeetingReply(index,assistant){
  submitMeetingAction({op:'reply',id:group.chat[index][4].meeting.id,mask:Number($('attend0').checked)+2*Number($('attend1').checked),assistant})
}
function finalMeeting(index){
  const m=group.chat[index][4].meeting
  modal(t('选定最终时间','Choose final time'),m.slots.map((ms,i)=>{
    const count=Object.values(m.answers).filter(a=>a.mask&(1<<i)).length
    return count?act(meetingSlot(ms)+' · '+count+t(' 人可以',' available'),"submitMeetingAction({op:'finish',id:'"+m.id+"',slot:"+i+"})",'outline'):''
  }).join('')+'<small>'+t('确认后会更新群卡片。每位成员可自行加入待办。','Members can save the confirmed time to their tasks.')+'</small>')
}
function saveMeetingTask(index){
  const [,name,,,event]=group.chat[index],m=event.meeting
  const d=new Date(m.slots[m.final])
  const when=new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,16)
  const tasks=readDaily()
  if(tasks.some(v=>v.meetingId===m.id))return tip(t('已在我的待办中','Already saved'))
  tasks.unshift({name,when,done:false,meetingId:m.id})
  saveDaily(tasks)
  render();tip(t('已加入我的待办','Added to your tasks'))
}
function validMeeting(m, size) {
  return m && typeof m.id==='string' && /^[a-f0-9]{32}$/.test(m.id)
    && Array.isArray(m.slots) && m.slots.length===2 && m.slots.every(n=>Number.isSafeInteger(n)&&n>0&&n<=8640000000000000)
    && [0,1,null].includes(m.final) && m.answers && typeof m.answers==='object'
    && Object.entries(m.answers).every(([id,a])=>/^\d+$/.test(id)&&+id<size&&a&&Number.isInteger(a.mask)&&a.mask>=0&&a.mask<=3&&typeof a.assistant==='boolean')
}
function previewMeetingGroup(){
  if(new URLSearchParams(location.search).get('preview')!=='group'||account.required)return
  const g={name:'周末饭搭子 · 示例群',kind:1,people:['我','小林','阿宁','小夏'],chat:[],plans:[],created:Date.now()}
  const d=new Date()
  d.setDate(d.getDate()+((6-d.getDay()+7)%7||7));d.setHours(18,30,0,0)
  const slots=[+d];d.setDate(d.getDate()+1);slots.push(+d)
  const id=token()
  addChat(g,1,'这周末想一起吃顿饭，哪天比较方便？')
  applyMeeting(g,0,{op:'create',id,title:'周末一起吃晚饭',slots})
  applyMeeting(g,1,{op:'reply',id,mask:3,assistant:true})
  applyMeeting(g,2,{op:'reply',id,mask:1,assistant:false})
  rooms().push(g);enterGroup(rooms().length-1)
}
