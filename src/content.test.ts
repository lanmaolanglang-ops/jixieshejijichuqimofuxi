import {describe,it,expect} from 'vitest'
import katex from 'katex'
import {chapters} from './content'
import {labs,defaults} from './labs'
import * as E from './engine'
import * as Extra from './engine/extra'
import {evaluateAnswer} from './storage'
describe('课程交付与公式渲染',()=>{
 it('按实际教材覆盖18章及三个原章专题',()=>{expect(chapters.length).toBe(21);expect(chapters.filter(c=>typeof c.number==='number').map(c=>c.number)).toEqual(Array.from({length:18},(_,i)=>i+1));expect(new Set(chapters.map(c=>c.id)).size).toBe(chapters.length);expect(chapters.every(c=>c.page>11&&c.page<=338)).toBe(true)})
 it('每页具备完整教学链且四类题可判分',()=>{const ids=new Set<string>();for(const c of chapters){expect(c.formulas.length,c.id).toBeGreaterThanOrEqual(2);expect(c.example.steps.length,c.id).toBeGreaterThanOrEqual(4);expect(c.example.title,c.id).toContain('教学自编');expect(c.misconceptions.length,c.id).toBeGreaterThanOrEqual(3);for(const type of ['choice','boolean','fill','calculation'])expect(c.questions.some(q=>q.type===type),`${c.id}/${type}`).toBe(true);for(const q of c.questions){expect(ids.has(q.id),q.id).toBe(false);ids.add(q.id);expect(evaluateAnswer(String(q.answer),q.answer,q.tolerance),q.id).toBe(true);if(q.options)expect(q.options,q.id).toContain(q.answer);expect(q.explanation.length,q.id).toBeGreaterThan(10)}}})
 it('全部关系式和例题步骤均能被KaTeX严格解析',()=>{for(const c of chapters){const formulas=[...c.formulas.map(f=>f.tex),...c.example.steps.map(s=>s.tex)];for(const tex of formulas)expect(()=>katex.renderToString(tex,{throwOnError:true,strict:'ignore'}),`${c.id}: ${tex}`).not.toThrow()}})
 it('各实验默认参数与载入例题均可计算',()=>{for(const c of chapters){const p=defaults(c.lab);expect(()=>labs[c.lab].metrics(p),c.id).not.toThrow();expect(labs[c.lab].metrics(p).every(m=>m.value&&!/NaN|undefined/.test(m.value)),c.id).toBe(true);if(c.example.params)expect(()=>labs[c.lab].metrics({...p,...c.example.params}),`${c.id}例题`).not.toThrow()}})
})
describe('重要例题独立交叉核算',()=>{
 it('中间轴由力矩平衡独立得到反力及危险截面',()=>{const g=E.shaftAnalysis({power:5,rpm:500,span:400,position:160,Ft:2000,Fr:800,alpha:.6,allowable:60,keyway:false});expect(g.RAy*400).toBeCloseTo(2000*240);expect(g.RBy*400).toBeCloseTo(2000*160);expect(g.RAz+g.RBz).toBe(800);const M=38400*Math.sqrt(29);expect(g.M).toBeCloseTo(M,7);const equivalent=Math.hypot(M,.6*95500);expect(g.Me).toBeCloseTo(equivalent,7);expect(g.diameter).toBeCloseTo(32.9468693,5);const withKey=E.shaftAnalysis({power:5,rpm:500,span:400,position:160,Ft:2000,Fr:800,alpha:.6,allowable:60,keyway:true});expect(withKey.designDiameter).toBe(35)})
 it('成对轴承轴向平衡和寿命指数独立核验',()=>{const pair=E.bearingPair(4,3,2,1.6);expect(pair.Fa1-pair.Fa2).toBe(2);expect(pair.Fa1).toBe(2.9375);expect(pair.Fa2).toBe(.9375);const P=.56*4+1.6*pair.Fa1;expect(P).toBe(6.94);expect(E.bearingLife(25,P,1000).L10h).toBeCloseTo(779.086,1)})
 it('螺栓总拉力等于外载与残余预紧力之和',()=>{const g=E.boltJoint(10000,8000,.25);expect(g.Fb).toBe(12000);expect(g.Fr).toBe(4000);expect(g.Fb).toBe(8000+g.Fr);expect(E.boltDiameter(g.Fb,160)).toBeCloseTo(Math.sqrt(390/Math.PI),9)})
 it('齿轮接触与弯曲应力两种量纲独立核验',()=>{const g=E.gearStrength(2000,30,3,60,1.2,2.8,1.5,190,2.5,3);expect(g.bending).toBeCloseTo(112);expect(g.contact).toBeCloseTo(190*2.5*4/3);expect(E.gearGeometry(3,20,40).center).toBe(90)})
 it('A型平键用工作长度扣除圆头',()=>{const g=E.keyStress(100000,40,12,8,60-12);expect(g.pressure).toBeCloseTo(5000/(4*48));expect(g.shear).toBeCloseTo(5000/(12*48))})
 it('教学螺旋副解析值与每转功守恒相符',()=>{const g=Extra.screwDrive(3000,20,2*Math.PI,30,Math.sqrt(3)/10,30);expect(g.torque).toBeCloseTo(450000/49,8);expect(g.efficiency).toBeCloseTo(49/150,10);expect(g.axialSpeed*6).toBeCloseTo(6*Math.PI,10)})
 it('滑动轴承改变长度只改变p与pv，不改变v',()=>{const a=Extra.journalBearing(2000,40,50,600,4,1),b=Extra.journalBearing(2000,40,80,600,4,1);expect(a.pressure).toBe(1);expect(a.pv).toBeCloseTo(.4*Math.PI);expect(a.pvOK).toBe(false);expect(b.pv).toBeCloseTo(Math.PI/4);expect(b.pvOK).toBe(true);expect(a.speed).toBe(b.speed)})
})
