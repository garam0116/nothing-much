const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const html=require('node:fs').readFileSync('index.html','utf8')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
 try{
  for(const width of [360,1440]){
   const page=await browser.newPage({viewport:{width,height:850}})
   const errors=[]
   page.on('pageerror',e=>errors.push(e))
   page.setDefaultTimeout(10000)
   await page.route('https://test.invalid/**',r=>r.fulfill({contentType:'text/html',body:html}))
   await page.goto('https://test.invalid/nothing-much/')
   await page.click('[data-to=new]')
   await page.fill('[name=name]','봄')
   async function city(name){
    await page.fill('[name=home]',name)
    await page.press('[name=home]','Enter')
    await page.click('form .primary')
   }
   await city('Cambridge, UK')
   await page.click('#pause')
   await page.click('#day')
   const old=await page.evaluate(()=>{
    const p=person(0)
    // Place a story, post and reply at the exact edit boundary.
    p.life.firstDay[997]=world.tick/1440
    world.threads.push([0,'오래된 글','첫 번째 도시',[[0,'댓글',world.tick]],world.tick])
    checkpoint()
    return {at:world.tick,stamp:stamp(world.tick,0),id:world.threads.length-1}
   })
   const edit=async name=>{
    await page.click('[data-to="edit/0"]')
    await city(name)
   }
   await page.locator('.news .author').first().click()
   await edit('서울')
   await edit('도쿄')
   assert.deepEqual(await page.evaluate(()=>person(0).life.residences),[{until:old.at,home:'케임브리지, 영국',customZone:''}])
   await page.click('#advance')
   await page.reload()
   const news=page.locator('.news .meta')
   assert.match(await news.first().innerText(),/도쿄/)
   assert.match(await news.nth(1).innerText(),/케임브리지/)
   assert.equal(await page.evaluate(t=>stamp(t,0),old.at),old.stamp)
   await page.click('[data-to="post/'+old.id+'"]')
   for(const locator of ['article .stamp','.item .stamp']){
    await page.locator(locator).first().click()
    assert.match(await page.locator(locator).first().innerText(),/케임브리지/)
   }
   await page.locator('article .author').first().click()
   await page.click('#archive > summary')
   await page.fill('#archive input','케임브리지')
   const entry=page.locator('#archive .chapter:not([hidden])').filter({hasText:'문턱에 연필'}).first()
   await entry.locator('summary').click()
   assert.match(await entry.innerText(),/케임브리지, 영국/)
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   await edit('런던')
   assert.deepEqual(await page.evaluate(t=>[t,t+1,t+2].map(m=>residenceAt(person(0),m).home),old.at),
    ['케임브리지, 영국','도쿄, 일본','런던, 영국'])
   assert.deepEqual(errors,[])
   console.log(width,'같은 분 수정, 현지 시각, 연대기 도시 검색, 재접속, 두 차례 이사 OK')
   await page.close()
  }
 }finally{await browser.close()}
})()
