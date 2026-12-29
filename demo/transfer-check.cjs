// Move an actual downloaded roster between two isolated browser contexts.
const {chromium}=require('playwright')
const fs=require('node:fs')
const assert=require('node:assert/strict')
const years=process.argv.includes('--years')
const html=fs.readFileSync('index.html','utf8')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
 const errors=[]
 async function open(mobile){
  const page=await browser.newPage({viewport:{width:mobile?360:1440,height:820},
   isMobile:mobile,hasTouch:mobile,timezoneId:mobile?'Asia/Seoul':'America/New_York'})
  page.on('pageerror',error=>errors.push(error))
  await page.route('https://test.invalid/**',r=>r.fulfill({contentType:'text/html',body:html}))
  await page.addInitScript(()=>{
   let seed=707
   Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  })
  await page.goto('https://test.invalid/nothing-much/')
  return page
 }
 async function register(page,name,home,photo){
  await page.locator('[data-to=new]').first().click()
  await page.fill('[name=name]',name)
  await page.fill('[name=home]',home)
  await page.press('[name=home]','Enter')
  if(photo){
   await page.setInputFiles('#file',{name:'profile.png',mimeType:'image/png',buffer:await page.screenshot()})
   await page.waitForSelector('#remove')
  }
  await page.click('form .primary')
 }
 const snapshot=p=>p.evaluate(()=>saveJSON(snapshotData()))
 async function replace(p){
  p.once('dialog',d=>d.accept())
  await Promise.all([p.waitForEvent('load'),p.click('#applyBackup')])
 }
 try{
  const phone=await open(true),desktop=await open(false)
  await register(phone,'가람','Cambridge, UK',true)
  await phone.tap('#pause')
  await register(phone,'나래','서울, 대한민국')
  const days=years?1825:90
  if(years){
   await register(phone,'이안','도쿄, 일본')
   await register(phone,'봄','뉴욕, 미국')
   await register(phone,'하늘','시드니, 호주')
   // Use the shipped day button, including the feed redraw and local save.
   for(let i=0;i<days;i+=25){
    await phone.evaluate(()=>{
     for(let n=0;n<25;n++)document.querySelector('#day').click()
     if(locked||localSaveFailed)throw Error(storageStatus.textContent)
    })
    if((i+25)%365===0)console.log(i+25,await phone.evaluate(()=>localStorage.getItem(saveKey).length))
   }
  }else for(let i=0;i<days;i++)await phone.tap('#day')
  await phone.reload()
  await phone.waitForSelector('#day')
  const saved=await snapshot(phone)
  const {people,threads,tick}=JSON.parse(saved).worlds[1]
  assert.equal(tick,days*1440)
  assert(people[0].photo.startsWith('data:image/'))
  assert(people.every(p=>p.life.memories.length&&p.hobbies))
  const replies=threads.reduce((n,t)=>n+t[3].length,0)
  assert(replies>0)
  const memory=people[0].life.memories.at(-1)
  const [,title,,comments]=threads[memory.index]
  await phone.tap('#backup summary')
  const [download]=await Promise.all([phone.waitForEvent('download'),phone.tap('#saveBackup')])
  await register(desktop,'기존 인물','도쿄, 일본')
  await desktop.click('#pause')
  const original=await snapshot(desktop)
  await desktop.click('#backup summary')
  await desktop.setInputFiles('#backupFile',await download.path())
  await desktop.waitForSelector('#applyBackup')
  const info=await desktop.innerText('#backupInfo')
  assert(info.includes('인물 '+people.length+'명 · 사진 1장 · 게시글 '+threads.length+'건 · 댓글 '+replies+'건'))
  assert(await snapshot(desktop)===original)
  await replace(desktop)
  assert(await snapshot(desktop)===saved,'사진, 두 사람의 기억, 시각과 댓글을 포함한 전체 상태')
  await desktop.locator('[data-to="person/0"]').first().click()
  await desktop.locator('article [data-to="post/'+memory.index+'"]').first().click()
  assert((await desktop.innerText('article')).includes(title))
  assert((await desktop.innerText('#page')).includes(comments[0][1]))
  await desktop.click('#backup summary')
  await desktop.click('#undoBackup')
  await replace(desktop)
  assert(await snapshot(desktop)===original)
  assert.deepEqual(errors,[])
  console.log(days+'일 모바일 → 데스크톱, 원글과 교체 전 복원 OK',{bytes:Buffer.byteLength(saved),replies,memories:people.map(p=>p.life.memories.length)})
 }finally{await browser.close()}
})()
