scenery($('canvas'))
const icons={
 home:'M1 8h2V6h2V4h2V2h2v2h2v2h2v2h2v2h-2v5H9v-4H7v4H3v-5H1z',
 people:'M4 2h5v6H4zM2 10h9v5H1v-4h1zM11 4h3v5h-3zM12 10h3v5h-3z',
 board:'M1 2h14v10H8v2H6v1H4v-3H1zM3 4v6h10V4zM5 6h6v2H5z',
 history:'M4 1h8v2h2v2h1v6h-1v2h-2v2H4v-2H2v-2H1V5h1V3h2zM4 4v8h8V4zM7 5h2v3h2v2H7z',
 mail:'M0 3h16v11H0zM2 7v5h12V7h-2v2h-2v1H6V9H4V7zM3 5v1h2v1h2v1h2V7h2V6h2V5z'
}
const icon=key=>`<svg viewBox="0 0 16 16" width="17" height="17" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="${icons[key]}"/></svg>`
// Edits happen after the events already recorded at this tick. A second
// edit in the same minute has no intervening events to reassign.
function rememberResidence(p,next,minute){
 if(p.home===next.home&&(p.customZone||'')===(next.customZone||''))return
 const history=p.life.residences??=[]
 if(history.at(-1)?.until===minute)return
 history.push({until:minute,home:p.home,customZone:p.customZone||''})
}
function residenceAt(p,minute){
 if(minute==null)return p
 return p.life?.residences?.find(place=>minute<=place.until)??p
}
function stamp(minute,id){
 const date=new Date(worldStart()+minute*60000)
 const {home,customZone}=residenceAt(person(id),minute),zone=zoneFor(home,customZone)
 const city=esc(home.split(/[,，]/)[0].trim())
 const format=timeZone=>new Intl.DateTimeFormat('en-US',{timeZone,month:'2-digit',day:'2-digit',
  hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(date).replace(',','')
 const kst='한국 '+format('Asia/Seoul')
 const time=`<time class="stamp" datetime="${date.toISOString()}">${kst}</time>`
 if(!zone)return time+' <small>'+city+' · 현지 시각 미지원</small>'
 return `<button type="button" class="stamp-toggle" aria-pressed="false" title="작성자 현지 시각 전환" data-kst="${kst}" data-local="${city} ${format(zone)}">${time}</button>`
}
const byline=(id,minute)=>`<div class="byline">${author(id)}${stamp(minute,id)}</div>`
const changes=[
 [0,'오늘 구운 빵 사진을 자유게시판에 올렸습니다.'],
 [1,'빈 도시락을 닫고 나서야 빵 사진을 발견했습니다.'],
 [2,'예전에 저장한 첫 댓글을 다시 읽었습니다.'],
 [3,'푸딩 뚜껑에 쓴 이름을 손가락으로 문질러 봤습니다.'],
 [4,'내려야 했던 역으로 돌아가는 길에 다음 책을 펼쳤습니다.']
]
const dailyScenes=DAILY_SCENES
// Keep the v1 slot indices so old local saves and JSON backups remain readable.
const worlds=Array.from({length:2},()=>({people:[],threads:[],tick:0,log:[]}))
const hasLegacyPeople=()=>worlds[0].people.some(p=>p.joined!=null||p.today!=null)
let world=worlds[1],paused=false,stack=[],view='home',editing=null
const page=$('#page'), dialog=$('dialog')
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const isDemo=()=>world===worlds[0]
// Older saves used the fixed prototype date for every timestamp.
const worldStart=()=>world.start??(world.people.length?epoch:Date.now())
const person=id=>world.people[id]
const link=(to,label,css='plain')=>`<button class="${css}" data-to="${to}">${label}</button>`
const author=id=>link('person/'+id,esc(person(id).name),'author')
const avatar=p=>link('person/'+p.id,p.photo?`<img class="${p.photo.startsWith('data:')?'pixel':''}" alt="${esc(p.name)}" src="${esc(p.photo)}">`:esc(Array.from(p.name)[0]),'avatar')
function local(p,t=world.tick){
 return localClock(p.home,t,p.customZone,worldStart())?.time??''
}
const heading=(key,title,more='')=>`<div class="title line"><h2>${icon(key)}${title}</h2>${more}</div>`
function row(p,event,home){
 const place=residenceAt(p,event?.at)
 home??=place.home.split(/[,，]/)[0]
 const t=local(place,event?.at)
 return `<div class="item">${avatar(p)}<div><div class="meta">${author(p.id)}<small>${esc(home)}</small><time>${t}</time>${event?'<small>'+elapsed(world.tick-event.at)+'</small>':''}</div><p>${esc(event?.text??p.action)}</p></div></div>`
}
const add=()=>link('new','＋ 사람 등록')
const roster=()=>heading('people','사람들 · '+world.people.length,add())+world.people.map(p=>row(p)).join('')
const historyRows=(events)=>events.map(e=>row(person(e.id),e)).join('')
let query=''
function newsRow(event){
 const p=residenceAt(person(event.id),event.at), t=local(p,event.at), age=world.tick-event.at
 return `<div class="item news"><div class="meta">${author(event.id)}<small>${esc(p.home.split(/[,，]/)[0])}</small><time>${t}</time><small>${age?age+'분 전':'방금'}</small></div><p>${esc(event.text)}</p></div>`
}
function profileSummary(p){
 return [p.age&&'만 '+p.age+'세',p.mbti,p.hobbies?.length&&'취미 · '+p.hobbies,p.bio].filter(Boolean).join(' · ')
}
function directoryRows(){
 const matches=world.people.filter(p=>(p.name+' '+p.home).toLowerCase().includes(query.trim().toLowerCase()))
 return matches.map(p=>`<div class="item entry">
  ${avatar(p)}
  <div><div class="meta">${author(p.id)}<small>${esc(p.home)}　${local(p)}</small></div>
  <p>${esc(profileSummary(p)||p.action)}</p></div>
  ${link('edit/'+p.id,'수정','back')}</div>`).join('')||'<article>일치하는 사람이 없습니다.</article>'
}
function directory(){
 return heading('people','인명부 · '+world.people.length,add())+
  `<input id="lookup" type="text" value="${esc(query)}" aria-label="이름 또는 도시 검색" placeholder="이름 또는 도시 검색"><div id="results">${directoryRows()}</div>`
}
page.addEventListener('input',e=>{
 if(e.target.id!=='lookup')return
 query=e.target.value
 $('#results').innerHTML=directoryRows()
})
function visiblePosts(){
 return world.threads.map((entry,i)=>i).filter(i=>world.threads[i][4]<=world.tick)
  .sort((a,b)=>world.threads[b][4]-world.threads[a][4])
}
function board(){
 const ids=visiblePosts()
 return heading('board','자유게시판',view==='home'?link('board','전체 보기 ›'):'')+
 ((view==='home'?ids.slice(0,6):ids).map(i=>{
  const [id,title,,comments,at]=world.threads[i]
  return `<div class="post">${link('post/'+i,esc(title)+(comments.length?' <span class="count">['+comments.length+']</span>':''),'story')}${byline(id,at)}</div>`
 }).join('')||'<article>아직 올라온 글이 없습니다.</article>')
}
function recent(){
 const latest=visiblePosts().filter(i=>world.threads[i][3].length)
  .sort((a,b)=>world.threads[b][3].at(-1)[2]-world.threads[a][3].at(-1)[2])[0]
 if(latest==null)return ''
 const [id,text,at]=world.threads[latest][3].at(-1)
 return `<div class="letter">${icon('mail')}최근 댓글${byline(id,at)}<p>${esc(text)}</p>${link('post/'+latest,'앞 이야기 읽기 →','back')}</div>`
}
function thread(i){
 const [id,title,body,comments,at,media]=world.threads[i]
 const attachment=media?'<p class="attachment">첨부 '+esc(media)+' · 가상 자료</p>':''
 return heading('board','자유게시판','<small>시각을 눌러 현지 시각 보기</small>')+`<article><h2>${esc(title)}</h2>${byline(id,at)}<p>${esc(body)}</p>${attachment}</article>`+
 heading('mail','공개 댓글 '+comments.length)+comments.map(([id,text,time])=>`<div class="item">${avatar(person(id))}<div>${byline(id,time)}<p>${esc(text)}</p></div></div>`).join('')
}
function relationships(p){
 const groups=new Map()
 for(const m of p.life.memories){
  if(!groups.has(m.other))groups.set(m.other,[])
  groups.get(m.other).push(m)
 }
 const cards=[]
 for(const [id,events] of groups){
  const pair=p.life.paired[id]
  const first=events.at(-1)
  const line=m=>{
   const i=m.index
   const [,title,,comments]=world.threads[i]
   const detail=m.step===4?esc(dailyScenes[m.number].text.replace('{상대}',()=>person(m.other).name)):m.step===3?dailyScenes[m.topic+3].text:['첫 댓글을 읽었습니다.','첫 댓글을 썼습니다.','댓글을 캡처했습니다.'][m.step]
   return '<p>'+stamp(m.at,p.id)+' '+link('post/'+i,esc(title),'back')+' · '+detail+
    (m.step>=3?'':'<br>“'+esc(comments[0][1])+'”')+'</p>'
  }
  const closeness=affinity(pair)
  const feeling=closeness>=7?'반가운 이름':closeness>=3?'낯익은 이름':'이제 막 알게 된 사람'
  cards.push('<article>'+author(id)+' · '+feeling+'<br>'+(pair.received&&pair.replies?'서로 댓글을 주고받았습니다.':pair.received?'내 글에 답해 준 사람입니다.':'글을 읽고 먼저 말을 걸었습니다.')+
   '<p>남긴 첫 댓글 '+esc(pair.replies||0)+'건 · 읽은 첫 댓글 '+esc(pair.received||0)+'건</p>'+
   '<small>첫 교류</small>'+line(first)+(events.length>1?'<small>최근 기억</small>'+line(events[0]):'')+
   (events.length>2?'<details><summary>그 사이의 기억 '+(events.length-2)+'건</summary>'+events.slice(1,-1).map(line).join('')+'</details>':'')+'</article>')
 }
 return heading('people','인간관계 · '+cards.length)+(cards.length?'<p>개인 기억 · 비공개</p>'+cards.join(''):'<article>아직 생활 게시글로 만난 사람이 없습니다.</article>')
}
// The short home feed can expire. These one-off scenes already have durable
// timestamps, so a new save format or a second copy of the text isn't needed.
function storyGroups(p){
 const {firstDay}=p.life
 const groups=hobbyArchive(p.life,world.tick)
 for(let first=997;dailyScenes[first];first+=6){
  const entries=[]
  for(let n=first;n<first+6;n++){
   const minute=Math.round(firstDay[n]*1440)
   if(firstDay[n]==null||!Number.isSafeInteger(minute)||minute<0||minute>world.tick)continue
   entries.push({minute,text:dailyScenes[n].text})
  }
  if(entries.length)groups.push({first,entries,scene:dailyScenes[first],at:entries.at(-1).minute})
 }
 return groups
}
function storyArchive(p){
 const count=storyGroups(p).length
 return count?'<details id="archive" data-owner="'+p.id+'"><summary>이어진 생활 이야기 · '+count+'편</summary></details>':''
}
// Keep collapsed profiles small, including after several years of play.
function openArchive(archive){
 if(archive.querySelector('input'))return
 const p=person(+archive.dataset.owner)
 const groups=storyGroups(p)
 const dates=new Map()
 function label(minute){
  const {home,customZone}=residenceAt(p,minute)
  const zone=zoneFor(home,customZone),timeZone=zone??'Asia/Seoul'
  if(!dates.has(timeZone))dates.set(timeZone,new Intl.DateTimeFormat('ko-KR',{timeZone,
   year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}))
  return esc(home)+' · '+dates.get(timeZone).format(worldStart()+minute*60000)+(zone?'':' (한국 시각)')
 }
 const known=new Set(groups.map(g=>g.first).filter(Boolean))
 const children=new Map()
 for(const {first,scene} of groups){
  for(const parent of scene.requires??[]){
   if(!known.has(parent))continue
   if(!children.has(parent))children.set(parent,[])
   children.get(parent).push(first)
  }
 }
 function related(title,ids){
  const buttons=(ids??[]).filter(id=>known.has(id)).map(id=>
   '<button type="button" class="back" data-chapter="'+id+'">'+esc(dailyScenes[id].chapter)+'</button>')
  return buttons.length?'<p class="related">'+title+' · '+buttons.join(' / ')+'</p>':''
 }
 const rows=groups.sort((a,b)=>b.at-a.at).map(({first,scene,entries})=>{
  const lead=related('앞 이야기',scene.requires)
  const later=related('이어진 이야기',children.get(first))
  const index=scene.action?storyThread(scene,p,world.people,world.tick):null
  const source=index!=null&&world.threads[index]?'<p>'+link('post/'+index,'원글 · '+esc(world.threads[index][1]),'back')+'</p>':''
  return '<details class="chapter"'+(first?' id="chapter-'+first+'"':'')+'><summary>'+esc(scene.chapter)+' · '+entries.length+'건</summary>'+lead+source+
   entries.map(e=>'<p><small>'+label(e.minute)+'</small><br>'+esc(e.text)+'</p>').join('')+later+'</details>'
 }).join('')
 archive.insertAdjacentHTML('beforeend','<input type="search" aria-label="생활 이야기 검색" placeholder="제목, 내용, 도시로 찾기">'+
  '<small>기록 당시 도시 기준 · 최근에 이어진 순서</small>'+rows+'<p hidden>일치하는 이야기가 없습니다.</p>')
}
page.addEventListener('toggle',e=>{
 if(e.target.id==='archive'&&e.target.open)openArchive(e.target)
},true)
page.addEventListener('click',e=>{
 const button=e.target.closest('#archive [data-chapter]')
 if(!button)return
 const target=document.getElementById('chapter-'+button.dataset.chapter)
 if(!target)return
 const search=$('#archive input')
 if(target.hidden){
  search.value=''
  search.dispatchEvent(new Event('input',{bubbles:true}))
 }
 target.open=true
 target.querySelector('summary').focus({preventScroll:true})
 target.scrollIntoView({block:'start'})
})
page.addEventListener('input',e=>{
 if(!e.target.matches('#archive input'))return
 const term=e.target.value.trim().toLowerCase()
 const archive=e.target.parentElement
 let found=false
 for(const item of archive.querySelectorAll('.chapter')){
  item.hidden=!!term&&![...item.children].some(node=>!node.classList.contains('related')&&node.textContent.toLowerCase().includes(term))
  if(!item.hidden)found=true
 }
 archive.lastElementChild.hidden=found
})
function profileView(p){
 let memory='',record=''
 if(isDemo()&&p.id===2){
  record='4월 3일　첫 기타를 샀습니다.<br>4월 21일　처음으로 '+link('post/1','연주를 공개했습니다.','back')
  memory=author(1)+' 님이 남긴 첫 댓글을 캡처했습니다. 연습을 그만두고 싶은 날에 읽습니다.'
 }else if(isDemo()&&p.id===1){
  record='4월 21일　'+author(2)+' 님의 연주에 처음 댓글을 남겼습니다.'
  memory='비 오는 날이면 그날 들었던 기타 소리가 생각납니다.'
 }
 const written=visiblePosts().filter(i=>world.threads[i][0]===p.id)
  .map(i=>'<p>'+link('post/'+i,esc(world.threads[i][1]),'back')+' '+stamp(world.threads[i][4],p.id)+'</p>').join('')
 const summary=profileSummary(p)
 return heading('people','인명부',link('edit/'+p.id,'프로필 수정'))+row(p,null,p.home)+
 (summary?'<article>'+esc(summary)+'</article>':'')+
 (memory?'<div class="letter">개인 기억 · 비공개<p>'+memory+'</p></div><br>':'')+
 relationships(p)+heading('history','연대기')+'<article>'+(record||stamp(p.joined??0,p.id)+' 인명부에 이름을 올렸습니다.')+'</article>'+
 (p.life.diary?.length?'<details><summary>생활 기록 · 최근 '+p.life.diary.length+'건</summary>'+
  p.life.diary.map(e=>'<p>'+stamp(e.at,p.id)+' '+esc(e.text)+'</p>').join('')+'</details>':'')+
 storyArchive(p)+heading('board','작성한 글')+'<article>'+(written||'아직 쓴 글이 없습니다.')+'</article>'+
 heading('home','생활 이력')+historyRows(world.log.filter(e=>e.id===p.id).slice(0,8))
}
const menus=[['home','홈'],['people','인명부'],['board','게시판'],['history','지난 소식']]
function columns(a,b){return '<div class="columns"><div>'+a+'</div><div>'+b+'</div></div>'}
function screen(){
 const [key,n]=view.split('/')
 if(!world.people.length)return '<div class="start"><h2>첫 사람은 어디에 사나요?</h2><p>이름과 사는 도시를 정해 주세요.<br>그 사람의 하루가 한 줄씩 도착합니다.</p>'+link('new','＋ 첫 사람 등록','primary')+'</div>'
 switch(key){
  case 'post':return columns(thread(+n),roster())
  case 'person':return columns(profileView(person(+n)),board())
  case 'people':return directory()
  case 'board':return columns(board()+recent(),roster())
  case 'history':return heading('history','지난 소식', '최근 '+world.log.length+'건')+historyRows(world.log)
  default:
   return columns(heading('history','최근 소식',add())+world.log.slice(0,12).map(newsRow).join(''),board()+recent())
 }
}
function calendar(){
 const date=new Date(worldStart()+world.tick*60000+9*3600000)
 const month=date.getUTCMonth()+1,day=date.getUTCDate()
 return {key:month+'-'+day,label:month+'월 '+day+'일'}
}
function elapsed(minutes){
 if(!minutes)return '방금'
 if(minutes<60)return minutes+'분 전'
 if(minutes<1440)return Math.floor(minutes/60)+'시간 전'
 return Math.floor(minutes/1440)+'일 전'
}
function renderPage(){
 $('nav').innerHTML=menus.map(([k,title])=>`<button data-menu="${k}" aria-pressed="${view===k||view.startsWith(k==='people'?'person/':k==='board'?'post/':'!')}">${icon(k)}${title}</button>`).join('')
 page.innerHTML=(stack.length?link('back','‹ 돌아가기','back')+'<br><br>':'')+screen()
 $('nav').hidden=$('#shell footer').hidden=!world.people.length
 $('#world').hidden=!hasLegacyPeople()
 $('#world').textContent=isDemo()?'내 인명부로 돌아가기':'이전 버전 인명부 열기'
 clock()
}
function clock(){
 $('#clock').innerHTML='<i class="status-dot '+(paused?'paused':'')+'"></i>'+(paused?'일시 정지':world.people.length?'생활 중':'첫 방문')+' · 게임 날짜 '+calendar().label
 $('#pause').textContent=paused?'이어 보기':'잠시 멈춤'
 $('#day').disabled=$('#advance').disabled=$('#pause').disabled=!world.people.length
}
// Navigation state belongs to this tab. It never travels in a backup.
function archivePosition(){
 const archive=$('#archive')
 if(!archive?.open)return
 openArchive(archive)
 const chapters=[...archive.querySelectorAll('.chapter')]
 return {term:archive.querySelector('input').value,
  open:chapters.flatMap((node,i)=>node.open?[i]:[]),
  focus:chapters.findIndex(node=>node.contains(document.activeElement))}
}
function restoreArchive(position){
 const archive=$('#archive')
 if(!position||!archive)return
 archive.open=true
 openArchive(archive)
 const chapters=archive.querySelectorAll('.chapter')
 for(const i of position.open)if(chapters[i])chapters[i].open=true
 const input=archive.querySelector('input')
 input.value=position.term
 input.dispatchEvent(new Event('input',{bubbles:true}))
 return chapters[position.focus]?.querySelector('[data-to]')
}
function go(to,reset=false){
 let y=0,position
 if(reset){stack=[];query=''}
 else if(to==='back')({view:to,y,position}=stack.pop())
 else stack.push({view,y:scrollY,position:archivePosition()})
 view=to
 renderPage()
 const focus=restoreArchive(position)??page
 focus.focus({preventScroll:true})
 scrollTo(0,y)
}
$('main').onclick=e=>{
 const b=e.target.closest('button')
 if(!b)return
 if(b.classList.contains('stamp-toggle')){
  const local=b.getAttribute('aria-pressed')!=='true'
  b.setAttribute('aria-pressed',String(local))
  b.querySelector('time').textContent=local?b.dataset.local:b.dataset.kst
  b.title=local?'한국 시각으로 돌아가기':'작성자 현지 시각 전환'
  return
 }
 const {to,menu}=b.dataset
 if(menu)go(menu,true)
 if(!to)return
 if(to==='new'||to.startsWith('edit/'))openEditor(to==='new'?null:person(+to.split('/')[1]))
 else go(to)
}
$('#world').onclick=()=>{$('#welcome').hidden=true;world=worlds[+isDemo()];checkpoint();go('home',true)}
$('#pause').onclick=()=>{paused=!paused;checkpoint();clock()}
function recordAction(p){
 world.log.unshift({id:p.id,text:p.action,at:world.tick,number:p.scene})
 if(world.log.length>100)world.log.pop()
}
function advance(){
 if(!world.people.length||dialog.open)return
 world.tick++
 const examples=isDemo()?changes.length:0
 const index=(world.tick-1)%world.people.length
 const [id,text]=world.tick<=examples?changes[world.tick-1]:[index,nextAction(person(index),world.people.length)]
 person(id).action=text
 recordAction(person(id))
 checkpoint()
}
function advanceSlots(count){
 for(let slot=0;slot<count;slot++){
  world.tick+=240
  for(const p of world.people){
   p.action=nextAction(p)
   recordAction(p)
  }
 }
}
$('#day').onclick=()=>{
 if(dialog.open||!world.people.length)return
 advanceSlots(6)
 checkpoint()
 go('home',true)
}
function publish(p,entry){
  const n=+entry.number
  if(n>=369&&n<=448){
   const {when,text,body}=dailyScenes[n]
   if(when==='글'){
    const title=text.match(/‘(.+)’/)[1]
    p.life.notes[n].index=world.threads.push([p.id,title,body,[],world.tick])-1
   }else if(when==='댓글'){
    const i=person(entry.other).life.notes[n-1].index
    const reply=p.favorite===topicOf(n-1)?dailyScenes[n].interestReply:body
    world.threads[i][3].push([p.id,reply??body,world.tick])
   }
   return
  }
  const scene=dailyScenes[entry.number]
  if(n>=209&&n<=228){
   const media=scene.media==='-'?null:scene.media
   p.life.posts[n].index=world.threads.push([p.id,scene.title,scene.body,[],world.tick,media])-1
  }
  if(n>=229&&n<=248){
   const target=person(entry.other).life.posts[scene.parent].index
   world.threads[target][3].push([p.id,scene.quote,world.tick])
  }
  if(n===85){
   const target=person(entry.other).life.post.index
   world.threads[target][3].push([p.id,'비 오는 날 들을 곡도 부탁드려도 될까요?',world.tick])
  }
  const titles={'071':'소리 작게 해 주세요','074':'병뚜껑 여는 법을 찾았습니다','076':'붕어빵, 어디부터 드세요?','079':'오늘 먹은 음식입니다'}
  if(titles[entry.number]){
   const body={'071':'처음 올리는 연주입니다. 신청곡도 받을게요.','074':'잼 병이 안 열렸는데 고무장갑을 끼고 돌리니 열리네요.','076':'머리, 꼬리, 지느러미 중에서 골라 주세요.','079':'숟가락에 비친 얼굴은 가렸습니다.'}
   const media={'071':'녹음 · 첫 연주.mp3','079':'사진 · 한 끼.jpg'}
   const index=world.threads.push([p.id,titles[entry.number],body[entry.number],[],world.tick,media[entry.number]])-1
   if(entry.number==='071')p.life.post.index=index
  }
  if(entry.number==='072'){
   const target=person(entry.other).life.post.index
   world.threads[target][3].push([p.id,'끝나고 한 번 더 들었어요.',world.tick])
  }
}
function nextAction(p,stepMinutes=240){
 const c=context(p,world.tick,Math.random,worldStart())
 c.stepMinutes=stepMinutes
 prepare(p,world.people,c)
 const episode=personalEpisode(p,world.tick,Math.random,worldStart())
 if(episode){
  delete p.scene
  const diary=p.life.diary??=[]
  diary.unshift({at:world.tick,text:episode})
  if(diary.length>40)diary.pop()
  return episode
 }
 const choices=candidates(dailyScenes,p,world.people,c)
 const personal=evening({...p,today:calendar().key},post)
  .filter(e=>!/^\d+$/.test(e.id)&&!['post','browse'].includes(e.id))
  .map(e=>({weight:e.weight,text:e.text.slice(p.name.length).replace(/^(이|가| · )?\s*/,'')}))
 const entry=choose(choices.concat(personal),world.log)
 p.scene=entry.number
 if(entry.number){
  applyScene(entry,p,world.people,c)
  publish(p,entry)
 }
 return entry.text
}
$('#advance').onclick=()=>{advance();if(view==='home'||view==='history')renderPage();else go('home',true)}
setInterval(()=>{if(!locked&&!localSaveFailed&&!cloud.blocked&&!cloud.busy&& !$('#shell').inert&&!$('#account').open&&!$('#backup').open&&!paused&&!document.hidden&&view==='home'&&!scrollY&&!page.contains(document.activeElement.closest('button'))&&!dialog.open&&world.people.length){advance();renderPage()}},20000)
function releaseDraft(url){
 if(url!==editing?.photo)URL.revokeObjectURL(url)
}
function openEditor(p){
 editing=p
 active=-1
 presets[3]=p?{...p,aging:p.aging?'on':'',height:p.height?.toString()||''}:{}
 load(3)
 for(const d of dialog.querySelectorAll('details'))d.open=false
 $('#editorTitle').textContent=p?'인명부 · 프로필 수정':'인명부 · 새 사람 등록'
 $('form .primary').textContent=p?'수정 완료':'등록하기'
 dialog.showModal()
 dialog.scrollTop=0
 fields.name.focus({preventScroll:true})
}
$('#cancel').onclick=()=>dialog.close()
dialog.onclose=()=>{releaseDraft(photo);photo='';editing=null}
form.addEventListener('invalid',e=>{const d=e.target.closest('details');if(d)d.open=true},true)
form.onsubmit=e=>{
 e.preventDefault()
 const p={...Object.fromEntries(new FormData(form)),...profile(),photo}
 if(!world.people.length)world.start=Date.now()
 p.today=calendar().key
 if(editing){
  if(editing.photo!==photo){editing.life.photoChanged=true;URL.revokeObjectURL(editing.photo)}
  rememberResidence(editing,p,world.tick)
  Object.assign(editing,p)
 }else{
  editing={...p,joined:world.tick,id:world.people.length,life:life()}
  editing.action=nextAction(editing)
  world.people.push(editing)
  recordAction(editing)
 }
 checkpoint()
 dialog.close()
 if(view==='people'){query='';renderPage()}
 else if(view==='person/'+editing.id)renderPage()
 else go('home',true)
}
async function loadFace(name,source){
 try{
  const face=await new FontFace(name,source).load()
  document.fonts.add(face)
  return name
 }catch{return null}
}
const galmuri=loadFace('NMGalmuri11',Uint8Array.from(atob('GALMURI_DATA'),c=>c.charCodeAt(0)))
let mona
async function applyFont(){
 const choice=$('#font').value
 let family='sans-serif',notice=''
 if(choice==='Mona'){
  mona??=loadFace('NMLocalMona','local("Mona"), local("모나")')
  family=await mona
  if(!family)notice='모나를 찾지 못했습니다.'
 }
 if(choice==='Galmuri'||!family)family=await galmuri
 if($('#font').value!==choice)return
 if(!family){
  family='sans-serif'
  notice='내장 글꼴을 읽지 못해 기본 고딕을 사용합니다.'
 }
 document.body.style.setProperty('--game-font',family)
 if(notice)$('#font').value=family==='NMGalmuri11'?'Galmuri':'sans-serif'
 const targets=document.querySelectorAll('h1, nav button, .item p, .story')
 if([...targets].some(el=>!getComputedStyle(el).fontFamily.startsWith(family))){
  notice='미리보기에서 글꼴 설정이 바뀌었습니다. 브라우저에서 열어 주세요.'
 }
 $('#fontInfo').textContent=notice
}
function resizePhoto(img){
 const canvas=document.createElement('canvas')
 const ratio=Math.min(1,384/Math.max(img.naturalWidth,img.naturalHeight))
 canvas.width=Math.max(1,Math.round(img.naturalWidth*ratio))
 canvas.height=Math.max(1,Math.round(img.naturalHeight*ratio))
 canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height)
 return canvas.toDataURL('image/webp',.84)
}

// One snapshot keeps thread indices and per-person histories consistent across reloads.
const saveKey='nothing-much.v1:'+location.pathname
const storageStatus=$('#storage')
const slotMs=4*60*60*1000
let previous=null,locked=false,localSaveFailed=false
const retryLocal=$('#retryLocal')
retryLocal.onclick=()=>checkpoint()
function lockLocal(){
 locked=true
 retryLocal.hidden=true
 storageStatus.textContent='다른 탭에서 저장했습니다. 자동 진행과 저장을 멈췄습니다. 이 탭의 기록이 필요하면 백업을 내려받은 뒤 새로고침하세요.'
}
window.addEventListener('storage',event=>{
 if(locked||cloud.token||event.key!==saveKey&&event.key!==null)return
 // The queued event may be older than a successful write from this tab.
 try{
  if(event.storageArea===localStorage&&localStorage.getItem(saveKey)!==previous)lockLocal()
 }catch{
  // A browser permission change is handled by the next checkpoint.
 }
})
function checkpoint(at=Date.now(),catchUp=false){
 if(locked||cloud.blocked)return
 if(cloud.token){
  cloud.pending={data:JSON.parse(saveJSON(snapshotData())),catchUp}
  return flushWorld()
 }
 try{
  if(localStorage.getItem(saveKey)!==previous){
   lockLocal()
   return
  }
  const snapshot=saveJSON({...snapshotData(),at})
  localStorage.setItem(saveKey,snapshot)
  previous=snapshot
  localSaveFailed=false
  retryLocal.hidden=true
  storageStatus.textContent='이 브라우저에 사진과 진행 상황을 저장했습니다.'
 }catch{
  localSaveFailed=true
  retryLocal.hidden=false
  storageStatus.textContent='저장하지 못해 자동 진행을 멈췄습니다. 닫기 전에 백업을 내려받거나 저장 권한과 여유 공간을 확인한 뒤 다시 저장하세요.'
 }
}
function resume(source,now=Date.now()){
 try{
  previous=source??localStorage.getItem(saveKey)
  if(!previous){
   storageStatus.textContent='사진과 진행 상황은 이 브라우저에 자동 저장됩니다.'
   return
  }
  const data=JSON.parse(previous,(key,v)=>key==='readers'||key==='willing'?new Set(v):v)
  if(![0,1].includes(data.active)||!Number.isFinite(data.at)||data.worlds.length!==2)throw Error()
  for(const w of data.worlds){
   if(!validStart(w))throw Error()
   if(!Array.isArray(w.threads)||!Array.isArray(w.log)||!Number.isFinite(w.tick))throw Error()
   w.people.forEach((p,i)=>{
    if(p.id!==i||!p.life?.notes||!p.life.memories||typeof p.home!=='string'||typeof p.name!=='string')throw Error()
    for(const entry of p.life.diary??[])rememberHobby(p.life,entry)
   })
  }
  worlds.splice(0,2,...data.worlds)
  world=worlds[1]
  if(data.active===0){
   // Never apply time spent in the old sample roster to the personal roster.
   paused=false
   storageStatus.textContent=hasLegacyPeople()?'기존 인물은 이전 버전 인명부에서 확인할 수 있습니다.':'내 인명부에서 시작합니다.'
   return
  }
  paused=data.paused
  if(!cloud.token)storageStatus.textContent='이 브라우저에 저장된 기록을 불러왔습니다.'
  if(paused||!world.people.length)return
  const elapsedSlots=Math.floor((now-data.at)/slotMs)
  if(elapsedSlots<=0)return
  const count=Math.min(540,elapsedSlots)
  advanceSlots(count)
  checkpoint(data.at+elapsedSlots*slotMs,true)
  const message=$('#welcome')
  message.hidden=false
  message.textContent='자리를 비운 사이 '+count*4+'시간 동안 소식 '+count*world.people.length+'건이 생겼습니다.'+
   (elapsedSlots>count?' 최근 90일 분량만 진행했습니다.':'')
 }catch{
  locked=true
  storageStatus.textContent='저장 기록을 열 수 없어 자동 저장을 중지했습니다.'
 }
}
async function startGame(){
 if(syncEnabled)await startAccount()
 else resume()
 if(!cloud.token)setupBackup()
 $('#font').onchange=applyFont
 renderPage()
 applyFont()
}
startGame()
