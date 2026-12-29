import {readFileSync,writeFileSync} from 'node:fs'
const file = name=>new URL(name,import.meta.url)
const read = name=>readFileSync(file(name),'utf8')
const html = read('profile.html.in').replace('/* RULES */',()=>read('rules.mjs').replace(/^export .*$/gm,''))
 .replace('/* LOCATIONS */',()=>read('cities.mjs').replace(/^export .*$/gm,'')+read('locations.mjs').replace(/^import .*$/gm,'').replace(/^export .*$/gm,''))
 .replace('/* LIVING */',()=>read('living.mjs').replace(/^export .*$/gm,''))
const page = html.replace('FONT_DATA',()=>readFileSync(file('Galmuri11.woff2')).toString('base64'))
 .replace('FONT_LICENSE',()=>read('LICENSE.txt'))
if(process.argv.includes('--check')){
 if(page!==read('preview.html'))throw Error('node phase1/build.mjs 실행 필요')
}else writeFileSync(file('preview.html'),page)
