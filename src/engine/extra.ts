import {gearForces} from './index'
const pos=(v:number)=>{if(!Number.isFinite(v)||v<=0)throw new RangeError('参数必须为有限正数')}
/** Raising load; units N, mm, r/min; angles output degrees, torque N mm. */
export function screwDrive(loadN:number,d2Mm:number,leadMm:number,rpm:number,mu=.12,halfAngle=30){
 ;[loadN,d2Mm,leadMm,rpm].forEach(pos)
 if(!Number.isFinite(mu)||mu<0||!Number.isFinite(halfAngle)||halfAngle<0||halfAngle>=90)throw new RangeError('摩擦及牙型参数超出范围')
 const lambda=Math.atan(leadMm/(Math.PI*d2Mm)),rho=Math.atan(mu/Math.cos(halfAngle*Math.PI/180))
 if(lambda+rho>=Math.PI/2)throw new RangeError('螺旋升角与摩擦角之和必须小于90°')
 const torque=loadN*d2Mm/2*Math.tan(lambda+rho),efficiency=Math.tan(lambda)/Math.tan(lambda+rho)
 return {leadAngle:lambda*180/Math.PI,frictionAngle:rho*180/Math.PI,torque,efficiency,selfLocking:lambda<=rho,axialSpeed:leadMm*rpm/60}
}
/** Projected-area check only; p MPa, speed m/s, pv MPa m/s. */
export function journalBearing(loadN:number,dMm:number,lengthMm:number,rpm:number,allowableP=4,allowablePV=2){
 ;[loadN,dMm,lengthMm,rpm,allowableP,allowablePV].forEach(pos)
 const pressure=loadN/(dMm*lengthMm),speed=Math.PI*dMm*rpm/60000,pv=pressure*speed
 return {pressure,speed,pv,pressureOK:pressure<=allowableP,pvOK:pv<=allowablePV}
}
/** Linear helical spring, no curvature/end-coil corrections. */
export function springModel(force:number,wire:number,diameter:number,coils:number,G=80000){
 ;[force,wire,diameter,coils,G].forEach(pos)
 const stiffness=G*wire**4/(8*diameter**3*coils)
 return {stiffness,deflection:force/stiffness,index:diameter/wire,shear:8*force*diameter/(Math.PI*wire**3)}
}
export function couplingTorque(torque:number,serviceFactor:number){pos(torque);pos(serviceFactor);return torque*serviceFactor}
/** AC uses supplied 25-degree 70000AC coefficient; tapered uses Fr/(2Y).
 * Rightwards external thrust: DB bearing A carries the extra load; DF B does.
 * Loads are magnitudes, balanced against the stated contact-line directions. */
export function bearingArrangement(FrA:number,FrB:number,F:number,Y:number,kind:number,pair:number){
 ;[FrA,FrB,Y].forEach(pos)
 if(!Number.isFinite(F))throw new RangeError('外轴向力必须有限')
 const S1=kind===2?FrA/(2*Y):kind===1?.68*FrA:0,S2=kind===2?FrB/(2*Y):kind===1?.68*FrB:0
 if(pair===2){const Fa2=Math.max(S2,S1+F);return {S1,S2,Fa1:Fa2-F,Fa2}}
 const Fa1=Math.max(S1,S2+F);return {S1,S2,Fa1,Fa2:Fa1-F}
}
/** SVG angles in radians, clockwise positive; phase the external pair tooth-to-space. */
export function gearPairAngles(z1:number,z2:number,angle:number){
 ;[z1,z2].forEach(pos);if(!Number.isFinite(angle))throw new RangeError('角度须有限')
 return {driver:angle-Math.PI/(2*z1),driven:Math.PI-Math.PI/(2*z2)-angle*z1/z2}
}
/** Ideal chain mean motion, nominal pitch diameters used to choose integer tooth counts. */
export function chainDrive(d1:number,d2:number,rpm:number,power:number){
 ;[d1,d2,rpm,power].forEach(pos)
 const z1=Math.max(12,Math.round(d1/6)),z2=Math.max(12,Math.round(z1*d2/d1)),pitch=d1*Math.sin(Math.PI/z1),speed=pitch*z1*rpm/60000
 return {z1,z2,pitch,speed,ratio:z2/z1,n2:rpm*z1/z2,Ft:1000*power/speed}
}
export function journalChecks(load:number,d:number,length:number,rpm:number,allowP:number,allowPV:number,allowV:number){
 pos(allowV);const g=journalBearing(load,d,length,rpm,allowP,allowPV)
 return {...g,speedOK:g.speed<=allowV,allOK:g.pressureOK&&g.pvOK&&g.speed<=allowV}
}
/** 90-degree straight bevel teaching model. b/R=.25, hence mean diameter .875d. */
export function coneGearForces(power:number,rpm:number,m:number,z1:number,z2:number,alpha=20){
 ;[power,rpm,m,z1,z2].forEach(pos)
 const delta1=Math.atan(z1/z2),delta2=Math.PI/2-delta1,d=m*z1,dm=.875*d,force=gearForces(power,rpm,dm,alpha)
 return {...force,Fr:force.Ft*Math.tan(alpha*Math.PI/180)*Math.cos(delta1),Fa:force.Ft*Math.tan(alpha*Math.PI/180)*Math.sin(delta1),delta1,delta2,d,dm}
}
