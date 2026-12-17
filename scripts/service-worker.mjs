import { readdir,readFile,writeFile } from 'node:fs/promises'
import {resolve,relative} from 'node:path'
import {createHash} from 'node:crypto'
const root=resolve('dist'),files=[]
async function scan(dir){for(const f of await readdir(dir,{withFileTypes:true})){if(f.name==='materials')continue;const p=resolve(dir,f.name);if(f.isDirectory())await scan(p);else if(!['sw.js'].includes(f.name))files.push('/'+relative(root,p).replaceAll('\\','/'))}}
await scan(root)
const hash=createHash('sha256');for(const f of files)hash.update(await readFile(resolve(root,f.slice(1))))
const version='mechanism-'+hash.digest('hex').slice(0,12)
const sw=`const CACHE=${JSON.stringify(version)},ASSETS=${JSON.stringify(files)};
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('mechanism-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',event=>{const u=new URL(event.request.url);if(event.request.method!=='GET'||u.origin!==self.location.origin||u.pathname.startsWith('/materials/'))return;const key=event.request.mode==='navigate'?'/index.html':event.request;event.respondWith(caches.match(key,{ignoreSearch:true,ignoreVary:true}).then(hit=>hit||fetch(event.request).catch(()=>event.request.mode==='navigate'?caches.match('/index.html',{ignoreVary:true}):Response.error())))});
`
await writeFile(resolve(root,'sw.js'),sw)
console.log('已生成离线缓存：'+files.length+' 个本地资源；资料文件独立提供。')
