import {cityInfo} from '../phase1/locations.mjs'
import {hobbyStories,hobbyReturns,lifeEpisodes,spendingMoney,profileAffinity} from '../phase1/living.mjs'
import {judge} from '../phase1/rules.mjs'

export const latestVolume=55

const storyTraits=new Map([
 ['계획적',['plan',1]],['즉흥적',['plan',-1]],
 ['먼저 인사',['approach',1]],['기다림',['approach',-1]],
 ['솔직하게',['emotion',1]],['담담하게',['emotion',-1]]
])

// Preserve the manuscript IDs. Only the opening subject is rendered by the UI.
export function parseScenes(source,volumeTwo,volumeThree,fourth,fifth,sixth,seventh,eighth,ninth,tenth,eleventh,twelfth,thirteenth,...collections){
 const scenes={}
 for(const line of source.split('\n')){
  const [,id,,sentence]=line.split('|').map(s=>s.trim())
  if(!/^\d{3}$/.test(id))continue
  const text=sentence.replace(/^(유이가|민수가|로빈이|유이와|로빈과) /,'')
  if(!text||text===sentence||scenes[id])throw Error('원고 확인 '+id)
  scenes[id]=text
 }
 for(let n=1;n<=100;n++)if(!scenes[sceneId(n)])throw Error('원고 누락 '+n)
 if(Object.keys(scenes).length!==100)throw Error('원고 수 확인')
 if(volumeTwo!==undefined){
  const texts=new Set(Object.values(scenes))
  const [personal,board='']=(volumeThree??'').split('## 공개 글과 답글')
  let next=101
  for(const line of [volumeTwo,personal].join('\n').split('\n')){
   const [,id,when,text,parent,delay]=line.split('|').map(s=>s.trim())
   if(!/^\d+$/.test(id))continue
   if(id!==sceneId(next++)||!['아침','외출','집','부엌','밤'].includes(when)
    ||!text||texts.has(text)||!text.endsWith('.')
    ||(parent==='-'?delay!=='-':!scenes[parent]||!/^\d+$/.test(delay)||+delay<1))
    throw Error('일상 원고 확인 '+id)
   texts.add(text)
   scenes[id]={when,text,parent:parent==='-'?null:+parent,delay:+delay||0}
  }
  if(next!==(volumeThree?209:149))throw Error('일상 번호 확인')
  if(volumeThree){
   for(const line of board.split('\n')){
    const [,id,title,media,body,reply,quote]=line.split('|').map(s=>s.trim())
    if(!/^\d+$/.test(id))continue
    if(+id!==next++||+reply!==+id+20||!title||!['-','사진','녹음'].includes(media)
     ||!body||!quote||texts.has(body)||texts.has(quote))throw Error('게시판 원고 확인 '+id)
    texts.add(body);texts.add(quote)
    scenes[id]={title,media,body,text:'자유게시판에 ‘'+title+'’ 글을 올렸습니다.'}
    scenes[reply]={parent:+id,quote,text:'‘'+title+'’ 글에 댓글을 남겼습니다. “'+quote+'”'}
   }
   if(next!==229)throw Error('게시판 번호 확인')
  }
 }
 if(fourth!==undefined){
  if(!scenes[248])throw Error('3집 필요')
  let next=249
  const seen=new Set(Object.values(scenes).map(e=>e.text??e))
  for(const line of fourth.split('\n')){
   const [,id,when,text,parent,delay,body]=line.split('|').map(x=>x.trim())
   if(!/^\d+$/.test(id))continue
   const n=+id, social=n>=369, step=(n-369)%4
   const follow=social?step!==0:n%2===0
   if(id!==String(next++)||seen.has(text)||!text?.endsWith('.')||
    (social?when!==['글','댓글','캡처','회상'][step]:!['아침','밤','부엌','집','외출'].includes(when))||
    (follow?+parent!==n-1||!/^\d+$/.test(delay)||(+delay===0)!==(social&&step<3):parent!=='-'||delay!=='-')||
    !body||(body!=='-')!==(social&&step<2)||when==='글'&&!/‘.+’/.test(text))
    throw Error('4집 원고 확인 '+id)
   scenes[n]={when,text,parent:follow?+parent:null,delay:+delay||0,body}
   seen.add(text)
  }
  if(next!==449)throw Error('4집 번호 확인')
 }
 if(fifth!==undefined){
  let next=449
  const texts=new Set(Object.values(scenes).map(e=>e.text??e))
  for(const line of fifth.split('\n')){
   const [,id,parent,delay,text]=line.split('|').map(x=>x.trim())
   if(!/^\d+$/.test(id))continue
   const source=scenes[parent]
   if(+id!==next++||!source?.parent||(+id<469?+parent<250||+parent>368:source.when!=='회상'||+parent!==372+4*(+id-469))||
    !Number.isInteger(+delay)||+delay<30||+delay>60||!text?.endsWith('.')||texts.has(text))
    throw Error('5집 원고 확인 '+id)
   scenes[id]={parent:+parent,delay:+delay,text}
   texts.add(text)
  }
  if(next!==489)throw Error('5집 번호 확인')
 }
 if(sixth!==undefined){
  if(!scenes[488])throw Error('5집 필요')
  const texts=new Set(Object.values(scenes).map(e=>e.text??e))
  const used=new Set(Object.values(scenes).map(e=>e.parent))
  let next=489
  for(const line of sixth.split('\n')){
   const [,id,when,parent,delay,text]=line.split('|').map(x=>x.trim())
   if(!/^\d+$/.test(id))continue
   const n=+id, long=n<=528
   const valid=long
    ? when==='장기'&&+parent>=250&&+parent<=368&&+parent%2===0&&!used.has(+parent)&&+delay>=30&&+delay<=60
    : ['아침','밤','부엌','집','외출'].includes(when)&&(n%2?parent==='-'&&delay==='-':+parent===n-1&&+delay>=1)
   if(id!==String(next++)||!valid||parent!=='-'&&(!scenes[parent]||!/^\d+$/.test(delay))||
    !text?.endsWith('.')||texts.has(text)||text.includes('{'))throw Error('6집 원고 확인 '+id)
   scenes[n]={when,parent:+parent||null,delay:+delay||0,text}
   used.add(+parent)
   texts.add(text)
  }
  if(next!==569)throw Error('6집 번호 확인')
 }
 if(seventh!==undefined){
  if(!scenes[568])throw Error('6집 필요')
  let next=569
  const texts=new Set(Object.values(scenes).flatMap(e=>[e.text??e,e.body]))
  for(const line of seventh.split('\n')){
   const [,id,topic,delay,reply,text]=line.split('|').map(x=>x.trim())
   if(!/^\d+$/.test(id))continue
   if(id!==String(next++)||topic!==String(369+4*(+id-569))||scenes[topic]?.when!=='글'||
    !/^\d+$/.test(delay)||+delay<30||+delay>60||!/[.?]$/.test(reply)||texts.has(reply)||
    !text?.includes('{상대} 님')||!text.endsWith('.')||texts.has(text))throw Error('7집 원고 확인 '+id)
   scenes[id]={topic:+topic,delay:+delay,text}
   scenes[+topic+1].interestReply=reply
   texts.add(reply)
   texts.add(text)
  }
  if(next!==589)throw Error('7집 번호 확인')
 }
 if(eighth!==undefined){
  if(!scenes[588])throw Error('7집 필요')
  const texts=new Set(Object.values(scenes).map(e=>e.text??e))
  let next=589
  for(const line of eighth.split('\n')){
   if(!line.startsWith('|')||line.startsWith('| 번호')||line.startsWith('|---'))continue
   const fields=line.split('|').map(x=>x.trim())
   const [,id,topic,branch,role,text,follow,delay,after]=fields
   const offset=(next-589)%12
   if(fields.length!==10||id!==String(next)||follow!==String(next+1)||
    topic!==String(369+4*Math.floor((next-589)/12))||scenes[topic]?.when!=='글'||
    branch!==['자주','한 번','재회'][Math.floor(offset/4)]||role!==(offset%4?'댓글':'글쓴이')||
    !/^[1-9]\d*$/.test(delay)||+delay>14)throw Error('8집 원고 확인 '+next)
   for(const sentence of [text,after]){
    if(!sentence.endsWith('.')||texts.has(sentence)||/[{}]/.test(sentence.replace('{상대} 님','')))
     throw Error('8집 문장 확인 '+next)
    texts.add(sentence)
   }
   scenes[id]={topic:+topic,branch,role,text}
   scenes[follow]={topic:+topic,parent:next,delay:+delay,text:after}
   next+=2
  }
  if(next!==829)throw Error('8집 번호 확인')
 }
 function personal(volume,draft,start,sources,size){
  if(draft===undefined)return
  if(!scenes[start-1])throw Error((volume-1)+'집 필요')
  const texts=new Set(Object.values(scenes).map(s=>s.text))
  let next=start
  for(const line of draft.split('\n')){
   if(!/^\|\s*\d/.test(line))continue
   const fields=line.split('|').map(x=>x.trim())
   const [,id,parent,delay,text,end]=fields
   const offset=next-start
   const expected=offset%size?next-1:sources[offset/size]
   if(fields.length!==6||id!==String(next)||parent!==String(expected)||!scenes[parent]||end!==''||
    !/^[1-9]\d?$/.test(delay)||!text?.endsWith('.')||texts.has(text)||/[{}]/.test(text))
    throw Error(volume+'집 원고 확인 '+next)
   scenes[id]={parent:+parent,delay:+delay,text}
   texts.add(text)
   next++
  }
  if(next!==start+size*sources.length)throw Error(volume+'집 번호 확인')
 }
 personal(9,ninth,829,[266,280,310,312,495,497,505,507],2)
 for(const [volume,source,start,branch] of [[10,tenth,845,'한 번'],[11,eleventh,885,'자주'],[12,twelfth,925,'재회']]){
  if(source===undefined)continue
  if(!scenes[start-1])throw Error((volume-1)+'집 필요')
  const texts=new Set(Object.values(scenes).map(s=>s.text))
  let topic=209
  for(const line of source.split('\n')){
   if(!/^\|\s*\d/.test(line))continue
   const fields=line.split('|').map(x=>x.trim())
   if(fields.length!==7||fields[1]!==String(topic)||topic>228)throw Error(volume+'집 원글 확인 '+topic)
   for(const [step,role] of ['글쓴이','댓글'].entries()){
    const id=start+2*(topic-209)+step,text=fields[3+2*step]
    if(fields[2+2*step]!==String(id)||!text.endsWith('.')||texts.has(text)||/[{}]/.test(text))
     throw Error(volume+'집 원고 확인 '+id)
    scenes[id]={topic,role,branch,text}
    texts.add(text)
   }
   topic++
  }
  if(topic!==229)throw Error(volume+'집 번호 확인')
 }
 personal(13,thirteenth,965,[830,832,834,836,838,840,842,844],4)
 if(collections.length){
  if(!scenes[996])throw Error('13집 필요')
  const texts=new Set(Object.values(scenes).flatMap(s=>[s.text??s,s.body]))
  let next=997
  for(const [i,draft] of collections.entries()){
   const volume=i+14
   const fail=()=>{throw Error(volume+'집 원고 확인 '+next)}
   const subject=draft?.match(/^관심사 · (생활|음식|여행|문화|자연)\r?$/m)?.[1]
   const condition=draft?.match(/^조건 · (언제나|비|아침|밤|주말|비 온 뒤)\r?$/m)?.[1]
   if(!condition||!subject||!draft.startsWith('# 생활 소식 '+volume+'집 · '))fail()
   const trait=draft.match(/^첫 장면 가중치 · (.+)$/m)?.[1]
   if((trait||volume>=44&&volume<=49)&&!storyTraits.has(trait))fail()
   const chapters=draft.split(/^## /m).slice(1)
   if(chapters.length!==12)fail()
   for(const chapter of chapters){
    const title=chapter.split(/\r?\n/,1)[0].trim()
    if(!title||/[<>{}]/.test(title))fail()
    const rows=chapter.split(/\r?\n/).filter(line=>/^\|/.test(line)).slice(2)
    if(rows.length!==6)fail()
    for(const [j,row] of rows.entries()){
     const fields=row.split('|').map(x=>x.trim())
     const [,id,parent,delay,text,end]=fields
     // Volumes 39–43 revisit the corresponding openings in 14–18 and 19–23.
     const requires=!j&&volume>=39&&volume<=43?[next-1800,next-1440]:undefined
     const source=!j&&volume>=51&&volume<=55?{
      topic:209+Math.floor((next-3661)/18),action:['게시','댓글','열람'][((next-3661)/6)%3]
     }:null
     const expected=j?String(next-1):source?source.topic+' '+source.action:requires?.join('+')??'-'
     if(fields.length!==6||end!==''||id!==String(next)||parent!==expected||
      !(j?/^[1-9]\d?$/.test(delay):delay==='0')||!text?.endsWith('.')||
      /[{}<>]|undefined|\.\.$/.test(text)||texts.has(text))fail()
     scenes[next++]={...source,chapter:j?undefined:title,trait:j?undefined:trait,subject,condition,requires,parent:j?+parent:null,delay:+delay,text}
     texts.add(text)
    }
   }
  }
 }
 return scenes
}
const sceneId=n=>String(n).padStart(3,'0')
const once=new Set([17,24,31,34,35,43,56,59,67,68,71,91,95,96])
const daysBetween={32:3,33:2,92:7,98:7}
const partnerScenes=new Set([72,73,81,82,83,84,85,86,87,88,89,90,92,98,99,100])
// Everyday activities need no backstory. Only draw from the current scene.
const activities={
 kitchen:[11,12,13,14,16,18,19,20,25,69],
 housework:[21,22,23,26,28,29],
 leisure:[36,39,55,65,66]
}
const weightFor=v=>[0,0,.5,1,1.5,2][v??3]
const subjects=['생활','음식','자연','문화','생활','자연','여행','문화','음식','여행','자연','여행','음식','음식','문화','자연','문화','자연','생활','여행']
const topicOf=n=>subjects[(n-369)/4]
function affinity(pair){
 return Math.min(10,(pair.replies||0)+2*(pair.received||0)+2*(pair.saved||0))
}
function recordContact(p,other,topic,step,at,index){
 const pair=p.life.paired[other]??={}
 const counter=step===1?'replies':step===0?'received':step===2?'saved':null
 if(counter)pair[counter]=(pair[counter]||0)+1
 p.life.memories.unshift({other,topic,step,at,index})
}
export function life(){
 return {last:{},firstDay:{},notes:{},memories:[],paired:{},posts:{},plays:{},practice:0}
}
function withPartner(n,text,name){
 if(!partnerScenes.has(n))return text
 const final=/[가-힣]$/.test(name)&&(name.charCodeAt(name.length-1)-44032)%28
 if(n===89||n===90)return name+(final?'과':'와')+' 함께 '+text.replace(/^(민수가|유이가) /,'')
 return text.replace(/(로빈|유이|민수)(가|이|과|와)?/,(_,who,particle)=>
  name+(!particle?'':/[와과]/.test(particle)?final?'과':'와':final?'이':'가'))
}
// Memories are newest first. Only writing a first reply or actually reading one
// is contact. A capture or a private recollection cannot break a quiet spell.
function relationshipScenes(scenes,p,minute,offer){
 const s=p.life, day=1440, contacts=new Map()
 for(const m of s.memories){
  if(m.at>minute)continue
  if(m.step===4&&m.number>=589&&m.number<=827&&m.number%2){
   const next=m.number+1
   if(s.last[next]==null&&minute-m.at>=scenes[next].delay*day)offer(next,m,3)
  }
  if(m.step!==0&&m.step!==1)continue
  if(!contacts.has(m.other))contacts.set(m.other,[])
  contacts.get(m.other).push(m)
 }
 for(const list of contacts.values()){
  const latest=list[0], elapsed=minute-latest.at
  function open(source,offset,weight){
   if(!source)return
   if(source.topic>=209&&source.topic<=228){
    const start=offset===0?885:offset===4?845:925
    if(!scenes[start])return
    const n=start+2*(source.topic-209)+source.step
    if(s.last[n]==null)offer(n,source,weight)
    return
   }
   if(source.topic<369||source.topic>445)return
   // Twelve IDs per post, four per branch. Each role has two consecutive IDs.
   const n=589+12*((source.topic-369)/4)+offset+2*source.step
   if(s.last[n]!=null||n===597&&s.last[469]==null)return
   offer(n,source,weight)
  }
  if(list.length===1&&elapsed>=30*day)open(latest,4,4)
  if(elapsed<7*day&&list.length>=3&&latest.at-list[2].at<=14*day)open(list[2],0,4)
  // Several replies can be read together. Use the first read after the gap.
  for(let i=0;i+1<list.length&&minute-list[i].at<day;i++){
   const read=list[i], prior=list[i+1]
   if(read.step===0&&read.at-prior.at>=30*day){
    const third=scenes[925]&&prior.topic>=209&&prior.topic<=228
    const old=third?prior:list.slice(i+1).find(m=>m.topic>=369&&(m.topic!==369||m.step||s.last[469]!=null))
    open(old,8,14)
   }
  }
 }
}
// The 3rd collection allows one author and one first reply per topic.
// Reuse the exact thread, including zero-valued person and thread IDs.
export function storyThread(scene,p,people,minute){
 const {topic,action}=scene
 const author=action==='댓글'?people.find(q=>q.life.posts[topic]):p
 const post=author?.life.posts[topic]
 if(!Number.isInteger(post?.index)||post.index<0)return
 if(action==='게시')return post.index
 const reader=people.find(q=>q.id===post.reply)
 if(!reader||author===reader||!post.readers.has(reader.id))return
 if(action==='댓글'?reader!==p:!post.read)return
 const step=action==='댓글'?1:0, other=step?author.id:reader.id
 if(p.life.memories.some(m=>m.topic===topic&&m.index===post.index&&m.step===step&&
    m.other===other&&m.at<=minute))return post.index
}
// One open page per story. The whole collection shares a weight so that
// publishing a new volume cannot crowd out replies or earlier activities.
function offerStories(scenes,p,people,c,options){
 const count=people.length+Number(!people.includes(p))
 const {minute,hour}=c
 const active={언제나:true,비:c.rain,아침:hour>=5&&hour<11,밤:hour>=20||hour<5,주말:c.weekend,'비 온 뒤':c.afterRain}
 const {last}=p.life
 const day=minute/1440, start=options.length
 let total=0, latest=-Infinity
 for(let first=997;scenes[first];first+=6){
  let n=first
  while(n<first+6&&last[n]!=null)n++
  const previous=n>first?last[n-1]:null
  if(previous!=null)latest=Math.max(latest,previous)
  if(n===first+6)continue
  const scene=scenes[n]
  if(!active[scene.condition]||scene.requires?.some(id=>last[id]==null))continue
  if(scene.action&&storyThread(scene,p,people,minute)==null)continue
  if(previous!=null&&minute<Math.round(previous*1440)+scene.delay*1440)continue
  let preference=1
  if(scene.trait){
   const [axis,direction]=storyTraits.get(scene.trait)
   preference+=direction*((p[axis]??3)-3)*.2
  }
  const weight=preference*(scene.subject===p.favorite?1.5:1)*(previous==null?1:15)
  options.push({number:String(n),text:scene.text,weight})
  total+=weight
 }
 if(!total)return
 const base=options.slice(0,start).reduce((sum,e)=>sum+e.weight,0)
 // Automatic updates advance one minute per world, accelerated days four
 // hours per person. Keep the same-day tail small in both modes.
 const tail=.01*Math.min(1,(c.stepMinutes??240)/240)
 const ratio=(day-latest<1 ? tail : .25)/Math.sqrt(count)
 const scale=base*ratio/total
 for(let i=start;i<options.length;i++)options[i].weight*=scale
}
// Inputs such as weather, trips and old possessions are supplied by the world.
// A missing fact never grants a special event.
export function candidates(scenes,p,people,c){
 const s=p.life, h=c.hour, day=c.minute/1440
 const had=n=>s.last[n]!=null
 const age=n=>day-s.last[n]
 const morning=h>=5&&h<11, night=h>=20||h<5, out=h>=7&&h<21
 const city=p.home.split(/[,，]/)[0].trim(), job=p.job
 const visit=weightFor(p.visit), write=visit*weightFor(p.write)
 const options=[]
 function add(n,allowed,weight=1,q,source){
  if(!allowed||!weight||had(n)&&(once.has(n)||age(n)<(daysBetween[n]??0)))return
  const number=sceneId(n)
  const text=n>100?scenes[number].text:withPartner(n,scenes[number],q?.name)
  const option={number,text:text.replace('{상대}',()=>q?.name),other:q?.id,media:scenes[number].media,weight:weight*(had(n)?1:2)}
  if(source)option.source={topic:source.topic,index:source.index}
  options.push(option)
 }
 if(scenes[589])relationshipScenes(scenes,p,c.minute,(n,m,weight)=>{
  const q=people.find(x=>x.id===m.other)
  if(!q||p===q||scenes[n].topic!==m.topic)return
  const role=scenes[scenes[n].parent??n].role
  const author=role==='글쓴이'?p:q
  const reader=author===p?q:p
  if(n>=845){
   const post=author.life.posts[m.topic]
   if(post?.reply!==reader.id||post.index==null||post.index!==m.index||
    post.media!==scenes[m.topic].media||!post.readers.has(reader.id)||author===p&&!post.read)return
   add(n,true,weight,q,m)
   return
  }
  const note=author.life.notes[m.topic]
  if(note?.first!==reader.id||note.index!==m.index||!note.readers.has(reader.id)||author===p&&!note.read)return
  add(n,true,weight,q,m)
 })
 for(const n of [1,2,3,4,5,9])add(n,morning)
 add(6,night);add(7,night);add(8,morning&&c.weekend);add(10,h>=4&&h<7)
 for(const group of c.activities??[])for(const n of activities[group])add(n,true)
 add(15,c.activities?.includes('kitchen')&&had(14)&&age(14)>=.125&&(!had(15)||s.last[14]>s.last[15]))
 add(17,c.baking);add(24,c.moved);add(27,c.powerBack);add(30,night&&c.rain)
 const music={values:p.spending==='절약형'||p.priority==='오래 쓰기'?'절약':'',guitar:had(31)?'yes':'no',wallet:s.balance??c.wallet,price:c.price,
  stock:c.stock,days:had(31)?age(31):Infinity,pick:c.pick,practice:c.practice,
  ready:s.practice>=(p.talent==='음악'?1:2),finished:had(34),take:s.recording,sigh:s.recording&&!had(35),
  edited:had(35),debuted:had(71),cool:false}
 for(const n of [31,32,33,34,35,71])add(n,true,judge(sceneId(n),music).weight*(n===71?write:1))
 add(37,c.concert);add(38,c.karaoke)
 add(40,c.composing&&c.titleChanges===2)
 add(41,out&&c.afterRain)
 for(const n of [42,43,45,46,48,61,62,64])add(n,out)
 add(44,out&&had(43));add(47,out&&c.snow)
 add(49,out&&['도쿄','東京','Tokyo'].includes(city))
 add(50,out&&['런던','London'].includes(city)&&/영국|UK/.test(p.home))
 const work=out&&!c.weekend
 add(51,work&&job==='회사원');add(52,work&&c.remote);add(53,work&&job==='서점 직원')
 add(54,c.exam);add(56,job&&c.payday);add(57,work&&c.meeting)
 add(58,job==='회사원'&&night&&c.overtime);add(59,c.passed);add(60,job&&c.vacationTomorrow)
 add(63,had(62));add(67,out&&c.photography);add(68,had(67)&&c.seasons===4)
 add(70,!had(70)||age(70)>=1)
 add(74,write,write);add(75,visit&&s.photoChanged);add(76,write,write)
 add(77,visit&&c.drafts>=11&&c.sameGreeting>=10);add(78,visit&&c.selfLike)
 add(79,write&&c.activities?.includes('kitchen'),write);add(80,visit&&c.deletedWhileReplying)
 add(91,had(31)&&age(31)>=14);add(93,had(56)&&age(56)>=7)
 add(94,c.oldAddress);add(95,had(37)&&age(37)>=7)
 add(96,had(7)&&age(7)>=1);add(97,c.oldGroupPhoto)
 function personalScenes(start,end){
  if(!scenes[start])return
  for(let n=start;n<=end;n++){
   const {parent,delay}=scenes[n]
   const first=s.firstDay[parent]
   add(n,!had(n)&&first!=null&&day>=first+delay,4)
  }
 }
 personalScenes(829,844)
 personalScenes(965,996)
 if(scenes[449])for(let n=449;n<=(scenes[489]?528:488);n++){
  const {parent,delay}=scenes[n]
  if(had(n)||s.firstDay[parent]==null||day-s.firstDay[parent]<delay)continue
  if(n<469||n>=489)add(n,true,4)
  else {
   const note=s.notes[parent-3]
   const other=people.find(q=>q.id===note?.first)
   if(note?.recalled!=null&&other)add(n,true,5,other)
  }
 }
 // Each author can open a topic once. Replies belong to that author's copy.
 if(scenes[369]&&visit){
  for(let n=369;n<=445;n+=4){
   add(n,write&&!s.notes[n],write*(p.favorite===topicOf(n) ? .7 : .22))
   const note=s.notes[n]
   if(!note?.keep||note.recalled!=null)continue
   const other=people.find(x=>x.id===note.first)
   if(other&&note.saved==null)add(n+2,true,6,other)
   else if(other&&day-note.saved>=scenes[n+3].delay)add(n+3,true,5,other)
  }
 }
 for(const q of people){
  if(q.id===p.id)continue
  const t=q.life, same=p.home===q.home&&out, pair=s.paired[q.id]||{}
  const reverse=t.paired[p.id]||{}
  const together=same&&c.withPerson===q.id
  const known=together&&(pair.met||reverse.met)
  // A reply belongs to one author's post. Other copies of the topic have their own clocks.
  if(scenes[569]&&(pair.replies||0)+(pair.received||0)>=2){
   for(const [topic,note] of Object.entries(t.notes)){
    if(note.first!==p.id||!note.readers.has(p.id)||note.replyAt==null)continue
    const n=569+(+topic-369)/4
    if(!had(n)&&c.minute-note.replyAt>=scenes[n].delay*1440)add(n,true,4,q)
   }
  }
  if(visit&&scenes[369])for(const [topic,note] of Object.entries(t.notes)){
   const familiar=1+affinity(pair)/10
   add(+topic+1,note.first==null&&note.willing.has(p.id),visit*weightFor(p.reply)*familiar*4,q)
  }
  const first=t.post?.first===p.id, mine=s.post?.first===q.id
  const social={pair:true,visible:t.post?.audio===true,listened:s.plays[q.id]>=2,first:t.post?.first!=null,
   initiates:p.approach>3,hesitates:p.approach<3}
  add(72,t.post,visit*weightFor(p.reply)*judge('072',social).weight,q)
  add(73,mine&&visit&&s.post.read&&!s.post.saved,1,q)
  add(81,known&&c.cafe,1,q);add(82,known&&!pair.loan,1,q)
  add(83,reverse.loan?.finished&&c.friday&&!reverse.loan.discussed,1,q)
  add(84,known&&c.walking,1,q)
  add(85,first&&t.post.open&&!pair.request,visit*weightFor(p.reply),q)
  add(86,reverse.request?.read&&reverse.request.recorded&&!reverse.request.sent,1,q)
  add(87,known&&c.quarrel===q.id&&pair.orange==null,1,q)
  add(88,known&&reverse.orange!=null&&c.minute-reverse.orange<=30,1,q)
  add(89,c.call===q.id,1,q)
  add(90,together&&c.exchangedNames&&(first&&t.post.read||mine&&s.post.read)&&!pair.met&&!reverse.met,1,q)
  add(92,had(31)&&mine&&s.post.saved&&c.practice&&c.slump,1,q)
  add(98,pair.request?.sent&&pair.request.playable&&morning&&c.rain,1,q)
  add(99,pair.loan?.returned&&pair.loan.diagram&&!pair.loan.found,1,q)
  add(100,pair.greeting&&day-pair.greeting.day>=7&&pair.greeting.text===c.greeting,1,q)
 }
 // One copy of each authored thread per world. Readers belong to that exact post.
 if(scenes['209']){
  for(let n=209;n<=228;n++){
   const owner=people.find(q=>q.life.posts[n])
   if(!owner)add(n,true,write*.35)
   else {
    const post=owner.life.posts[n]
    add(n+20,owner.id!==p.id&&post.media===scenes[n].media&&post.readers.has(p.id)&&post.reply==null,visit*weightFor(p.reply)*3,owner)
   }
  }
 }
 if(scenes['101']){
  const active={아침:morning,외출:out,집:c.activities?.includes('housework'),부엌:c.activities?.includes('kitchen'),밤:night}
  // Keep each setup until its owner sees the follow-up. A new cycle needs a fresh setup.
  const pending=new Set()
  const ranges=[[101,scenes[149]?208:148]]
  if(scenes[249])ranges.push([249,368])
  if(scenes[529])ranges.push([529,568])
  for(const [start,end] of ranges)for(let n=start;n<=end;n++){
   const {when,parent,delay}=scenes[sceneId(n)]
   if(parent){
    if(!had(parent)||had(n)&&s.last[n]>=s.last[parent])continue
    pending.add(parent)
    if(age(parent)<delay)continue
   }
   const preference=when==='아침'?p.plan:when==='밤'?p.emotion:when==='외출'?p.approach:null
   const weight=parent?2:1+((preference??3)-3)*.15
   add(n,active[when]&&(!had(n)||age(n)>=7),weight)
  }
  const available=options.filter(e=>!pending.has(+e.number))
  if(scenes[997])offerStories(scenes,p,people,c,available)
  if(p.hobbies||p.skill||p.talent||p.priority||p.dream||p.assets||p.allowance||p.income||p.spending)
   for(const entry of available)entry.weight*=profileAffinity(p,entry,scenes[entry.number],c.minute)
  return available
 }
 return options
}
export function drawPool(options,log){
 const recent=log.slice(0,10)
 return options.filter(e=>!recent.some(r=>r.text===e.text||e.number&&r.number===e.number))
}
export function choose(options,log,random=Math.random){
 const available=drawPool(options,log)
 let value=random()*available.reduce((sum,e)=>sum+e.weight,0)
 return available.find(e=>(value-=e.weight)<0)??available.at(-1)
}
export function applyScene(event,p,people,c){
 const n=Number(event.number), s=p.life, day=c.minute/1440
 const q=people.find(x=>x.id===event.other)
 const pair=q&&(s.paired[q.id]??={}),reverse=q&&(q.life.paired[p.id]??={})
 if(n>=209&&n<=228)s.posts[n]={media:event.media,readers:new Set()}
 if(n>=229&&n<=248){
  const post=q.life.posts[n-20]
  post.reply=p.id
  recordContact(p,q.id,n-20,1,c.minute,post.index)
 }
 if((n>=589&&n<=828)||(n>=845&&n<=964)){
  const {topic,index}=event.source
  recordContact(p,q.id,topic,4,c.minute,index)
  s.memories[0].number=n
 }
 if(n>=569&&n<=588){
  const topic=369+4*(n-569)
  recordContact(p,q.id,topic,4,c.minute,q.life.notes[topic].index)
  s.memories[0].number=n
 }
 if(n>=469&&n<=488){
  const topic=369+4*(n-469)
  recordContact(p,q.id,topic,4,c.minute,s.notes[topic].index)
  s.memories[0].number=n
 }
 if(n>=369&&n<=448){
  const step=(n-369)%4,topic=n-step
  if(step===0)s.notes[n]={at:c.minute,readers:new Set(),willing:new Set()}
  else {
   const note=step===1?q.life.notes[topic]:s.notes[topic]
   if(step===1){
    if(note.first!=null||p===q)throw Error('잘못된 첫 댓글')
    note.first=p.id
    note.replyAt=c.minute
   }else if(step===2)note.saved=day
   else note.recalled=day
   recordContact(p,q.id,topic,step,c.minute,note.index)
  }
 }
 s.firstDay[n]??=day
 s.last[n]=day
 switch(n){
  case 34:s.recording=true;break
  case 31:
   s.balance=(s.balance??c.wallet)-c.price
   s.purchaseMonth=Math.floor((c.minute-(p.joined??0))/43200)
   break
  case 71:s.post={open:true,audio:true};break
  case 72:q.life.post.first=p.id;break
  case 73:s.post.saved=true;break
  case 75:s.photoChanged=false;break
  case 82:pair.loan={day};break
  case 83:reverse.loan.discussed=true;break
  case 85:pair.request={day};break
  case 86:reverse.request.sent=true;reverse.request.playable=true;break
  case 87:pair.orange=c.minute;break
  case 88:delete reverse.orange;break
  case 90:pair.met=true;break
  case 99:pair.loan.found=true;break
  case 100:pair.greeting.day=day;break
 }
}
// Advance supporting actions independently of visible news.
export function prepare(p,people,c){
 const s=p.life
 if(c.read&&p.visit!==1)for(const [topic,post] of Object.entries(s.posts)){
  if(post.reply==null||post.read)continue
  post.read=true
  recordContact(p,post.reply,+topic,0,c.minute,post.index)
 }
 if(c.read&&p.visit!==1)for(const [topic,note] of Object.entries(s.notes)){
  if(note.first==null||note.read)continue
  note.read=true
  const pair=s.paired[note.first]??={}
  // Decide only once, when the writer reads this particular reply.
  const familiar=pair.received||pair.replies
  const chance=.35+((p.emotion??3)-3)*.1+(familiar ? .15 : 0)
  note.keep=(c.random??Math.random)()<chance
  recordContact(p,note.first,+topic,0,c.minute,note.index)
 }
 if(s.last[31]!=null&&c.practice)s.practice++
 if(s.post?.first!=null&&p.visit!==1&&c.read)s.post.read=true
 for(const q of people){
  if(q===p)continue
  if(p.visit!==1&&c.read){
   // A reader decides once. Repeated visits do not turn a skipped post into a reply.
   for(const [topic,note] of Object.entries(q.life.notes)){
    if(note.first!=null||note.readers.has(p.id))continue
    note.readers.add(p.id)
    const match=p.favorite===topicOf(+topic)
    const chance=(match ? .62 : p.favorite ? .08 : .24)+affinity(s.paired[q.id]||{})*.018+((p.approach??3)-3)*.03
    if(p.reply!==1&&(c.random??Math.random)()<chance)note.willing.add(p.id)
   }
   for(const post of Object.values(q.life.posts)){
    if(post.reply!=null)continue
    if(post.media==='녹음'&&!c.listen)continue
    if(post.media==='사진'&&!c.viewPhoto)continue
    post.readers.add(p.id)
   }
  }
  if(q.life.post?.audio&&p.visit!==1&&c.listen)s.plays[q.id]=(s.plays[q.id]||0)+1
  const pair=q.life.paired[p.id]
  if(pair?.request&&p.visit!==1&&c.read)pair.request.read=true
  if(pair?.request?.read&&c.practice&&c.minute/1440>pair.request.day)pair.request.recorded=true
  if(pair?.loan&&c.read&&c.minute/1440-pair.loan.day>=1)pair.loan.finished=true
  if(pair?.loan?.discussed&&!pair.loan.returned&&c.returnBook&&c.withPerson===q.id&&p.home===q.home){
   pair.loan.returned=true
   pair.loan.diagram=c.diagram
  }
 }
}

export const epoch=Date.UTC(2026,6,6,13,14)
const timeZones=new Map([
 ['Asia/Seoul','대한민국'],['Asia/Tokyo','일본'],['Asia/Shanghai','중국'],['Asia/Taipei','대만'],
 ['Asia/Singapore','싱가포르'],['Asia/Bangkok','태국'],['Asia/Ho_Chi_Minh','베트남'],['Asia/Manila','필리핀'],
 ['Asia/Kuala_Lumpur','말레이시아'],['Asia/Jakarta','자카르타, 인도네시아'],['Asia/Kolkata','인도'],
 ['America/New_York',...['뉴욕','보스턴','워싱턴 D.C.','마이애미','애틀랜타'].map(c=>c+', 미국')],
 ['America/Los_Angeles',...['로스앤젤레스','샌프란시스코','시애틀','샌디에이고','라스베이거스'].map(c=>c+', 미국')],
 ['America/Chicago','시카고, 미국'],['Pacific/Honolulu','호놀룰루, 미국'],
 ['America/Toronto','런던, 캐나다','토론토, 캐나다','몬트리올, 캐나다','오타와, 캐나다'],['America/Vancouver','밴쿠버, 캐나다'],
 ['Europe/London','영국'],['Europe/Paris','프랑스'],['Europe/Berlin','독일'],['Europe/Rome','이탈리아'],
 ['Europe/Madrid','마드리드, 스페인','바르셀로나, 스페인'],['Europe/Lisbon','리스본, 포르투갈'],
 ['Europe/Amsterdam','네덜란드'],['Europe/Brussels','벨기에'],['Europe/Zurich','스위스'],['Europe/Vienna','오스트리아'],
 ['Europe/Dublin','아일랜드'],['Europe/Prague','체코'],['Europe/Warsaw','폴란드'],['Europe/Stockholm','스웨덴'],
 ['Europe/Helsinki','핀란드'],['Europe/Oslo','노르웨이'],['Europe/Copenhagen','덴마크'],
 ['Europe/Moscow','모스크바, 러시아','상트페테르부르크, 러시아'],['Europe/Istanbul','튀르키예'],
 ['Australia/Sydney','시드니, 호주','캔버라, 호주'],['Australia/Melbourne','멜버른, 호주'],
 ['Australia/Brisbane','브리즈번, 호주'],['Australia/Perth','퍼스, 호주'],['Pacific/Auckland','오클랜드, 뉴질랜드','웰링턴, 뉴질랜드'],
 ['America/Mexico_City','멕시코시티, 멕시코'],['America/Sao_Paulo','상파울루, 브라질','리우데자네이루, 브라질'],
 ['America/Argentina/Buenos_Aires','부에노스아이레스, 아르헨티나'],['Asia/Dubai','아랍에미리트'],
 ['Africa/Cairo','이집트'],['Africa/Johannesburg','남아프리카 공화국']
].flatMap(([zone,...homes])=>homes.map(home=>[home,zone])))
const supportedZones=new Map()
export function zoneFor(home,custom){
 const zone=custom||cityInfo.get(home.trim())?.zone
 if(zone){
  if(!supportedZones.has(zone)){
   try{new Intl.DateTimeFormat('en',{timeZone:zone});supportedZones.set(zone,zone)}
   catch{supportedZones.set(zone,null)}
  }
  if(supportedZones.get(zone))return zone
 }
 const [city,country]=home.split(/[,，]/).map(s=>s.trim())
 return timeZones.get(city+', '+country)??timeZones.get(country)
}
const clocks=new Map()
export function localClock(home,minute,custom,start=epoch){
 const zone=zoneFor(home,custom)
 if(!zone)return null
 if(!clocks.has(zone))clocks.set(zone,new Intl.DateTimeFormat('en-GB',{timeZone:zone,weekday:'short',hour:'2-digit',minute:'2-digit'}))
 const [weekday,time]=clocks.get(zone).format(start+minute*60000).split(' ')
 return {weekday,time}
}
// Prototype only. Sample activities and weather, never invent old memories.
export function context(p,minute,random=Math.random,start=epoch){
 const clock=localClock(p.home,minute,p.customZone,start)??localClock('서울, 대한민국',minute,undefined,start)
 const chance=rate=>random()<rate
 const hour=Number(clock.time.slice(0,2)),day=Math.floor(minute/1440)
 const rain=day%5===2
 const activities=['leisure','housework']
 if(hour>=6&&hour<23||chance(.25))activities.push('kitchen')
 return {minute,hour,random,activities,weekend:['Sat','Sun'].includes(clock.weekday),friday:clock.weekday==='Fri',
  rain,afterRain:day%5===3,baking:chance(.2),concert:chance(.06),karaoke:chance(.08),
  practice:chance(.6),slump:chance(.3),pick:chance(.15),photography:p.hobbies?.includes('사진'),
  read:chance(.6),viewPhoto:chance(.7),listen:chance(.6),cafe:chance(.2),returnBook:chance(.5),diagram:chance(.5),
  exam:p.education?.includes('재학')&&chance(.25),payday:day===19,
  meeting:p.job==='회사원'&&chance(.4),overtime:chance(.2),vacationTomorrow:day===24,
  ...(p.assets||p.income||p.allowance?{wallet:spendingMoney(p,minute),price:50,stock:true}:{}),
  ...p.resources}
}

const hobbies={
 독서:'잠들기 전 한 장씩 읽다가 독서가 취미가 됐습니다.',
 기타:'코드 두 개로 칠 수 있는 곡을 찾았습니다. 기타 연주가 새 취미가 됐습니다.',
 작곡:'흥얼거리던 가락에 제목을 붙였습니다. 작곡이 취미가 됐습니다.',
 요리:'주말마다 새 레시피를 하나씩 따라 하다 요리가 취미가 됐습니다.',
 사진:'같은 골목을 매일 다른 시간에 찍습니다. 사진 촬영이 취미가 됐습니다.',
 그림:'영수증 뒷면마다 고양이를 그리다 그림이 취미가 됐습니다.',
 자전거:'강변을 따라 한 바퀴 도는 자전거 타기가 취미가 됐습니다.',
 운동:'아침마다 공원을 두 바퀴씩 돌다 운동이 취미가 됐습니다.'
}
// Reuse the diary timestamps from earlier versions when they still exist.
// A due time alone is not evidence that a follow-up actually happened.
// Keep the original opening and its date key for existing chronicles.
const hobbyOpenings={
 독서:['버스를 기다리며 단편을 한 편씩 읽다가 독서가 취미가 됐습니다.','반납일에 다음 권을 빌려 오다 보니 독서가 취미가 됐습니다.'],
 기타:['기타 줄을 갈고 매일 한 소절씩 쳐 봤습니다. 기타 연주가 취미가 됐습니다.','노래 앞의 짧은 반주만 골라 치다 기타 연주가 취미가 됐습니다.'],
 작곡:['세탁기가 멎을 때마다 다른 가락을 붙이다 작곡이 취미가 됐습니다.','잠들기 전 녹음한 콧노래가 열 곡이 됐습니다. 작곡이 취미가 됐습니다.'],
 요리:['남은 채소로 매번 다른 볶음밥을 만들다 요리가 취미가 됐습니다.','밖에서 먹은 수프 맛을 집에서 내 보려다 요리가 취미가 됐습니다.'],
 사진:['비가 그치면 웅덩이에 비친 간판을 찍습니다. 사진 촬영이 취미가 됐습니다.','한 그루의 나무를 매주 같은 자리에서 찍다 사진 촬영이 취미가 됐습니다.'],
 그림:['매일 아침 컵에 비친 창문을 그리다 그림이 취미가 됐습니다.','장보기 목록에 살 물건을 하나씩 그려 넣다 그림이 취미가 됐습니다.'],
 자전거:['빵을 사러 갈 때마다 조금씩 멀리 돌아가다 자전거 타기가 취미가 됐습니다.','자전거로 동네의 막다른 길을 하나씩 찾아봅니다. 자전거 타기가 취미가 됐습니다.'],
 운동:['한 곡이 끝날 때까지 줄넘기를 하다 운동이 취미가 됐습니다.','걷다가 가로등 세 개만큼씩 뛰어 봤습니다. 어느새 운동이 취미가 됐습니다.']
}

// A matching setting adds one ticket per hobby, even with multiple matches.
function hobbyTickets(p){
 const tickets=Object.keys(hobbies)
 if(p.job==='서점 직원'||p.talent==='언어')tickets.push('독서')
 if(p.skill==='연주'||p.talent==='음악')tickets.push('기타','작곡')
 if(p.skill==='요리'||p.job==='제과점 직원')tickets.push('요리')
 if(p.skill==='그림'||p.talent==='그림')tickets.push('그림')
 if(p.skill==='수리')tickets.push('자전거')
 return tickets
}

const hobbyMilestones=new Map()
const hobbyChapters=Object.entries(hobbyStories).map(([name,pair])=>{
 const stages=['started-','hobby-','finished-','return-','revisited-']
 const entries=[hobbies[name],...pair,...hobbyReturns[name]].map((text,i)=>{
  const key=stages[i]+name
  hobbyMilestones.set(text,key)
  return {key,text}
 })
 hobbyOpenings[name].forEach((text,i)=>{
  const key='started-'+(i+1)+'-'+name
  hobbyMilestones.set(text,key)
  entries.unshift({key,text})
 })
 return {name,entries}
})
export function rememberHobby(state,entry){
 const key=hobbyMilestones.get(entry.text)
 if(!key)return
 state.episodeDates??={}
 state.episodeDates[key]??=entry.at
}
export function hobbyArchive(state,tick){
 const groups=[]
 for(const chapter of hobbyChapters){
  const entries=[]
  for(const {key,text} of chapter.entries){
   const minute=state.episodeDates?.[key]
   if(Number.isSafeInteger(minute)&&minute>=0&&minute<=tick)
    entries.push({minute,text})
  }
  if(entries.length)groups.push({scene:{chapter:'취미 · '+chapter.name},entries,at:entries.at(-1).minute})
 }
 return groups
}

function discoverHobby(p,minute,random){
 const day=Math.floor((minute-(p.joined??0))/1440)
 if(p.hobbies?.length||day<1||day<=(p.life.hobbyCheckDay??0))return
 p.life.hobbyCheckDay=day
 if(random()>=.2)return
 const tickets=hobbyTickets(p)
 // Divide each ticket into three openings without consuming another draw.
 const draw=random()*tickets.length
 p.hobbies=tickets[Math.floor(draw)]
 return [hobbies[p.hobbies],...hobbyOpenings[p.hobbies]][Math.floor((draw%1)*3)]
}

// A private episode occupies at most one slot a day. The follow-up is fixed
// at the first action so a later change of budget cannot rewrite the past.
export function personalEpisode(p,minute,random=Math.random,start=epoch){
 const state=p.life
 const pending=state.pendingEpisode
 if(pending&&minute>=pending.due){
  delete state.pendingEpisode
  state.episodeAt=minute
  rememberHobby(state,{text:pending.next,at:minute})
  return pending.next
 }
 const hobby=discoverHobby(p,minute,random)
 if(hobby){
  rememberHobby(state,{text:hobby,at:minute})
  return hobby
 }
 if(pending)return
 if(minute-(state.episodeAt??-Infinity)<1440)return
 const latitude=cityInfo.get(p.home)?.latitude
 const month=new Date(start+minute*60000).getUTCMonth()
 const season=latitude==null?null:Math.abs(latitude)<24?'열대':
  ['겨울','봄','여름','가을'][Math.floor(((month+1+(latitude<0?6:0))%12)/3)]
 const options=lifeEpisodes(p,minute,season).filter(row=>minute-(state.episodeDates?.[row.key]??-Infinity)>=43200)
 if(!options.length)return
 const first=state.episodeAt==null
 const personal=options.filter(row=>!row.fields.includes('home'))
 if(first?(!personal.length&&random()>.08):random()>.22)return
 // Keep the normal timing and all pending follow-ups. Give an unstarted
 // hobby the next open personal slot so a long profile cannot bury it.
 const unstarted=personal.filter(row=>row.key.startsWith('hobby-'))
 const pool=unstarted.length?unstarted:first&&personal.length?personal:options
 const row=pool[Math.floor(random()*pool.length)]
 state.episodeDates??={}
 state.episodeDates[row.key]=minute
 state.episodeAt=minute
 state.pendingEpisode={next:row.next,due:minute+row.delay*1440}
 return row.text
}
