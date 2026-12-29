const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs')
const shots={}
;(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
try{
for(let width of [360,1440,768,1184]){
const p=await browser.newPage({viewport:{width,height:850}})
p.setDefaultTimeout(30000)
const errors=[]
p.on('pageerror',e=>{errors.push(e);console.error(e)})
await p.clock.install()
await p.route('https://test.invalid/**',r=>r.fulfill({contentType:'text/html',body:fs.readFileSync('index.html')}))
await p.goto('https://test.invalid/nothing-much/')
assert.equal(await p.evaluate(()=>locked),false)
await p.waitForFunction(()=>document.body.style.getPropertyValue('--game-font'))
await p.evaluate(()=>document.fonts.ready)
assert.equal(await p.locator('[data-to=new]').count(),1)
assert.equal(await p.isVisible('#world'),false)
assert.doesNotMatch(await p.innerText('body'),/예시 세계|첫 방문 체험|Google Drive/)
await p.evaluate(fs.readFileSync('demo/legacy-fixture.js','utf8'))
// Verify the fonts Chromium actually paints, including under an injected theme.
const session=await p.context().newCDPSession(p)
await session.send('DOM.enable')
await session.send('CSS.enable')
const {root}=await session.send('DOM.getDocument')
async function checkFonts(selectors,pixel=true){
 for(const selector of selectors){
  const {nodeId}=await session.send('DOM.querySelector',{nodeId:root.nodeId,selector})
  const {fonts}=await session.send('CSS.getPlatformFontsForNode',{nodeId})
  assert(fonts.length&&fonts.every(f=>f.familyName.includes('Galmuri11')===pixel),selector+JSON.stringify(fonts))
 }
}
const samples=['.banner h1','nav button','.item p','.item .author','.story']
await p.addStyleTag({content:'body,body *{font-family:sans-serif!important}'})
await checkFonts(samples)
await p.selectOption('#font','sans-serif')
await checkFonts(samples,false)
await p.selectOption('#font','Galmuri')
await checkFonts(samples)
const check=async()=>assert(await p.evaluate(()=>Array.from(document.querySelectorAll('html,dialog,#page,form')).every(el=>el.scrollWidth<=el.clientWidth+1)))
// Preview hosts can attach their theme class to either root element.
for(const target of ['html','body']){
 await p.evaluate(selector=>document.querySelector(selector).classList.add('light'),target)
 const bounds=await p.locator('main').boundingBox()
 assert(bounds.width>=Math.min(width*0.95,width<=830?620:1100),target+' theme collapsed main')
 assert.equal((await p.locator('#clock .status-dot').boundingBox()).width,9)
 await check()
 await p.evaluate(selector=>document.querySelector(selector).classList.remove('light'),target)
}
const click=s=>p.locator(s).first().click()
assert.equal(await p.locator('#page h2').first().innerText(),'최근 소식')
assert.equal(await p.locator('[data-mode]').count(),0)
assert.equal(await p.locator('.news').count(),12)
assert.equal(await p.locator('.news img,.news .avatar').count(),0)
await click('.news .author')
assert(await p.locator('.avatar img').count()>0)
await click('[data-to=back]')
shots[width+'-0']=await p.screenshot({fullPage:true})
const first=await p.innerText('.item p')
await click('#advance')
assert.equal(await p.locator('.item p').nth(1).innerText(),first)
assert.match(await p.innerText('.item p'),/빵 사진/)
assert.match(await p.innerText('.post'),/오늘은 집에서/)
await check()
assert.equal(await p.locator('.news').count(),12)
await click('[data-menu=people]')
assert.equal(await p.locator('.entry img').count(),5)
shots[width+'-1']=await p.screenshot({fullPage:true})
await p.fill('#lookup','런던')
assert.equal(await p.locator('.entry').count(),1)
await click('[data-menu=board]')
await click('[data-to="post/0"]')
const times=()=>p.locator('#page .columns>div:first-child .stamp').allTextContents()
const original=['한국 07/06 22:02','한국 07/06 22:06','한국 07/06 22:10']
assert.deepEqual(await times(),original)
await click('article .stamp')
assert.deepEqual(await times(),['런던 07/06 14:02',...original.slice(1)])
await click('.item .stamp')
assert.deepEqual(await times(),['런던 07/06 14:02','서울 07/06 22:06',original[2]])
await p.locator('article .stamp-toggle').press('Enter')
await click('.item .stamp')
assert.deepEqual(await times(),original)
assert.equal(await p.evaluate(()=>stamp(118,1).includes('런던 07/06 16:12')&&stamp(118,1).includes('한국 07/07 00:12')),true)
assert.deepEqual(await p.evaluate(()=>places.filter(p=>!zoneFor(p.label))),[])
await check()
if(width===1440&&process.env.BOARD_SHOT)await p.locator('#page .columns>div:first-child').screenshot({path:process.env.BOARD_SHOT})
await click('[data-to=back]')
await click('[data-to="post/1"]')
assert.match(await p.innerText('.attachment'),/녹음 · 첫 연주.mp3/)
await p.evaluate(()=>window.scrollTo(0,130))
const y=await p.evaluate(()=>scrollY)
await click('.item .author[data-to="person/1"]')
assert((await p.innerText('#page')).includes('개인 기억'))
await click('[data-to=back]')
assert((await p.innerText('#page')).includes('공개 댓글 1'))
assert.equal(await p.evaluate(()=>scrollY),y)
await p.evaluate(()=>{world=worlds[1];go('home',true)})
await click('[data-to=new]')
await checkFonts(['#editorTitle','form .primary'])
await check()
shots[width+'-2']=await p.screenshot()
await p.fill('[name=name]','Alicia Catherine Longlonglonglonglonglong')
await p.fill('[name=home]','東京')
await click('#cities div')
await p.fill('[name=home]','東京都千代田区丸の内, 日本')
await click('#personality summary')
await p.selectOption('[name=mbti]','INTP')
await p.setInputFiles('#file',{name:'photo.png',mimeType:'image/png',buffer:shots['360-0']})
await p.waitForSelector('#remove')
await check()
await click('form .primary')
await check()
const before=await p.innerText('.item p')
await p.evaluate(()=>window.scrollTo(0,0))
await p.clock.fastForward(20500)
assert.notEqual(await p.innerText('.item p'),before)
assert.equal(await p.locator('.news img,.news .avatar').count(),0)
await p.evaluate(()=>{for(let i=0;i<30;i++)advance();renderPage()})
assert.equal(new Set(await p.locator('.news p').allTextContents().then(a=>a.slice(0,11))).size,11)
await check()
await click('.item .author')
await click('[data-to="edit/0"]')
assert.equal(await p.inputValue('[name=mbti]'),'INTP')
await p.setInputFiles('#file',{name:'photo2.png',mimeType:'image/png',buffer:shots['360-1']})
await p.waitForFunction(()=>document.querySelector('#file').files.length===0)
await click('#remove')
await click('form .primary')
assert.equal(await p.locator('.avatar img').count(),0)
await check()
// A new post keeps its original minute even as the clock advances.
await p.evaluate(()=>{
 const actor=person(0)
 const performance={number:'071'}
 applyScene(performance,actor,world.people,context(actor,world.tick))
 publish(actor,performance)
 go('board',true)
})
const registered=await p.locator('.post .stamp').first().getAttribute('datetime')
await click('.post .story')
assert.equal(await p.locator('article .stamp').first().getAttribute('datetime'),registered)
await p.evaluate(()=>{advance();renderPage()})
assert.equal(await p.locator('article .stamp').first().getAttribute('datetime'),registered)
await check()
// Run a recording and its matching reply through the same code as the demo.
await p.evaluate(()=>{
 const [writer,reader]=worlds[0].people
 world=worlds[0]
 const c={minute:++world.tick,hour:10,listen:true,read:true}
 function run(actor,id){
  const e=candidates(dailyScenes,actor,world.people,c).find(e=>e.number===id)
  applyScene(e,actor,world.people,c)
  publish(actor,e)
 }
 run(writer,'212')
 prepare(reader,world.people,c)
 run(reader,'232')
 go('post/'+writer.life.posts[212].index,true)
})
assert.match(await p.innerText('.attachment'),/녹음/)
assert.match(await p.innerText('#page'),/중간에 한 번 딱 맞았다가/)
await check()
await p.evaluate(()=>{
 const [writer,reader]=world.people
 reader.favorite='생활'
 const c={minute:++world.tick,hour:10,read:true,random:()=>0}
 function run(actor,n){
  const e=candidates(dailyScenes,actor,world.people,c).find(e=>+e.number===n)
  applyScene(e,actor,world.people,c)
  publish(actor,e)
 }
 for(const topic of [369,373]){
  run(writer,topic)
  prepare(reader,world.people,c)
  run(reader,topic+1)
 }
 c.minute=world.tick+=30*1440
 run(reader,569)
 go('person/'+reader.id,true)
})
assert.match(await p.innerText('#page'),/우산 가게에서 방울을 흔들어 보고/)
await p.locator("summary").filter({hasText:"그 사이의 기억"}).first().click()
assert.match(await p.innerText('#page'),/가방 지퍼에 달던 걸/)
assert.match(await p.innerText('#page'),/뒤집어서 구우면 둘 다 가운데예요/)
// Read a new reply after a month. The private memory points to the older bread thread.
await p.evaluate(()=>{
 const [writer,reader]=world.people
 const c={minute:world.tick,hour:10,read:true,random:()=>0}
 function run(actor,n){
  const e=candidates(dailyScenes,actor,world.people,c).find(e=>+e.number===n)
  applyScene(e,actor,world.people,c)
  publish(actor,e)
 }
 run(reader,377)
 prepare(writer,world.people,c)
 run(writer,378)
 prepare(reader,world.people,c)
 run(reader,611)
 go('person/'+reader.id,true)
})
assert.match(await p.innerText('#page'),/토스터 시간을 먼저 줄였습니다/)
await check()
await p.locator('article p').filter({hasText:'토스터 시간을 먼저 줄였습니다'}).locator('.back').click()
assert.match(await p.innerText('#page'),/식빵 양 끝만 남았어요/)
assert.doesNotMatch(await p.innerText('#page'),/토스터 시간을 먼저 줄였습니다/)
await check()
// Archive remains readable after the short feed expires, including four-digit IDs.
await p.evaluate(()=>{
 const actor=world.people[0]
 actor.life=life()
 const c={minute:0,hour:10}
 for(const n of [997,998,999,1000]){
  c.minute+=dailyScenes[n].delay*1440
  const e=candidates(dailyScenes,actor,world.people,c).find(x=>+x.number===n)
  applyScene(e,actor,world.people,c)
 }
 world.tick=Math.max(world.tick,c.minute)
 world.log=[]
 go('person/0',true)
})
await p.click('#archive > summary')
await p.fill('#archive input','나무 쐐기')
assert(await p.locator('#archive > p').isVisible())
await p.fill('#archive input','장보기')
await p.click('#archive .chapter summary')
assert.match(await p.innerText('#archive'),/문턱에 연필/)
assert.match(await p.innerText('#archive'),/장보기 목록/)
assert.doesNotMatch(await p.innerText('#archive'),/쐐기를 깎/)
await check()
await p.evaluate(()=>{
 const actor=world.people[0]
 const c={minute:world.tick,hour:10}
 const postIndex=world.threads.length
 for(const n of [209,3661]){
  const event=candidates(dailyScenes,actor,world.people,c).find(e=>+e.number===n)
  applyScene(event,actor,world.people,c)
  publish(actor,event)
 }
 if(actor.life.posts[209].index!==postIndex)throw Error('원글 위치')
 go('person/0',true)
})
await p.click('#archive > summary')
await p.fill('#archive input','오른손 둘')
await p.click('#archive .chapter:not([hidden]) summary')
await p.click('#archive .chapter:not([hidden]) .back')
assert.match(await p.innerText('#page'),/오른손 장갑만 두 개 남았어요/)
await p.click('[data-to=back]')
assert.equal(await p.inputValue('#archive input'),'오른손 둘')
assert.equal(await p.locator('#archive[open] #chapter-3661[open]:not([hidden]) .back:focus').count(),1)
await check()
assert.deepEqual(errors,[])
console.log(width,'OK')
await p.close()
}
const tab=await browser.newPage({viewport:{width:360,height:800}})
const errors=[]
tab.on('pageerror',e=>errors.push(String(e)))
await tab.route('http://localhost/**',r=>r.fulfill({contentType:'text/html',body:fs.readFileSync('index.html')}))
await tab.goto('http://localhost/index.html')
assert.equal(await tab.isVisible('#world'),false)
for(const name of ['하늘','별']){
 await tab.locator('[data-to=new]').first().click()
 await tab.fill('[name=name]',name)
 await tab.fill('[name=home]','도쿄')
 await tab.click('#cities div')
 await tab.click('#online summary')
 await tab.selectOption('[name=favorite]','생활')
 if(name==='하늘'){
  await tab.setInputFiles('#file',{name:'photo.png',mimeType:'image/png',buffer:shots['360-0']})
  await tab.waitForSelector('#remove')
 }
 await tab.click('form .primary')
}
const start=await tab.evaluate(()=>world.start)
assert(Math.abs(start-Date.now())<120000)
assert.equal(await tab.locator('[name=hobbies]').count(),0)
await tab.reload()
assert.equal(await tab.evaluate(()=>world.start),start)
assert.deepEqual(await tab.evaluate(()=>[world.people.length,person(0).favorite,person(0).photo.startsWith('data:image/')]),[2,'생활',true])
await tab.evaluate(()=>{
 const [a,b]=world.people
 const c={minute:world.tick,hour:10,read:true,random:()=>0}
 function run(p,n){
  const e=candidates(dailyScenes,p,world.people,c).find(x=>+x.number===n)
  applyScene(e,p,world.people,c)
  publish(p,e)
 }
 const n=a.life.notes[369]?373:369
 run(a,n)
 prepare(b,world.people,c)
 run(b,n+1)
 prepare(a,world.people,c)
 run(a,n+2)
 checkpoint(Date.now()-5*86400000)
})
await tab.reload()
assert.match(await tab.innerText('#welcome'),/60건/)
const tick=await tab.evaluate(()=>world.tick)
await tab.reload()
assert.equal(await tab.evaluate(()=>world.tick),tick)
await tab.evaluate(()=>go('person/0'))
assert.match(await tab.textContent('#page'),/댓글을 캡처했습니다/)
assert(await tab.evaluate(()=>document.documentElement.scrollWidth<=360))
assert(await tab.evaluate(()=>{
 const [a,b]=world.people
 const captured=a.life.memories.find(m=>m.step===2)
 return affinity(a.life.paired[b.id])>0&&!b.life.memories.some(m=>m.index===captured.index&&m.step===2)
}))
await tab.locator('article .back').first().click()
assert.match(await tab.innerText('#page'),/공개 댓글 1/)
await tab.click('#day')
await tab.click('#pause')
const stopped=await tab.evaluate(()=>{checkpoint(Date.now()-86400000);return world.tick})
await tab.reload()
assert.equal(await tab.evaluate(()=>world.tick),stopped)
await tab.evaluate(()=>{
 const actor=person(0)
 delete actor.hobbies
 delete actor.life.pendingEpisode
 world.tick+=1440
 const random=Math.random
 try{Math.random=()=>0;actor.action=nextAction(actor)}finally{Math.random=random}
 go('people',true)
})
assert.match(await tab.innerText('#results'),/취미 · 독서/)
await tab.click('[data-to="edit/0"]')
await tab.click('form .primary')
await tab.reload()
await tab.evaluate(()=>go('person/0'))
assert.match(await tab.innerText('#page'),/취미 · 독서/)
assert.match(await tab.evaluate(()=>person(0).life.diary[0].text),/독서/)
assert.deepEqual(errors,[])
await tab.close()
console.log('사진, 관심사, 관계, 부재 진행과 일시 정지 복원 OK')
if(process.argv[2]){
 const image=(width,i)=>`<img alt="${width}px" src="data:image/png;base64,${shots[width+'-'+i].toString('base64')}">`
 const sections=['시간순 홈','인명부　이름과 도시 검색','인명부　새 사람 등록']
 fs.writeFileSync(process.argv[2],`<!doctype html><html lang="ko"><meta charset="utf-8">
 <meta name="viewport" content="width=device-width,initial-scale=1"><title>Nothing Much · 화면 비교</title>
 <style>body{margin:auto;width:94%;max-width:1340px;color:#204967;font:16px/1.6 sans-serif}
 h1{font-size:24px}section{border-top:1px solid #c2d9e8;margin:28px 0}div{display:grid;grid-template-columns:4fr 1fr;gap:16px}
 img{width:100%;cursor:zoom-in}dialog{padding:0;border:0;max-width:98vw}dialog img{display:block;width:auto;max-width:98vw;cursor:zoom-out}
 @media(max-width:700px){div{display:block}img{max-width:100%}div img+img{max-width:360px}}</style>
 <h1>Nothing Much　홈과 인명부</h1>데스크톱 1440px · 모바일 360px　화면을 누르면 크게 볼 수 있습니다.
 ${sections.map((name,i)=>`<section><h2>${name}</h2><div>${image(1440,i)}${image(360,i)}</div></section>`).join('')}
 <dialog onclick="this.close()"></dialog><script>
 const box=document.querySelector('dialog')
 for(const img of document.images)img.onclick=()=>{box.replaceChildren(img.cloneNode());box.showModal()}
 </script></html>`)
}
}finally{await browser.close()}
})()
