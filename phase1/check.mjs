// node phase1/check.mjs
import {findPlaces,countryName} from './locations.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {judge,conditions,labels,evening} from './rules.mjs'
const read = path => readFileSync(new URL(path,import.meta.url),'utf8')
const original=read('../daily-events-001.md')
const specs=read("events.md")
const base={stock:true,guitar:'no',wallet:15000,price:10000,days:30}
const play={guitar:'yes',practice:true,cool:false}
const pair={pair:true,visible:true,listened:true}
const first={...pair,first:true}
const cases={
 '031':base,'032':{...play,pick:true},'033':play,'034':{...play,ready:true,finished:false},
 '035':{take:true,sigh:true},'071':{take:true,edited:true,debuted:false},
 '072':{...pair,first:false},'073':{...first,read:true,saved:false},
 '085':{...first,open:true,asked:false},'086':{pair:true,asked:true,recorded:true,unpublished:true,sent:false},
 '092':{...play,saved:true,slump:true},'098':{sent:true,playable:true,rain:true,morning:true,cool:false}
}
assert.deepEqual([...Object.keys(conditions)],Object.keys(cases))
let n=0
function test(id,patch,expected){
 const actual=judge(id,{...cases[id],...patch})
 assert.equal(actual.weight,expected,JSON.stringify({id,patch,actual}))
 n++
}
for(const id in cases){
 assert.equal(original.split('\n').filter(l=>l.startsWith('| '+id+' |')).length,1)
 assert.ok(specs.includes('| '+id+' '))
 test(id,{},1)
 for(const token of conditions[id].split(' ')){
  const key=token.replace('!','')
  assert.ok(labels[key])
  test(id,{[key]:token.startsWith('!')},0)
  test(id,{[key]:null},0)
 }
 if(['032','033','034','092'].includes(id))test(id,{guitar:'no'},0)
}
for(const [change,value] of [
 [{values:'절약'},.5],[{guitar:'yes'},0],[{guitar:''},0],[{wallet:0},0],[{wallet:''},0],
 [{wallet:10000},1],[{wallet:9999},0],[{days:29},0],[{recent:true},.5]
])test('031',change,value)
for(const id of ['072','085']){
 test(id,{initiates:true},2)
 test(id,{hesitates:true},.5)
 test(id,{initiates:true,hesitates:true},1)
 test(id,{initiates:true,pair:false},0)
}
const sample={name:'민수',home:'서울'}
const choices=(patch={},state=cases['072'])=>evening({...sample,...patch},state)
const share=(patch,id)=>choices(patch).find(x=>x.id===id)?.share||0
assert.equal(share({},'023'),.25)
assert.equal(share({orderly:true},'023'),.4)
assert.equal(share({orderly:true,hobbies:'독서',job:'서점 직원',dislikes:'빵'},'023'),4/7)
assert.equal(share({initiates:true,hobbies:'기타',likes:'빵'},'072'),.25)
assert.equal(share({initiates:true},'072'),.4)
assert.equal(share({likes:'빵',dislikes:'빵'},'006'),0)
assert.equal(share({birthday:'04-03'},'birthday'),.2)
assert.equal(share({birthday:'04-30'},'birthday'),0)
assert.equal(share({job:'서점 직원'},'bookshop'),.2)
assert.equal(share({job:'학생'},'bookshop'),0)
assert.deepEqual(choices({secret:'빵, 기타',gender:'여성',blood:'A'}),choices())
assert.ok(choices({style:'반말'}).find(x=>x.id==='072').text.includes('들었어요.'))
assert.ok(choices({style:'반말'},{...cases['072'],mutualInformal:true}).find(x=>x.id==='072').text.includes('들었어.'))
assert.equal(share({style:'반말'},'072'),.25)
assert.ok(!choices({initiates:true},first).some(x=>x.id==='072'))
assert.deepEqual(choices({home:''}),[])
assert.notEqual(judge('031',{...base,wallet:''}).reason,judge('031',{...base,wallet:0}).reason)
const comments=new Map([['post1','robin']])
for(const post of ['post1','post2'])test('072',{first:comments.has(post)},post==='post1'?0:1)
test('073',{read:false},0)
test('085',{read:false,saved:false,rain:false},1)
test('092',{saved:false},0)
test('092',{visible:false,pair:false},1)
test('098',{pair:false},1)
assert.equal(share({hobbies:['독서','독서']},'023'),.4)
assert.equal(share({hobbies:['기타','작곡']},'030'),3/7)
assert.equal(share({hobbies:['작곡']},'007'),1/7)
assert.equal(share({hobbies:['요리']},'013'),2/6)
assert.equal(share({likes:['빵']},'006'),.4)
assert.equal(share({dislikes:['빵']},'006'),0)
assert.equal(share({job:'제과점 직원'},'bakery'),.2)
assert.equal(share({job:'회사원'},'office'),.2)
for(const item of choices({hobbies:['요리','작곡']})){
 if(['007','013'].includes(item.id))assert.ok(original.includes(item.text.slice(4)))
}
for(const query of ['도쿄','일본','tok','東京','도쿄, 일본','Tokyo Japan']){
 assert.equal(findPlaces(query)[0],'도쿄, 일본')
}
assert.deepEqual(findPlaces('런던').slice(0,2).sort(),['런던, 영국','런던, 캐나다'])
assert.deepEqual(findPlaces('없는도시'),[])
const settings={approach:2,emotion:2,plan:4,visit:3,reply:3,write:3}
for(const id of ['browse','post','072'])assert.equal(share({...settings,visit:1},id),0)
assert.equal(share({...settings,reply:1},'072'),0)
assert.equal(share({...settings,write:1},'post'),0)
assert.ok(share({...settings,reply:5},'072')>share(settings,'072'))
for(const id of ['birthday','height','education','nationality'])assert.equal(share({},id),0)
const scene=(patch,id)=>choices(patch).find(x=>x.id===id)
const leap={birthday:'2-29',today:'2-29',age:'17'}
assert.equal(share({...leap,today:'2-28'},'birthday'),0)
assert.match(scene({...leap,aging:true},'birthday').text,/18세/)
assert.doesNotMatch(scene(leap,'birthday').text,/18세/)
assert.match(scene({height:167.9},'height').text,/발판/)
assert.doesNotMatch(scene({height:168},'height').text,/발판/)
assert.ok(share({education:'대학교 재학'},'education')>share({education:'대학교 졸업'},'education'))
assert.match(scene({education:'대학교 휴학'},'education').text,/알람/)
assert.equal(countryName('한국'),'대한민국')
assert.equal(countryName('Japan'),'일본')
const citizen={home:'도쿄, 일본',nationality:'일본'}
assert.match(scene(citizen,'nationality').text,/여권/)
assert.match(scene({...citizen,nationality:'대한민국'},'nationality').text,/재외공관/)
console.log('12개 사건, 판정 '+n+'건 및 프로필 선택·원고 확인 완료')
