const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const html=fs.readFileSync('index.html','utf8')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
 const errors=[]
 async function open(width){
  const p=await browser.newPage({viewport:{width,height:850}})
  p.setDefaultTimeout(30000)
  p.on('pageerror',e=>errors.push(e))
  await p.route('https://test.invalid/**',route=>route.fulfill({contentType:'text/html',body:html}))
  await p.goto('https://test.invalid/')
  await p.click('#backup summary')
  return p
 }
 async function restore(p){
  p.once('dialog',d=>d.accept())
  await Promise.all([p.waitForEvent('load'),p.click('#applyBackup')])
  await p.click('#backup summary')
 }
 const snapshot=p=>p.evaluate(()=>saveJSON(snapshotData()))
 try{
  const desktop=await open(1440),phone=await open(360)
  await desktop.click('[data-to=new]')
  await desktop.fill('[name=name]','가람')
  await desktop.fill('[name=home]','Cambridge')
  await desktop.press('[name=home]','Enter')
  assert.equal(await desktop.inputValue('[name=home]'),'케임브리지, 영국')
  await desktop.locator('#living summary').filter({hasText:'경제 상황'}).click()
  await desktop.selectOption('[name=assets]','부유')
  await desktop.locator('#living summary').filter({hasText:'특기와 재능'}).click()
  await desktop.selectOption('[name=talent]','손재주')
  await desktop.selectOption('[name=priority]','오래 쓰기')
  assert.equal(await desktop.locator('details').filter({has:desktop.locator('#records')}).isVisible(),false)
  await desktop.setInputFiles('#file',{name:'photo.png',mimeType:'image/png',buffer:await desktop.screenshot()})
  await desktop.waitForSelector('#remove')
  await desktop.click('form .primary')
  assert.ok(await desktop.evaluate(()=>!!person(0).life.pendingEpisode))
  await desktop.evaluate(()=>{
   person(0)['자산']='옛 기록'
   advanceSlots(180);paused=true
   const actor=world.people[0]
   const next={home:'서울, 대한민국',customZone:''}
   rememberResidence(actor,next,world.tick)
   Object.assign(actor,next)
   for(const number of [997,1357,2797]){
    if(actor.life.last[number]!=null)continue
    const c={minute:world.tick,hour:9}
    const e=candidates(dailyScenes,actor,world.people,c).find(x=>+x.number===number)
    applyScene(e,actor,world.people,c)
   }
   checkpoint()
  })
  const expected=await snapshot(desktop)
  assert.ok(JSON.parse(expected).worlds[1].people[0].photo.startsWith('data:image/'))
  const [file]=await Promise.all([desktop.waitForEvent('download'),desktop.click('#saveBackup')])
  const path=await file.path()
  const json=JSON.parse(fs.readFileSync(path))
  assert.deepEqual(Object.keys(json.data).sort(),['active','at','paused','worlds'])
  const previous=await snapshot(phone)
  await phone.setInputFiles('#backupFile',path)
  await phone.waitForSelector('#applyBackup')
  assert.equal(await snapshot(phone),previous)
  await restore(phone)
  assert.ok(await snapshot(phone)===expected,'JSON 복원')
  assert.deepEqual(await phone.evaluate(()=>{
   const actor=person(0)
   return [actor.assets,actor.talent,actor.priority,actor['자산'],actor.life.diary.length>=2]
  }),['부유','손재주','오래 쓰기','옛 기록',true])
  assert.deepEqual(await phone.evaluate(()=>[world.tick,world.tick+1].map(t=>residenceAt(person(0),t).home)),['케임브리지, 영국','서울, 대한민국'])
  await phone.locator('.news .author').first().click()
  await phone.click('#archive > summary')
  await phone.fill('#archive input','안경 나사만 한 구슬')
  assert.equal(await phone.locator('#chapter-997').isVisible(),false)
  await phone.click('#chapter-2797 summary')
  await phone.locator('#chapter-2797 [data-chapter="997"]').press('Enter')
  assert.equal(await phone.inputValue('#archive input'),'')
  assert.equal(await phone.locator('#chapter-997[open] summary:focus').count(),1)
  await phone.click('#chapter-997 [data-chapter="2797"]')
  await phone.click('#chapter-2797 [data-chapter="1357"]')
  assert.equal(await phone.locator('#chapter-1357[open] summary:focus').count(),1)
  assert.ok(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  assert.equal(await snapshot(phone),expected)
  await phone.evaluate(()=>openEditor(person(0)))
  await phone.evaluate(()=>document.querySelectorAll('form details').forEach(d=>d.open=true))
  assert.equal(await phone.inputValue('[name=talent]'),'손재주')
  assert.equal(await phone.locator('#records textarea:visible').count(),1)
  assert.equal(await phone.inputValue('[name=자산]'),'옛 기록')
  assert.ok(await phone.evaluate(()=>dialog.scrollWidth<=dialog.clientWidth))
  await phone.click('#cancel')
  await phone.click('#undoBackup')
  await restore(phone)
  assert.ok(await snapshot(phone)===previous,'교체 전 기록')
  for(const damaged of [{...json,version:2},{...json,crc:'damaged'}]){
   await phone.setInputFiles('#backupFile',{name:'broken.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(damaged))})
   await phone.waitForFunction(()=>document.querySelector('#backupInfo').textContent.includes('유지됩니다'))
   assert.equal(await phone.isVisible('#applyBackup'),false)
  }
  await phone.setInputFiles('#backupFile',path)
  await phone.waitForSelector('#applyBackup')
  await phone.evaluate(()=>{
   const setItem=Storage.prototype.setItem
   Storage.prototype.setItem=function(key,value){
    if(key===saveKey)throw new DOMException('full','QuotaExceededError')
    return setItem.call(this,key,value)
   }
  })
  phone.once('dialog',d=>d.accept())
  await phone.click('#applyBackup')
  assert.equal(await phone.evaluate(()=>localStorage.getItem(saveKey)===previous),true)
  assert.ok(await phone.evaluate(()=>JSON.parse(localStorage.getItem(saveKey+'.before-import')).active===1)
   .catch(()=>false))
  await phone.reload()
  await phone.click('#backup summary')
  await phone.setInputFiles('#backupFile',path)
  await restore(phone)
  assert.ok(await snapshot(phone)===expected,'파일 복원')
  await phone.evaluate(()=>go('person/0',true))
  await phone.click('#archive > summary')
  await phone.fill('#archive input','굴러가는 방향')
  await phone.click('#archive .chapter:not([hidden]) summary')
  assert.match(await phone.innerText('#archive'),/앞 이야기 · 문턱 \/ 헛도는 나사/)
  assert.match(await phone.innerText('#archive'),/안경 나사만 한 구슬/)
  assert.equal(await phone.evaluate(()=>document.documentElement.scrollWidth),360)
  await phone.evaluate(()=>advanceSlots(6))
  assert.deepEqual(errors,[])
  console.log('JSON 파일, 손상과 버전 거부, 교체 전 복구, 30일 기록 일치 및 추가 진행 확인')
 }finally{await browser.close()}
})()
