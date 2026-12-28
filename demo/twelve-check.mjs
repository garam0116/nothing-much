import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {parseScenes,life,candidates,prepare,applyScene} from './daily.mjs'
const volumes=Array.from({length:12},(_,i)=>readFileSync(new URL('../daily-events-'+String(i+1).padStart(3,'0')+'.md',import.meta.url),'utf8'))
const book=parseScenes(...volumes)
const draft=volumes.pop()
for(const broken of [draft.replace('| 209 |','| 210 |'),draft.replace('| 926 |','| 925 |'),
 draft.replace(book[964].text,book[845].text),draft.split('| 228 |')[0]]){
 assert.throws(()=>parseScenes(...volumes,broken),/12집/)
}
const day=1440
for(let topic=209;topic<=228;topic++)for(const role of [0,1]){
 const people=[0,1,2].map(id=>({id,name:'하늘'+id,home:'도쿄, 일본',life:life()}))
 const [author,reader,stranger]=people
 const find=(p,id,minute)=>candidates(book,p,people,{minute,hour:10}).find(e=>+e.number===id)
 function exchange(n,minute,author,reader){
  applyScene(find(author,n,minute),author,people,{minute})
  author.life.posts[n].index=n-209
  prepare(reader,people,{minute,read:true,listen:true,viewPhoto:true})
  applyScene(find(reader,n+20,minute),reader,people,{minute})
  prepare(author,people,{minute,read:true})
 }
 const base=925+2*(topic-209),at=30*day
 exchange(topic,0,author,reader)
 const [p,q]=role?[reader,author]:[author,reader]
 const id=base+role
 exchange(209+(topic-208)%20,at,p,q)
 // Only the recipient has read a new reply.
 assert(!find(q,base+1-role,at))
 const latest=p.life.memories.find(m=>m.step===0)
 latest.other=stranger.id
 assert(!find(p,id,at))
 latest.other=q.id
 latest.at--
 assert(!find(p,id,at))
 latest.at++
 assert(!find(p,id,at+day))
 assert(find(p,id,at+day-1))
 const post=author.life.posts[topic]
 post.index++
 assert(!find(p,id,at))
 post.index--
 const e=find(p,id,at)
 assert.equal(e.other,q.id)
 assert.deepEqual(e.source,{topic,index:topic-209})
 applyScene(e,p,people,{minute:at})
 assert.deepEqual(p.life.memories[0],{topic,index:topic-209,number:id,other:q.id,step:4,at})
 assert(!find(p,id,at+1))
}
console.log('12집 40건 · 교류 상대, 읽기, 30일과 하루 경계, 두 시점, 원글, 기억과 중복 확인')
