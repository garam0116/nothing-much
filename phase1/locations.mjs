import {regionNames,zoneNames,cityRows} from './cities.mjs'
// 국가별 첫 항목부터 표시한다. 슬래시 뒤는 검색용 별칭이다.
const places = [
 ['대한민국/한국/Korea', '서울/Seoul','부산/Busan','인천/Incheon','대구/Daegu','대전/Daejeon','광주/Gwangju','울산/Ulsan','세종/Sejong','수원/Suwon','성남/Seongnam','용인/Yongin','고양/Goyang','부천/Bucheon','안양/Anyang','춘천/Chuncheon','강릉/Gangneung','속초/Sokcho','원주/Wonju','청주/Cheongju','천안/Cheonan','전주/Jeonju','목포/Mokpo','여수/Yeosu','경주/Gyeongju','포항/Pohang','창원/Changwon','제주/Jeju','서귀포/Seogwipo'],
 ['일본/Japan/日本','도쿄/Tokyo/東京/동경','오사카/Osaka/大阪','교토/Kyoto/京都','요코하마/Yokohama/横浜','후쿠오카/Fukuoka/福岡','삿포로/Sapporo/札幌','나고야/Nagoya/名古屋','고베/Kobe/神戸','센다이/Sendai/仙台','히로시마/Hiroshima/広島','나라/Nara/奈良','나하/Naha/那覇/오키나와','가와사키/Kawasaki/川崎','치바/Chiba/千葉','하치오지/Hachioji/도쿄도/八王子','무사시노/Musashino/도쿄도/武蔵野','미타카/Mitaka/도쿄도/三鷹'],
 ['중국/China','베이징/Beijing/北京/북경','상하이/Shanghai/上海/상해','광저우/Guangzhou','선전/Shenzhen','청두/Chengdu','홍콩/Hong Kong','마카오/Macau'],
 ['대만/Taiwan','타이베이/Taipei/台北','가오슝/Kaohsiung'],
 ['싱가포르/Singapore','싱가포르/Singapore'],['태국/Thailand','방콕/Bangkok','치앙마이/Chiang Mai'],
 ['베트남/Vietnam','하노이/Hanoi','호찌민/호치민/Ho Chi Minh','다낭/Da Nang'],
 ['필리핀/Philippines','마닐라/Manila','세부/Cebu'],['말레이시아/Malaysia','쿠알라룸푸르/Kuala Lumpur'],
 ['인도네시아/Indonesia','자카르타/Jakarta'],['인도/India','뉴델리/New Delhi','뭄바이/Mumbai'],
 ['미국/USA/United States','뉴욕/New York/NYC','로스앤젤레스/Los Angeles/LA','시카고/Chicago','샌프란시스코/San Francisco','시애틀/Seattle','보스턴/Boston','워싱턴 D.C./Washington DC','샌디에이고/San Diego','마이애미/Miami','호놀룰루/Honolulu','라스베이거스/Las Vegas','애틀랜타/Atlanta'],
 ['캐나다/Canada','토론토/Toronto','밴쿠버/Vancouver','몬트리올/Montreal','오타와/Ottawa','런던/London'],
 ['영국/UK/United Kingdom','런던/London','맨체스터/Manchester','리버풀/Liverpool','에든버러/Edinburgh','옥스퍼드/Oxford'],
 ['프랑스/France','파리/Paris','리옹/Lyon','마르세유/Marseille'],['독일/Germany','베를린/Berlin','뮌헨/Munich','함부르크/Hamburg','프랑크푸르트/Frankfurt'],
 ['이탈리아/Italy','로마/Rome','밀라노/Milan','베네치아/Venice','피렌체/Florence'],['스페인/Spain','마드리드/Madrid','바르셀로나/Barcelona'],
 ['포르투갈/Portugal','리스본/Lisbon'],['네덜란드/Netherlands','암스테르담/Amsterdam'],['벨기에/Belgium','브뤼셀/Brussels'],
 ['스위스/Switzerland','취리히/Zurich','제네바/Geneva'],['오스트리아/Austria','빈/Vienna/비엔나'],
 ['아일랜드/Ireland','더블린/Dublin'],['체코/Czechia','프라하/Prague'],['폴란드/Poland','바르샤바/Warsaw'],
 ['스웨덴/Sweden','스톡홀름/Stockholm'],['핀란드/Finland','헬싱키/Helsinki'],['노르웨이/Norway','오슬로/Oslo'],['덴마크/Denmark','코펜하겐/Copenhagen'],
 ['러시아/Russia','모스크바/Moscow','상트페테르부르크/Saint Petersburg'],['튀르키예/Turkey/터키','이스탄불/Istanbul'],
 ['호주/Australia/오스트레일리아','시드니/Sydney','멜버른/Melbourne','브리즈번/Brisbane','퍼스/Perth','캔버라/Canberra'],
 ['뉴질랜드/New Zealand','오클랜드/Auckland','웰링턴/Wellington'],['멕시코/Mexico','멕시코시티/Mexico City'],
 ['브라질/Brazil','상파울루/Sao Paulo','리우데자네이루/Rio de Janeiro'],['아르헨티나/Argentina','부에노스아이레스/Buenos Aires'],
 ['아랍에미리트/UAE','두바이/Dubai'],['이집트/Egypt','카이로/Cairo'],['남아프리카 공화국/South Africa','케이프타운/Cape Town','요하네스버그/Johannesburg']
].flatMap(([country,...cities])=>cities.map(city=>({
 countries:country.toLowerCase().split('/'),
 label:city.split('/')[0]+', '+country.split('/')[0],
 keys:(city+'/'+country).toLowerCase().split('/')
})))

const countryAliases=new Map(), cityInfo=new Map()
const regions=new Intl.DisplayNames('ko',{type:'region'})
const countryLabels={KR:'대한민국',AU:'호주',TR:'튀르키예',ZA:'남아프리카 공화국'}
const preferred=new Map()
for(const p of places){
 const country=p.label.split(', ')[1]
 for(const alias of p.countries)countryAliases.set(alias,country)
 for(const key of p.keys)if(!p.countries.includes(key))preferred.set(country+'/'+key,p)
}
const regionKeys={}
for(const [code,en] of Object.entries(regionNames)){
 const country=countryLabels[code]??regions.of(code)
 const aliases=[country,en,code].map(x=>x.toLowerCase())
 for(const alias of aliases)countryAliases.set(alias,country)
 regionKeys[code]=aliases
}
for(const p of places)p.search='\n'+p.keys.join('\n')+'\n'
const districts={MA:'매사추세츠',MN:'미네소타',OH:'오하이오',MD:'메릴랜드'}
for(const [code,admin,zone,latitude,...names] of cityRows){
 const country=countryLabels[code]??regionKeys[code][0]
 let existing
 for(const alias of names){
  const match=preferred.get(country+'/'+alias.toLowerCase())
  if(match&&!cityInfo.has(match.label)){existing=match;break}
 }
 const state=code==='US'?(districts[admin]??admin):''
 const base=names[0]+(state?' ('+state+')':'')
 let label=existing?.label??base+', '+country
 if(cityInfo.has(label)){
  label=base+' ('+admin+'), '+country
  let index=2
  while(cityInfo.has(label))label=base+' ('+admin+' '+(index++)+'), '+country
 }
 // The import orders rows by population, including homonyms.
 const rank=cityInfo.size
 cityInfo.set(label,{zone:zoneNames[zone],latitude})
 const search='\n'+names.join('\n').toLowerCase()+'\n'+regionKeys[code].join('\n')+'\n'+admin.toLowerCase()+'\n'+state+'\n'
 if(existing){
  existing.search+=search
  existing.rank=rank
 }else places.push({label,search,rank})
}
cityRows.length=0
let lastQuery,results
function findPlaces(query){
 const text=query.trim().toLowerCase()
 if(text===lastQuery)return results
 const words=text.split(/[\s,，()]+/).filter(Boolean)
 if(!words.length)return []
 const exact=[],partial=[]
 const country=countryAliases.get(text)
 const byCountry=country&&(!/^[a-z]{2}$/.test(text)||text==='uk')
 // A country after a comma is unambiguous. Keep bare state codes (MA,
 // CA, IN, ...) searchable when there is no comma.
 const parts=text.split(/[,，]/)
 const suffix=parts.length===2&&countryAliases.get(parts[1].trim())
 const terms=suffix?parts[0].split(/[\s()]+/).filter(Boolean):words.map(w=>
  words.length>1&&['uk','usa','한국'].includes(w)?countryAliases.get(w):w)
 const label=query.trim().replace(/\s*[,，]\s*/,', ')
 if(cityInfo.has(label))return [label]
 for(const p of places){
  if(byCountry){
   if(p.label.endsWith(', '+country))partial.push(p.label)
   continue
  }
  if(suffix&&!p.label.endsWith(', '+suffix))continue
  if(!terms.every(word=>p.search.includes(word)))continue
  if(p.search.includes('\n'+words[0]+'\n'))exact.push(p)
  else partial.push(p.label)
 }
 // Preserve the curated country and abbreviation order for broad searches.
 if(words.length===1&&!country&&text.length>1)
  exact.sort((a,b)=>(a.rank??Infinity)-(b.rank??Infinity))
 lastQuery=text
 results=exact.map(p=>p.label).concat(partial)
 return results
}
function countryName(value){
 const text=value.trim()
 return countryAliases.get(text.toLowerCase())??text
}
export {findPlaces,countryName,cityInfo}
