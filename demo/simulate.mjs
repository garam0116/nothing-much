import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {parseScenes,life,context,prepare,candidates,choose,applyScene} from './daily.mjs'
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8')
const original=read('daily-events-001.md'),second=read('daily-events-002.md')
const third=read('daily-events-003.md')
const scenes=parseScenes(original,second,third)
const first=parseScenes(original,second)
const ids=Object.keys(scenes).sort()
const cast=[
 ['하늘','도쿄, 일본','회사원'],['봄','도쿄, 일본','서점 직원'],
 ['나래','런던, 영국'],['이안','서울, 대한민국'],['샘','뉴욕, 미국']
]
function setup(count){
 return cast.slice(0,count).map(([name,home,job],id)=>({id,name,home,job,life:life(),
  resources:{price:50,wallet:80,stock:true,photography:id===0}}))
}
function seeded(seed){
 return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
function run(count,seed=706,book=scenes,days=30,mode=""){
 const random=seeded(seed),people=setup(count),log=[],eligible=new Set(),last=new Map()
 if(book[369])people.forEach((p,i)=>p.favorite=['생활','음식','문화','여행','자연'][i])
 if(mode==='같은 관심사')people.forEach(p=>p.favorite='생활')
 const order=mode==='역순'?[...people].reverse():people
 const gaps=[],fresh=[],dupes=[]
 for(let day=0;day<days;day++){
  const before=last.size
  for(let slot=0;slot<6;slot++)for(const p of order){
   const minute=day*1440+slot*240+order.indexOf(p)
   const c=context(p,minute,random)
   prepare(p,people,c)
   const choices=candidates(book,p,people,c)
   for(const e of choices){
    eligible.add(e.number)
    if(count===1)assert.equal(e.other,undefined)
    assert(!/유이|민수|로빈|undefined/.test(e.text),e.text)
   }
   const e=choose(choices,log,random)
   assert(e)
   if(log.slice(0,10).some(r=>r.number===e.number))dupes.push(e.number)
   if(last.has(e.number))gaps.push(minute-last.get(e.number))
   last.set(e.number,minute)
   applyScene(e,p,people,c)
   if(book[e.number].when==='글'&&p.life.notes[e.number])p.life.notes[e.number].index=log.length
   log.unshift(e)
  }
  fresh.push(last.size-before)
 }
 assert.equal(dupes.length,0)
 gaps.sort((a,b)=>a-b)
 const missing=ids.filter(id=>book[id]).filter(id=>!eligible.has(id))
 const skipped=ids.filter(id=>eligible.has(id)&&!last.has(id))
 const notes=people.flatMap(p=>Object.values(p.life.notes))
 const edges=new Set(people.flatMap(p=>p.life.memories.filter(m=>m.topic>=369).map(m=>[p.id,m.other].sort().join('-'))))
 const replies=notes.filter(n=>n.first!=null).length
 assert.equal(people.flatMap(p=>p.life.memories).filter(m=>m.step===1&&m.topic>=369).length,replies)
 const counts=people.map(p=>p.life.memories.filter(m=>m.step===1&&m.topic>=369).length)
 const shares=counts.map(n=>100*n/(replies||1))
 const later=people.flatMap(p=>p.life.memories.filter(m=>m.number>=569&&m.number<=588)).length
 return {eligible,seen:new Set(last.keys()),people,shares,later,edges:edges.size,posts:notes.length,replies,saves:notes.filter(n=>n.saved!=null).length,
  recalls:notes.filter(n=>n.recalled!=null).length,count,total:log.length,kinds:last.size,missing,skipped,fresh,
  median:((gaps[Math.floor(gaps.length/2)]+gaps[Math.floor((gaps.length-1)/2)])/120).toFixed(1),dupes:dupes.length}
}
// Construct prerequisites independently of the random run, including rare inputs.
function verify(){
 const people=setup(2),[p,q]=people
 const reached=new Set()
 function list(c={}){
  const entries=candidates(scenes,p,people,{minute:30*1440,hour:9,activities:['kitchen','housework','leisure'],...c})
  entries.forEach(e=>reached.add(e.number))
  return entries.map(e=>+e.number)
 }
 const initial=list()
 assert(![81,82,84,87,90].some(n=>list({cafe:true,walking:true,quarrel:q.id}).includes(n)))
 const meeting={withPerson:q.id,exchangedNames:true,cafe:true,walking:true,quarrel:q.id}
 assert(!list(meeting).includes(90))
 for(const n of [15,31,34,40,44,63,68,72,73,83,85,86,88,92,98,99,100])assert(!initial.includes(n))
 assert(!list({stock:true,wallet:1,price:2}).includes(31))
 list({stock:true,wallet:2,price:2,weekend:true,baking:true,moved:true,powerBack:true,
  concert:true,karaoke:true,composing:true,titleChanges:2,afterRain:true,snow:true,
  remote:true,exam:true,payday:true,meeting:true,passed:true,vacationTomorrow:true,
  photography:true,drafts:11,sameGreeting:10,selfLike:true,deletedWhileReplying:true,
  cafe:true,quarrel:q.id,call:q.id,oldAddress:true,oldGroupPhoto:true})
 list({hour:5});list({remote:true,meeting:true})
 list({hour:22,rain:true,overtime:true})
 p.home='런던, 영국';p.job='서점 직원'
 list()
 p.home=q.home
 Object.assign(p.life.last,{7:0,14:0,31:0,37:0,43:0,56:0,62:0,67:0})
 p.life.practice=2
 p.life.photoChanged=true
 list({practice:true,pick:true,seasons:4})
 p.life.last[34]=1;p.life.recording=true
 list()
 p.life.last[35]=2
 list()
 p.life.post={first:q.id}
 q.life.post={open:true}
 p.life.plays[q.id]=1
 assert(!list().includes(72))
 p.life.plays[q.id]=2
 assert(!list().includes(72))
 q.life.post.audio=true
 assert(list().includes(72))
 p.reply=1
 assert(!list().includes(72))
 p.reply=3
 q.life.post.first=p.id
 assert(!list().includes(72))
 assert(!list().includes(73))
 p.life.post.read=true
 assert(list().includes(73))
 assert(!list().includes(90))
 assert(list(meeting).includes(90))
 applyScene({number:'090',other:q.id},p,people,meeting)
 assert(!list().includes(82))
 for(const n of [81,82,84,87])assert(list(meeting).includes(n))
 p.life.post.saved=true
 assert(!list().includes(73))
 p.life.paired[q.id]={met:true,loan:{returned:true,diagram:true},greeting:{day:0,text:'안녕'},request:{sent:true,playable:true}}
 q.life.paired[p.id]={loan:{day:0,finished:true},orange:43200,request:{read:true,recorded:true}}
 list({...meeting,rain:true,practice:true,slump:true,friday:true,greeting:'안녕'})
 // No earlier event by another person may unlock a sequel.
 for(let n=101;n<=208;n++){
  const {parent,delay,when}=scenes[n]
  const [owner,other]=setup(2)
  const c={hour:when==='밤'?22:9,minute:0,activities:['housework','kitchen']}
  const entries=()=>candidates(scenes,owner,[owner],c).map(e=>+e.number)
  if(parent){
   other.life.last[parent]=0
   assert(!candidates(scenes,owner,[owner,other],c).some(e=>+e.number===n))
   owner.life.last[parent]=0
   c.minute=delay*1440-1
   assert(!entries().includes(n))
   assert(!entries().includes(parent))
   c.minute++
  }
  assert(entries().includes(n),String(n))
  reached.add(String(n))
  applyScene({number:String(n)},owner,[owner],c)
  c.minute+=1440
  assert(!entries().includes(n))
  if(parent){
   c.minute+=7*1440
   assert(!entries().includes(n))
  }
 }
 // A reader in another city must consume this specific post before replying.
 for(let n=209;n<=228;n++){
  const all=setup(3),[writer,stranger,reader]=all
  const c={minute:0,hour:9,read:true,listen:true,viewPhoto:true}
  const find=(actor,id)=>candidates(scenes,actor,all,c).find(e=>+e.number===id)
  const post=find(writer,n)
  assert(post)
  reached.add(post.number)
  applyScene(post,writer,all,c)
  assert(!find(stranger,n))
  assert(!find(reader,n+20))
  prepare(reader,all,{...c,read:false})
  assert(!find(reader,n+20))
  prepare(reader,all,{...c,viewPhoto:false,listen:false})
  if(post.media==='사진')assert(!find(reader,n+20))
  prepare(reader,all,{...c,listen:false})
  if(post.media==='녹음')assert(!find(reader,n+20))
  prepare(reader,all,c)
  const saved=writer.life.posts[n].media
  delete writer.life.posts[n].media
  assert(!find(reader,n+20))
  writer.life.posts[n].media=saved
  assert(!find(writer,n+20))
  assert(!find(stranger,n+20))
  reader.reply=1
  assert(!find(reader,n+20))
  reader.reply=3
  const reply=find(reader,n+20)
  assert.equal(reply.other,writer.id)
  reached.add(reply.number)
  applyScene(reply,reader,all,c)
  prepare(stranger,all,c)
  assert(!find(reader,n+20)&&!find(stranger,n+20))
 }
 assert.throws(()=>parseScenes(original,second,third.replace('| 248 |','| 247 |')))
 assert.deepEqual(ids.filter(id=>!reached.has(id)),[])
 assert.throws(()=>parseScenes(original,second.replace('| 117 | 6 |','| 999 | 6 |')))
 assert.throws(()=>parseScenes(original,second.replace('| 114 | 외출','| 113 | 외출')))
}
verify()
if(process.argv.includes('--pairs')){
 const book=parseScenes(...Array.from({length:7},(_,i)=>read('daily-events-00'+(i+1)+'.md')))
 const gaps=[],counts=[]
 for(let seed=706;seed<=715;seed++){
  const {people,replies}=run(5,seed,book,90)
  const times=new Map()
  for(const p of people)for(const m of p.life.memories){
   if(m.step!==1||m.topic<369)continue
   const key=[p.id,m.other].sort().join('-')
   if(!times.has(key))times.set(key,[])
   times.get(key).push(m.at)
  }
  assert.equal([...times.values()].flat().length,replies)
  counts.push(...Array(10-times.size).fill(0))
  for(const list of times.values()){
   counts.push(list.length)
   list.sort((a,b)=>a-b)
   for(let i=1;i<list.length;i++)gaps.push((list[i]-list[i-1])/1440)
  }
 }
 gaps.sort((a,b)=>a-b)
 const mid=Math.floor(gaps.length/2)
 console.log({pairs:counts.length,none:counts.filter(n=>!n).length,once:counts.filter(n=>n===1).length,
  twice:counts.filter(n=>n===2).length,frequent:counts.filter(n=>n>=3).length,
  intervals:gaps.length,median:(gaps[mid]+gaps[gaps.length-1-mid])/2,over30:gaps.filter(n=>n>=30).length})
 process.exit(0)
}
if(process.argv.includes('--social')){
 const books=Array.from({length:process.argv.includes('--six')?6:7},(_,i)=>read('daily-events-00'+(i+1)+'.md'))
 const book=parseScenes(...books)
 console.log('# '+books.length+'집 · 첫 댓글 분포\n')
 console.log('5명, 90일, 시드 706~715의 10회 평균입니다. 4집 글의 첫 댓글을 쓴 사람별 비율과 매회 가장 많이 쓴 사람의 비율을 표시합니다. 역순은 인물 처리 순서만 뒤집고, 같은 관심사는 모두 생활로 맞췄습니다.\n')
 console.log('| 조건 | 하늘 % | 봄 % | 나래 % | 이안 % | 샘 % | 최대 % | 첫 댓글 수 | 교류 쌍 | 7집 후일담 수 |')
 console.log('|---|---|---|---|---|---|---|---|---|---|')
 for(const mode of ['기본','역순','같은 관심사']){
  const rows=Array.from({length:10},(_,i)=>run(5,706+i,book,90,mode))
  const mean=f=>(rows.reduce((a,r)=>a+f(r),0)/rows.length).toFixed(1)
  console.log('| '+[mode,...cast.map((_,i)=>mean(r=>r.shares[i])),mean(r=>Math.max(...r.shares)),mean(r=>r.replies),mean(r=>r.edges),mean(r=>r.later)].join(' | ')+' |')
 }
 process.exit(0)
}
if(process.argv.includes('--90')){
 const fourth=read('daily-events-004.md')
 const before=parseScenes(original,second,third,fourth)
 const volumes=[original,second,third,fourth,read('daily-events-005.md')]
 const previous=parseScenes(...volumes)
 const sixth=read('daily-events-006.md')
 const six=parseScenes(...volumes,sixth)
 const seventh=read('daily-events-007.md')
 const seven=parseScenes(...volumes,sixth,seventh)
 const full=parseScenes(...volumes,sixth,seventh,read('daily-events-008.md'))
 assert.throws(()=>parseScenes(...volumes,sixth,seventh.replace('| 569 | 369','| 569 | 373')))
 for(let n=569;n<=588;n++){
  const {topic,delay}=full[n]
  const people=setup(3),[a,b,d]=people
  const c={minute:10,hour:10,read:true,random:()=>0}
  const find=(p,num,other)=>candidates(full,p,people,c).find(e=>+e.number===num&&e.other===other?.id)
  const fire=(p,num,other)=>applyScene(find(p,num,other),p,people,c)
  fire(a,topic)
  a.life.notes[topic].index=7
  prepare(b,people,c)
  fire(b,topic+1,a)
  c.minute+=delay*1440
  assert(!find(b,n,a))
  fire(d,topic)
  prepare(b,people,c)
  fire(b,topic+1,d)
  assert(!find(b,n,a))
  fire(b,topic)
  prepare(a,people,c)
  fire(a,topic+1,b)
  assert(!find(b,n,a))
  prepare(b,people,c)
  c.minute--
  assert(!find(b,n,a))
  c.minute++
  assert(!find(b,n,d)&&!find(a,n,b))
  assert(find(b,n,a).text.includes(a.name))
  fire(b,n,a)
  assert.equal(b.life.memories[0].index,7)
  assert.equal(b.life.memories[0].number,n)
  assert(!a.life.memories.some(m=>m.number===n))
  assert(!find(b,n,a))
 }
 for(const invalid of ['| 250 | 35 |','| 252 | 29 |','| 252 | 61 |'])
  assert.throws(()=>parseScenes(...volumes,sixth.replace('| 252 | 35 |',invalid)))
 for(let n=529;n<=567;n+=2){
  const people=setup(2),[p,q]=people
  const c={minute:0,activities:['housework','kitchen']}
  function find(actor,id){
   c.hour=full[id].when==='밤'?22:9
   return candidates(full,actor,people,c).find(e=>+e.number===id)
  }
  assert(!find(p,n+1))
  applyScene(find(p,n),p,people,c)
  c.minute=full[n+1].delay*1440-1
  assert(!find(p,n+1))
  c.minute++
  assert(!find(q,n+1))
  assert(!find(p,n))
  applyScene(find(p,n+1),p,people,c)
  c.minute=Math.max(7,full[n+1].delay)*1440+1
  assert(!find(p,n+1))
  applyScene(find(p,n),p,people,c)
  c.minute*=2
  assert(find(p,n+1))
 }
 for(let n=449;n<=528;n++){
  const people=setup(3),[p,q,d]=people
  const {parent,delay}=full[n]
  const c={hour:10,minute:0}
  const find=actor=>candidates(full,actor,people,c).find(e=>+e.number===n)
  assert(!find(p))
  if(n>=469&&n<=488)p.life.notes[parent-3]={first:q.id,saved:0}
  applyScene({number:parent,other:n>=469&&n<=488?q.id:undefined},p,people,c)
  c.minute=delay*1440-1
  assert(!find(p))
  c.minute++
  assert(!find(d))
  const e=find(p)
  assert(e)
  if(n>=469&&n<=488)assert.equal(e.other,q.id)
  applyScene(e,p,people,c)
  assert(!find(p))
 }
 verifyFourth(full)
 console.log('# 90일 가속 실험 · 생활 소식 4~8집 전후\n')
 console.log('시드 706~715로 각 조건을 실행한 10회 평균입니다. 한 사람당 하루 6건을 추첨했습니다. 발견은 세계 전체에서 처음 나온 원고 번호로 셉니다. 직전 10건과 번호가 겹친 경우는 모든 실행에서 0건입니다.\n')
 console.log('| 인물 | 원고 | 총 소식 | 1~30일 첫 발견 | 31~60일 | 61~90일 | 마지막 7일 | 새 발견 없는 날 |\n|---|---|---|---|---|---|---|---|')
 const rows=[],paths=[]
 for(const count of [1,2,5])for(const book of [scenes,before,previous,six,seven,full]){
  const samples=Array.from({length:10},(_,i)=>run(count,706+i,book,90))
  const mean=f=>(samples.reduce((a,r)=>a+f(r),0)/10).toFixed(1)
  const period=(a,b)=>mean(r=>r.fresh.slice(a,b).reduce((a,b)=>a+b,0))
  console.log('| '+[count,Object.keys(book).length,count*540,period(0,30),period(30,60),period(60,90),period(83,90),mean(r=>r.fresh.filter(x=>!x).length)].join(' | ')+' |')
  if(book===full){
   const match=(id,branch)=>+id>=589&&full[full[id].parent??id].branch===branch
   for(const branch of ['자주','한 번','재회']){
    const kinds=key=>mean(r=>[...r[key]].filter(id=>match(id,branch)).length)
    const hits=parity=>mean(r=>r.people.flatMap(p=>p.life.memories.filter(m=>match(m.number,branch)&&m.number%2===parity)).length)
    paths.push('| '+[count,branch,kinds('eligible'),kinds('seen'),hits(1),hits(0)].join(' | ')+' |')
   }
  }
  if(book===full)rows.push('| '+[count,...['posts','replies','saves','recalls','edges'].map(k=>mean(r=>r[k]))].join(' | ')+' |')
 }
 console.log('\n## 8집까지 적용한 세계의 4집 게시판 사건\n\n| 인물 | 글 | 첫 댓글 | 캡처 | 회상 | 교류한 인물 쌍 |\n|---|---|---|---|---|---|')
 console.log(rows.join('\n'))
 console.log('\n## 8집 관계 소식\n\n후보와 발견은 세계별 고유 번호 수입니다. 발생 횟수는 다른 사람의 같은 행동도 각각 셉니다.\n')
 console.log('| 인물 | 갈래 | 후보 종류 | 발견 종류 | 첫 장면 발생 | 다음 행동 발생 |\n|---|---|---|---|---|---|')
 console.log(paths.join('\n'))
 console.log('\n두 사람은 도쿄에 사는 회사원과 서점 직원입니다. 다섯 명은 런던, 서울, 뉴욕 거주자를 포함합니다. 1명은 도쿄 회사원입니다. 시험용 기타 재고와 자산을 주었고 데모의 고정 장면과 번호 없는 문장은 제외했습니다. 4~8집 조건에서 관심사는 차례로 생활, 음식, 문화, 여행, 자연입니다. 4집은 한 사람당 각 주제에 한 번만 글을 씁니다. 기본 성향에서 처음 읽은 댓글을 간직할 확률은 35%, 교류 이력이 있으면 50%로 시험했습니다. 첫 댓글을 쓰면 한 쌍으로 세며 방향은 구분하지 않습니다. 수치는 실제 이용 통계가 아닙니다.\n\n재현 명령은 `node demo/simulate.mjs --90`입니다.')
 process.exit(0)
}
const runs=[run(1),run(5)]
console.log('# 생활 소식 1~3집 · 30일 가속 결과\n')
console.log('원고 001~248의 조건을 개별적으로 구성해 248건 모두 후보에 들어오는지 확인했습니다. 아래 표는 별도 시뮬레이션에서 실제로 선택된 결과입니다.\n')
console.log('| 인물 | 총 소식 | 발견한 원고 | 조건 미충족 | 후보 중 미선택 | 반복 간격 중앙값 | 직전 10건 중복 |')
console.log('|---|---|---|---|---|---|---|')
for(const r of runs)console.log(`| ${r.count}명 | ${r.total}건 | ${r.kinds}종 | ${r.missing.length}종 | ${r.skipped.length}종 | ${r.median}시간 | ${r.dupes}건 |`)
console.log('\n## 3집 추가 전후 비교\n')
console.log('같은 조건에서 시드 706~715를 각각 적용한 10회 평균입니다. 마지막 7일은 24~30일에 처음 등장한 원고 수입니다.\n')
console.log('| 인물 | 원고 | 30일 첫 발견 | 마지막 7일 첫 발견 | 새 발견이 없던 날 |')
console.log('|---|---|---|---|---|')
for(const count of [1,5])for(const book of [first,scenes]){
 const samples=Array.from({length:10},(_,i)=>run(count,706+i,book))
 const mean=fn=>(samples.reduce((sum,r)=>sum+fn(r),0)/samples.length).toFixed(1)
 console.log(`| ${count}명 | ${Object.keys(book).length}종 | ${mean(r=>r.kinds)}종 | ${mean(r=>r.fresh.slice(-7).reduce((a,b)=>a+b))}종 | ${mean(r=>r.fresh.filter(x=>!x).length)}일 |`)
}
for(const r of runs){
 console.log('\n## '+r.count+'명\n')
 console.log('- 날짜별 첫 발견 수 · '+r.fresh.join(' → '))
 console.log('- 조건 미충족 · '+r.missing.join(', '))
 console.log('- 후보 중 미선택 · '+(r.skipped.join(', ')||'없음'))
}
console.log('\n## 실험 조건\n')
console.log('시드 706으로 인물마다 4시간에 한 번씩 하루 6회 원고를 뽑았습니다. 한 명은 도쿄 회사원이며, 다섯 명은 여기에 도쿄 서점 직원과 런던·서울·뉴욕 거주자를 더했습니다. 첫 인물은 사진 취미가 있고 모두 기타 재고와 구매 여력이 있다고 가정했습니다. 인물과 문장이 달라도 원고 번호가 같으면 세계 전체에서 반복으로 셉니다.\n')
console.log('데모와 같은 원고 판정과 추첨을 사용하며, 예시 장면과 번호 없는 프로필 문장은 제외합니다. 날씨와 보조 행동은 시험용입니다. 과거 기록, 네 계절 사진 등 입력이 없는 조건은 발생하지 않습니다. 첫 표와 날짜별 내역은 시드 706의 결과이고, 전후 비교는 10회 평균입니다. 실제 이용 통계는 아닙니다.\n')
console.log('저장소 루트에서 `node demo/simulate.mjs`로 재현할 수 있습니다.')

function verifyFourth(book){
 for(let n=249;n<=367;n+=2){
  const [a,b]=setup(2), c={minute:0,hour:book[n].when==='밤'?22:9,activities:['housework','kitchen']}
  const has=(p,id)=>candidates(book,p,[a,b],c).some(e=>+e.number===id)
  assert(has(a,n))
  applyScene({number:n},a,[a,b],c)
  c.minute=book[n+1].delay*1440-1
  assert(!has(a,n+1))
  c.minute++
  assert(has(a,n+1)&&!has(b,n+1))
  applyScene({number:n+1},a,[a,b],c)
  c.minute+=14400
  assert(!has(a,n+1))
 }
 for(let n=369;n<=445;n+=4){
  const people=setup(3),[a,b,d]=people,c={minute:0,hour:10,read:true,random:()=>0}
  const find=(p,id,q)=>candidates(book,p,people,c).find(e=>+e.number===id&&e.other===q?.id)
  const fire=(p,id,q)=>applyScene(find(p,id,q),p,people,c)
  fire(a,n)
  assert(!find(a,n+1,a))
  b.reply=1
  assert(!find(b,n+1,a))
  b.reply=3
  fire(d,n)
  assert(!find(b,n+1,a))
  prepare(b,people,c)
  fire(b,n+1,a)
  assert(!find(d,n+1,a)&&find(b,n+1,d))
  assert(!find(a,n+2,b))
  a.visit=1
  prepare(a,people,c)
  assert.equal(a.life.memories.length,0)
  a.visit=3
  prepare(a,people,c)
  fire(a,n+2,b)
  assert(!find(d,n+2,b)&&!find(a,n+2,b))
  c.minute=book[n+3].delay*1440-1
  assert(!find(a,n+3,b))
  c.minute++
  fire(a,n+3,b)
  assert(!find(a,n+3,b))
  fire(b,n+1,d)
  c.random=()=>.99
  prepare(d,people,c)
  assert(!find(d,n+2,b))
  c.random=()=>0
  prepare(d,people,c)
  assert(!find(d,n+2,b))
  assert.deepEqual(people.map(p=>p.life.memories.map(m=>m.step)),[[3,2,0],[1,1],[0]])
 }
}
