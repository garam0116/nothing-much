import {server} from './server.mjs'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {once} from 'node:events'
import {readFileSync} from 'node:fs'
import {randomBytes} from 'node:crypto'
const {chromium}=createRequire(import.meta.url)('playwright')
const tls=process.argv.includes('--https')
const invite=randomBytes(24).toString('hex')
const remote=tls?{origin:'https://127.0.0.1:18443',invite,
 key:readFileSync(process.env.NM_KEY),cert:readFileSync(process.env.NM_CERT)}:null
const app=server(':memory:',remote).listen(tls?18443:0,'127.0.0.1')
await once(app,'listening')
const url=remote?.origin??'http://127.0.0.1:'+app.address().port
const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
const errors=[]
async function open(width){
 const p=await browser.newPage({ignoreHTTPSErrors:tls,viewport:{width,height:800}})
 p.on('pageerror',e=>{errors.push(e);console.error(e)})
 p.setDefaultTimeout(30000)
 await p.goto(url)
 await p.waitForSelector('#page:not(:empty)')
 return p
}
async function login(p,name,register=false){
 await p.click('#account summary')
 await p.fill('[name=username]',name)
 await p.fill('[name=password]','local-test-only')
 if(tls&&register){
  await p.click('#loginForm button[value=register]')
  await p.getByText('가입용 초대 코드를 확인해 주세요.').waitFor()
  await p.fill('[name=invite]',invite)
 }
 await Promise.all([p.waitForEvent('load'),p.click(register?'#loginForm button[value=register]':'#loginForm button:first-child')])
 await p.waitForFunction(()=>document.querySelector('#storage').textContent.includes('서버 저장 ·'))
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),p.viewportSize().width)
}
const revision=(p,n)=>p.waitForFunction(n=>cloud.rev===n&&!cloud.busy,n)
try{
 const phone=await open(360)
 await phone.click('[data-to=new]')
 await phone.fill('[name=name]','하늘')
 await phone.fill('[name=home]','서울')
 await phone.click('#cities div')
 await phone.click('form .primary')
 await phone.click('#pause')
 const guest=await phone.evaluate(()=>localStorage.getItem(saveKey))
 phone.once('dialog',d=>d.accept())
 await login(phone,'가나다',true)
 await revision(phone,1)
 assert.equal(await phone.evaluate(()=>paused),true)
 await phone.click('#day')
 await revision(phone,2)
 assert.equal(await phone.evaluate(()=>localStorage.getItem(saveKey)),guest)
 const pc=await open(1440)
 await login(pc,'가나다')
 assert.equal(await pc.evaluate(()=>world.tick),1440)
 await phone.click('#day')
 await revision(phone,3)
 await pc.click('#advance')
 await pc.waitForSelector('#refreshWorld')
 await Promise.all([pc.waitForEvent('load'),pc.click('#refreshWorld')])
 await revision(pc,3)
 assert.equal(await pc.evaluate(()=>world.tick),2880)
 await pc.click('#account summary')
 await pc.click('#versions')
 await pc.selectOption('#revision','1')
 pc.once('dialog',d=>d.accept())
 await Promise.all([pc.waitForEvent('load'),pc.click('#recover')])
 await revision(pc,4)
 assert.equal(await pc.evaluate(()=>world.tick),0)
 const other=await open(360)
 await login(other,'다른계정',true)
 await revision(other,1)
 assert.equal(await other.evaluate(()=>paused),false)
 assert.equal(await other.evaluate(()=>requestAccount('restore',{rev:1,target:3}).catch(e=>e)),400)
 assert.equal(await other.evaluate(()=>requestAccount('save',{rev:1,data:{}}).catch(e=>e)),400)
 await other.context().setOffline(true)
 await other.evaluate(()=>{paused=true;checkpoint()})
 await other.getByText('저장 재시도',{exact:true}).waitFor()
 await other.context().setOffline(false)
 await other.getByText('저장 재시도',{exact:true}).click()
 await revision(other,2)
 assert.equal(await other.evaluate(()=>requestAccount('restore',{rev:2,target:1}).then(()=>requestAccount('state')).then(s=>s.data.paused)),false)
 assert.equal(await pc.evaluate(()=>requestAccount('state').then(s=>s.data.paused)),true)
 const history=await other.evaluate(async()=>{
  const {data}=await requestAccount('state')
  for(let rev=3;rev<23;rev++)await requestAccount('save',{rev,data})
  return (await requestAccount('history')).history
 })
 assert.equal(history.length,20)
 assert.equal(history.at(-1).rev,4)
 assert.equal(await other.evaluate(()=>requestAccount('restore',{rev:23,target:1}).catch(e=>e)),404)

 await other.click('#signOut')
 await other.waitForSelector('#loginForm',{state:'attached'})
 assert.deepEqual(errors,[])
 console.log('가입, 이전, 두 브라우저, 충돌 방지, 복원, 계정 분리, 로그아웃 확인')
}finally{await browser.close();app.close()}
