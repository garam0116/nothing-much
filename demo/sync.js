// Only the account server enables this panel. File downloads stay offline.
const syncEnabled=!!document.querySelector('meta[name="account-server"]')
const cloud={token:syncEnabled&&sessionStorage.getItem('nm-session'),rev:0,busy:false,pending:null,blocked:false}
const saveJSON=data=>JSON.stringify(data,(_,v)=>v instanceof Set?[...v]:v)
const snapshotData=()=>({worlds,active:+!isDemo(),paused})
async function requestAccount(route,data={}){
 const response=await fetch('/'+route,{method:'POST',headers:{
  'Content-Type':'application/json',Authorization:'Bearer '+(cloud.token||'')
 },body:JSON.stringify(data),signal:AbortSignal.timeout(15000)})
 if(!response.ok)throw response.status
 return response.json()
}
function syncMessage(text){
 storageStatus.textContent=text
 $('#accountInfo').textContent=text
}
function syncFailure(status){
 if(status===401)sessionStorage.removeItem('nm-session')
 if(dialog.open)dialog.close()
 cloud.blocked=true
 $('#shell').inert=true
 $('#world').disabled=true
 $('#account').open=true
 syncMessage(({401:'로그인이 만료됐습니다.',409:'다른 기기가 먼저 저장했습니다.',413:'저장 용량 8MB를 초과했습니다.'})[status]||'서버에 연결하거나 기록을 열 수 없습니다.')
 $('#accountPanel').innerHTML='<button id="refreshWorld">저장하지 않은 변경을 버리고 다시 열기</button>'
 $('#refreshWorld').onclick=()=>{cloud.pending=null;location.reload()}
 if(!cloud.pending&&status===409)$('#refreshWorld').textContent='최신 기록 열기'
 if(cloud.pending&&status!==401&&status!==409){
  const retry=document.createElement('button')
  retry.textContent='저장 재시도'
  retry.onclick=()=>{cloud.blocked=false;accountControls();flushWorld()}
  $('#accountPanel').prepend(retry)
 }
}
function savedMessage(){
 syncMessage('서버 저장 · '+cloud.rev+'판 · '+new Date(cloud.at).toLocaleString('ko-KR'))
}
async function flushWorld(){
 if(cloud.busy||cloud.blocked)return
 cloud.busy=true
 syncMessage('서버 저장 대기 중')
 try{
  while(cloud.pending){
   const next=cloud.pending
   const result=await requestAccount('save',{rev:cloud.rev,...next})
   Object.assign(cloud,result)
   if(cloud.pending===next)cloud.pending=null
  }
  savedMessage()
 }catch(e){syncFailure(e)}
 finally{cloud.busy=false}
}
function accountControls(){
 $('#shell').inert=false
 $('#world').disabled=false
 $('#accountPanel').innerHTML='<button id="versions">이전 기록 보기</button><button id="signOut">로그아웃</button><select hidden aria-label="저장 시점" id="revision"></select><button hidden id="recover">복원</button>'
 $('#signOut').onclick=async()=>{
  if(cloud.busy||cloud.pending)return
  cloud.blocked=true
  $('#shell').inert=true
  $('#world').disabled=true
  try{await requestAccount('logout')}catch{ /* Local sign-out also works offline. */ }finally{sessionStorage.removeItem('nm-session');location.reload()}
 }
 $('#versions').onclick=async()=>{
  try{
   const {rev,history}=await requestAccount('history')
   if(rev!==cloud.rev)return syncFailure(409)
   const select=$('#revision')
   select.replaceChildren(...history.slice(1).map(r=>new Option(r.rev+'판 · '+new Date(r.at).toLocaleString('ko-KR'),r.rev)))
   select.hidden=$('#recover').hidden=!select.length
   if(!select.length)syncMessage('아직 이전 기록이 없습니다.')
  }catch(e){syncFailure(e)}
 }
 $('#recover').onclick=async()=>{
  if(cloud.busy||cloud.pending||cloud.blocked||!confirm('두 세계와 사진을 선택한 시점으로 복원할까요? 현재 기록도 이전 판으로 남습니다.'))return
  cloud.blocked=true
  $('#shell').inert=true
  $('#world').disabled=true
  try{await requestAccount('restore',{rev:cloud.rev,target:Number($('#revision').value)});location.reload()}
  catch(e){syncFailure(e)}
 }
}
async function startAccount(){
 $('#account').hidden=false
 if(!cloud.token){
  $('#accountPanel').innerHTML='<form id="loginForm"><label>아이디 <input name="username" autocomplete="username" minlength="2" maxlength="32" required></label><label>비밀번호 <input name="password" type="password" autocomplete="current-password" minlength="10" maxlength="128" required></label><small>아이디는 한글, 영문, 숫자, 밑줄, 붙임표로 2~32자, 비밀번호는 10자 이상입니다.</small><div><button>로그인</button> <button value="register">가입</button></div></form>'
  if(location.protocol==='https:'){
   $('#loginForm small').insertAdjacentHTML('beforebegin','<label>가입용 초대 코드 <input type="password" name="invite" autocomplete="off" placeholder="로그인 시 생략"></label>')
  }
  $('#loginForm').onsubmit=async e=>{
   e.preventDefault()
   const f=e.target.elements
   try{
    const {token}=await requestAccount(e.submitter?.value||'login',{name:f.username.value,password:f.password.value,invite:f.invite?.value})
    sessionStorage.setItem('nm-session',token)
    location.reload()
   }catch(status){$('#accountInfo').textContent=({403:'가입용 초대 코드를 확인해 주세요.',409:'이미 사용 중인 아이디입니다.',401:'아이디와 비밀번호를 확인해 주세요.',429:'잠시 뒤 다시 시도해 주세요.'})[status]||'입력 형식과 서버 연결을 확인해 주세요.'}
  }
  return resume()
 }
 $('#shell').inert=true
 $('#world').disabled=true
 try{
  const {owner,rev,at,now,data}=await requestAccount('state')
  Object.assign(cloud,{rev,at})
  $('#account summary').textContent=owner+' · 계정과 복구'
  accountControls()
  if(rev){
   savedMessage()
   resume(saveJSON({...data,at}),now)
  }else{
   const guest=localStorage.getItem(saveKey)
   if(guest&&confirm('이 브라우저의 두 세계와 사진을 새 계정에 복사할까요? 취소하면 새로 시작합니다.'))resume(guest,now)
   if(!locked&&!cloud.pending)checkpoint()
  }
  if(locked)return syncFailure()
  window.addEventListener('beforeunload',e=>{if(cloud.pending){e.preventDefault();e.returnValue=true}})
  setInterval(async()=>{
   if(cloud.blocked||cloud.busy||document.hidden)return
   const local=cloud.rev
   try{
    const {rev:remote}=await requestAccount('history')
    if(!cloud.busy&&local===cloud.rev&&!cloud.blocked){
     if(remote>local)syncFailure(409)
     else savedMessage()
    }
   }catch(e){
    if(cloud.blocked||cloud.busy)return
    if(e===401)syncFailure(e)
    else syncMessage('연결 확인 중 · 마지막 저장 '+new Date(cloud.at).toLocaleString('ko-KR'))
   }
  },10000)
 }catch(e){syncFailure(e)}
}
