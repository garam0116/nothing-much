(()=>{
const samples=[
 ['한유진','도쿄, 일본','식빵 여섯 장 중 가장 잘 나온 한 장을 고르고 있습니다.','제과점에서 일합니다. 쉬는 날에도 빵을 굽습니다.'],
 ['로빈 벨','런던, 영국','도시락 뚜껑을 열었다가 다시 닫았습니다.','서점에서 일합니다. 늦은 점심을 먹으며 게시판을 읽습니다.'],
 ['유이','요코하마, 일본','기타 케이스에 붙은 가격표를 떼고 있습니다.','지난봄에 처음으로 기타를 샀습니다.'],
 ['민수','서울, 대한민국','회사 냉장고에 넣어 둔 푸딩에 자기 이름을 썼습니다.','우표를 모읍니다. 같은 우표를 여러 장 갖고 있습니다.'],
 ['Oliver Park','뉴욕, 미국','책의 마지막 장을 읽으려고 한 정거장 더 갔습니다.','지하철에서 책을 읽습니다.']
]
// Each post owns its comments. Personal notes stay on the profile.
const examplesBoard=[
 [1,'어제 올라온 식빵 사진을 찾습니다','점심 먹으면서 다시 보려는데 제목이 기억 안 나네요.',[[3,'‘어제 구운 식빵입니다’로 검색해 보세요.'],[1,'찾았어요. 감사합니다. 이제 밥 먹을게요.']]],
 [2,'소리 작게 해 주세요','처음으로 한 곡을 끝까지 쳤어요. 끝에 한숨만 잘라 냈습니다. 신청곡도 받을게요.',[[1,'끝나고 한 번 더 들었어요.']]],
 [3,'냉장고에 이름 쓸 때 무슨 펜 쓰세요?','물기가 있어서 자꾸 지워져요.',[[0,'저는 마스킹 테이프에 써서 붙여요.']]],
 [4,'책갈피로 쓰던 영수증을 찾습니다','어느 책에 끼웠는지 기억이 안 나서 책을 전부 흔들어 보고 있어요.',[]],
 [0,'어제 구운 식빵입니다','식히는 동안 한 장 먹어서 다섯 장만 남았어요.',[[1,'빵 결이 참 고와요. 내일도 올려 주시나요?']]],
 [0,'오늘은 집에서 구웠어요','여섯 장 중에 이게 제일 잘 나왔습니다.',[]]
]
// Minutes from July 6, 22:14 KST. Preserve original registration times on redraw.
const sampleTimes=[[-12,-8,-4],[-76*1440-50,-76*1440-41],[-85,-78],[-120],[-1440,-1435],[1]]
examplesBoard.forEach((entry,i)=>{
 entry[5]=[null,'녹음 · 첫 연주.mp3',null,null,'사진 · 식빵.jpg','사진 · 오늘의 빵.jpg'][i]
 entry[4]=sampleTimes[i][0]
 entry[3].forEach((comment,j)=>comment.push(sampleTimes[i][j+1]))
})
const cast=samples.map(([name,home,action,bio],id)=>({name,home,action,bio,photo:portrait(id),id}))
function createWorld(people){
 return {people,threads:people.length?examplesBoard:[],tick:0,log:people.map((p,i)=>({id:p.id,text:p.action,at:-i*3}))}
}
cast.forEach((p,i)=>{
 p.favorite=['음식','문화','자연','생활','여행'][i]
 p.life=life()
 p.job=['제과점 직원','서점 직원',null,'회사원'][i]
})
// The example performance and its first reply predate the opening scene.
Object.assign(cast[2].life.last,{31:-94,34:-77,35:-76,71:-76,73:-76})
cast[2].life.post={index:1,audio:true,first:1,read:true,saved:true,open:true}
worlds[0]=createWorld(cast)
// Earlier demo activity, kept separate from each person's current action.
for(const [id,number] of [[0,'019'],[1,'016'],[2,'036'],[3,'025'],[4,'020'],[0,'012'],[1,'011']]){
 worlds[0].log.push({id,text:dailyScenes[number],at:-3*worlds[0].log.length})
}
world=worlds[0]
renderPage()
})()
