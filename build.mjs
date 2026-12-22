import {build} from 'esbuild'
import {mkdirSync,readFileSync,writeFileSync,readdirSync,unlinkSync} from 'node:fs'
import {createHash} from 'node:crypto'
const buf=name=>readFileSync(name)
const read=name=>buf(name).toString('utf8')
const output=await build({entryPoints:['src/main.js'],bundle:true,minify:true,write:false,target:'es2020',loader:{'.png':'dataurl','.mp4':'dataurl','.mp3':'dataurl'},legalComments:'none'})
const fonts=['bangers','lilita-one'].map(f=>'@font-face{font-family:'+f+';src:url(data:font/woff2;base64,'+buf('node_modules/@fontsource/'+f+'/files/'+f+'-latin-400-normal.woff2').toString('base64')+') format("woff2");font-display:swap}').join('')
const js=output.outputFiles[0].text
const licenses=['three','@fontsource/bangers','@fontsource/lilita-one'].map(pkg=>read('node_modules/'+pkg+'/LICENSE')).join('\n')
const html=read('src/page.html').replace('</head>',()=>'<!--\n'+licenses+'\n-->\n</head>').replace('/* styles */',()=>fonts+read('src/style.css'))
const script='<script>/* bundle */</script>'
// Keep the portable HTML independent of the service worker and hosted files.
writeFileSync('index.html',html.replace('<!-- app links -->','').replace('/* bundle */',()=>js.replace(/<\/script/gi,'<\\/script')))

const bundle='/game-'+output.outputFiles[0].hash.replaceAll('/','_').replaceAll('+','-')+'.js'
const links=`<link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" type="image/png" sizes="32x32" href="/icons/favicon.png">
<link rel="apple-touch-icon" sizes="180x180" href="/icons/apple-touch-icon.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Turbo Tumble">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">`
const web=html.replace('<!-- app links -->',links).replace(script,`<script defer src=".${bundle}"></script>`)
const files=new Map([['/',web],[bundle,js],['/manifest.webmanifest',buf('src/manifest.webmanifest')]])
for(const name of readdirSync('assets/icons').sort()){
 if(name.endsWith('.png'))files.set('/icons/'+name,buf('assets/icons/'+name))
}
mkdirSync('public/icons',{recursive:true})
const worker=read('src/sw.js')
const revision=createHash('sha256').update(worker)
for(const [path,data] of files){
 revision.update(path).update(data)
 writeFileSync('public'+(path==='/'?'/index.html':path),data)
}
writeFileSync('public/sw.js',worker.replace('__REVISION__',revision.digest('hex').slice(0,20))
 .replace('__ASSETS__',JSON.stringify([...files.keys()])))
for(const file of readdirSync('public')){
 if(/^game-[a-zA-Z0-9_-]+\.js$/.test(file)&&'/'+file!==bundle)unlinkSync('public/'+file)
}
console.log('Built offline index.html and the installable game in public/.')
