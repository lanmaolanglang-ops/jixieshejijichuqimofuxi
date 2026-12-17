import {describe,it,expect} from 'vitest'
import {screwDrive,journalBearing,springModel,couplingTorque} from './engine/extra'
import {evaluateAnswer,parseLearning,initialData} from './storage'
import {bearingArrangement} from './engine/extra'
import {gearPairAngles,chainDrive} from './engine/extra'
import {journalChecks} from './engine/extra'
describe('补充设计与复习',()=>{
 it('螺旋传动以每转输入/输出功独立核对效率',()=>{const g=screwDrive(3000,24,6,30,.12,30);expect(g.axialSpeed).toBe(3);expect(g.efficiency).toBeCloseTo(3000*6/(2*Math.PI*g.torque),12);expect(g.selfLocking).toBe(true);expect(screwDrive(3000,24,16,30,.05,0).selfLocking).toBe(false)})
 it('滑动轴承单位和三倍载荷',()=>{const g=journalBearing(2000,40,50,600);expect(g.pressure).toBe(1);expect(g.speed).toBeCloseTo(.4*Math.PI);expect(g.pv).toBeCloseTo(.4*Math.PI);expect(journalBearing(6000,40,50,600).pv).toBeCloseTo(3*g.pv)})
 it('弹簧刚度服从线径四次方与圈数反比',()=>{const a=springModel(80,4,32,8);expect(springModel(80,8,32,8).stiffness).toBeCloseTo(16*a.stiffness);expect(springModel(80,4,32,16).deflection).toBeCloseTo(2*a.deflection);expect(couplingTorque(100,1.5)).toBe(150)})
 it('拒绝无效尺寸和摩擦',()=>{expect(()=>screwDrive(1,0,1,1)).toThrow();expect(()=>journalBearing(1,1,1,NaN)).toThrow();expect(()=>screwDrive(1,1,1,1,-1)).toThrow()})
 it('空白不能判成数值0，容差含边界',()=>{expect(evaluateAnswer('',0)).toBe(false);expect(evaluateAnswer('0',0)).toBe(true);expect(evaluateAnswer('90.01',90,.011)).toBe(true);expect(evaluateAnswer('90.1',90,.01)).toBe(false);expect(evaluateAnswer('NaN',0)).toBe(false)})
 it('备份完整往返与损坏恢复',()=>{expect(parseLearning(JSON.stringify(initialData))).toEqual(initialData);expect(()=>parseLearning('{"version":2}')).toThrow();expect(()=>parseLearning(JSON.stringify({...initialData,completed:[3]}))).toThrow();expect(()=>parseLearning(JSON.stringify({...initialData,notes:{x:3}}))).toThrow()})
 it('对置轴承按类型及安装方向满足轴向平衡',()=>{const ac=bearingArrangement(4,3,2,1.6,1,1);expect(ac.S1).toBeCloseTo(2.72);expect(ac.Fa1-ac.Fa2).toBeCloseTo(2);const db=bearingArrangement(4,3,2,1.6,2,1),df=bearingArrangement(4,3,2,1.6,2,2);expect(db.S1).toBe(1.25);expect(db.Fa1).toBe(2.9375);expect(df.Fa2-df.Fa1).toBe(2);expect(df.Fa2).toBe(3.25)})
 it('外齿轮相位保持齿对齿槽且节圆切速相等',()=>{for(const theta of [0,.01,.2,1,Math.PI,2*Math.PI]){const a=gearPairAngles(24,36,theta),b=gearPairAngles(24,36,theta+.001);expect(24*a.driver+36*a.driven).toBeCloseTo(35*Math.PI,10);expect(24*(b.driver-a.driver)+36*(b.driven-a.driven)).toBeCloseTo(0,10)}})
 it('链平均速度等于每转输送链节长度乘每秒转数',()=>{const a=chainDrive(100,250,900,.6);expect(a.speed).toBeCloseTo(a.pitch*a.z1*15/1000);expect(a.n2).toBeCloseTo(900*a.z1/a.z2);expect(a.Ft*a.speed).toBeCloseTo(600)})
 it('滑动轴承速度限值与p和pv分别判断',()=>{const g=journalChecks(2000,40,80,600,4,2,1);expect(g.pressureOK&&g.pvOK).toBe(true);expect(g.speedOK).toBe(false);expect(g.allOK).toBe(false)})
})
describe('模型类型切换的结果含义',()=>{it('定轴与复合速比各自相乘，行星架不进入定轴结果',async()=>{const {labs,defaults}=await import('./labs');const p=defaults('train');expect(labs.train.metrics({...p,kind:1})[3].value).toBe('3');expect(labs.train.metrics({...p,kind:2})[3].value).toBe('9');expect(labs.belt.metrics({...defaults('belt'),kind:1})[1].label).toContain('链速');expect(labs.gear.metrics({...defaults('gear'),kind:2})[1].label).toBe('轴交角 Σ')})})
