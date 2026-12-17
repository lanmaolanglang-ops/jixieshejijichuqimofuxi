import { useEffect, useState } from 'react'
export interface Attempt { answer: string; correct: boolean; time: string }
export interface ExamRecord { date: string; score: number; total: number; seconds: number }
export interface LearningData { version:1; visited:string[]; completed:string[]; favorites:string[]; starred:string[]; attempts:Record<string,Attempt>; wrong:string[]; exams:ExamRecord[]; notes:Record<string,string>; lastChapter:string }
export const STORAGE_KEY='mechanism-lab-learning-v1'
export const initialData:LearningData={version:1,visited:[],completed:[],favorites:[],starred:[],attempts:{},wrong:[],exams:[],notes:{},lastChapter:'gear'}
export function parseLearning(raw:string):LearningData {
  const x:unknown=JSON.parse(raw)
  if(!x||typeof x!=='object') throw new Error('备份内容不是有效的学习记录。')
  const v=x as Partial<LearningData>
  if(v.version!==1||!['visited','completed','favorites','starred','wrong','exams'].every(k=>Array.isArray(v[k as keyof LearningData]))||!v.attempts||typeof v.attempts!=='object'||!v.notes||typeof v.notes!=='object')throw new Error('备份格式不匹配，请导入本平台导出的 JSON 文件。')
  for(const k of ['visited','completed','favorites','starred','wrong'] as const)if(!(v[k] as unknown[]).every(i=>typeof i==='string'))throw new Error('学习记录中的章节或题号格式错误。')
  for(const a of Object.values(v.attempts))if(!a||typeof a.answer!=='string'||typeof a.correct!=='boolean'||typeof a.time!=='string')throw new Error('答题记录格式错误。')
  for(const n of Object.values(v.notes))if(typeof n!=='string')throw new Error('笔记格式错误。')
  for(const e of v.exams!)if(!e||typeof e.date!=='string'||![e.score,e.total,e.seconds].every(Number.isFinite))throw new Error('考试记录格式错误。')
  return {...initialData,...v,lastChapter:typeof v.lastChapter==='string'?v.lastChapter:'gear'} as LearningData
}
export function useLearning(){
  const [warning,setWarning]=useState('')
  const [data,setData]=useState<LearningData>(()=>{try{const raw=localStorage.getItem(STORAGE_KEY);return raw?parseLearning(raw):initialData}catch{return initialData}})
  useEffect(()=>{try{localStorage.setItem(STORAGE_KEY,JSON.stringify(data));setWarning('')}catch{setWarning('浏览器未能保存学习记录，请导出备份后继续。')}},[data])
  return {data,setData,warning}
}
export function downloadFile(name:string,text:string,type='application/json'){
  const url=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
}
export function evaluateAnswer(answer:string,expected:string|number,tolerance=0):boolean{
  if(typeof expected==='number'){const input=answer.trim();if(!input)return false;const n=Number(input.replace(/，|,/g,''));return Number.isFinite(n)&&Math.abs(n-expected)<=Math.max(tolerance,Math.abs(expected)*1e-8)}
  return answer.trim().toLowerCase()===expected.trim().toLowerCase()
}
export function mergeLearning(old:LearningData,imported:LearningData):LearningData{
 const attempts={...imported.attempts,...old.attempts},union=(a:string[],b:string[])=>[...new Set([...a,...b])]
 return {...old,visited:union(old.visited,imported.visited),completed:union(old.completed,imported.completed),favorites:union(old.favorites,imported.favorites),starred:union(old.starred,imported.starred),attempts,wrong:union(old.wrong,imported.wrong).filter(id=>attempts[id]?.correct!==true),notes:{...imported.notes,...old.notes},exams:[...old.exams,...imported.exams].filter((v,i,a)=>a.findIndex(t=>t.date===v.date)===i)}
}
