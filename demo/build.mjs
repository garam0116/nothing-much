import {parseScenes} from './daily.mjs'
import { readFileSync, writeFileSync } from 'node:fs'
const read = name=>readFileSync(new URL(name,import.meta.url),'utf8')
const profile=read('../phase1/preview.html')
const part=(a,b)=>{
 const start=profile.indexOf(a), end=profile.indexOf(b,start+a.length)
 if(start<0||end<0)throw Error('인명부 구조 확인 필요 '+a)
 return profile.slice(start,end)
}
// Keep the tested form, search and event preview in the single-file demo.
// Embed the same WOFF2 once, as bytes for FontFace rather than a CSS URL.
const base=part('<!-- Copyright','</style>')
const font=part('@font-face{font-family:Galmuri;', '\n')
const data=font.match(/base64,([a-zA-Z0-9+/=]+)/)[1]
const daily=parseScenes(read('../daily-events-001.md'),read('../daily-events-002.md'),read('../daily-events-003.md'),read('../daily-events-004.md'),read('../daily-events-005.md'),read('../daily-events-006.md'),read('../daily-events-007.md'),read('../daily-events-008.md'),read('../daily-events-009.md'),read('../daily-events-010.md'),read('../daily-events-011.md'))
const engine=read('daily.mjs').replace(/^import .*$/m,'').replace(/^export /gm,'')
const html=read('index.html.in')
 .replace('<!-- base -->',()=>base.replace(font,'')+'</style>')
 .replace('<!-- editor -->',()=>part('<div class="layout">','</section>')
   .replace('<div class="row"><label for="age">','<details><summary>기본 정보　<small>나이, 생일, 국적, 학력, 키</small></summary>$&')
   .replace('<details id="personality"', '<label>게시판 관심사<select name="favorite"><option value="">두루 봅니다</option><option>생활</option><option>음식</option><option>여행</option><option>자연</option><option>문화</option></select></label><details id="personality"')
   .replace('<details><summary>연애','</details><details><summary>연애')
   .replaceAll(' open><summary','><summary')
   .replace('비가 오고 다른 사람의 연주를 두 번 들었다고 가정합니다.','비가 온다고 가정합니다.')
   .replace('<label class="flex">프로필','<label hidden>프로필'))
 .replace('/* editor */',()=>part('<script>','function registered(done)').slice(8)
   .replace('if(file.files[0]===blob)setPhoto(url)', 'if(file.files[0]===blob){setPhoto(resizePhoto(test));URL.revokeObjectURL(url)}')
   .replaceAll('URL.revokeObjectURL(photo)','releaseDraft(photo)')
   .replace('pair:true,visible:true,listened:true','pair:false,visible:false,listened:false'))
 .replace('/* art */',()=>read('art.js'))
 .replace('/* app */',()=>engine+'\n'+read('sync.js')+'\n'+read('backup.js')+'\n'+read('app.js').replace('DAILY_SCENES',()=>JSON.stringify(daily)).replace('GALMURI_DATA',data))
const out=new URL('../index.html',import.meta.url)
if(process.argv.includes('--check')){
 if(read('../index.html')!==html)throw Error('node demo/build.mjs 실행 필요')
}else writeFileSync(out,html)
