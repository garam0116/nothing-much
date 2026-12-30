const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const html=require('node:fs').readFileSync('index.html','utf8')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
 try{
  for(const [width,seed] of [[360,706],[768,707],[1184,708],[1440,709]]){
   const page=await browser.newPage({viewport:{width,height:850}})
   const errors=[]
   page.on('pageerror',error=>errors.push(error))
   await page.route('https://test.invalid/**',route=>route.fulfill({contentType:'text/html',body:html}))
   await page.goto('https://test.invalid/nothing-much/')
   await page.evaluate(n=>{Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)},seed)
   await page.click('[data-to=new]')
   await page.fill('[name=name]','가람')
   await page.fill('[name=home]','Cambridge')
   await page.press('[name=home]','Enter')
   await page.click('form .primary')
   let acquired,story
   for(let day=1;day<=30;day++){
    await page.click('#day')
    const state=await page.evaluate(()=>{
     const p=world.people[0]
     const at=p.life.episodeDates?.['hobby-'+p.hobbies]
     return {name:p.hobbies,at,next:at!=null&&p.life.pendingEpisode?.next}
    })
    if(state.name)acquired??=day
    if(state.next){story=state;break}
   }
   assert(story)
   await page.reload()
   await page.click('#day')
   await page.locator('[data-to="person/0"]').first().click()
   await page.locator('summary').filter({hasText:'생활 기록'}).click()
   assert((await page.innerText('body')).includes(story.next))
   assert((await page.innerText('body')).includes('취미 · '+story.name))
   await page.click('#archive > summary')
   await page.fill('#archive input','취미 · '+story.name)
   const chapter=page.locator('#archive .chapter:not([hidden])')
   assert.equal(await chapter.count(),1)
   await chapter.locator('summary').click()
   assert.equal(await chapter.locator('p').count(),3)
   assert((await chapter.innerText()).includes(story.next))
   const opening=await chapter.locator("p").first().innerText()
   assert.match(opening,/취미가 됐습니다/)
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   // Simulate a prior save with just the first-action date, then diary rollover.
   await page.evaluate(()=>{
    const state=world.people[0].life
    for(const key of Object.keys(state.episodeDates))if(key.startsWith('started-'))delete state.episodeDates[key]
    delete state.episodeDates['finished-'+world.people[0].hobbies]
    checkpoint()
   })
   await page.reload()
   await page.evaluate(()=>{
    world.people[0].life.diary=[]
    checkpoint()
   })
   await page.reload()
   await page.locator('[data-to="person/0"]').first().click()
   await page.click('#archive > summary')
   await page.fill('#archive input',story.next)
   assert.equal(await chapter.count(),1)
   assert.equal(await chapter.locator('p').count(),3)
   await chapter.locator("summary").click()
   assert.equal(await chapter.locator("p").first().innerText(),opening)
   if(width===360){
    // Exercise the same path as a long absence from the single-file game.
    await page.evaluate(()=>{
     const data=JSON.parse(localStorage.getItem(saveKey))
     data.at-=60*86400000
     localStorage.setItem(saveKey,JSON.stringify(data))
    })
    await page.reload()
    await page.waitForSelector('#welcome:not([hidden])')
    await page.locator('[data-to="person/0"]').first().click()
    await page.click('#archive > summary')
    await page.fill('#archive input','취미 · '+story.name)
    await chapter.locator('summary').click()
    assert.equal(await chapter.locator('p').count(),5)
    const last=await page.evaluate(()=>hobbyReturns[world.people[0].hobbies][1])
    assert((await chapter.innerText()).includes(last))
   }
   assert.deepEqual(errors,[])
   console.log(width,seed,story.name,acquired,story.at/1440,story.next)
   await page.close()
  }
 }finally{await browser.close()}
})()
