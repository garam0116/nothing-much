const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const html=require('node:fs').readFileSync('index.html','utf8')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM})
 try{
  const page=await browser.newPage({viewport:{width:360,height:800}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e))
  await page.route('https://test.invalid/**',r=>r.fulfill({contentType:'text/html',body:html}))
  await page.goto('https://test.invalid/nothing-much/')
  await page.click('[data-to=new]')
  await page.fill('[name=name]','이안')
  await page.fill('[name=home]','서울, 대한민국')
  await page.click('form .primary')
  const report=await page.evaluate(()=>{
   // Worst-case display fixture. This is not a discovery simulation.
   const p=person(0)
   p.life=life()
   world.tick=1825*1440
   for(let n=997;dailyScenes[n];n++)p.life.firstDay[n]=(n-997)/2
   p.life.residences=[{until:365*1440,home:'런던, 영국',customZone:''}]
   const samples=[]
   for(let i=0;i<7;i++){
    const start=performance.now()
    go('person/0',true)
    void document.body.offsetHeight
    samples.push(performance.now()-start)
   }
   return {medianMs:samples.sort((a,b)=>a-b)[3],nodes:document.querySelectorAll('#archive *').length}
  })
  console.log(report)
  assert.equal(report.nodes,1)
  await page.click('#archive > summary')
  await page.waitForSelector('#archive input')
  assert.equal(await page.locator('#archive .chapter').count(),504)
  await page.click('#archive > summary')
  await page.click('#archive > summary')
  assert.equal(await page.locator('#archive .chapter').count(),504)
  await page.fill('#archive input','런던, 영국')
  assert.equal(await page.locator('.chapter:not([hidden])').count(),122)
  await page.fill('#archive input','장보기 목록')
  await page.click('#chapter-997 summary')
  assert.match(await page.innerText('#chapter-997'),/장보기 목록/)
  await page.click('#chapter-997 [data-chapter="2797"]')
  assert.match(await page.innerText('#chapter-2797'),/서울, 대한민국/)
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  assert.deepEqual(errors,[])
  console.log('504편 연대기, 이사 전후 검색, 연결과 화면 폭 OK')
 }finally{await browser.close()}
})()
