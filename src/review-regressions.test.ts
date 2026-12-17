import {describe,it,expect} from 'vitest'
import {fourBarContinuous,helicalGearPath} from './engine/visualGeometry'
import {gearGeometry} from './engine'
import {initialData,mergeLearning} from './storage'
import {coneGearForces} from './engine/extra'
describe('独立核查回归',()=>{
 it('双曲柄通过交点高度交换位置仍保持同一连续装配支路',()=>{let prior=fourBarContinuous(100,120,110,80,0);for(let i=1;i<=720;i++){const theta=i*Math.PI/360,g=fourBarContinuous(100,120,110,80,theta);expect(g.valid).toBe(true);expect(Math.hypot(g.B.x-prior.B.x,g.B.y-prior.B.y)).toBeLessThan(8);expect(Math.hypot(g.B.x-g.A.x,g.B.y-g.A.y)).toBeCloseTo(120,7);expect(Math.hypot(g.B.x-80,g.B.y)).toBeCloseTo(110,7);const dx=80-g.A.x,dy=-g.A.y;expect(dx*(g.B.y-g.A.y)-dy*(g.B.x-g.A.x)).toBeGreaterThanOrEqual(-1e-7);prior=g}})
 it('斜齿端面实体轮廓的齿顶根半径与法向齿高公式一致',()=>{const geometry=gearGeometry(3,24,36,20,30),path=helicalGearPath(24,3,20,30);const radii=Array.from(path.matchAll(/([MLA])\s+([^MLAZ]+)/g)).map(match=>{const n=match[2].trim().split(/\s+/).map(Number);return Math.hypot(n[n.length-2],n[n.length-1])});expect(Math.max(...radii)).toBeCloseTo(geometry.da1/2,8);expect(Math.min(...radii)).toBeCloseTo(geometry.df1/2,8)})
 it('导入旧错题备份不会恢复已经订正的题',()=>{const wrong={answer:'错',correct:false,time:'2026-01-01'},right={answer:'对',correct:true,time:'2026-01-02'};const imported={...initialData,attempts:{q:wrong},wrong:['q']},current={...initialData,attempts:{q:right},wrong:[]};const result=mergeLearning(current,imported);expect(result.attempts.q).toEqual(right);expect(result.wrong).toEqual([]);expect(mergeLearning(initialData,imported).wrong).toEqual(['q'])})
 it('锥齿功率改变同比影响三分力，45度锥角时径向轴向分量相等',()=>{const a=coneGearForces(2,600,3,24,24,20),b=coneGearForces(4,600,3,24,24,20),c=coneGearForces(2,600,3,24,24,25);expect(a.Fr).toBeCloseTo(a.Fa,10);expect(b.Ft/a.Ft).toBeCloseTo(2);expect(b.Fr/a.Fr).toBeCloseTo(2);expect(b.Fa/a.Fa).toBeCloseTo(2);expect(c.Fr).toBeGreaterThan(a.Fr);expect(a.Ft*a.dm/2).toBeCloseTo(a.torque,8)})
})
