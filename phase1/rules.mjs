const labels={stock:'상점 재고',pick:'기타 안에 빠진 피크',practice:'기타 연습 중',ready:'이전 연습으로 완주 가능',finished:'이미 완주함',take:'본인 연주 녹음',sigh:'끝에 남은 한숨',edited:'편집 완료',debuted:'이미 연주 공개',pair:'교류 가능한 두 사람',visible:'접근 가능한 연주 글',listened:'두 번 이상 재생',first:'이 글의 첫 댓글 있음',read:'연주자가 첫 댓글 읽음',saved:'해당 댓글 캡처 보유',open:'신청곡 접수 중',asked:'두 사람의 의뢰 있음',recorded:'그 의뢰의 녹음 완료',unpublished:'공개 전',sent:'신청자에게 전달됨',slump:'연습 부진',playable:'전달 파일 재생 가능',rain:'수신자 도시에 비',morning:'수신자 현지 아침',recent:'직전과 같은 소재',cool:'해당 반복 간격 미경과'}
const conditions={
'031':'stock','032':'pick !cool','033':'practice !cool','034':'practice ready !finished','035':'take sigh','071':'take edited !debuted','072':'pair visible listened !first','073':'visible first read !saved','085':'pair visible first open !asked','086':'pair asked recorded unpublished !sent','092':'saved practice slump !cool','098':'sent playable rain morning !cool'}
function judge(id,s){
 const errors=[], factors=['기본 1']
 for(const key of conditions[id].split(' ')){
  const neg=key.startsWith('!'), k=key.replace('!','')
  if(s[k]!==!neg)errors.push(labels[k]+(s[k]==null?' 미확인':neg?' 상태라 제외':' 필요'))
 }
 if(['031','032','033','034','092'].includes(id)&&s.guitar!==(id==='031'?'no':'yes'))errors.push(!s.guitar?'기타 보유 여부 미입력':id==='031'?'이미 기타 보유':'기타 필요')
 let weight=1
 if(id==='031'){
  if(!(s.price>0))errors.push('가격 미확인')
  if(s.wallet==null||s.wallet==='')errors.push('잔액 미입력')
  else if(+s.wallet<s.price)errors.push('잔액 부족')
  if(s.days==null||s.days===''||s.days<30)errors.push('구매 후 30일 경과 필요')
 }
 if(['072','085'].includes(id)){
  if(s.initiates){weight*=2;factors.push('먼저 말 걸기 2')}
  if(s.hesitates){weight*=0.5;factors.push('낯가림 0.5')}
 }
 if(id==='031' && s.values==='절약'){weight*=0.5;factors.push('절약 0.5')}
 if(s.recent){weight*=.5;factors.push('반복 0.5')}
 return {weight:errors.length?0:weight,reason:errors.length?errors.join(' · '):factors.join(' × ')}
}
export {judge,conditions,labels}

// 같은 비 오는 저녁을 가정한 비교용 후보. 원고 번호가 없는 문장은 새 시안이다.
function evening(p, post) {
 const name=p.name.trim()
 if(!name || !p.home.trim())return []
 const who=name+(/[가-힣]$/.test(name) ? (name.charCodeAt(name.length-1)-44032)%28?'이':'가' : ' · ')
 const has=(field,term)=>Array.isArray(p[field]) ? p[field].includes(term)
  : p[field]?.split(/[,，]/).some(v=>v.trim()===term)
 const comment=judge('072',{initiates:p.initiates,hesitates:p.hesitates,...post})
 const quote=({'존댓말':'끝나고 한 번 더 들었어요.','반말':'끝나고 한 번 더 들었어.','짧게':'두 번 들었어요.'})[p.style==='반말'&&post.mutualInformal!==true?'존댓말':p.style] || '끝나고 한 번 더 들었어요.'
 const entries=[]
 function add(id,title,weight,text,why){
  if(weight>0)entries.push({id,title,weight,text:who+' '+text,why})
 }
 const music=has('hobbies','기타')||has('hobbies','작곡')
 add('030','빗소리',music?3:1,'창틀에 떨어지는 빗소리에 맞춰 책상을 두드렸습니다.',music?'취미에 기타 또는 작곡':'비 오는 밤')
 const books=has('hobbies','독서')
 add('023','책장 정리',(books?2:1)*(p.orderly?2:1),'책을 색깔순으로 꽂았습니다. 찾는 데는 시간이 좀 걸립니다.',[books&&'독서',p.orderly&&'정리정돈'].filter(Boolean).join(' · ')||'집에 책장이 있음')
 const frequency=value=>[0,0,0.5,1,1.5,2][value??3]
 const visit=frequency(p.visit)
 if(p.visit!=null){
  add('browse','게시판 방문',visit,'자유게시판을 새로 고쳤습니다. 맨 위에는 아직 같은 글이 있습니다.','방문 '+p.visit+'/5')
  add('post','새 글',visit*frequency(p.write),'자유게시판에 글을 올렸습니다. “다들 비 올 때 뭐 들으세요?”','방문 × 새 글 '+p.write+'/5')
  add('greeting','인사',1+Math.abs(p.approach-3)/2,p.approach>3?'엘리베이터에서 먼저 인사를 건넸습니다.':p.approach<3?'인사할 타이밍을 놓쳐 층수만 봤습니다.':'이웃과 고개를 숙여 인사했습니다.','먼저 다가가기 '+p.approach+'/5')
  add('feeling','감정 표현',1+Math.abs(p.emotion-3)/2,p.emotion>3?'좋아하는 곡이 나오자 박수를 쳤습니다.':p.emotion<3?'좋아하는 곡이 나오자 발끝만 움직였습니다.':'좋아하는 곡을 흥얼거렸습니다.','감정 표현 '+p.emotion+'/5')
  const subject=p.mbti?.[1]==='N'?'언젠가 열 공연':p.mbti?.[1]==='S'?'내일 장보기':'주말 산책'
  add('habits','계획',1+Math.abs(p.plan-3)/2,subject+'에 대해 '+(p.plan>3?'준비 목록을 세 줄 적었습니다.':p.plan<3?'한참 생각하다가 일단 과자를 뜯었습니다.':'달력에 한 줄 적었습니다.'),'계획성 '+p.plan+'/5')
 }
 add('072','첫 댓글',comment.weight*visit*frequency(p.reply),(name==='유이'?'로빈':'유이')+'의 연주 녹음에 댓글을 달았습니다. “'+quote+'”',
 (p.visit!=null?'방문 × 댓글 '+p.reply+'/5 · ':'')+(p.initiates&&!p.hesitates?'먼저 말을 검':p.hesitates&&!p.initiates?'낯을 가림':'연주를 두 번 들음'))
 const bread=has('likes','빵')
 add('006','내일 아침',has('dislikes','빵')?0:bread?2:1,'내일 아침에 먹을 빵을 생각하며 잠들었습니다.',bread?'좋아하는 음식에 빵':'잠들기 전')
 const birthday=p.birthday?.trim().split(/[.\/-]/).map(Number).join('-')
 if(birthday===(p.today??'4-3')){
  const grows=p.aging&&p.age!=null&&p.age!==''&&Number.isInteger(+p.age)&&+p.age>=0
  add('birthday','생일',1,grows?
   '만 '+(+p.age+1)+'세가 됐습니다. 케이크에 꽂은 숫자 초를 사진으로 남겼습니다.':
   '케이크에 꽂았던 초를 씻어 내년 몫으로 챙겼습니다.',grows?'다음 생일 · 만 '+p.age+'세 → '+(+p.age+1)+'세':'생일 당일')
 }
 if(p.education){
  const [school,status]=p.education.split(' ')
  const scene={
   '재학':school+' 시간표를 휴대폰 배경으로 바꿨습니다. 시계에 첫 수업이 가렸습니다.',
   '휴학':'지난 학기 수업 알람이 아직도 월요일마다 울린다는 걸 알았습니다.',
   '졸업':school+' 동창 모임에서 단체 사진을 받았습니다. 눈을 감은 건 이번에도 혼자였습니다.'
  }[status]
  if(scene)add('education','학교 소식',status==='재학'?2:1,scene,p.education)
 }
 if(Number.isFinite(p.height)&&p.height>0){
  const reach=Math.floor(p.height*1.25)
  const high=reach<210
  add('height','찬장 맨 위 칸',high?2:1,high?
   '맨 위 칸의 찻잔을 꺼내려고 발판을 가져왔습니다. 그 위에 올라서니 찻잔 안에 먼지가 보였습니다.':
   '서서 맨 위 칸의 찻잔을 꺼냈습니다. 그 뒤에서 잊고 있던 찻잔이 하나 더 나왔습니다.',
   '키 '+p.height+'cm · 예상 손끝 높이 '+reach+'cm · 선반 210cm')
 }
 if(p.nationality){
  const country=p.residence??p.home.split(/[,，]/)[1]?.trim()
  const abroad=country&&country!==p.nationality
  add('nationality','서류 정리',abroad?2:1,abroad?
   '근처에 있는 '+p.nationality+' 재외공관의 업무 시간을 찾아봤습니다. 오늘은 이미 문을 닫았습니다.':
   '여권 신청서의 국적 칸에 “'+p.nationality+'”까지 적고 사진을 찾으러 갔습니다.',
   '국적 '+p.nationality+(country?' · 거주 국가 '+country:''))
 }
 if(['서점 직원','서점원'].includes(p.job?.trim()))add('bookshop','서점',1,'집에 와서도 책등이 바깥을 향하게 가방을 정리했습니다.','서점 근무 · 새 원고')
 if(p.job==='제과점 직원')add('bakery','제과점',1,'집에 가져온 식빵을 가게에서 하던 대로 진열했습니다.','제과점 근무 · 새 원고')
 if(p.job==='회사원')add('office','퇴근 후',1,'집에 와서야 목에 걸린 사원증을 발견했습니다.','회사 근무 · 새 원고')
 if(has('hobbies','요리'))add('013','저녁 준비',2,'마늘 한 쪽이라는 문장을 읽고 여섯 쪽을 다졌습니다.','요리')
 if(has('hobbies','작곡'))add('007','잠결',1,'잠결에 들은 멜로디를 흥얼거려 녹음했습니다.','작곡')
 const total=entries.reduce((sum,x)=>sum+x.weight,0)
 return entries.map(x=>({...x,share:x.weight/total})).sort((a,b)=>b.weight-a.weight)
}
export {evening}
