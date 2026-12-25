import http from 'node:http'
import {networkInterfaces} from 'node:os'
import {randomUUID} from 'node:crypto'
import {readFile} from 'node:fs/promises'

const port=Number(process.env.PORT||4876)
const lan=Object.values(networkInterfaces()).flat().find(i=>i.family==='IPv4'&&!i.internal&&/^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(i.address))?.address
const home='http://127.0.0.1:'+port
const visitorOrigin='http://'+(lan||'127.0.0.1')+':'+port
const invite=randomUUID()
const notes=[]
const assets={'/card.html':'text/html','/card.js':'text/javascript','/card.css':'text/css','/fluffy.png':'image/png','/vendor/qr.js':'text/javascript'}
http.createServer(async(req,res)=>{
 const url=new URL(req.url,home)
 const local=['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)
 const owner=local&&req.headers.host===new URL(home).host
 const json=(code,value)=>{res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(value))}
 try{
  if(url.pathname==='/') {res.writeHead(302,{Location:'/card.html'});return res.end()}
  if(Object.hasOwn(assets,url.pathname)){
   const file=await readFile(new URL('.'+url.pathname,import.meta.url))
   res.writeHead(200,{'Content-Type':assets[url.pathname],'Cache-Control':'no-store'});return res.end(file)
  }
  if(url.pathname==='/session'&&owner)return json(200,{visit:visitorOrigin+'/card.html#live='+invite,notes})
  if(url.pathname!=='/mailbox'||url.searchParams.get('invite')!==invite)return json(404,{})
  if(req.method==='GET')return json(200,{reply:notes.find(n=>n.id===url.searchParams.get('thread'))?.reply||''})
  if(req.method!=='POST'||req.headers['content-type']!=='application/json'||req.headers.origin!=='http://'+req.headers.host)return json(403,{})
  let raw=''
  for await(const chunk of req){raw+=chunk;if(raw.length>5000)return json(413,{})}
  const data=JSON.parse(raw)
  if(typeof data.text!=='string'||!data.text.trim()||data.text.length>500||typeof data.id!=='string'||!(/^[\da-f-]{36}$/i.test(data.id)))return json(400,{})
  const existing=notes.find(n=>n.id===data.id)
  if(data.owner){if(!owner||!existing)return json(403,{});existing.reply=data.text}
  else if(!existing){if(notes.length>=500)return json(429,{});notes.unshift({id:data.id,text:data.text,time:Date.now()})}
  return json(200,{ok:true})
 }catch{return json(400,{})}
}).listen(port,'0.0.0.0',()=>console.log('主人入口 '+home+' · 同 Wi-Fi 访客地址 '+visitorOrigin))
