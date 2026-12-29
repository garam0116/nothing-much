import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {parseScenes,latestVolume,life,prepare,candidates,applyScene} from './daily.mjs'

const books=Array.from({length:latestVolume},(_,i)=>readFileSync(new URL('../daily-events-'+String(i+1).padStart(3,'0')+'.md',import.meta.url),'utf8'))
const scenes=parseScenes(...books)
const last=996+(latestVolume-13)*72
assert.equal(Object.keys(scenes).length,last)
const page=books[13]
for(const bad of [page.replace('| 997 |','| 998 |'),page.replace('| 998 | 997','| 998 | 996'),
 page.replace('| 1 |','| 0 |'),page.replace('조건 · 언제나','조건 · 흐림'),
 page.replace(scenes[998].text,scenes[996].text),page.replace(scenes[998].text,''),
 page.replace(scenes[999].text,'{이름}.'),page.split('| 1000 |')[0]]){
 assert.throws(()=>parseScenes(...books.slice(0,13),bad),/14집/)
}
const person=id=>({id,home:'서울, 대한민국',name:'사람'+id,life:life()})
const people=[person(0),person(1)]
const [p,q]=people
function choices(who,minute,extra={}){
 return candidates(scenes,who,people,{minute,hour:9,...extra})
}
const open={비:{rain:true},'비 온 뒤':{afterRain:true},주말:{weekend:true},밤:{hour:20},아침:{hour:5},언제나:{}}
const closed={비:{afterRain:true},'비 온 뒤':{rain:true},주말:{weekend:false},밤:{hour:19},아침:{hour:11}}
const firstRegistration=candidates(scenes,p,[],{minute:0,hour:9})
assert(firstRegistration.length&&firstRegistration.every(e=>Number.isFinite(e.weight)&&e.weight>0))
for(const [axis,high,low] of [['plan',3157,3229],['approach',3301,3445],['emotion',3373,3517]]){
 for(const level of [1,3,5]){
  p[axis]=level
  const options=choices(p,0)
  const w=n=>options.find(e=>+e.number===n).weight
  assert.equal(Math.sign(w(high)-w(low)),Math.sign(level-3))
  assert(w(high)>0&&w(low)>0)
 }
 delete p[axis]
}
const initial=choices(p,0)
const weight=(list,story)=>list.filter(e=>(+e.number>=997)===story).reduce((sum,e)=>sum+e.weight,0)
assert(Math.abs(weight(initial,true)/weight(initial,false)-.25/Math.sqrt(2))<1e-10)
applyScene(initial.find(e=>e.number==='997'),p,people,{minute:0})
const auto=choices(p,1,{stepMinutes:2})
assert(Math.abs(weight(auto,true)/weight(auto,false)-.01/120/Math.sqrt(2))<1e-10)
p.life=life()
p.favorite='생활'
const weighted=choices(p,0)
const findWeight=n=>weighted.find(e=>+e.number===n).weight
assert(Math.abs(findWeight(997)/findWeight(1069)-1.5)<1e-10)
for(const [hour,morning,night] of [[4,false,true],[5,true,false],[10,true,false],[11,false,false],[19,false,false],[20,false,true]]){
 const offered=choices(p,0,{hour}).map(e=>scenes[e.number].condition)
 assert.equal(offered.includes('아침'),morning)
 assert.equal(offered.includes('밤'),night)
}
for(let first=997;first<=last;first+=6){
 p.life=life()
 q.life=life()
 let at=7
 for(let n=first;n<first+6;n++){
  const {condition,delay,text}=scenes[n]
  const find=(who,time,extra=open[condition])=>choices(who,time,extra).find(e=>+e.number===n)
  const {topic,action}=scenes[n]
  if(action){
   const [author,reader]=action==='댓글'?[q,p]:[p,q]
   assert(!find(p,at))
   const publish=choices(author,0).find(e=>+e.number===topic)
   applyScene(publish,author,people,{minute:0})
   const post=author.life.posts[topic]
   assert(!find(p,at))
   post.index=0
   assert.equal(!!find(p,at),action==='게시')
   prepare(reader,people,{minute:1,read:true,listen:true,viewPhoto:true})
   const reply=choices(reader,2).find(e=>+e.number===topic+20)
   applyScene(reply,reader,people,{minute:2})
   assert.equal(!!find(p,at),action!=='열람')
   prepare(author,people,{minute:3,read:true})
   assert(find(p,at))
   assert(!find(q,at))
   if(action!=='게시'){
    post.index=1
    assert(!find(p,at))
    post.index=0
    post.readers.clear()
    assert(!find(p,at))
    post.readers.add(reader.id)
   }
  }
  if(scenes[n].requires){
   const [left,right]=scenes[n].requires
   for(const [a,b] of [[left,right],[right,left]]){
    p.life=life()
    q.life=life()
    assert(!find(p,at))
    applyScene({number:String(a)},p,people,{minute:0})
    applyScene({number:String(b)},q,people,{minute:0})
    assert(!find(p,at))
    assert(!find(q,at))
    applyScene({number:String(b)},p,people,{minute:1})
    assert(find(p,at))
   }
  }
  if(delay){
   at+=delay*1440
   assert(!find(p,at-1))
   assert(!find(q,at))
  }
  if(closed[condition])assert(!find(p,at,closed[condition]))
  const event=find(p,at)
  assert.equal(event.text,text)
  assert(event.weight>0&&event.other===undefined)
  const memories=structuredClone(p.life.memories)
  applyScene(event,p,people,{minute:at})
  assert(!find(p,at+365*1440))
  assert.equal(p.life.firstDay[n],at/1440)
  assert.deepEqual(p.life.memories,memories)
 }
}
console.log('14~'+latestVolume+'집 '+(last-996)+'건 · 게시·댓글·열람, 모든 경로, 인물 분리, 시간·날씨, 비중, 최소 간격, 한 번 등장, 잘못된 원고 거부 확인')
