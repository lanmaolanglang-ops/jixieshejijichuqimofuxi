import type { Chapter } from '../model'

export const journalChapters: Chapter[] = [
  {
    id: 'journal', number: '13·专题', title: '滑动轴承', shortTitle: '滑动轴承', lab: 'journal',
    subtitle: '分别检查平均压强、滑动速度与pv，理解油膜承载的额外条件',
    objective: '能识别轴颈、轴瓦与润滑供给，说明材料选用依据；按投影面积计算平均压强，分别检查p、v、pv限值，并区分非液体摩擦筛选与液体动压轴承完整设计。',
    topics: ['滑动轴承', '轴颈', '轴瓦', '轴承材料', '润滑', '非液体摩擦', '平均压强', '滑动速度', 'pv值', '液体动压', '收敛油楔', '供油', '轴承比较'],
    source: '陶平《机械设计基础》第2版，第13章轴承，章首页PDF第231页／印刷第220页；13.5滑动轴承PDF249、13.6材料251、13.7润滑252、13.8非液体摩擦设计255、13.9液体摩擦简介257、13.10比较259。page保持章首页；本题许用p、v、pv均为教学给定，不代表材料样本。',
    page: 231, priority: '综合设计',
    principle: [
      { title: '滑动支承与材料选用', body: '径向滑动轴承由轴颈与轴瓦等形成滑动接触或油膜支承。材料要兼顾减摩、耐磨、抗胶合、顺应性、嵌入性、导热及与轴颈的配对，不能只按强度最大选择。轴承合金、铜合金、铸铁及非金属材料的适用性依工况与润滑而变，许用数据应查对应材料及润滑条件。' },
      { title: '平均压强基于投影面积', body: '非液体摩擦径向轴承的入门设计常用p=F/(dL)表示单位投影面积上的平均载荷。dL是径向受载方向的投影面积，既不是轴瓦全部圆周面积，也不是瞬时真实接触面积。平均压强检查不表示接触压强均匀，偏斜与边缘承载可能使局部载荷很高。' },
      { title: '压强、速度和pv各自有限值', body: 'p限制平均承压，v限制所给材料—润滑组合允许的滑动速度，pv可近似表征与摩擦发热、磨损相关的工况强度。三项应分别判断并共同满足，不能用一项通过补偿另一项超限。许用值取决于材料、温度、润滑和工作制，本页均作为教学题已知量。' },
      { title: '润滑与动压承载还需额外分析', body: '液体动压油膜通常需要相对运动、适当黏度、收敛间隙和持续供油，完整设计还涉及油膜压力分布、最小膜厚、泄漏、热平衡与稳定性。教学系统的油楔示意以及p、v、pv三项通过都不能证明完整动压承载。与滚动轴承比较时还应考虑起停、污染、噪声、精度和维护，而非仅比较摩擦大小。' },
    ],
    formulas: [
      { title: '投影面积上的平均压强', tex: String.raw`A_p=dL,\qquad p=\frac{F}{dL}\le[p]`, condition: '径向滑动轴承的非液体摩擦教学平均压强法；F为径向载荷，忽略轴向推力、偏载和边缘接触，d、L均>0。', symbols: 'A_p为投影面积，mm²；F为N；d为轴颈直径、L为有效轴瓦长度，mm；p、[p]为MPa=N/mm²。', derivation: '把径向总载荷除以轴颈与轴瓦沿受载方向的矩形投影面积dL，得到用于初步筛选的平均压强。', mistake: '用πdL圆周面积或πd²/4圆截面积代替dL，会低估或误估题目规定的平均压强；实际局部压力还需另查。' },
      { title: '轴颈圆周滑动速度', tex: String.raw`v=\frac{\pi dn}{60000}\le[v]`, condition: '轴瓦固定、轴颈以恒速n旋转；d用mm、n用r/min；若两者都旋转，应按相对转速计算。', symbols: 'v、[v]为m/s；d为轴颈直径，mm；n为r/min；60000来自每米1000 mm与每分钟60 s。', derivation: '每转滑动长度为πd mm，每分钟为πdn mm，再同时换算长度和时间单位。', mistake: '分母只用60而忘记mm换m，或忽略相对转速，会把pv与发热倾向算错。' },
      { title: 'pv指标与三项独立检查', tex: String.raw`pv=p\,v\le[pv],\qquad p\le[p],\quad v\le[v],\quad pv\le[pv]`, condition: '仅作已知材料与润滑条件下的非液体摩擦初步筛选，三项须同时满足；不由此求出动压油膜承载或温升。', symbols: 'p、[p]为MPa；v、[v]为m/s；pv、[pv]为MPa·m/s；[pv]为独立给定限值，不能默认等于[p]×[v]。', derivation: '在摩擦系数近似一定的简化中，单位投影面积摩擦耗散与pv成比例，因此用独立的材料工况限值限制；承压及速度边界仍分别保留。', mistake: '只检查pv或自行把[pv]设成[p][v]，会遗漏材料的独立限制；三项通过也不证明全液膜润滑成立。' },
    ],
    example: {
      title: '教学自编｜p、v都通过但pv超限的轴承',
      problem: '一非液体摩擦径向滑动轴承F=2000 N、d=40 mm、有效轴瓦长度L=50 mm，轴瓦固定、轴颈600 r/min。教学给定[p]=4 MPa、[v]=1.5 m/s、[pv]=1 MPa·m/s。分别检查三项；再只把有效长度改为80 mm，判断本页准则下是否改善。',
      known: ['F=2000 N、d=40 mm、L=50 mm、n=600 r/min', '[p]=4 MPa、[v]=1.5 m/s、[pv]=1 MPa·m/s相互独立，均为教学给定', '无偏斜、理想平均压强；不求解油膜压力、膜厚和热平衡', '载入实验给出原方案p、v、pv及p／pv判断；当前实验未设[v]输入，1.5 m/s速度限值按本页另验，不能省略'],
      params: { load: 2000, d: 40, length: 50, rpm: 600, allowP: 4, allowPV: 1, kind: 0 },
      steps: [
        { title: '计算投影面积及平均压强', why: '径向平均压强使用dL投影面积，先明确面积才能正确比较许用值。', tex: String.raw`A_p=40\times50=2000\ \mathrm{mm^2},\qquad p=\frac{2000}{2000}=1\ \mathrm{MPa}`, result: '平均压强1 MPa，小于教学给定4 MPa；这不是局部接触峰值。' },
        { title: '统一单位计算滑动速度', why: 'pv使用m/s，不能保留mm/s的数值直接相乘。', tex: String.raw`v=\frac{\pi\times40\times600}{60000}=\frac{2\pi}{5}\approx1.256637\ \mathrm{m/s}`, result: '滑动速度约1.2566 m/s，小于给定1.5 m/s。' },
        { title: '单独计算pv指标', why: '压强与速度分别通过，不保证它们的乘积满足独立材料限值。', tex: String.raw`pv=1\times\frac{2\pi}{5}=\frac{2\pi}{5}\approx1.256637\ \mathrm{MPa\,m/s}>1\ \mathrm{MPa\,m/s}`, result: 'pv超限约25.66%，原方案未通过本页三项联合检查。' },
        { title: '逐项记录结论', why: '分项结论能指出究竟应调整哪项载荷、尺寸或工况。', tex: String.raw`\frac p{[p]}=0.25<1,\quad\frac v{[v]}=\frac{4\pi}{15}\approx0.8378<1,\quad\frac{pv}{[pv]}=\frac{2\pi}{5}\approx1.2566>1`, result: '承压与速度通过，pv不通过；不能以两个通过抵消一个失败。' },
        { title: '检验只加长轴瓦的候选', why: '在同载荷、直径、转速下增加有效长度会降低平均压强与pv，但不降低滑动速度。', tex: String.raw`L'=80\ \mathrm{mm},\quad p'=\frac{2000}{40\times80}=0.625\ \mathrm{MPa},\quad v'=\frac{2\pi}{5},\quad p'v'=\frac58\frac{2\pi}{5}=\frac\pi4\approx0.785398\ \mathrm{MPa\,m/s}`, result: '候选的p′≤4、v′≤1.5、p′v′≤1均成立，按本页简化准则通过；若实际原因为速度超限，单加长度并不能解决。' },
        { title: '限定通过结论的含义', why: '三项是非液体摩擦平均量的筛选，不能扩展成未计算的油膜能力结论。', tex: String.raw`p'=0.625<4,\quad v'\approx1.2566<1.5,\quad p'v'\approx0.7854<1`, result: '80 mm是可继续核查的候选。仍需考虑轴颈挠曲、轴瓦边缘承载、材料润滑、供油和温度；未证明已建立完整动压油膜。' },
      ],
      answer: '原方案p=1 MPa、v=0.4π≈1.2566 m/s、pv≈1.2566 MPa·m/s，仅pv超限。L改为80 mm后p=0.625 MPa、v不变、pv=π/4≈0.7854 MPa·m/s，三项教学检查通过。',
    },
    misconceptions: [
      { wrong: '轴瓦包围圆柱，所以平均压强就除以πdL。', right: '本页径向平均压强按投影面积dL定义。', reason: '载荷方向上的承载投影与全部圆周表面积不同，改用后者会改变规定指标并低估压强。' },
      { wrong: 'p和v分别通过，pv就必然通过。', right: '[pv]是独立工况限值，必须单独比较。', reason: '材料发热、磨损等限制不是两个单项上限简单相乘，本例即为反例。' },
      { wrong: 'p、v、pv都通过，就证明完整液体动压承载足够。', right: '还需分析收敛油楔、黏度、供油、压力分布、膜厚与热平衡。', reason: '平均指标不含间隙场和流体方程，无法给出油膜实际承载与最小膜厚。' },
    ],
    questions: [
      { id: 'journal-choice-01', type: 'choice', prompt: '本页径向滑动轴承平均压强p=F/A中，A应采用哪种面积？', options: ['投影面积dL', '全部圆周面积πdL', '轴圆截面积πd²/4', '任意选取的接触面积'], answer: '投影面积dL', explanation: '此处p按径向载荷的投影面积定义，并不等于任意局部接触压强。' },
      { id: 'journal-boolean-01', type: 'boolean', prompt: 'p、v、pv都低于题给限值，就已经完成液体动压轴承的油膜承载与温升校核。', options: ['正确', '错误'], answer: '错误', explanation: '这些平均量不能确定压力分布、膜厚或温升，完整动压设计还需流体、间隙和热分析。' },
      { id: 'journal-fill-01', type: 'fill', prompt: 'F=2000 N、d=40 mm、L=50 mm，按投影面积法计算平均压强。', answer: 1, tolerance: 0.001, unit: 'MPa', explanation: 'p=F/(dL)=2000/(40×50)=1 N/mm²=1 MPa。' },
      { id: 'journal-calculation-01', type: 'calculation', prompt: '轴瓦固定，轴颈d=40 mm、n=600 r/min，求圆周滑动速度。', answer: 1.256637, tolerance: 0.001, unit: 'm/s', explanation: 'v=πdn/60000=π×40×600/60000=0.4π≈1.256637 m/s。' },
      { id: 'journal-calculation-02', type: 'calculation', prompt: '非液体摩擦教学模型F=2000 N、d=40 mm、L=80 mm、n=600 r/min，求pv值。', answer: 0.785398, tolerance: 0.001, unit: 'MPa·m/s', explanation: 'p=0.625 MPa，v=0.4π m/s，pv=0.625×0.4π=π/4≈0.785398 MPa·m/s。' },
      { id: 'journal-calculation-03', type: 'calculation', prompt: '教学给定速度限值[v]=1.5 m/s、轴颈直径40 mm，只按速度一项求允许的最高转速，不代表其他准则通过。', answer: 716.1972, tolerance: 0.1, unit: 'r/min', explanation: 'n≤60000[v]/(πd)=60000×1.5/(40π)=2250/π≈716.1972 r/min；p和pv仍须各自检查。' },
    ],
  },
]
