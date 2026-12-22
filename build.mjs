import {build} from 'esbuild'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
const buf=name=>readFileSync(name)
const read=name=>buf(name).toString('utf8')
const output=await build({entryPoints:['src/main.js'],bundle:true,minify:true,write:false,target:'es2020',loader:{'.png':'dataurl','.mp4':'dataurl','.mp3':'dataurl'},legalComments:'none'})
const fonts=['bangers','lilita-one'].map(f=>'@font-face{font-family:'+f+';src:url(data:font/woff2;base64,'+buf('node_modules/@fontsource/'+f+'/files/'+f+'-latin-400-normal.woff2').toString('base64')+') format("woff2");font-display:swap}').join('')
const js=output.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
const licenses=['three','@fontsource/bangers','@fontsource/lilita-one'].map(pkg=>read('node_modules/'+pkg+'/LICENSE')).join('\n')
const html=read('src/page.html').replace('</head>',()=>'<!--\n'+licenses+'\n-->\n</head>').replace('/* styles */',()=>fonts+read('src/style.css')).replace('/* bundle */',()=>js)
writeFileSync('index.html',html)
mkdirSync('public',{recursive:true})
writeFileSync('public/index.html',html)
console.log('Built index.html for offline play and public/index.html for Vercel.')
