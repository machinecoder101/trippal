import http from 'node:http'
import {networkInterfaces} from 'node:os'
import {randomUUID} from 'node:crypto'
import {readFileSync,writeFileSync,renameSync,mkdirSync} from 'node:fs'
import {resolve,dirname} from 'node:path'
import {readFile} from 'node:fs/promises'

const port=Number(process.env.PORT||4876)
const lan=Object.values(networkInterfaces()).flat().find(i=>i.family==='IPv4'&&!i.internal&&/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(i.address))?.address
const home='http://127.0.0.1:'+port
const visitorOrigin='http://'+(lan||'127.0.0.1')+':'+port
const statePath=resolve(process.env.BANBAN_STATE||'.banban-private/store-'+port+'.json')
let state
try{state=JSON.parse(readFileSync(statePath,'utf8'))}catch(error){if(error.code!=='ENOENT')throw error}
state??={invite:randomUUID(),notes:[],profile:{name:'Tim',policy:'open',auto:true,ask:'报价、合同',booking:{start:13,end:17,minutes:30,buffer:15}},bookings:[]}
function save(){
 mkdirSync(dirname(statePath),{recursive:true,mode:0o700})
 writeFileSync(statePath+'.tmp',JSON.stringify(state),{mode:0o600})
 renameSync(statePath+'.tmp',statePath)
}
save()
const notes=state.notes,invite=state.invite
function slots(){
 const {start,end,minutes,buffer}=state.profile.booking,out=[]
 for(let day=0;day<14&&out.length<6;day++){
  const d=new Date();d.setDate(d.getDate()+day)
  if([0,6].includes(d.getDay()))continue
  let count=0
  for(let m=start*60;m+minutes<=end*60&&count<2;m+=minutes+buffer){
   d.setHours(0,m,0,0)
   if(+d>Date.now()&&!state.bookings.some(b=>+d<b.time+(b.minutes+buffer)*60000&&+d+(minutes+buffer)*60000>b.time)){out.push(+d);count++}
  }
 }
 return out
}
const assets={'/card.html':'text/html','/card.js':'text/javascript','/card.css':'text/css','/fluffy.png':'image/png','/vendor/qr.js':'text/javascript'}
http.createServer(async(req,res)=>{
 const url=new URL(req.url,home)
 const local=['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)
 const owner=local&&req.headers.host===new URL(home).host
 const json=(code,value)=>{res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(value))}
 try{
  if(url.pathname==='/') {res.writeHead(302,{Location:'/card.html'});return res.end()}
  const avatarAsset=/^\/avatars\/[a-z]+\.png$/.test(url.pathname)
  if(avatarAsset){const file=await readFile(new URL('.'+url.pathname,import.meta.url));res.writeHead(200,{'Content-Type':'image/png','Cache-Control':'no-store'});return res.end(file)}
  const appAsset=/^\/(?:index\.html|group\.html|call\.html|(?:account|calls|daily)\.css|(?:conversations|account|calls|daily|meetings|email|chat-help)\.js|vendor\/(?:peer|phone|ocr)\.js)$/.test(url.pathname)
  if(Object.hasOwn(assets,url.pathname)||appAsset){
   const file=await readFile(new URL('.'+url.pathname,import.meta.url))
   res.writeHead(200,{'Content-Type':assets[url.pathname]||(url.pathname.endsWith('.html')?'text/html':url.pathname.endsWith('.css')?'text/css':'text/javascript'),'Cache-Control':'no-store'});return res.end(file)
  }
  if(url.pathname==='/session'&&owner&&req.method==='GET')return json(200,{visit:visitorOrigin+'/card.html#live='+invite,notes,profile:state.profile})
  if(url.pathname==='/profile'&&owner&&req.method==='POST'&&req.headers.origin===home&&req.headers['content-type']==='application/json'){
   let raw='';for await(const c of req){raw+=c;if(raw.length>3000)return json(413,{})}
   const p=JSON.parse(raw),b=p.booking
   if(!p.name?.trim()||p.name.length>20||typeof p.ask!=='string'||p.ask.length>100||typeof p.auto!=='boolean'||!['paused','open'].includes(p.policy)||!b||![b.start,b.end,b.minutes,b.buffer].every(Number.isInteger)||b.start<0||b.end>24||b.start>=b.end||![15,20,30,45,60].includes(b.minutes)||![0,5,10,15,30].includes(b.buffer))return json(400,{})
   state.profile={name:p.name.trim(),ask:p.ask,auto:p.auto,policy:p.policy,booking:b};save();return json(200,{ok:true})
  }
  if(url.pathname!=='/mailbox'||url.searchParams.get('invite')!==invite)return json(404,{})
  if(req.method==='GET'){
   const thread=notes.find(n=>n.id===url.searchParams.get('thread'))
   return json(200,{profile:state.profile,slots:state.profile.auto&&state.profile.policy==='open'?slots():[],reply:thread?.reply||'',history:thread?.history||[]})
  }
  if(req.method!=='POST'||req.headers['content-type']!=='application/json'||req.headers.origin!=='http://'+req.headers.host)return json(403,{})
  let raw=''
  for await(const chunk of req){raw+=chunk;if(raw.length>5000)return json(413,{})}
  const data=JSON.parse(raw)
  if(typeof data.text!=='string'||!data.text.trim()||data.text.length>500||typeof data.id!=='string'||!(/^[\da-f-]{36}$/i.test(data.id)))return json(400,{})
  const existing=notes.find(n=>n.id===data.id)
  if(data.owner&&!owner)return json(403,{})
  if(data.owner&&!existing)return json(404,{})
  if(!data.owner&&state.profile.policy==='paused')return json(409,{})
  let note=existing
  if(!note){if(notes.length>=500)return json(429,{});note={id:data.id,time:Date.now(),text:'',history:[],guest:String(data.guest||'访客').slice(0,20)}}
  if(data.event&&note.history.some(m=>m.event===data.event))return json(200,{ok:true})
  if(data.complete){if(!owner||!data.owner)return json(403,{});note.done=true}
  else{
   let text=data.text
   if(data.slot){
    if(!state.profile.auto||!slots().includes(data.slot))return json(409,{})
    state.bookings.push({time:data.slot,minutes:state.profile.booking.minutes,id:data.id})
    text='已约定 '+new Date(data.slot).toLocaleString('zh-CN')
   }
   if(!existing)notes.unshift(note)
   note.history.push({who:data.owner?'owner':'guest',text,time:Date.now(),event:data.event})
   note.time=Date.now();note.done=!!data.slot
   if(data.owner)note.reply=text
   else{note.text=text;note.reply=''}
  }
  save()
  return json(200,{ok:true})
 }catch{return json(400,{})}
}).listen(port,'0.0.0.0',()=>console.log('主人入口 '+home+' · 同 Wi-Fi 访客地址 '+visitorOrigin))
