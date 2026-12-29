import assert from 'node:assert/strict'
import {personalEpisode,life} from './daily.mjs'

console.log('# 취미가 일상으로 이어지는 시간\n')
console.log('케임브리지(영국)에서 90일간 각 1,000명씩 독립적으로 관찰했습니다. 시드 1~1000으로 등록 시점부터 240분마다 개인 소식만 판정했습니다. 상세 설정은 손재주, 절약형, 나누기, 개인전, 영어를 함께 지정했습니다. 일수는 등록 후 지난 시간이며 중앙값과 90백분위는 해당 장면을 본 사람 기준입니다.\n')
console.log('| 설정 | 취미 획득 | 획득 중앙값(일) | 획득 90백분위(일) | 첫 장면 | 첫 장면 중앙값(일) | 후속 완료 | 획득→첫 장면 중앙값(일) |')
console.log('|---|---|---|---|---|---|---|---|')
function percentile(values,q=.5){
 values.sort((a,b)=>a-b)
 return (values[Math.ceil(values.length*q)-1]/1440).toFixed(1)
}
for(const detailed of [false,true]){
 const found=[],started=[],waits=[]
 let finished=0
 for(let seed=1;seed<=1000;seed++){
  let n=seed,at,next
  const random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)
  const p={home:'케임브리지, 영국',life:life(),joined:0}
  if(detailed)Object.assign(p,{talent:'손재주',spending:'절약형',priority:'나누기',dream:'개인전',language:'영어'})
  for(let t=0;t<=90*1440;t+=240){
   const text=personalEpisode(p,t,random)
   if(!p.hobbies)continue
   if(at==null){
    assert(t>=1440)
    at=t
    found.push(t)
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
 }
 console.log('| '+[detailed?'상세':'기본',found.length,percentile(found),percentile(found,.9),started.length,percentile(started),finished,percentile(waits)].join(' | ')+' |')
}
console.log('\n재현 명령은 `node demo/hobby-simulate.mjs`입니다.')
