import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {parseScenes,life,candidates,applyScene} from './daily.mjs'

const volumes=Array.from({length:13},(_,i)=>readFileSync(new URL('../daily-events-'+String(i+1).padStart(3,'0')+'.md',import.meta.url),'utf8'))
const book=parseScenes(...volumes)
const draft=volumes.pop()
for(const broken of [draft.replace('| 965 | 830','| 965 | 831'),draft.replace('| 966 | 965','| 966 | 830'),
 draft.replace('| 21 |','| 0 |'),draft.replace(book[996].text,book[995].text),draft.split('| 996 |')[0]]){
 assert.throws(()=>parseScenes(...volumes,broken),/13집/)
}
const person=id=>({id,name:'하늘'+id,home:'도쿄, 일본',life:life()})
for(let n=965;n<997;n+=4){
 const p=person(0),q=person(1)
 const people=[p,q]
 const find=(who,id,minute)=>candidates(book,who,people,{minute,hour:10}).find(e=>+e.number===id)
 let minute=0
 const parent=book[n].parent
 applyScene({number:String(parent)},p,people,{minute})
 for(const id of [n,n+1,n+2,n+3]){
  minute+=book[id].delay*1440
  assert(!find(q,id,minute))
  assert(!find(p,id,minute-1))
  if(id===n)assert(!find(p,id+1,minute+100*1440))
  const event=find(p,id,minute)
  assert.equal(event.text,book[id].text)
  assert.equal(event.other,undefined)
  applyScene(event,p,people,{minute})
  assert(!find(p,id,minute+100*1440))
  assert.deepEqual(p.life.memories,[])
 }
}
console.log('13집 32건 · 선행, 본인 기록, 최소 일수, 중복과 원고 오류 확인')
