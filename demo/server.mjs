import {createServer} from 'node:http'
import {createServer as createSecureServer} from 'node:https'
import {DatabaseSync} from 'node:sqlite'
import {randomBytes,scrypt,timingSafeEqual} from 'node:crypto'
import {promisify} from 'node:util'
import {readFileSync,mkdirSync} from 'node:fs'
import {homedir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'

const derive=promisify(scrypt)
const random=()=>randomBytes(32).toString('hex')
function fail(status){throw Object.assign(new Error(),{status})}
async function body(req,max){
 let size=0
 const chunks=[]
 for await(const chunk of req){
  if((size+=chunk.length)>max)fail(413)
  chunks.push(chunk)
 }
 try{return JSON.parse(Buffer.concat(chunks))}catch{fail(400)}
}
function validate(data){
 if(![0,1].includes(data?.active)||typeof data.paused!=='boolean'||
    !Array.isArray(data.worlds)||data.worlds.length!==2)fail(400)
 for(const w of data.worlds){
  if(!Number.isSafeInteger(w?.tick)||w.tick<0||!Array.isArray(w.people)||
     !Array.isArray(w.log)||!Array.isArray(w.threads))fail(400)
  w.people.forEach((p,i)=>{
   if(p?.id!==i||typeof p.name!=='string'||typeof p.home!=='string'||
      !p.life?.notes||!Array.isArray(p.life.memories))fail(400)
  })
 }
}

export function server(file,remote){
 if(remote){
  const url=new URL(remote.origin)
  if(url.protocol!=='https:'||url.origin!==remote.origin||(!remote.proxy&&(!remote.key||!remote.cert))||
     typeof remote.invite!=='string'||remote.invite.length<24||remote.invite==='replace-with-a-random-private-code')throw Error('HTTPS 주소, 인증서, 개인키와 24자 이상 초대 코드가 필요합니다.')
 }

 const db=new DatabaseSync(file)
 db.exec(`CREATE TABLE IF NOT EXISTS users(name TEXT PRIMARY KEY,salt TEXT,hash BLOB);
 CREATE TABLE IF NOT EXISTS saves(owner TEXT,rev INTEGER,at INTEGER,data TEXT,PRIMARY KEY(owner,rev));`)
 const sessions=new Map()
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8')
  .replace('<!-- account-server -->','<meta name="account-server" content="local">')
 const latest=db.prepare('SELECT rev,at FROM saves WHERE owner=? ORDER BY rev DESC LIMIT 1')
 const load=db.prepare('SELECT data FROM saves WHERE owner=? AND rev=?')
 let attempts=0,reset=0
 async function api(req){
  const path=req.url
  if(req.method!=='POST'||req.headers['content-type']!=='application/json'||
     req.headers.origin!==(remote?.origin??'http://'+req.headers.host))fail(403)
  if(path==='/register'||path==='/login'){
   if(Date.now()>reset){attempts=0;reset=Date.now()+60000}
   if(++attempts>30)fail(429)
   const {name,password,invite}=await body(req,2048)??{}
   if(typeof name!=='string'||!/^[-a-zA-Z0-9가-힣_]{2,32}$/.test(name)||
     typeof password!=='string'||password.length<10||password.length>128)fail(400)
   if(remote&&path==='/register'&&invite!==remote.invite)fail(403)
   const user=db.prepare('SELECT * FROM users WHERE name=?').get(name)
   const salt=user?.salt??random()
   const hash=await derive(password,salt,64)
   if(path==='/register'){
    if(!db.prepare('INSERT OR IGNORE INTO users VALUES(?,?,?)').run(name,salt,hash).changes)fail(409)
   }else if(!user||!timingSafeEqual(hash,user.hash))fail(401)
   const token=random()
   for(const [key,s] of sessions)if(s.until<Date.now())sessions.delete(key)
   sessions.set(token,{name,until:Date.now()+86400000})
   return {token}
  }
  const token=req.headers.authorization?.split(' ')[1]
  const session=sessions.get(token)
  if(!session||session.until<=Date.now())fail(401)
  const owner=session.name
  if(path==='/logout'){sessions.delete(token);return {}}
  if(path==='/state'||path==='/history'){
   const {rev=0,at}=latest.get(owner)??{}
   const result={owner,rev,at,now:Date.now()}
   if(path==='/history')result.history=db.prepare('SELECT rev,at FROM saves WHERE owner=? ORDER BY rev DESC').all(owner)
   else if(rev)result.data=JSON.parse(load.get(owner,rev).data)
   return result
  }
  if(!['/save','/restore'].includes(path))fail(404)
  const {rev,target,data,catchUp}=await body(req,8*1024*1024)??{}
  db.exec('BEGIN IMMEDIATE')
  try{
   const current=latest.get(owner)
   if(rev!==(current?.rev??0))fail(409)
   let value=data
   if(path==='/restore'){
    if(!Number.isSafeInteger(target)||target>=rev)fail(400)
    const old=load.get(owner,target)
    if(!old)fail(404)
    value=JSON.parse(old.data)
   }
   validate(value)
   const now=Date.now(),slot=14400000
   const at=catchUp&&current&&path==='/save'?now-(now-current.at)%slot:now
   db.prepare('INSERT INTO saves VALUES(?,?,?,?)').run(owner,rev+1,at,JSON.stringify(value))
   db.prepare('DELETE FROM saves WHERE owner=? AND rev<=?').run(owner,rev+1-20)
   db.exec('COMMIT')
   return {rev:rev+1,at}
  }catch(e){db.exec('ROLLBACK');throw e}
 }
 const app=remote&&!remote.proxy?createSecureServer({key:remote.key,cert:remote.cert}):createServer()
 app.on('request',async(req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Frame-Options','DENY')
  res.setHeader('X-Content-Type-Options','nosniff')
  try{
   if(remote){
    if(remote.proxy&&req.headers['x-forwarded-proto']!=='https')fail(403)
    if(req.headers.host!==new URL(remote.origin).host)fail(403)
    res.setHeader('Strict-Transport-Security','max-age=86400')
   }else if(!['localhost','127.0.0.1'].some(h=>req.headers.host===h+':'+app.address().port))fail(403)
   if(req.method==='GET'&&['/','/index.html'].includes(req.url)){
    res.setHeader('Content-Type','text/html; charset=utf-8')
    const nonce=random()
    res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'nonce-"+nonce+"'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'")
    return res.end(html.replace('<script>','<script nonce="'+nonce+'">'))
   }
   res.setHeader('Content-Type','application/json')
   res.end(JSON.stringify(await api(req)))
  }catch(e){res.writeHead(e.status||500);res.end('{}')}
 })
 app.on('close',()=>db.close())
 return app
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const {NM_ORIGIN,NM_CERT,NM_KEY,NM_INVITE,NM_DATA,NM_PROXY,PORT}=process.env
 const proxy=NM_PROXY==='1'
 if(proxy&&!NM_DATA)throw Error('영구 저장 경로 NM_DATA가 필요합니다.')
 const remote=proxy||NM_ORIGIN||NM_CERT||NM_KEY||NM_INVITE?{
  origin:NM_ORIGIN,invite:NM_INVITE,proxy,
  ...(!proxy&&{cert:readFileSync(NM_CERT),key:readFileSync(NM_KEY)})
 }:null
 const dir=NM_DATA||join(homedir(),'.nothing-much')
 mkdirSync(dir,{recursive:true,mode:0o700})
 const host=remote?'0.0.0.0':'127.0.0.1'
 server(join(dir,'worlds.sqlite'),remote).listen(proxy?Number(PORT||8787):8787,host,()=>console.log(remote?.origin??'http://127.0.0.1:8787/'))
}
