import {build} from 'esbuild'
import fs from 'node:fs'
await build({entryPoints:['src/main.js'],outfile:'dist/game.js',bundle:true,minify:true,format:'iife',target:'es2020',legalComments:'eof'})
for(const [name,weight,style='normal'] of [['barlow',500],['barlow',700],['barlow-condensed',700,'italic'],['orbitron',900]]){
 fs.copyFileSync('node_modules/@fontsource/'+name+'/files/'+name+'-latin-'+weight+'-'+style+'.woff2','dist/'+name+weight+'.woff2')
}
let credits=''
for(const dir of ['three','skapi-js','lucide','@fontsource/barlow','@fontsource/barlow-condensed','@fontsource/orbitron']){
 const path='node_modules/'+dir+'/', file=fs.readdirSync(path).find(f=>/^LICENSE/i.test(f))
 if(file) credits+=dir+'\n'+fs.readFileSync(path+file,'utf8')+'\n'
}
fs.writeFileSync('dist/licenses.txt',credits)
