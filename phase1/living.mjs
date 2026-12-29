// Only explicit settings affect the simulation. Legacy notes remain private.
const livingFields={
 '직업 · 경제 상황과 주거':[
  ['job','직업','회사원|서점 직원|제과점 직원'],
  ['assets','자산','매우 부족|빠듯|보통|여유|부유|초부유'],['income','소득','없음|불규칙|안정적|고소득'],
  ['allowance','월 여윳돈','거의 없음|적음|보통|넉넉함'],['spending','소비 성향','절약형|계획형|충동형|과시형'],
  ['housing','주거','기숙사|월세|자가|저택']],
 '특기와 재능 · 가치관':[
  ['skill','특기','수리|요리|연주|그림'],['talent','재능','손재주|음악|그림|언어'],
  ['priority','가치관','오래 쓰기|시간 아끼기|나누기|완벽주의|인정받기'],['worry','고민','실수|시선|발표']],
 '출생지와 언어':[['birthplace','출생지'],['language','사용 언어']],
 '몸과 생활 습관':[['bodyGoal','체중 목표','유지|늘리기|줄이기'],['blood','혈액형','A|B|O|AB']],
 '가족과 주변 사람':[['relative','안부 대상','부모님|형제자매|조부모님|친구'],['ideal','이상형','다정한 사람|유쾌한 사람|취미가 같은 사람']],
 '지난 일과 꿈':[['past','지난 일','이사|전학|첫 공연'],['secret','비밀','몰래 준비하는 선물|필명으로 쓴 글'],['dream','꿈','독립|개인전|공연|책 출간']]
}

function spendingMoney(p,minute=0){
 // Relative buying power, not a real currency. Irregular income varies by month.
 const month=Math.floor((minute-(p.joined??0))/43200)
 const reserve=({'매우 부족':2,빠듯:12,보통:35,여유:60,부유:120,초부유:300})[p.assets]??25
 const income=({없음:0,불규칙:month%2?40:5,안정적:25,고소득:75})[p.income]??15
 const budget=({'거의 없음':4,적음:20,보통:55,넉넉함:120})[p.allowance]??reserve+income
 return Math.max(0,budget-(p.life?.purchaseMonth===month?50:0))
}

const interests={
 독서:/책|도서관|서점|책갈피/,기타:/기타|피크|연주/,작곡:/음악|멜로디|악보|녹음/,요리:/요리|식빵|반죽|부엌|냄비/,
 사진:/사진|렌즈|촬영/,그림:/그림|스케치|물감|연필/,자전거:/자전거|바퀴/,운동:/운동|산책|달리기/,
 수리:/수리|고쳤|공구|나사/,손재주:/접었|잘랐|오렸|꿰맸/,연주:/연주|악기/,음악:/기타|연주|노래|악보/,언어:/번역|외국어|편지/,
 '오래 쓰기':/수리|다시 쓰|고쳐|중고/,나누기:/나눠|나누|빌려|선물/,'시간 아끼기':/미리|예약|지름길/,
 완벽주의:/고쳐|다시|정리/,인정받기:/공개|올렸|댓글/,공연:/연주|공연/,개인전:/전시|사진|그림/,'책 출간':/글을|원고|책장/,독립:/이사|방을/
}
function profileAffinity(p,entry,scene,minute){
 const text=(scene.chapter??'')+' '+entry.text
 let weight=1
 for(const key of [p.hobbies,p.skill,p.talent,p.priority,p.dream]){
  if(Object.hasOwn(interests,key)&&interests[key].test(text))weight*=1.6
 }
 if(/샀습니다|구매했|주문했/.test(text)){
  if(p.assets||p.allowance||p.income)weight*=spendingMoney(p,minute)<30?.4:1.2
  if(p.spending==='절약형')weight*=.6
  if(p.spending==='충동형')weight*=1.7
 }
 return Math.min(weight,4)
}

// Each hobby has a one-off story. Keep its first action in episodeDates
// even after the diary has rolled over or the player restores a backup.
const hobbyStories={
 독서:['책갈피가 없어 세탁소 영수증을 꽂았습니다.','책을 펼치다 맡겨 둔 바지를 찾으러 갔습니다.'],
 기타:['기타 코드표에서 손가락이 제일 덜 바쁜 칸에 별을 그렸습니다.','별을 그린 코드 두 개를 번갈아 짚다 보니 해가 졌습니다.'],
 작곡:['떠오른 가락을 녹음하는데 전자레인지가 울렸습니다.','지난번 녹음한 가락을 흥얼거리다 끝에 ‘띵’까지 붙였습니다.'],
 요리:['국을 끓이다 간을 본 횟수만큼 조리법 옆에 점을 찍었습니다.','조리법 옆에 찍힌 점을 세다가 ‘작은 숟가락 쓸 것’이라고 적었습니다.'],
 사진:['골목 사진마다 같은 창문에 빨간 양말이 걸려 있습니다.','빨간 양말이 사라진 창문을 찍었습니다. 사진 제목은 ‘맑음’입니다.'],
 그림:['종이 귀퉁이에 그린 고양이 꼬리가 종이 밖으로 나갔습니다.','종이를 한 장 더 붙여 고양이 꼬리를 마저 그렸습니다.'],
 자전거:['자전거를 세우고 다리 밑에서 손뼉을 한 번 쳐 봤습니다.','같은 다리 밑을 지나며 이번에는 자전거 종을 울려 봤습니다.'],
 운동:['공원 한 바퀴를 도는 동안 만난 강아지 수를 운동 일지에 적었습니다.','운동 일지에 ‘세 바퀴, 여덟 마리, 지난번 만난 애 둘’이라고 적었습니다.']
}

// Revisit a detail from the completed pair after the usual 30-day interval.
const hobbyReturns={
 독서:['새 책에 꽂을 영수증을 고르다 지난번 세탁소 영수증을 발견했습니다.','세탁소 영수증 뒤에 다 읽은 책 제목을 적었습니다. 바지 두 벌 아래에 소설 한 권입니다.'],
 기타:['별 두 개가 있던 코드표에 작은 별을 하나 더 그렸습니다.','새로 그린 별을 지웠습니다. 손가락이 편한 자리에 다시 그렸습니다.'],
 작곡:['전자레인지 소리가 들어간 녹음을 다시 듣고 마지막 부분만 잘라 냈습니다.','잘라 낸 ‘띵’을 맨 앞으로 옮겼습니다. 이번에는 시작 신호 같습니다.'],
 요리:['점이 잔뜩 찍힌 조리법을 펼치고 가장 작은 숟가락을 꺼냈습니다.','국을 한 냄비 더 끓였습니다. 이번에는 점 세 개로 끝났습니다.'],
 사진:['‘맑음’을 찍었던 창문에 파란 양말이 걸렸습니다. 사진 제목을 한참 고민했습니다.','파란 양말 사진도 ‘맑음’으로 저장했습니다. 파일 이름 끝에 숫자 2가 붙었습니다.'],
 그림:['두 장에 걸쳐 그린 고양이를 다시 그렸습니다. 이번에는 꼬리부터 시작했습니다.','고양이 수염을 그리려고 종이를 한 장 더 붙였습니다.'],
 자전거:['종을 울리던 다리 밑에서 자전거를 세우고 손뼉과 종소리를 번갈아 내 봤습니다.','다리 밑을 그냥 지나쳤다가 자전거를 돌렸습니다. 종을 딱 한 번 울렸습니다.'],
 운동:['운동 일지에 강아지 이름을 쓸 칸을 만들었습니다. 이름을 아는 강아지는 없습니다.','운동 일지 첫 칸에 ‘항상 반대로 도는 흰 애’라고 적었습니다.']
}

function lifeEpisodes(p,minute=0,season){
 const rows=[]
 function add(key,fields,text,next,delay=1){
  rows.push({key,fields:fields.split(' '),text,next,delay})
 }
 const cash=spendingMoney(p,minute)
 for(const [name,pair] of Object.entries(hobbyStories)){
  if(!(Array.isArray(p.hobbies)?p.hobbies.includes(name):p.hobbies===name))continue
  const dates=p.life?.episodeDates
  if(dates?.['hobby-'+name]==null)add('hobby-'+name,'hobbies',...pair)
  else if(dates['finished-'+name]!=null&&minute-dates['finished-'+name]>=43200&&dates['return-'+name]==null)
   add('return-'+name,'hobbies',...hobbyReturns[name])
 }
 const frugal=p.priority==='오래 쓰기'||p.spending==='절약형'
 const hands=p.skill==='수리'||p.talent==='손재주'
 if(p.assets||p.income||p.spending||p.allowance||p.priority||hands||p.hobbies==='자전거'){
  const field='assets income allowance spending'+(hands?' skill talent':'')+(p.hobbies==='자전거'?' hobbies':'')
  if(frugal||hands)add('bike',field,
   hands?'자전거 바퀴에서 공기가 새는 곳을 소리만 듣고 찾았습니다. 패치를 붙였습니다.':'자전거 수리비를 알아보다가 직접 펑크를 때웠습니다. 설명서를 세 번 읽었습니다.',
   '지난번 고친 뒷바퀴를 눌러 봤습니다. 앞바퀴보다 단단합니다.')
  else if(cash<30)add('bike',field,'자전거에 펑크가 났습니다. 수리비를 세어 보다 자전거를 끌고 집에 왔습니다.',
   '무료 자전거 수리 교실에 갔습니다. 돌아올 때는 자전거를 타고 왔습니다.',3)
  else if(p.priority==='나누기')add('bike',field,'동네 작업대에서 펑크를 때우고 남은 패치를 두고 왔습니다.','공동 작업대에 들렀습니다. 패치 옆에 누군가 공기 주입기를 가져다 뒀습니다.')
  else if(cash>=90||p.priority==='시간 아끼기')add('bike',field,'자전거 출장 수리를 불렀습니다. 차를 우리는 사이에 수리가 끝났습니다.','수리 기사가 알려 준 대로 타이어 옆면에서 공기압 숫자를 찾았습니다.')
  else add('bike',field,'장을 보는 동안 자전거를 수리점에 맡겼습니다.','수리점에서 받아 온 낡은 튜브로 짐받이 끈을 만들었습니다.')
 }
 if(p.assets||p.income||p.allowance||p.spending){
  const field='assets income allowance spending'
  const [text,next]=frugal?['냉장고 문틈에 종이를 끼워 봤습니다. 한쪽만 쑥 빠집니다.','냉장고 고무 패킹을 갈았습니다. 종이가 더는 빠지지 않습니다.']:
   cash<30?['냉장고가 멈췄습니다. 녹기 전에 냉동 만두를 전부 쪘습니다.','지난번 찐 만두를 팬에 구웠습니다. 이번에는 군만두입니다.']:
   cash<90?['냉장고 수리 견적을 세 군데에서 받았습니다.','냉장고를 고쳤습니다. 한동안 부엌이 너무 조용했다는 걸 알았습니다.']:
   ['새 냉장고를 주문했습니다. 색상을 고르는 데 이틀이 걸렸습니다.','새 냉장고가 왔습니다. 예전 냉장고에 붙였던 자석이 붙지 않습니다.']
  add('fridge',field,text,next)
 }
 if(p.assets){
  const scene={
   '매우 부족':['버스비를 따로 빼고 지갑 속 동전을 늘어놓았습니다.','남겨 둔 버스비로 돌아오는 길에 창가 자리를 잡았습니다.'],
   빠듯:['마트에서 두부 할인 시간을 물어봤습니다.','할인 시간에 맞춰 갔더니 두부가 딱 한 모 남았습니다.'],
   보통:['이번 달 생활비를 정리하다 빠뜨린 영수증 한 장을 찾았습니다.','지난번 찾은 영수증 덕에 가계부가 딱 맞았습니다.'],
   여유:['이번 달에 남은 돈으로 주말 여행을 갈까 생각 중입니다.','기차 시간표를 펴고 창가 자리를 찾아봤습니다.'],
   부유:['예금 만기 안내장을 책갈피로 썼습니다.','은행에 갈 때 읽던 책까지 들고 갔습니다.'],
   초부유:['자산 관리 상담을 마치고 돌아와 상담실에서 마신 차 이름을 물어봤습니다.','답장이 왔습니다. 집에 있는 차와 같은 종류였습니다.']
  }[p.assets]
  if(scene)add('assets','assets',...scene)
 }
 if(p.income){
  const scene={
   없음:['당분간 들어올 돈이 없어 정기 결제 목록을 펼쳤습니다.','한동안 쓰지 않은 구독 하나를 정리했습니다.'],
   불규칙:['입금 날짜에 연필로 물음표를 쳐 뒀습니다.','입금 날짜를 다시 물어보고 물음표를 옆 칸으로 옮겼습니다.'],
   안정적:['다음 입금일에 맞춰 자동 이체를 걸어 뒀습니다.','자동 이체 날짜가 휴일이면 어떻게 되는지 찾아봤습니다.'],
   고소득:['이번 달 수입에서 저축할 몫을 늘렸습니다.','저축 목표 달성일을 몇 달 앞으로 당겼습니다.']
  }[p.income]
  if(scene)add('income','income',...scene)
 }
 if(p.housing){
  const room={기숙사:'공용 세탁기에 남은 시간을 적어 왔습니다.',월세:'집주인에게 보낼 수도꼭지 사진을 찍었습니다.',자가:'벽에 선반을 달 자리를 연필로 표시했습니다.',저택:'손님방 세 곳에 둔 시계를 맞췄습니다.'}[p.housing]
  if(room)add('room','housing',room,{기숙사:'오늘은 빨래 바구니를 들고 정확히 1분 먼저 도착했습니다.',월세:'수도꼭지 사진을 다시 찍었습니다. 이번엔 물방울도 보입니다.',자가:'선반을 달고 연필 자국을 지웠습니다.',저택:'가장 먼 손님방 시계만 벌써 일 분 늦습니다.'}[p.housing])
 }
 if(p.spending)add('shop','spending',({
  절약형:'가격표를 찍고 다음 할인 날짜를 달력에 적었습니다.',계획형:'장보기 목록에 예상 금액을 한 줄씩 더했습니다.',
  충동형:'우유를 찾으러 갔다가 딸기 모양 컵부터 집었습니다.',과시형:'쇼윈도에 진열된 신상 가방을 메고 거울 앞에서 사진을 찍었습니다.'
 })[p.spending],'지난번 눈에 들어왔던 물건이 오늘도 생각나서 가게 앞을 한 바퀴 돌았습니다.')
 if(p.skill)add('skill','skill',({수리:'헐거운 서랍 손잡이를 조였습니다.',요리:'계량컵 없이 반죽을 여섯 덩이로 똑같이 나눴습니다.',연주:'악보 없이도 마지막 소절까지 연주했습니다.',그림:'펜을 떼지 않고 찻잔을 그렸습니다.'})[p.skill],
  '지난번 한 일을 설명하려고 처음부터 천천히 해 봤습니다. 평소보다 어려웠습니다.')
 if(p.talent)add('talent','talent',({손재주:'종이 한 장으로 작은 서랍을 접었습니다.',그림:'풍경을 한 번 보고 골목 끝 간판까지 그렸습니다.',음악:'카페에서 들은 멜로디를 집에 와서 그대로 흥얼거렸습니다.',언어:'한 번 들은 인사말을 억양까지 따라 했습니다.'})[p.talent],
  p.priority==='완벽주의'?'지난번 연습한 것에서 딱 한 군데가 마음에 걸려 아침부터 다시 해 봤습니다.':p.priority==='인정받기'?'지난번 해 본 걸 누군가에게 보여 주고 싶어 휴대폰 카메라를 켰습니다.':'지난번 해 본 걸 다시 해 봤습니다. 두 번째에는 절반도 안 걸렸습니다.')
 if(p.priority)add('value','priority',({'오래 쓰기':'해진 가방에 덧댈 천을 골랐습니다.','시간 아끼기':'아침에 입을 옷을 순서대로 걸어 뒀습니다.',나누기:'나눠 줄 쿠키를 한 봉지씩 포장했습니다.',완벽주의:'삐뚤어진 글자 하나 때문에 편지를 다시 썼습니다.',인정받기:'칭찬받았던 문장을 수첩 첫 장에 옮겼습니다.'})[p.priority],
  ({'오래 쓰기':'가방에 덧댄 천으로 안주머니까지 만들었습니다.','시간 아끼기':'옷을 빨리 입고 남은 시간에 잠깐 더 잤습니다.',나누기:'빈 쿠키 봉투에 사탕이 담겨 돌아왔습니다.',완벽주의:'편지 두 장을 나란히 놓고 처음 쓴 쪽을 골랐습니다.',인정받기:'수첩을 펼칠 때마다 첫 장에서 조금 웃습니다.'})[p.priority])
 if(p.hobbies==='자전거'&&p.talent==='그림')add('ride','hobbies talent','자전거로 지나온 길을 엽서 뒷면에 그렸습니다.','지난번 그린 지도를 따라 달리다 빠뜨린 갈림길을 그려 넣었습니다.')
 if(p.worry)add('worry','worry','수첩에 ‘'+p.worry+' 때문에 망설인 일’이라고 적었습니다.','망설였던 일을 한 번 해 보고 수첩에 작은 동그라미를 그렸습니다.')
 if(p.birthplace)add('origin','birthplace','태어난 곳인 '+p.birthplace+'의 옛 거리 사진을 찾아봤습니다.','지난번 본 옛 사진과 지금 지도를 맞춰 보다가 골목 하나를 찾았습니다.')
 if(p.language)add('words','language',p.language+' 사전에서 좋아하는 단어 하나를 찾아 적었습니다.','적어 둔 단어로 짧은 문장을 만들었습니다.',p.talent==='언어'?1:3)
 if(p.bodyGoal)add('body','bodyGoal','운동 일지 첫 장에 ‘체중 '+p.bodyGoal+'’라고 적었습니다.','운동 일지에 몸무게 대신 오늘 산책한 길을 그렸습니다.')
 if(p.blood)add('blood','blood','헌혈 안내문에서 '+p.blood+'형 표시를 찾았습니다.','헌혈하러 가기 전에 확인해야 할 항목을 읽어 봤습니다.')
 if(p.relative)add('family','relative',p.relative+'에게 안부 전화를 걸었다가 저녁 메뉴 얘기만 했습니다.','지난 통화에서 들은 저녁 메뉴를 오늘 직접 만들어 봤습니다.')
 if(p.ideal&&+p.age>=18&&p.interest!=='연애 감정 없음')add('ideal','ideal','이상형을 묻는 질문에 ‘'+p.ideal+'’이라고 적었습니다.','이상형을 적은 종이 한쪽에 좋아하는 영화 속 대사를 덧붙였습니다.')
 if(p.past)add('past','past','‘'+p.past+'’이라고 적힌 옛 사진 봉투를 발견했습니다.','꺼내 둔 사진 뒷면에 기억나는 날짜를 연필로 적었습니다.')
 if(p.secret)add('secret','secret',p.secret==='필명으로 쓴 글'?'필명으로 쓴 글의 주소를 혼자 보는 수첩에 적었습니다.':'몰래 준비하는 선물을 옷장 맨 위에 숨겼습니다.','비밀을 털어놓을까 하다가 혼자 웃고 말았습니다.')
 if(p.dream)add('dream','dream','달력에 ‘'+p.dream+' 준비 첫날’이라고 적었습니다.',({독립:'혼자 살 방의 도면에 침대를 그려 넣었습니다.',개인전:'첫 전시에 걸 작품 한 점을 골랐습니다.',공연:'첫 공연에서 부를 노래의 순서를 바꿨습니다.','책 출간':'책의 첫 문장을 썼습니다. 제목은 벌써 여섯 개입니다.'})[p.dream],7)
 if(season){
  const place=p.home.split(/[,，]/)[0]
  const rivers={'케임브리지, 영국':'캠강','케임브리지 (매사추세츠), 미국':'찰스강'}
  const river=rivers[p.home]
  if(river)add('river','home',river+'을 따라 걷다 다리 위에서 자전거 몇 대가 지나가는지 세어 봤습니다.','같은 다리에 서서 이번에는 지나가는 배를 세어 봤습니다.')
  if(season!=='열대')add('season-'+season,'home',place+'의 '+season+' 풍경을 한 장 찍었습니다.','계절마다 같은 곳에서 사진을 찍으려고 지도에 표시를 남겼습니다.')
 }
 return rows.filter(row=>row.text&&row.next)
}
export {hobbyStories,hobbyReturns,livingFields,lifeEpisodes,spendingMoney,profileAffinity}
