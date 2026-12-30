import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {findPlaces,cityInfo} from '../phase1/locations.mjs'
import {lifeEpisodes,spendingMoney,livingFields} from '../phase1/living.mjs'
import {hobbyArchive,personalEpisode,zoneFor,localClock,life,context,parseScenes,candidates,applyScene,latestVolume} from './daily.mjs'
const scenes=parseScenes(...Array.from({length:latestVolume},(_,i)=>readFileSync('daily-events-'+String(i+1).padStart(3,'0')+'.md','utf8')))
const home='케임브리지, 영국'
assert.equal(findPlaces('Cambridge')[0],home)
assert.equal(findPlaces('영국 케임브리지')[0],home)
assert.equal(findPlaces('케임브리지').length,7)
assert.ok(cityInfo.size>69000)
assert.equal(zoneFor(home),'Europe/London')
assert.equal(zoneFor(findPlaces('Cambridge MA 미국').find(x=>x.includes('매사추세츠'))),'America/New_York')
assert.equal(localClock(home,0).time,'14:14')
assert.equal(localClock('직접, 입력',0,'Asia/Seoul').time,'22:14')
const person={id:0,home,life:life(),assets:'부유',age:22,priority:'오래 쓰기',talent:'손재주'}
const first=personalEpisode(person,0,()=>0)
assert.match(first,/패치/)
const restored=JSON.parse(JSON.stringify(person))
restored.assets='빠듯'
assert.equal(personalEpisode(restored,1439),undefined)
assert.match(personalEpisode(restored,1440),/뒷바퀴/)
assert.equal(personalEpisode(restored,1441,()=>.5),undefined)
assert.match(lifeEpisodes({assets:'빠듯'})[0].text,/끌고/)
assert.match(lifeEpisodes({assets:'부유'})[0].text,/출장/)
assert.match(lifeEpisodes({assets:'부유',allowance:'적음'})[0].text,/끌고/)
assert.equal(lifeEpisodes({'지난 일·비밀·꿈':'비밀','자산':'부유'}).length,0)
assert.equal(lifeEpisodes({age:17,ideal:'다정한 사람'}).length,0)
for(const [key,,opts] of Object.values(livingFields).flat()){
 if(['job','hobbies'].includes(key))continue
 for(const option of (opts??'예시').split('|')){
  const list=lifeEpisodes({age:20,[key]:option})
  assert(list.some(e=>e.fields.includes(key)&&typeof e.next==='string'),key+' '+option)
 }
}
const list=p=>candidates(scenes,p,[p],context(p,0,()=>0))
const hasGuitar=p=>list(p).find(e=>+e.number===31)
assert(!hasGuitar({...person,assets:'빠듯'}))
const buy=hasGuitar(person)
assert(buy)
const before=spendingMoney(person)
applyScene(buy,person,[person],context(person,0,()=>0))
assert.equal(spendingMoney(person),before-50)
assert.equal(spendingMoney(person,43200),before)
assert(!hasGuitar(person))
person.life.practice=1
assert(list({...person,talent:'음악'}).some(e=>+e.number===34))
assert(!list(person).some(e=>+e.number===34))
for(const [city,season] of [['시드니, 호주','겨울'],['런던, 영국','여름']]){
 assert.match(personalEpisode({home:city,life:life()},0,()=>0),new RegExp(season))
}
console.log('도시, 생활 설정, 자산·소지품, 연습, 계절, 후속 소식 OK')

const newcomer={joined:360,life:life()}
assert(!Object.values(livingFields).flat().some(([key])=>key==='hobbies'))
assert.equal(personalEpisode(newcomer,1799,()=>0),undefined)
assert.equal(personalEpisode(newcomer,1800,()=>.2),undefined)
const saved=JSON.parse(JSON.stringify(newcomer))
assert.equal(personalEpisode(saved,1801,()=>0),undefined)
assert.match(personalEpisode(saved,3240,()=>0),/독서/)
assert.equal(saved.hobbies,'독서')
personalEpisode(saved,4680,()=>.1)
assert.equal(saved.hobbies,'독서')
const legacy={life:life(),hobbies:'사진'}
personalEpisode(legacy,1440,()=>0)
assert.equal(legacy.hobbies,'사진')
const winter=Date.UTC(2026,11,31,15,30)
assert.equal(localClock(home,0,'',winter).time,'15:30')
assert.equal(context({home:'서울, 대한민국'},0,()=>0,winter).hour,0)
assert.match(personalEpisode({home:'런던, 영국',life:life()},0,()=>0,winter),/겨울/)
console.log('취미 자동 등록, 중복 방지, 기존 취미 보존, 새 시작 시각 OK')

const acquired=new Set()
for(let i=0;i<8;i++){
 const p={joined:0,life:life()}
 const draws=[0,(i+.5)/8]
 personalEpisode(p,1440,()=>draws.shift())
 acquired.add(p.hobbies)
 const row=lifeEpisodes(p).find(r=>r.key==='hobby-'+p.hobbies)
 assert(row)
 assert.equal(personalEpisode(p,1680,()=>0),row.text)
 const restored=JSON.parse(JSON.stringify(p))
 assert.equal(personalEpisode(restored,3119,()=>0),undefined)
 assert.equal(personalEpisode(restored,3120,()=>0),row.next)
 assert(!lifeEpisodes(restored,90000).some(r=>r.key===row.key))
 assert.equal(hobbyArchive(restored.life,3120)[0].entries.length,3)
 const due=3120+30*1440
 const retry='return-'+p.hobbies
 assert(!lifeEpisodes(restored,due-1).some(r=>r.key===retry))
 assert(!lifeEpisodes({...restored,hobbies:''},due).some(r=>r.key===retry))
 const later=lifeEpisodes(restored,due).find(r=>r.key===retry)
 assert(later)
 assert.equal(personalEpisode(restored,due,()=>0),later.text)
 const resumed=JSON.parse(JSON.stringify(restored))
 assert.equal(hobbyArchive(resumed.life,due)[0].entries.length,4)
 assert.equal(personalEpisode(resumed,due+1500,()=>0),later.next)
 const archive=hobbyArchive(resumed.life,due+1500)[0].entries
 assert.deepEqual(archive.map(e=>e.minute),[1440,1680,3120,due,due+1500])
 assert.equal(new Set(archive.map(e=>e.text)).size,5)
 assert(!lifeEpisodes(resumed,due+99999).some(r=>r.key===retry))
}
assert.equal(acquired.size,8)
assert.equal(lifeEpisodes({hobbies:['사진','독서']}).filter(r=>r.key.startsWith('hobby-')).length,2)
console.log('여덟 취미의 첫 장면, 복원 후 후속 시각, 장기 중복 방지 OK')

const busy={life:life(),joined:0,priority:'나누기',dream:'개인전',language:'영어'}
const firstDream=personalEpisode(busy,0,()=>.99)
assert.match(firstDream,/개인전/)
const promised={...busy.life.pendingEpisode}
assert.match(personalEpisode(busy,1440,()=>0),/독서/)
assert.deepEqual(busy.life.pendingEpisode,promised)
assert.equal(personalEpisode(busy,promised.due,()=>0),promised.next)
assert.equal(personalEpisode(busy,promised.due+1439,()=>0),undefined)
assert.equal(personalEpisode(busy,promised.due+1440,()=>.99),undefined)
assert.match(personalEpisode(busy,promised.due+1680,()=>0),/책갈피/)
assert.match(personalEpisode(busy,promised.due+3120,()=>0),/바지/)
assert.match(personalEpisode(busy,promised.due+4560,()=>0),/패치/)
console.log('기존 예약과 휴식, 취미 우선 배정, 다른 생활 주제로 복귀 OK')

for(const q of ['Cambridge UK','Cambridge, UK','UK Cambridge','Cambridge, United Kingdom','케임브리지，영국']){
 assert.equal(findPlaces(q)[0],home,q)
}
assert.deepEqual(findPlaces('London').slice(0,2),['런던, 영국','런던, 캐나다'])
assert.equal(findPlaces('런던, 캐나다')[0],'런던, 캐나다')
for(const label of findPlaces('Cambridge'))assert.deepEqual(findPlaces(label),[label])
assert.equal(findPlaces('Cambridge MA, USA')[0],'케임브리지 (매사추세츠), 미국')
console.log('국가 별칭, 동명 도시 순서, 행정구역이 붙은 표시명 재검색 OK')

function firstHobby(profile,roll){
 const p={...profile,life:life()}
 const draws=[0,roll]
 const text=personalEpisode(p,1440,()=>draws.shift())
 assert.match(text,/취미가 됐습니다/)
 assert.deepEqual(hobbyArchive(JSON.parse(JSON.stringify(p.life)),1440)[0].entries,[{minute:1440,text}])
 return [p.hobbies,text]
}
const openings=new Set()
for(let i=0;i<24;i++){
 const [name,text]=firstHobby({},(i+.5)/24)
 assert.equal(name,[...acquired][Math.floor(i/3)])
 openings.add(text)
}
assert.equal(openings.size,24)
for(const [profile,extra] of [
 [{job:'서점 직원',talent:'언어'},['독서']],
 [{skill:'연주',talent:'음악'},['기타','작곡']],
 [{job:'제과점 직원',skill:'요리'},['요리']],
 [{skill:'그림',talent:'그림'},['그림']],
 [{skill:'수리'},['자전거']]
]){
 const tickets=[...acquired,...extra]
 tickets.forEach((expected,i)=>assert.equal(firstHobby(profile,(i+.5)/tickets.length)[0],expected))
}
console.log('취미 계기 24편, 저장 복원, 설정 중복 가중 방지 OK')
