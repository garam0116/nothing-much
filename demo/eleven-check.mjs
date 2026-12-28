import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {parseScenes,life,candidates,prepare,applyScene} from './daily.mjs'
const volumes=Array.from({length:11},(_,i)=>readFileSync(new URL('../daily-events-'+String(i+1).padStart(3,'0')+'.md',import.meta.url),'utf8'))
const book=parseScenes(...volumes)
const draft=volumes.pop()
for(const broken of [draft.replace('| 209 |','| 210 |'),draft.replace('| 886 |','| 885 |'),
 draft.replace(book[924].text,book[845].text),draft.split('| 228 |')[0]]){
 assert.throws(()=>parseScenes(...volumes,broken),/11집/)
}
const day=1440
for(let topic=209;topic<=228;topic++){
 const people=[0,1,2].map(id=>({id,name:'하늘'+id,home:'도쿄, 일본',life:life()}))
 const [author,reader,stranger]=people
 const find=(p,id,minute)=>candidates(book,p,people,{minute,hour:10}).find(e=>+e.number===id)
 function exchange(n,minute){
  applyScene(find(author,n,minute),author,people,{minute})
  author.life.posts[n].index=n-209
  prepare(reader,people,{minute,read:true,listen:true,viewPhoto:true})
  applyScene(find(reader,n+20,minute),reader,people,{minute})
  prepare(author,people,{minute,read:true})
 }
 const base=885+2*(topic-209),at=14*day
 exchange(topic,0)
 exchange(209+(topic-208)%20,day)
 assert(!find(author,base,at))
 exchange(209+(topic-207)%20,at)
 for(const [p,id,q] of [[author,base,reader],[reader,base+1,author]]){
  const latest=p.life.memories[0]
  latest.other=stranger.id
  assert(!find(p,id,at))
  latest.other=q.id
  latest.at++
  assert(!find(p,id,at+1))
  latest.at--
  assert(!find(p,id,at+7*day))
  assert(find(p,id,at+7*day-1))
  const post=author.life.posts[topic]
  post.readers.clear()
  assert(!find(p,id,at))
  post.readers.add(reader.id)
  const e=find(p,id,at)
  assert.equal(e.other,q.id)
  assert.deepEqual(e.source,{topic,index:topic-209})
  applyScene(e,p,people,{minute:at})
  assert.deepEqual(p.life.memories[0],{topic,index:topic-209,number:id,other:q.id,step:4,at})
  assert(!find(p,id,at+1))
 }
}
console.log('11집 40건 · 교류 횟수, 14일과 7일 경계, 두 시점, 원글, 상대, 기억과 중복 확인')
