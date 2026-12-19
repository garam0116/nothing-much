import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {parseScenes,life,prepare,candidates,applyScene} from './daily.mjs'

const volumes=Array.from({length:8},(_,i)=>readFileSync(new URL('../daily-events-00'+(i+1)+'.md',import.meta.url),'utf8'))
const book=parseScenes(...volumes)
const draft=volumes.pop()
for(const broken of [draft.replace('| 589 |','| 590 |'),draft.replace('| 590 | 3 |','| 590 | 0 |'),
 draft.replace('| 자주 |','| 한 번 |'),draft.replace(book[828].text,book[590].text)]){
 assert.throws(()=>parseScenes(...volumes,broken),/8집/)
}
const day=1440
const checked=new Set()
for(let id=589;id<=827;id+=2){
 const {topic,branch,role}=book[id]
 const people=['가람','하늘','별'].map((name,id)=>({name,id,home:'서울',life:life()}))
 const [p,q,d]=people
 const c={minute:0,hour:10,read:true,random:()=>0}
 const find=(actor,n,other)=>candidates(book,actor,people,c).find(e=>+e.number===n&&e.other===other?.id)
 const fire=(actor,n,other)=>{
  const e=find(actor,n,other)
  assert(e,'후보 누락 '+n+' / '+id)
  assert(!e.text.includes('{상대}'))
  applyScene(e,actor,people,c)
 }
 let index=0
 function reply(writer,reader,n){
  fire(writer,n)
  const note=writer.life.notes[n]
  note.index=++index
  prepare(reader,people,c)
  fire(reader,n+1,writer)
  return note
 }
 const [writer,reader]=role==='글쓴이'?[p,q]:[q,p]
 const source=reply(writer,reader,topic)
 assert(!find(p,id,q))
 prepare(writer,people,c)
 const other=369+(topic-369+4)%80
 const third=369+(topic-369+8)%80
 if(branch==='자주'){
  c.minute=7*day
  reply(p,q,other)
  prepare(p,people,c)
  assert(!find(p,id,q))
  c.minute=14*day
  reply(p,q,third)
  assert(!find(p,id,q))
  prepare(p,people,c)
  const latest=p.life.memories[0]
  latest.at++
  c.minute++
  assert(!find(p,id,q))
  latest.at--
  c.minute=21*day
  assert(!find(p,id,q))
  c.minute--
 }else if(branch==='한 번'){
  c.minute=30*day-1
  assert(!find(p,id,q))
  c.minute++
 }else{
  c.minute=30*day-1
  reply(p,q,other)
  assert(!find(p,id,q))
  prepare(p,people,c)
  assert(!find(p,id,q))
  p.life.memories[0].at=++c.minute
  if(id===597){
   assert(!find(p,id,q))
   // Simulate the actual prerequisite chain before the new reply was read.
   const recent=p.life.memories.shift()
   c.minute=0
   fire(p,371,q)
   c.minute+=4*day
   fire(p,372,q)
   c.minute+=46*day
   fire(p,469,q)
   recent.at=++c.minute
   p.life.memories.unshift(recent)
  }
  c.minute+=day
  assert(!find(p,id,q))
  c.minute--
 }
 assert(!find(d,id,q)&&!find(p,id,d))
 const oldIndex=source.index
 source.index=999
 assert(!find(p,id,q))
 source.index=oldIndex
 const before=structuredClone(q.life)
 fire(p,id,q)
 assert(!find(p,id,q))
 assert.equal(p.life.memories[0].index,oldIndex)
 assert.deepEqual(q.life,before)
 checked.add(id)
 // Later contacts must not replace the source of an already started episode.
 reply(p,d,369+(topic-369+12)%80)
 prepare(p,people,c)
 c.minute+=book[id+1].delay*day-1
 assert(!find(p,id+1,q))
 c.minute++
 assert(!find(p,id+1,d)&&!find(q,id+1,p))
 fire(p,id+1,q)
 assert(!find(p,id+1,q))
 assert.equal(p.life.memories[0].index,oldIndex)
 assert.equal(p.life.memories[0].other,q.id)
 checked.add(id+1)
}
assert.equal(checked.size,240)
console.log('8집 240건 · 시점, 상대, 원글, 기한, 중복, 개인 기억 확인')
