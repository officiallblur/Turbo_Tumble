import {readFileSync} from 'node:fs'
import {extname} from 'node:path'

const types={
 '.html':'text/html; charset=utf-8',
 '.webmanifest':'application/manifest+json',
 '.png':'image/png',
 '.js':'text/javascript; charset=utf-8'
}
export function serveGame(req,res){
 const path=req.url.split('?')[0]
 const file=path==='/'?'/index.html':path
 if(!/^\/(index\.html|manifest\.webmanifest|sw\.js|game-[\w-]+\.js|icons\/[\w-]+\.png)$/.test(file)){
  res.writeHead(404).end()
  return
 }
 try{
  const data=readFileSync('public'+file)
  res.setHeader('Content-Type',types[extname(file)])
  res.setHeader('Cache-Control',file.startsWith('/game-')?'public, max-age=31536000, immutable':'no-cache')
  res.end(data)
 }catch{
  res.writeHead(404).end()
 }
}
