import {readFileSync,writeFileSync} from 'node:fs'
const file = name=>new URL(name,import.meta.url)
const read = name=>readFileSync(file(name),'utf8')
const html = read('profile.html.in').replace('/* RULES */',()=>read('rules.mjs').replace(/^export .*$/gm,''))
if(process.argv.includes('--check')){
 if(html!==read('preview.html'))throw Error('node phase1/build.mjs 실행 필요')
}else writeFileSync(file('preview.html'),html)
