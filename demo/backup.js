// Only game state crosses devices. No cookies, server credentials or storage keys.
function setupBackup(){
 const panel=$('#backup'),info=$('#backupInfo'),input=$('#backupText')
 const apply=$('#applyBackup'),undo=$('#undoBackup'),undoKey=saveKey+'.before-import'
 const limit=8*1024*1024,encoder=new TextEncoder()
 let generation=0,candidate
 panel.hidden=false
 try{undo.hidden=!localStorage.getItem(undoKey)}catch{}
 function reset(message=''){
  candidate=null
  apply.hidden=true
  info.textContent=message
  return ++generation
 }
 function check(ok,message='백업 형식이나 기록이 올바르지 않습니다.'){
  if(!ok)throw new Error(message)
 }
 const sizeError='백업이 8MiB를 넘습니다. 원래 기기의 기록을 유지해 주세요.'
 const table=Array.from({length:256},(_,n)=>{
  for(let i=0;i<8;i++)n=(n>>>1)^((n&1)?0xedb88320:0)
  return n
 })
 // CRC detects accidental truncation, not authenticity.
 function checksum(data){
  let crc=-1
  for(const byte of encoder.encode(JSON.stringify(data)))crc=(crc>>>8)^table[(crc^byte)&255]
  return ((~crc)>>>0).toString(16).padStart(8,'0')
 }
 function pack(){
  const data=JSON.parse(saveJSON({...snapshotData(),at:Date.now()}))
  const bytes=encoder.encode(JSON.stringify({format:'nothing-much',version:1,data,crc:checksum(data)}))
  check(bytes.length<=limit,sizeError)
  return bytes
 }
 function validate(data){
  const personId=(people,id)=>Number.isInteger(id)&&!!people[id]
  const object=x=>x&&typeof x==='object'&&!Array.isArray(x)
  check([0,1].includes(data.active)&&typeof data.paused==='boolean'&&Number.isSafeInteger(data.at)&&data.at>0&&data.at<8640000000000000)
  check(Array.isArray(data.worlds)&&data.worlds.length===2&&data.worlds[0].people.length>=5)
  for(const {people,threads,log,tick} of data.worlds){
   check(Array.isArray(people)&&Array.isArray(threads)&&Array.isArray(log)&&Number.isSafeInteger(tick)&&tick>=0)
   const id=n=>personId(people,n)
   const minute=n=>Number.isFinite(n)&&Math.abs(n)<1e11
   check(minute(tick))
   for(const e of log)check(id(e.id)&&typeof e.text==='string'&&minute(e.at))
   for(const t of threads){
    check(Array.isArray(t)&&id(t[0])&&typeof t[1]==='string'&&typeof t[2]==='string'&&Array.isArray(t[3])&&minute(t[4]))
    for(const c of t[3])check(Array.isArray(c)&&id(c[0])&&typeof c[1]==='string'&&minute(c[2]))
   }
   people.forEach((p,i)=>{
    const s=p.life
    check(p.id===i&&typeof p.name==='string'&&typeof p.home==='string'&&typeof p.action==='string')
    check(p.joined==null||minute(p.joined))
    check(!p.photo||typeof p.photo==='string'&&/^data:image\/(png|webp|jpeg);base64,[a-zA-Z0-9+/]+={0,2}$/.test(p.photo))
    check(['notes','posts','plays','last','paired','firstDay'].every(k=>object(s[k]))&&Array.isArray(s.memories))
    for(const key of ['notes','posts'])for(const [topic,n] of Object.entries(s[key])){
     check(dailyScenes[topic]&&Number.isInteger(n.index)&&threads[n.index]?.[0]===i)
     check(Array.isArray(n.readers)&&n.readers.every(id))
     if(key==='notes')check(Array.isArray(n.willing)&&n.willing.every(id))
     for(const ref of [n.first,n.reply])check(ref==null||id(ref))
    }
    for(const m of s.memories){
     check(id(m.other)&&object(s.paired[m.other])&&Number.isInteger(m.index)&&threads[m.index]?.[3].length)
     check(minute(m.at)&&[0,1,2,3,4].includes(m.step)&&Number.isInteger(m.topic))
     if(m.step>=3)check(dailyScenes[m.step===4?m.number:m.topic+3]?.text)
    }
   })
  }
 }
 async function decodeCode(text){
  check(text.length<limit*2,sizeError)
  const code=text.replace(/\s/g,'')
  check(/^NM1\.[A-Za-z0-9_-]+$/.test(code),'NM1.으로 시작하는 전체 코드를 붙여넣어 주세요.')
  check(window.DecompressionStream,'이 브라우저에서는 JSON 파일을 이용해 주세요.')
  const raw=atob(code.slice(4).replaceAll('-','+').replaceAll('_','/'))
  const reader=new Blob([Uint8Array.from(raw,c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip')).getReader()
  const chunks=[]
  let size=0
  for(;;){
   const {value,done}=await reader.read()
   if(done)break
   size+=value.length
   if(size>limit){await reader.cancel();throw Error(sizeError)}
   chunks.push(value)
  }
  return new Blob(chunks).text()
 }
 async function preview(read){
  const ticket=reset('백업을 확인하고 있습니다.')
  try{
   const {format,version,data,crc}=JSON.parse(await read(),(k,v)=>{
    check(!['__proto__','constructor','prototype'].includes(k))
    return v
   })
   check(format==='nothing-much'&&version===1,'지원하지 않는 백업 양식 또는 버전입니다.')
   check(checksum(data)===crc,'데이터가 손상되었습니다. 원본을 다시 복사해 주세요.')
   validate(data)
   if(ticket!==generation)return
   const counts=ws=>'내 세계 '+ws[1].people.length+'명 · 예시 세계 '+ws[0].people.length+'명'
   info.textContent='현재　'+counts(worlds)+'\n백업　'+counts(data.worlds)+'\n'+new Date(data.at).toLocaleString('ko-KR')+' · '+(data.paused?'일시 정지':'생활 중')+'\n교체 직전의 브라우저 기록은 한 번만 보관합니다.'
   candidate=data
   apply.hidden=false
  }catch(e){
   if(ticket===generation)reset((e.constructor===Error?e.message:'백업을 읽지 못했습니다. 코드 전체 또는 JSON 파일을 확인해 주세요.')+' 기존 기록은 유지됩니다.')
  }
 }
 input.oninput=()=>reset()
 panel.ontoggle=()=>{if(!panel.open){reset();input.value=''}}
 $('#checkBackup').onclick=()=>preview(()=>decodeCode(input.value))
 $('#backupFile').onchange=e=>{
  const file=e.target.files[0]
  e.target.value=''
  if(file)preview(()=>{check(file.size<=limit,sizeError);return file.text()})
 }
 undo.onclick=()=>preview(()=>{
  const data=JSON.parse(localStorage.getItem(undoKey))
  return JSON.stringify({format:'nothing-much',version:1,data,crc:checksum(data)})
 })
 $('#saveBackup').onclick=()=>{
  reset()
  try{
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([pack()],{type:'application/json'}))
   a.download='Nothing-Much-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json'
   a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),60000)
   info.textContent='다운로드한 JSON 파일을 다른 기기에서 선택하세요.'
  }catch(e){reset(e.message)}
 }
 $('#copyBackup').onclick=async()=>{
  const ticket=reset('코드를 만들고 있습니다.')
  try{
   const stream=new Blob([pack()]).stream().pipeThrough(new CompressionStream('gzip'))
   const bytes=new Uint8Array(await new Response(stream).arrayBuffer())
   let raw=''
   for(let i=0;i<bytes.length;i+=8192)raw+=String.fromCharCode(...bytes.subarray(i,i+8192))
   const code='NM1.'+btoa(raw).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
   if(ticket!==generation)return
   input.value=code
   try{
    await navigator.clipboard.writeText(code)
    if(ticket===generation)info.textContent=code.length.toLocaleString()+'자를 복사했습니다. 긴 코드가 잘리면 JSON 파일을 이용하세요.'
   }catch{
    if(ticket!==generation)return
    input.focus();input.select()
    info.textContent='자동 복사가 제한되어 코드를 선택했습니다. 직접 복사해 주세요.'
   }
  }catch{if(ticket===generation)reset('코드를 만들 수 없습니다. JSON 파일로 저장해 주세요.')}
 }
 apply.onclick=()=>{
  if(!candidate||!confirm('브라우저의 두 세계와 사진을 교체할까요? 이전에 보관한 교체 전 기록도 갱신됩니다.'))return
  try{
   check(!locked&&localStorage.getItem(saveKey)===previous,'저장 상태가 변경되었거나 잠겨 있습니다. 새로고침해 주세요.')
   const restored=JSON.stringify({...candidate,at:Date.now()})
   const before=saveJSON({...snapshotData(),at:Date.now()})
   const priorUndo=localStorage.getItem(undoKey)
   localStorage.setItem(undoKey,before)
   try{localStorage.setItem(saveKey,restored)}
   catch(e){
    if(priorUndo===null)localStorage.removeItem(undoKey)
    else localStorage.setItem(undoKey,priorUndo)
    throw e
   }
   locked=true
   location.reload()
  }catch(e){
   reset((e.constructor===Error?e.message:'브라우저 저장 권한과 여유 공간을 확인해 주세요.')+' 현재 세계는 유지됩니다.')
  }
 }
}
