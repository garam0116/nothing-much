import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {parseScenes,life,candidates,applyScene} from './daily.mjs'

const volumes=Array.from({length:9},(_,i)=>readFileSync(new URL('../daily-events-00'+(i+1)+'.md',import.meta.url),'utf8'))
const book=parseScenes(...volumes)
const draft=volumes.pop()
for(const broken of [draft.replace('| 829 | 266','| 829 | 267'),draft.replace('| 830 | 829','| 830 | 266'),
 draft.replace('| 28 |','| 0 |'),draft.replace(book[844].text,book[843].text),draft.split('| 844 |')[0]]){
 assert.throws(()=>parseScenes(...volumes,broken),/9집/)
}
const person=id=>({id,name:'하늘'+id,home:'도쿄, 일본',life:life()})
for(let n=829;n<845;n+=2){
 const p=person(0),q=person(1)
 const people=[p,q]
 const find=(who,id,minute)=>candidates(book,who,people,{minute,hour:10}).find(e=>+e.number===id)
 let minute=0
 const parent=book[n].parent
 applyScene({number:String(parent)},p,people,{minute})
 for(const id of [n,n+1]){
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
console.log('9집 16건 · 선행, 본인 기록, 최소 일수, 중복과 원고 오류 확인')
