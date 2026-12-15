import {build} from 'esbuild'
import fs from 'node:fs'
const {outputFiles:[game]}=await build({entryPoints:['src/main.js'],write:false,bundle:true,minify:true,format:'iife',target:'es2020',legalComments:'eof'})
// The game code lives inside dist/index.html, in the <script data-bundle> block.
const page='dist/index.html', html=fs.readFileSync(page,'utf8'), open='<script data-bundle>\n', close='\n</script>'
const start=html.indexOf(open), end=html.indexOf(close,start)
if(start<0||end<0) throw Error(page+' has no <script data-bundle> block to put the game code in')
fs.writeFileSync(page,html.slice(0,start+open.length)+game.text.trimEnd()+html.slice(end))
for(const [name,weight,style='normal'] of [['barlow',500],['barlow',700],['barlow-condensed',700,'italic'],['orbitron',900]]){
 fs.copyFileSync('node_modules/@fontsource/'+name+'/files/'+name+'-latin-'+weight+'-'+style+'.woff2','dist/'+name+weight+'.woff2')
}
let credits=''
for(const dir of ['three','skapi-js','lucide','@fontsource/barlow','@fontsource/barlow-condensed','@fontsource/orbitron']){
 const path='node_modules/'+dir+'/', file=fs.readdirSync(path).find(f=>/^LICENSE/i.test(f))
 if(file) credits+=dir+'\n'+fs.readFileSync(path+file,'utf8')+'\n'
}
fs.writeFileSync('dist/licenses.txt',credits)
