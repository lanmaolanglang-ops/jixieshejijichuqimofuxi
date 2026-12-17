import {fourBar as upperIntersection} from './index'
/** Keep the same oriented side of A→O4. Picking global upper y switches assemblies
 * in a double-crank when the line of circle centers passes through vertical. */
export function fourBarContinuous(a:number,b:number,c:number,d:number,theta:number){
 const g=upperIntersection(a,b,c,d,theta)
 if(!g.valid)return g
 const dx=d-g.A.x,dy=-g.A.y,length2=dx*dx+dy*dy,cross=dx*(g.B.y-g.A.y)-dy*(g.B.x-g.A.x)
 if(cross>=0||length2<1e-20)return g
 const t=((g.B.x-g.A.x)*dx+(g.B.y-g.A.y)*dy)/length2
 const B={x:2*(g.A.x+t*dx)-g.B.x,y:2*(g.A.y+t*dy)-g.B.y}
 return {...g,B,rockerAngle:Math.atan2(B.y,B.x-d)}
}
/** Helical transverse involute: pitch/base use mt/αt, tooth heights use mn.
 * Root transition remains radial, not a generated cutter envelope. */
export function helicalGearPath(z:number,mn:number,alphaNormal=20,beta=0){
 if(!Number.isSafeInteger(z)||z<12||z>100||!Number.isFinite(mn)||mn<=0||!Number.isFinite(alphaNormal)||alphaNormal<=0||alphaNormal>=45||!Number.isFinite(beta)||Math.abs(beta)>=60)throw new RangeError('无效斜齿几何参数')
 const rad=Math.PI/180,mt=mn/Math.cos(beta*rad),alpha=Math.atan(Math.tan(alphaNormal*rad)/Math.cos(beta*rad)),rp=mt*z/2,rb=rp*Math.cos(alpha),ra=rp+mn,rf=rp-1.25*mn,start=Math.max(rb,rf)
 const lo=Math.sqrt(Math.max(0,(start/rb)**2-1)),hi=Math.sqrt((ra/rb)**2-1),pitchT=Math.tan(alpha),inv=pitchT-alpha
 const half=(t:number)=>Math.PI/(2*z)+inv-(t-Math.atan(t))
 const polar=(r:number,a:number)=>`${r*Math.cos(a)} ${r*Math.sin(a)}`
 const flank=(center:number,t:number,side:number)=>polar(rb*Math.hypot(1,t),center+side*half(t))
 const samples=[...Array.from({length:25},(_,i)=>lo+(hi-lo)*i/24),pitchT].filter(t=>t>=lo&&t<=hi).sort((a,b)=>a-b)
 const rootHalf=half(lo),commands=[`M ${polar(rf,-rootHalf)}`]
 for(let tooth=0;tooth<z;tooth++){const center=2*Math.PI*tooth/z
  if(rf<start)commands.push(`L ${flank(center,lo,-1)}`)
  for(const t of samples.slice(1))commands.push(`L ${flank(center,t,-1)}`)
  commands.push(`A ${ra} ${ra} 0 0 1 ${flank(center,hi,1)}`)
  for(const t of samples.slice(0,-1).reverse())commands.push(`L ${flank(center,t,1)}`)
  if(rf<start)commands.push(`L ${polar(rf,center+rootHalf)}`)
  commands.push(`A ${rf} ${rf} 0 0 1 ${polar(rf,2*Math.PI*(tooth+1)/z-rootHalf)}`)
 }
 return commands.join(' ')+' Z'
}
