import './build.mjs'
import {createServer} from 'node:http'
import {serveGame} from './server.mjs'
const port=Number(process.env.PORT||5197)
const server=createServer(serveGame)
server.listen(port,'127.0.0.1',()=>console.log('Twilight Tour is running at http://127.0.0.1:'+server.address().port))
