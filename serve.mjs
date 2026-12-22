import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import './build.mjs'
const port=Number(process.env.PORT||5197)
createServer((req,res)=>{
 res.setHeader('Content-Type','text/html; charset=utf-8')
 res.setHeader('Cache-Control','no-store')
 res.end(readFileSync('index.html'))
}).listen(port,'127.0.0.1',()=>console.log('Twilight Tour is running at http://127.0.0.1:'+port))
