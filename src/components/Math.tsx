import { useMemo } from 'react'
import katex from 'katex'
export function MathTex({tex,block=true}:{tex:string;block?:boolean}){
  const html=useMemo(()=>katex.renderToString(tex,{displayMode:block,throwOnError:false,strict:'ignore',trust:false,output:'htmlAndMathml'}),[tex,block])
  return <span className={block?'math-block':'math-inline'} dangerouslySetInnerHTML={{__html:html}}/>
}
