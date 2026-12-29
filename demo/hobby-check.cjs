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
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   assert.deepEqual(errors,[])
   console.log(width,seed,story.name,acquired,story.at/1440,story.next)
   await page.close()
  }
 }finally{await browser.close()}
})()
