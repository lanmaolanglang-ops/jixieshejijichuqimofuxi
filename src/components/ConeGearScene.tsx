import {coneGearForces} from '../engine/extra'
import {C,Label,Arrow,fmt,type SceneProps} from './drawing'
export function ConeGearScene({p,angle}:SceneProps){
 const force=coneGearForces(p.power,p.rpm,p.m,p.z1,p.z2,p.alpha),{delta1,delta2,d,dm}=force,fr=force.Fr,fa=force.Fa
 return <g><Label x={400} y={32}>相交轴直齿锥齿轮 · 节锥投影与平均圆受力</Label><path d="M90 205H540M420 70V370" stroke={C.ref} strokeDasharray="9 5"/>
 <path d="M170 145L420 205 170 265Z" fill={C.input} fillOpacity=".2" stroke={C.input} strokeWidth="2.5"/><path d="M350 365L420 205 490 365Z" fill={C.output} fillOpacity=".2" stroke={C.output} strokeWidth="2.5"/>
 {Array.from({length:16},(_,i)=>{const t=angle+i*Math.PI/8,t2=-angle*p.z1/p.z2+i*Math.PI/8;return <g key={i}><path d={`M170 ${205+60*Math.sin(t)}L420 205`} stroke={C.input} opacity={Math.cos(t)>0?1:.15}/><path d={`M${420+70*Math.sin(t2)} 365L420 205`} stroke={C.output} opacity={Math.cos(t2)>0?1:.15}/></g>})}
 <Arrow x1={420} y1={205} x2={500} y2={205} label="Fₐ₁"/><Arrow x1={420} y1={205} x2={420} y2={125} label="Fᵣ₁"/><circle cx="420" cy="205" r="9" fill={C.base} stroke={C.force} strokeWidth="2"/><circle cx="420" cy="205" r="3" fill={C.force}/>
 <Label x={260} y={92} color={C.force} size={12}>Fₜ₁ 垂直投影面</Label><Label x={190} y={302} color={C.input}>n₁={p.rpm} r/min</Label><Label x={535} y={345} color={C.output} size={12}>n₂={fmt(p.rpm*p.z1/p.z2)} r/min</Label>
 <Label x={580} y={70} size={13}>δ₁={fmt(delta1*180/Math.PI)}° · δ₂={fmt(delta2*180/Math.PI)}°</Label><Label x={580} y={104} size={12}>大端 d₁={fmt(d)} mm</Label><Label x={580} y={133} size={12}>平均 dₘ₁={fmt(dm)} mm</Label>
 <Label x={603} y={235} color={C.force} size={13}>Fₜ₁={fmt(force.Ft,0)} N</Label><Label x={603} y={265} color={C.force} size={13}>Fᵣ₁={fmt(fr,0)} N</Label><Label x={603} y={295} color={C.force} size={13}>Fₐ₁={fmt(fa,0)} N</Label>
 <Label x={400} y={402} size={12} color={C.muted}>教学给定齿宽 b=0.25R，平均分度圆 dₘ=0.875d；α={p.alpha}°，P={p.power} kW</Label><Label x={400} y={429} size={12} color={C.muted}>Fᵣ₁=Fₜ₁tanαcosδ₁；Fₐ₁=Fₜ₁tanαsinδ₁ · 仅为投影与分量原理，未求解三维齿面接触</Label></g>
}
