import {createServer} from 'node:http'
import {createReadStream} from 'node:fs'
import {stat} from 'node:fs/promises'
import {resolve,extname,sep} from 'node:path'
const root=resolve('dist'),port=Number(process.env.PORT||4173)
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.woff2':'font/woff2','.webmanifest':'application/manifest+json','.json':'application/json','.pdf':'application/pdf','.ppt':'application/vnd.ms-powerpoint','.doc':'application/msword','.txt':'text/plain; charset=utf-8'}
try{await stat(resolve(root,'index.html'))}catch{console.error('请先运行 npm run build，或使用已交付的dist目录。');process.exit(1)}
createServer(async(req,res)=>{
 try{
  const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname),file=resolve(root,'.'+pathname)
  if(file!==root&&!file.startsWith(root+sep)){res.writeHead(403);res.end('Forbidden');return}
  let target=file,info=await stat(target).catch(()=>null)
  if(info?.isDirectory()){target=resolve(target,'index.html');info=await stat(target).catch(()=>null)}
  if(!info?.isFile()){res.writeHead(404,{'Content-Type':'text/plain; charset=utf-8'});res.end('未找到文件');return}
  const headers={'Content-Type':types[extname(target)]||'application/octet-stream','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'}
  const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/)
  if(range){const start=Number(range[1]),end=Math.min(range[2]?Number(range[2]):info.size-1,info.size-1);if(start>end||start>=info.size){res.writeHead(416,{'Content-Range':`bytes */${info.size}`});res.end();return}res.writeHead(206,{...headers,'Content-Range':`bytes ${start}-${end}/${info.size}`,'Content-Length':end-start+1,'Accept-Ranges':'bytes'});if(req.method==='HEAD')res.end();else createReadStream(target,{start,end}).pipe(res)}
  else{res.writeHead(200,{...headers,'Content-Length':info.size,'Accept-Ranges':'bytes'});if(req.method==='HEAD')res.end();else createReadStream(target).pipe(res)}
 }catch{res.writeHead(400);res.end('Bad request')}
}).listen(port,'127.0.0.1',()=>console.log(`机理学习平台已启动：http://127.0.0.1:${port}\n按 Ctrl+C 停止。`))
