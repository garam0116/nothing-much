import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {parseScenes,life,candidates,prepare,applyScene} from './daily.mjs'
const volumes=Array.from({length:10},(_,i)=>readFileSync(new URL('../daily-events-'+String(i+1).padStart(3,'0')+'.md',import.meta.url),'utf8'))
const book=parseScenes(...volumes)
const draft=volumes.pop()
for(const broken of [draft.replace('| 209 |','| 210 |'),draft.replace('| 846 |','| 845 |'),
 draft.replace(book[884].text,book[845].text),draft.split('| 228 |')[0]]){
 assert.throws(()=>parseScenes(...volumes,broken),/10집/)
}
const month=30*1440
for(let topic=209;topic<=228;topic++){
 const people=[0,1,2].map(id=>({id,name:'하늘'+id,home:'도쿄, 일본',life:life()}))
 const [author,reader,stranger]=people
 const find=(p,id,minute)=>candidates(book,p,people,{minute,hour:10}).find(e=>+e.number===id)
 applyScene(find(author,topic,0),author,people,{minute:0})
 const post=author.life.posts[topic]
 post.index=topic-209
 prepare(reader,people,{minute:1,read:true})
 if(post.media!=='-')assert(!find(reader,topic+20,1))
 prepare(reader,people,{minute:2,read:true,listen:true,viewPhoto:true})
 applyScene(find(reader,topic+20,2),reader,people,{minute:2})
 const base=845+2*(topic-209)
 assert(!find(author,base,month+10))
 prepare(author,people,{minute:10,read:true})
 for(const [p,id,start,q] of [[reader,base+1,2,author],[author,base,10,reader]]){
  const at=month+start
  assert(!find(p,id,at-1))
  assert(!find(stranger,id,at))
  const e=find(p,id,at)
  assert.equal(e.other,q.id)
  assert.deepEqual(e.source,{topic,index:post.index})
  for(const [key,value] of [['reply',2],['index',99],['media','잘못된 첨부'],['readers',new Set()]]){
   const original=post[key]
   post[key]=value
   assert(!find(p,id,at))
   post[key]=original
  }
  p.life.memories.unshift({...p.life.memories[0],at:start+1,topic:369})
  assert(!find(p,id,at+month))
  p.life.memories.shift()
  applyScene(e,p,people,{minute:at})
  const m=p.life.memories[0]
  assert.deepEqual(m,{topic,index:post.index,number:id,other:q.id,step:4,at})
  assert(!find(p,id,at+month))
 }
}
console.log('10집 40건 · 첨부, 열람, 시점, 상대, 원글, 30일, 추가 교류, 개인 기억 및 중복 확인')
