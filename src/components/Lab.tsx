import { Component, useEffect, useRef, useState, type ReactNode } from 'react'
import { Pause, Play, SkipForward, RotateCcw, SlidersHorizontal, Maximize2, Minimize2, Download, Info, ScanLine, ChevronDown } from 'lucide-react'
import type { Chapter, Params, LabId, Metric } from '../model'
import { labs,defaults } from '../labs'
import { DrawingDefs,fmt,type SceneProps } from './drawing'
import { GearScene } from './GearScene'
import { MobilityScene,LinkageScene,CamScene,TrainScene,IntermittentScene,FatigueScene } from './KinematicScenes'
import { ShaftScene,BearingScene,BoltScene,BeltScene,WormScene,KeyScene,CouplingScene,SpringScene } from './EngineeringScenes'
import { ScrewScene,JournalScene } from './ExtraScenes'
import { downloadFile } from '../storage'
import {Parameter} from './Parameter'
const scenes:Record<LabId,(p:SceneProps)=>ReactNode>={gear:GearScene,'gear-strength':GearScene,mobility:MobilityScene,linkage:LinkageScene,cam:CamScene,train:TrainScene,intermittent:IntermittentScene,fatigue:FatigueScene,bolt:BoltScene,worm:WormScene,belt:BeltScene,bearing:BearingScene,shaft:ShaftScene,key:KeyScene,coupling:CouplingScene,spring:SpringScene,screw:ScrewScene,journal:JournalScene}
class SceneBoundary extends Component<{children:ReactNode;reset:string},{error:boolean}>{state={error:false};static getDerivedStateFromError(){return {error:true}};componentDidUpdate(prev:{reset:string}){if(prev.reset!==this.props.reset&&this.state.error)this.setState({error:false})};render(){return this.state.error?<text x="400" y="220" textAnchor="middle" fill="var(--force)" fontSize="16">当前参数或位形不可达，请调整参数或重置。</text>:this.props.children}}
const presets:Partial<Record<LabId,{name:string;values:Params}[]>>={
 linkage:[{name:'曲柄摇杆',values:{kind:0,a:50,b:150,c:110,d:160}},{name:'双曲柄',values:{kind:0,a:100,b:120,c:110,d:80}},{name:'双摇杆',values:{kind:0,a:110,b:120,c:100,d:180}},{name:'曲柄滑块',values:{kind:1,a:40,b:140,c:100,d:160}}],
 bolt:[{name:'保持压紧',values:{f0:10,load:8,phi:.25}},{name:'接合面分离',values:{f0:10,load:20,phi:.25}}],
 bearing:[{name:'深沟球',values:{kind:0,pair:0}},{name:'角接触球成对',values:{kind:1,pair:1}},{name:'圆锥滚子成对',values:{kind:2,pair:1}}],
 train:[{name:'齿圈固定',values:{fixed:0,kind:0}},{name:'太阳轮固定',values:{fixed:1,kind:0}},{name:'行星架固定',values:{fixed:2,kind:0}}],
 cam:[{name:'摆线平稳推程',values:{law:0}},{name:'简谐柔性冲击',values:{law:1}},{name:'等速刚性冲击',values:{law:2}}],
 gear:[{name:'标准直齿',values:{kind:0,alpha:20,m:3,z1:24,z2:36,failure:0}},{name:'观察轴向力',values:{kind:1,beta:20}},{name:'观察点蚀',values:{failure:1}}]
}
function views(id:LabId){return id==='shaft'?['结构','受力','水平面','垂直面']:id==='gear'||id==='gear-strength'?['几何','受力']:id==='train'?['结构','转化轮系']:id==='linkage'||id==='fatigue'?['结构','受力']:['intermittent','bearing','worm','key','coupling'].includes(id)?['结构','曲线']:id==='belt'?['结构','受力','曲线']:['结构']}
export function Lab({chapter,p,setP,focusStep=-1}:{chapter:Chapter;p:Params;setP:(p:Params)=>void;focusStep?:number}){
 const id=chapter.lab,def=labs[id],Scene=scenes[id],svg=useRef<SVGSVGElement>(null)
 const [angle,setAngle]=useState(Math.PI/6),[playing,setPlaying]=useState(()=>!window.matchMedia('(prefers-reduced-motion: reduce)').matches),[speed,setSpeed]=useState(.5),[view,setView]=useState(views(id)[0]),[selected,setSelected]=useState(''),[expanded,setExpanded]=useState(false),[saved,setSaved]=useState(false)
 const [zoom,setZoom]=useState(1)
 const rpm=p.rpm||30
 const availableViews=views(id).filter(v=>!(id==='gear'&&p.kind===2&&v==='几何')&&!(id==='train'&&p.kind!==0&&v==='转化轮系')&&!(id==='belt'&&p.kind===1&&v==='曲线'))
 useEffect(()=>{if(!availableViews.includes(view))setView(availableViews[0])},[id,p.kind,view])
 useEffect(()=>{if(focusStep<0)return;if(id==='shaft')setView(focusStep===1?'垂直面':focusStep===2?'水平面':focusStep===0?'受力':'结构');if(id==='gear')setView(focusStep<3?'几何':'受力')},[focusStep,id])
 useEffect(()=>{if(!playing)return;let frame=0,previous=0,draw=0;const tick=(time:number)=>{if(!previous)previous=time;const dt=Math.min((time-previous)/1000,.08);previous=time;if(document.visibilityState==='visible'){draw+=dt;if(draw>=1/30){const step=draw;draw=0;setAngle(a=>(a+step*rpm/60*Math.PI*2*speed)%(Math.PI*2*10000))}}frame=requestAnimationFrame(tick)};frame=requestAnimationFrame(tick);return()=>cancelAnimationFrame(frame)},[playing,speed,rpm])
 useEffect(()=>{const escape=(e:KeyboardEvent)=>{if(e.key==='Escape')setExpanded(false)};window.addEventListener('keydown',escape);return()=>window.removeEventListener('keydown',escape)},[])
 let metrics:Metric[]=[];let error='';try{metrics=def.metrics(p)}catch{error='当前参数超出模型适用范围，请调整参数。'}
 const update=(key:string,value:number)=>{let next={...p,[key]:value};if(id==='bearing'&&key==='kind'&&value===0)next.pair=0;if(id==='fatigue'&&next.min>next.max)next.min=next.max;if(id==='cam'&&next.rise+next.dwell+next.fall>360){next[key]=Math.max(0,360-(key==='rise'?next.dwell+next.fall:key==='dwell'?next.rise+next.fall:next.rise+next.dwell))}if(id==='mobility'&&key==='case'){const cases=[{n:3,pl:4,ph:0,local:0,redundant:0},{n:5,pl:7,ph:0,local:0,redundant:0},{n:3,pl:3,ph:1,local:1,redundant:0},{n:4,pl:6,ph:0,local:0,redundant:1}];next={...next,...cases[value]}}setP(next)}
 const capture=()=>{downloadFile(`机理-${chapter.shortTitle}-实验记录.json`,JSON.stringify({chapter:chapter.title,parameters:p,angleRadians:angle,metrics,assumptions:def.assumption,date:new Date().toISOString()},null,2));setSaved(true)}
 const saveSVG=()=>{if(!svg.current)return;const clone=svg.current.cloneNode(true) as SVGSVGElement;const cs=getComputedStyle(svg.current);for(const name of ['--input-part','--output-part','--part-fill','--diagram-ink','--diagram-muted','--force','--reference','--stage','--blue','--grid-dot'])clone.style.setProperty(name,cs.getPropertyValue(name));clone.setAttribute('xmlns','http://www.w3.org/2000/svg');clone.setAttribute('style',clone.getAttribute('style')+';font-family: sans-serif;background:'+cs.getPropertyValue('--stage'));downloadFile(`机理-${chapter.shortTitle}.svg`,new XMLSerializer().serializeToString(clone),'image/svg+xml')}
 const phase=((angle*180/Math.PI)%360+360)%360
 const parameterVisible=(key:string)=>{
  if(id==='gear'&&((key==='beta'&&p.kind!==1)||(key==='failure'&&p.kind===2)))return false
  if(id==='linkage'&&p.kind===1&&['c','d'].includes(key))return false
  if(id==='train'&&p.kind!==0&&key==='fixed')return false
  if(id==='belt'&&p.kind===1&&['mu','slip','pretension'].includes(key))return false
  if(id==='bearing'&&((key==='pair'&&p.kind===0)||(key==='frB'&&p.pair===0)))return false
  if(id==='coupling'&&key==='engagement'&&p.kind!==2)return false
  return true
 }
 return <section className={`lab-workspace ${expanded?'expanded':''}`} aria-label={`${chapter.title}交互实验`}>
  <div className="lab-canvas-column"><div className="canvas-toolbar"><div className="live-label"><span className={playing?'live-dot':'live-dot paused'}/>{playing?'实验运行中':'实验已暂停'}</div><div className="view-tabs" aria-label="观察视图">{availableViews.map(v=><button key={v} aria-pressed={view===v} className={view===v?'active':''} onClick={()=>setView(v)}>{v}</button>)}</div><button className="icon-button" title="导出机械图" aria-label="导出机械图" onClick={saveSVG}><Download size={17}/></button><button className="icon-button" title={expanded?'收起实验区':'放大实验区'} aria-label={expanded?'收起实验区':'放大实验区'} onClick={()=>setExpanded(!expanded)}>{expanded?<Minimize2 size={17}/>:<Maximize2 size={17}/>}</button></div>
  <div className={`mechanical-stage stage-${id} ${zoom>1?'zoomed':''}`}><svg ref={svg} viewBox="0 0 800 440" className="mechanical-svg" style={{width:`${zoom*100}%`}} aria-label={`${chapter.title}机械演示，${view}视图`} data-angle={angle.toFixed(5)}><title>{chapter.title} · {view}</title><DrawingDefs/><rect width="800" height="440" fill="url(#drawing-grid)"/><SceneBoundary reset={JSON.stringify(p)+view}><Scene p={p} angle={angle} view={view} selected={selected} onSelect={setSelected} focusStep={focusStep}/></SceneBoundary></svg><button className="diagram-zoom" aria-label={zoom>1?'还原图形缩放':'放大图形细节'} onClick={()=>setZoom(zoom>1?1:window.innerWidth<650?2.2:1.5)}>{zoom>1?'还原 1×':'放大细节 ＋'}</button>{selected&&<div className="selection-info" role="status"><ScanLine size={15}/><span>{selected}</span><button className="text-button" onClick={()=>setSelected('')}>取消选择</button></div>}</div>
  <div className="playback"><button className="play-button" aria-label={playing?'暂停动画':'播放动画'} onClick={()=>setPlaying(!playing)}>{playing?<Pause size={18} fill="currentColor"/>:<Play size={18} fill="currentColor"/>}</button><button className="icon-button" aria-label="逐帧前进" title="逐帧前进 2°" onClick={()=>{setPlaying(false);setAngle(a=>a+Math.PI/90)}}><SkipForward size={18}/></button><button className="icon-button" aria-label="重置动画" onClick={()=>{setAngle(0);setPlaying(false)}}><RotateCcw size={17}/></button><label className="angle-scrubber"><span className="sr-only">输入转角</span><input aria-label="输入转角" type="range" min="0" max="360" step=".5" value={phase} onChange={e=>{setPlaying(false);setAngle(Number(e.target.value)*Math.PI/180)}}/><output>{fmt(phase,0)}°</output></label><label className="speed-label"><span className="sr-only">演示速度</span><select aria-label="演示速度" value={speed} onChange={e=>setSpeed(Number(e.target.value))}>{[.1,.25,.5,1,2].map(n=><option key={n} value={n}>{n}× 速度</option>)}</select><ChevronDown size={12}/></label></div>
  <div className="result-strip" aria-live="polite">{error?<p className="error-message">{error}</p>:metrics.map((m,i)=><div key={m.label} className={i===0?'metric primary':'metric'}><span>{m.label}</span><strong>{m.value}<small>{m.unit}</small></strong></div>)}</div>
  <div className="observation"><Info size={17}/><p>{def.insight(p)}</p></div>
  <details className="model-assumptions"><summary>模型假设与适用范围</summary><p>{def.assumption}</p>{(id==='gear'||id==='gear-strength')&&p.z1<2/Math.sin((p.alpha||20)*Math.PI/180)**2&&<p>当前齿数低于标准齿条刀具不根切的理论下限，图中未生成根切过渡，不能用于加工齿形。</p>}<p>本实验与给定设计系数用于课程教学；工程设计需按真实工况完成材料、结构、标准与失效校核。</p></details>
  </div>
  <aside className="parameter-panel" aria-label="实验参数"><div className="parameter-title"><h3><SlidersHorizontal size={17}/>参数实验</h3><button className="text-button" onClick={()=>{setP(defaults(id));setAngle(Math.PI/6);setSelected('');setSaved(false)}}>恢复默认</button></div><p className="parameter-hint">改变一个量，观察整个系统。</p>{presets[id]&&<div className="preset-list" aria-label="实验预设">{presets[id]!.map(s=><button key={s.name} onClick={()=>{setP({...p,...s.values});setAngle(Math.PI/6);setSelected('')}}>{s.name}</button>)}</div>}
  <div className="parameter-fields">{def.params.filter(d=>parameterVisible(d.key)).map(d=><Parameter key={d.key} definition={d} value={p[d.key]} onChange={v=>update(d.key,v)}/>)}</div><button className="button outline export-experiment" onClick={capture}><Download size={15}/>{saved?'再次导出实验记录':'保存实验记录'}</button><p className="autosave-note">导出参数、结果与模型假设</p></aside>
 </section>
}
