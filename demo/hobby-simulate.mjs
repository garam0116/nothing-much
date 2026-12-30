import assert from 'node:assert/strict'
import {personalEpisode,life} from './daily.mjs'

console.log('# 취미가 일상으로 이어지는 시간\n')
console.log('케임브리지(영국)에서 90일간 각 1,000명씩 독립적으로 관찰했습니다. 시드 1~1000으로 등록 시점부터 240분마다 개인 소식만 판정했습니다. 상세 설정은 손재주, 절약형, 나누기, 개인전, 영어를 함께 지정했습니다. 일수는 등록 후 지난 시간이며 중앙값과 90백분위는 해당 장면을 본 사람 기준입니다.\n')
console.log('| 설정 | 취미 획득 | 획득 중앙값(일) | 획득 90백분위(일) | 첫 장면 | 첫 장면 중앙값(일) | 후속 완료 | 한 달 뒤 이야기 완료 | 획득→첫 장면 중앙값(일) |')
console.log('|---|---|---|---|---|---|---|---|---|')
function percentile(values,q=.5){
 values.sort((a,b)=>a-b)
 return (values[Math.ceil(values.length*q)-1]/1440).toFixed(1)
}
const reasons=[],distribution=[]
const names=['독서','기타','작곡','요리','사진','그림','자전거','운동']
for(const label of ['기본','상세','서점·음악']){
 const counts=new Map()
 const found=[],started=[],waits=[]
 let finished=0,revisited=0
 const delays={pending:0,rest:0,other:0,miss:0,start:0}
 for(let seed=1;seed<=1000;seed++){
  let n=seed,at,next
  const random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)
  const p={home:'케임브리지, 영국',life:life(),joined:0}
  if(label==='서점·음악')Object.assign(p,{job:'서점 직원',skill:'연주',talent:'음악'})
  if(label==='상세')Object.assign(p,{talent:'손재주',spending:'절약형',priority:'나누기',dream:'개인전',language:'영어'})
  for(let t=0;t<=90*1440;t+=240){
   const waiting=at!=null&&!next
   const reserved=!!p.life.pendingEpisode
   const resting=t-(p.life.episodeAt??-Infinity)<1440
   const text=personalEpisode(p,t,random)
   if(waiting){
    if(reserved)delays.pending++
    else if(resting)delays.rest++
    else if(!text)delays.miss++
    else if(p.life.episodeDates?.['hobby-'+p.hobbies]===t)delays.start++
    else delays.other++
   }
   if(!p.hobbies)continue
   if(at==null){
    assert(t>=1440)
    at=t
    found.push(t)
    counts.set(p.hobbies,(counts.get(p.hobbies)??0)+1)
   }
   if(p.life.episodeDates?.['hobby-'+p.hobbies]===t){
    assert(!next)
    next=p.life.pendingEpisode
    started.push(t)
    waits.push(t-at)
   }
   if(next&&t===next.due){
    assert.equal(text,next.next)
    finished++
   }
  }
  const dates=p.life.episodeDates
  if(dates?.['revisited-'+p.hobbies]!=null){
   assert(dates['return-'+p.hobbies]-dates['finished-'+p.hobbies]>=43200)
   revisited++
  }
 }
 assert.equal(delays.start,started.length)
 if(started.length===1000)assert.equal(Object.values(delays).reduce((a,b)=>a+b)*240,waits.reduce((a,b)=>a+b))
 distribution.push([label,...names.map(name=>counts.get(name)??0)])
 reasons.push('| '+[label,...[delays.pending,delays.rest,delays.miss,delays.other,delays.start].map(n=>(n/6/found.length).toFixed(2)),(Object.values(delays).reduce((a,b)=>a+b)/6/found.length).toFixed(2)].join(' | ')+' |')
 console.log('| '+[label,found.length,percentile(found),percentile(found,.9),started.length,percentile(started),finished,revisited,percentile(waits)].join(' | ')+' |')
}
console.log('\n## 획득부터 첫 장면까지의 평균 일수\n\n획득 다음 판정부터 첫 장면까지 각 4시간을 한 번만 셉니다. 예약에는 다른 이야기의 후속 장면을 받는 시점도 포함합니다. 휴식은 직전 소식 이후의 대기, 미발생은 추첨 자체가 열리지 않은 때입니다. 다른 주제가 뽑히면 이후의 예약과 휴식도 길어질 수 있습니다.\n')
console.log('| 설정 | 예약 | 휴식 | 미발생 | 다른 주제 당첨 | 취미 당첨 | 합계 |\n|---|---|---|---|---|---|---|')
console.log(reasons.join('\n'))
console.log('\n## 취미별 인원\n\n서점·음악은 서점 직원에 특기 연주와 재능 음악을 함께 지정했습니다. 독서·기타·작곡은 각각 2/11, 나머지는 각각 1/11이 기대 비율입니다.\n')
console.log('| 설정 | '+names.join(' | ')+' |')
console.log('|---|'+ '---|'.repeat(names.length))
for(const row of distribution)console.log('| '+row.join(' | ')+' |')
console.log('\n재현 명령은 `node demo/hobby-simulate.mjs`입니다.')
