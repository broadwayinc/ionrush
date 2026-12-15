import {build} from 'esbuild'
import fs from 'node:fs'
// Libraries stay out of the page: Three.js is imported from the CDN and Skapi comes from its script tag in dist/index.html.
const {version:three}=JSON.parse(fs.readFileSync('node_modules/three/package.json','utf8'))
const libraries={name:'libraries',setup(b){
 b.onResolve({filter:/^three$/},()=>({path:'https://cdn.jsdelivr.net/npm/three@'+three+'/build/three.module.min.js',external:true}))
 b.onResolve({filter:/^skapi-js$/},()=>({path:'skapi-js',namespace:'page'}))
 b.onLoad({filter:/.*/,namespace:'page'},()=>({contents:'export const Skapi=window.Skapi, SkapiError=window.SkapiError; export default Skapi'}))
}}
const {outputFiles:[game]}=await build({entryPoints:['src/main.js'],write:false,bundle:true,format:'esm',target:'es2020',legalComments:'eof',plugins:[libraries]})
// The game code lives inside dist/index.html, in the <script type="module" data-bundle> block.
const page='dist/index.html', html=fs.readFileSync(page,'utf8'), open='<script type="module" data-bundle>\n', close='\n</script>'
const start=html.indexOf(open), end=html.indexOf(close,start)
if(start<0||end<0) throw Error(page+' has no <script type="module" data-bundle> block to put the game code in')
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
