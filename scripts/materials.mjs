import {readdir,mkdir,copyFile,stat} from 'node:fs/promises'
import {resolve} from 'node:path'
const root=process.cwd(),out=resolve(root,'public/materials')
await mkdir(out,{recursive:true})
for(const name of await readdir(root)){
 if(!/\.(pdf|ppt|doc|txt)$/i.test(name)||name.includes('(1).ppt'))continue
 const source=resolve(root,name),dest=resolve(out,name),s=await stat(source)
 if(!s.isFile())continue
 const d=await stat(dest).catch(()=>null)
 if(!d||d.size!==s.size)await copyFile(source,dest)
}
console.log('本地课程资料副本已就绪，原文件保持只读。')
