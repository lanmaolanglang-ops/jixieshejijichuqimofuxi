import type { Chapter } from '../model'
import { journalChapters } from './journal'

export const supportChapters: Chapter[] = [
  {
    id: 'bearing', number: 13, title: '轴承', shortTitle: '滚动轴承', lab: 'bearing',
    subtitle: '先求成对轴承实际轴向力，再判断当量载荷和寿命',
    objective: '能识别滚动轴承径向与轴向承载类型，在明确安装方向后平衡对置轴承的派生轴向力，按阈值选X、Y并计算单个轴承基本额定寿命；第13.5—13.10节另设滑动轴承专题。',
    topics: ['滚动轴承', '角接触球轴承', '圆锥滚子轴承', '对置安装', '派生轴向力', '当量动载荷', '基本额定动载荷', 'L10寿命', '定位端', '游动端', '润滑'],
    source: '陶平《机械设计基础》第2版，第13章轴承，PDF第231页／印刷第220页；课件第13章末页未列题号。S=Fr/(2Y)对应圆锥滚子类型关系；课件70000AC角接触球轴承采用S=0.68Fr，本例另用教学指定关系。型号系数待按样本核验。', page: 231, priority: '综合设计',
    principle: [
      { title: '类型与安装共同决定载荷路径', body: '深沟球、角接触球和圆锥滚子等滚动轴承的径向、轴向承载能力不同。S=Fr/(2Y)是圆锥滚子类型的派生力关系，课件70000AC角接触球轴承使用S=0.68Fr，不能跨类型套用。本页为保留独立核算案例，明确把S=Fr/(2Y_s)人为指定给假想角接触球轴承，故其结果仅用于演示平衡与寿命步骤，不代表真实型号。滑动轴承的结构、材料、润滑和非液体摩擦设计见本章专题。' },
      { title: '成对轴承的轴向力由平衡与接触状态确定', body: '本页教学模型采用不额外预紧的对置轴承，忽略热膨胀、弹性预紧和外圈移动。两轴承实际轴向载荷不能简单等分外轴向力，也不能只把派生力与外力机械相加。先规定正向和反力方向，再让实际轴向力不低于本模型的派生力，并满足轴的轴向平衡。' },
      { title: '额定寿命是统计疲劳指标', body: '基本额定寿命L₁₀对应一组相同轴承在规定条件下90%可靠度的疲劳寿命，不是某个轴承必然到时失效。球轴承寿命指数取3，滚子轴承取10/3；当量载荷系数应查对应型号样本。本页的e、X、Y、C都是教学给定，单个轴承的L₁₀也不能直接声称为整对轴承90%可靠度寿命。' },
    ],
    formulas: [
      { title: '派生轴向力：类型关系与本例指定', tex: String.raw`S_i=\frac{F_{ri}}{2Y_s}\quad\text{（本例指定）},\qquad S_{70000\mathrm{AC}}=0.68F_r\quad\text{（课件）}`, condition: '第一式在课件中对应圆锥滚子类型；本例仅人为指定给假想角接触球轴承以保留算例，不是球轴承通式。第二式仅指课件70000AC关系，实际须按型号、接触角和样本使用。', symbols: 'S_i、S_70000AC为派生轴向力大小，F_ri、F_r为径向载荷，同用N或kN；Y_s为本例指定的无量纲系数，0.68为课件针对70000AC给出的系数。', derivation: '斜向接触力产生轴向分量，具体分配随接触几何和类型变化；本例的2Y_s作为已给条件使用，不能据此推导任意球轴承的派生力。', mistake: '因本例采用球轴承寿命指数3就误认S=Fr/(2Y_s)是球轴承通式，或把70000AC的0.68套到所有型号。' },
      { title: '规定对置方向下的实际轴向载荷', tex: String.raw`F_{a1}=\max(S_1,F_{ae}+S_2),\qquad F_{a2}=F_{a1}-F_{ae}=\max(S_2,S_1-F_{ae})`, condition: '本页规定外轴向力F_ae≥0向+x，轴承1对轴反力向−x、轴承2向+x；无额外预紧，两实际载荷至少为各自派生力。反向或换装须重列平衡。', symbols: 'F_a1、F_a2为实际轴向载荷大小；S₁、S₂为派生力；F_ae为外轴向力，全部同用N或kN。', derivation: '轴向平衡F_ae−F_a1+F_a2=0，同时F_a1≥S₁、F_a2≥S₂；无额外预紧时至少一端在其最低派生载荷状态，得到最大值表达式。', mistake: '把F_ae平均分配，或忽略安装方向直接背“某端相加”，会使平衡或接触条件不成立。' },
      { title: '教学分段当量动载荷', tex: String.raw`P=\begin{cases}F_r,&F_a/F_r\le e,\\XF_r+YF_a,&F_a/F_r>e.\end{cases}`, condition: 'F_r>0；本页指定内圈旋转、载荷系数取1的教学分段模型，e、X、Y由题目明确给定；实际样本可能还需旋转、温度或载荷系数。', symbols: 'P为当量动载荷；F_r、F_a与P同用N或kN；e为分段阈值，X为径向系数，Y为轴向系数，均无量纲。', derivation: '以产生相同疲劳寿命的恒定径向载荷等效组合载荷，用样本规定的阈值和权重折算。', mistake: '未比较F_a/F_r就套用X、Y，或漏算派生轴向力导致选错分支；本例第二端仅略高于阈值，更要准确比较。' },
      { title: '单个滚动轴承的基本额定寿命', tex: String.raw`L_{10}=\left(\frac CP\right)^p\quad(10^6\ \mathrm{rev}),\qquad L_{10h}=\frac{10^6}{60n}\left(\frac CP\right)^p,\quad p=\begin{cases}3&\text{球轴承}\\10/3&\text{滚子轴承}\end{cases}`, condition: '恒定当量载荷与转速、正常材料润滑和安装条件，基本额定寿命不含可靠度及润滑污染等修正；C/P必须使用同单位。', symbols: 'C为基本额定动载荷，P为当量动载荷，同用N或kN；p为寿命指数，无量纲；n为r/min；L₁₀以百万转计，L₁₀h以h计。', derivation: '经验疲劳寿命关系为寿命随(C/P)^p变化；百万转乘10⁶再除以每小时转数60n，得到小时寿命。', mistake: '把L₁₀的百万转漏乘10⁶、球与滚子指数混用，或把C当成静态允许最大载荷。' },
    ],
    example: {
      title: '教学自编｜对置角接触球轴承的轴向力与寿命',
      problem: '一对不额外预紧的假想单列角接触球轴承，轴承1、2的径向载荷分别4、3 kN，外轴向力2 kN向+x；轴承1对轴反力向−x，轴承2向+x。仅为教学演示，题目人为指定S=F_r/(2Y_s)、Y_s=1.6；这不是课件70000AC的S=0.68Fr关系，也不是角接触球轴承通式。另给两轴承C=25 kN、n=1000 r/min、e=0.3；低轴向分支P=F_r，高分支X=0.56、Y=1.6。求两端实际轴向力、当量载荷和单个轴承L₁₀h。',
      known: ['Fr₁=4 kN，Fr₂=3 kN，Fae=2 kN；给定对置方向不可交换', '假想球轴承按p=3计算寿命；不得将本例系数作为真实型号选型数据', 'S=Fr/(2Y)在课件中对应圆锥滚子；本例人为指定同形关系，不替代70000AC的S=0.68Fr', 'Y_s与Y本题恰同为1.6，但属于不同公式；C、e、X、Y均为教学给定', '不计额外预紧、热膨胀、污染、润滑与可靠度修正'],
      steps: [
        { title: '分别计算派生轴向力', why: '径向载荷通过斜向接触会引入轴向作用，两端一般不相同。', tex: String.raw`S_1=\frac4{2\times1.6}=1.25\ \mathrm{kN},\qquad S_2=\frac3{2\times1.6}=0.9375\ \mathrm{kN}`, result: '得到派生力大小1.25 kN和0.9375 kN，尚不是最终实际轴向载荷。' },
        { title: '确定实际轴向载荷并核对平衡', why: '在指定方向下，轴承1要平衡外轴向力及轴承2的最低派生载荷。', tex: String.raw`F_{a1}=\max(1.25,2+0.9375)=2.9375,\quad F_{a2}=2.9375-2=0.9375\quad(\mathrm{kN}),\quad2-2.9375+0.9375=0`, result: '轴承1实际轴向力2.9375 kN，轴承2为0.9375 kN；均不低于派生力且轴向平衡成立。' },
        { title: '逐端比较分段阈值', why: '系数分支取决于实际轴向载荷与径向载荷之比，不能看外力大小猜测。', tex: String.raw`\frac{F_{a1}}{F_{r1}}=\frac{2.9375}{4}=0.734375>0.3,\quad\frac{F_{a2}}{F_{r2}}=\frac{0.9375}{3}=0.3125>0.3`, result: '两端都采用高轴向分支；第二端虽然接近e，仍严格大于e。' },
        { title: '计算两端当量动载荷', why: '寿命式中的P必须由各端自己的径向和实际轴向载荷组合而成。', tex: String.raw`P_1=0.56\times4+1.6\times2.9375=6.94\ \mathrm{kN},\quad P_2=0.56\times3+1.6\times0.9375=3.18\ \mathrm{kN}`, result: '第一端当量载荷大于第二端；C相同、转速相同时预期第一端寿命较短。' },
        { title: '采用球轴承指数计算小时寿命', why: '明确球轴承取p=3，并将百万转换为小时。', tex: String.raw`L_{10h,1}=\frac{10^6}{60\times1000}\left(\frac{25}{6.94}\right)^3\approx779.09\ \mathrm h,\quad L_{10h,2}=\frac{10^6}{60\times1000}\left(\frac{25}{3.18}\right)^3\approx8098.18\ \mathrm h`, result: '单个轴承L₁₀h分别约779.09 h与8098.18 h；第一端控制本题的较短单件寿命，但不能把它直接称为整对轴承的90%可靠度寿命。' },
      ],
      answer: 'S₁=1.25、S₂=0.9375 kN；Fa₁=2.9375、Fa₂=0.9375 kN；P₁=6.94、P₂=3.18 kN；单件L₁₀h约779.09 h和8098.18 h。',
    },
    misconceptions: [
      { wrong: '外轴向力2 kN由两个轴承各承担1 kN即可。', right: '需结合对置方向和派生力求实际轴向载荷。', reason: '角接触轴承有单向承载与派生轴向作用，平均分配可能不满足轴向平衡和接触状态。' },
      { wrong: '派生轴向力S就是寿命公式里唯一应使用的Fa。', right: '先用S确定成对安装后的实际轴向载荷，再计算当量载荷。', reason: '外轴向力可使一端额外增载，仅代S会低估其P并因寿命幂次关系大幅高估寿命。' },
      { wrong: 'L₁₀=800 h表示每个轴承都会在800 h时损坏。', right: 'L₁₀是规定条件下对应90%可靠度的统计疲劳指标。', reason: '疲劳寿命存在分散性，污染、润滑、预紧或装配问题还可能导致其他形式的提前失效。' },
    ],
    questions: [
      { id: 'bearing-choice-01', type: 'choice', prompt: '计算角接触球轴承的基本额定寿命时，寿命指数p取多少？', options: ['3', '10/3', '1', '2'], answer: '3', explanation: '球轴承p=3，滚子轴承p=10/3；必须先明确轴承类型。' },
      { id: 'bearing-boolean-01', type: 'boolean', prompt: 'C=25 kN意味着该轴承可以在任何转速、任何工况下长期承受25 kN且不会损坏。', options: ['正确', '错误'], answer: '错误', explanation: 'C是按规定基本额定寿命定义的动载荷指标，不能替代静载荷、极限转速、润滑和可靠度校核。' },
      { id: 'bearing-fill-01', type: 'fill', prompt: '教学关系S=Fr/(2Y_s)，Fr=4 kN、Y_s=1.6，派生轴向力是多少？', answer: 1.25, tolerance: 0.0001, unit: 'kN', explanation: 'S=4/(2×1.6)=1.25 kN；实际Fa还需结合安装和外轴向力求解。' },
      { id: 'bearing-calculation-01', type: 'calculation', prompt: '指定本例对置方向，S₁=1.25 kN、S₂=0.9375 kN、外力Fae=2 kN，按Fa₁=max(S₁,Fae+S₂)求轴承1实际轴向载荷。', answer: 2.9375, tolerance: 0.0001, unit: 'kN', explanation: 'Fa₁=max(1.25,2+0.9375)=2.9375 kN，Fa₂=0.9375 kN保证轴向平衡。' },
      { id: 'bearing-calculation-02', type: 'calculation', prompt: '教学给定Fr=3 kN、Fa=0.9375 kN、e=0.3；Fa/Fr>e时X=0.56、Y=1.6。求当量动载荷。', answer: 3.18, tolerance: 0.001, unit: 'kN', explanation: 'Fa/Fr=0.3125>0.3，P=0.56×3+1.6×0.9375=3.18 kN。' },
      { id: 'bearing-calculation-03', type: 'calculation', prompt: '角接触球轴承C=25 kN、P=6.94 kN、n=1000 r/min，求未修正的基本额定小时寿命L₁₀h。', answer: 779.09, tolerance: 0.5, unit: 'h', explanation: '球轴承指数3，L₁₀h=10⁶/(60×1000)×(25/6.94)³≈779.09 h。', wrongFeedback: ['C与P必须同单位。', 'L₁₀以百万转计，换小时必须乘10⁶。'] },
    ],
  },
  ...journalChapters,
  {
    id: 'shaft', number: 14, title: '轴', shortTitle: '轴设计', lab: 'shaft',
    subtitle: '从两个平面的平衡走到合成弯矩、当量弯矩与直径',
    objective: '能画出中间轴载荷简图，在两个相互垂直平面内分别求支反力和弯矩，合成M并按明确的α折算转矩，给出键槽增径后的教学尺寸及后续校核要求。',
    topics: ['转轴', '心轴', '传动轴', '中间轴', '支反力', '弯矩图', '合成弯矩', '当量弯矩', '扭矩折算系数', '键槽', '轴肩', '疲劳', '刚度', '临界转速'],
    source: '陶平《机械设计基础》第2版，第14章轴，PDF第262页／印刷第251页；PDF第270—271页及课件：静转矩α=0.3、脉动α=0.6、对称循环α=1，性质不明通常按脉动处理。课件第14章末页未列题号；材料许用值和键槽5%补偿为本例教学给定。', page: 262, priority: '综合设计',
    principle: [
      { title: '区分沿轴分布与随时间循环', body: '轴上齿轮、带轮和联轴器把转矩、横向力及可能的轴向力传入支承。真实中间轴应按输入、输出件位置画分段转矩图。本例以不增加横向力的理想端部力偶，使全跨各截面的名义转矩相同，横向集中力单独给定。这里的“沿轴恒定”只说明空间分布，时间循环性质另行判定；本例因循环资料不明按脉动处理，不能称为已知的静转矩工况。' },
      { title: '两个平面的平衡先分开求解', body: '令轴线为x，两个横向分别为y、z。y向载荷造成绕z轴的弯矩M_z，z向载荷造成绕y轴的弯矩M_y，标注时应区分载荷平面与弯矩轴。先在各平面求反力、画弯矩，再在同一轴向截面合成；不能把位于不同位置的两个弯矩最大值直接拼合。' },
      { title: '弯扭折算与循环性质', body: '旋转轴在固定方向横向载荷下常受交变弯曲。按课件和教材PDF第270—271页的课程折算法，静转矩取α=0.3，脉动转矩取0.6，对称循环取1；性质不明通常按脉动取0.6。本例采用后一约定，若确认转矩随时间恒定则应改用0.3。α是无量纲扭矩折算系数；键槽增径5%是本题经验补偿，二者均不能替代局部疲劳、刚度和临界转速校核。' },
    ],
    formulas: [
      { title: '由功率计算传递转矩', tex: String.raw`T\approx9.55\times10^6\frac Pn\quad(\mathrm{N\,mm})`, condition: '稳态功率P用kW、转速n用r/min且n>0；9.55×10⁶为近似换算系数，本例始终使用这一近似。', symbols: 'T为转矩，N·mm；P为轴所传功率，kW；n为转速，r/min。', derivation: '由P=Tω，ω=2πn/60，并将kW换W、N·m换N·mm，精确换算系数约9.5493×10⁶。', mistake: '使用9550得到的是N·m，却仍按N·mm代入直径式，会少算1000倍转矩。' },
      { title: '简支梁单个横向集中力', tex: String.raw`R_A=F\frac{L-a}{L},\qquad R_B=F\frac aL,\qquad M_F(x)=\begin{cases}R_Ax,&0\le x\le a,\\R_Ax-F(x-a),&a\le x\le L.\end{cases}`, condition: 'A、B为理想简支，跨距L，集中力F在距A为a处、0<a<L；每个横向平面独立应用，反力取与载荷相反方向的大小。', symbols: 'F、R_A、R_B用N；L、a、x用mm；M_F为该载荷平面的弯矩大小，N·mm；本例轴向坐标x从A起算。', derivation: '对A取矩得R_BL=Fa，再用R_A+R_B=F；沿梁取截面力矩得分段弯矩式，最大值在集中力截面。', mistake: '交换a和L−a会交换反力；只求合力再求一个平面，会丢失两平面的方向和弯矩信息。' },
      { title: '同一截面的合成弯矩', tex: String.raw`M(x)=\sqrt{M_y(x)^2+M_z(x)^2}`, condition: 'M_y、M_z为相互垂直的弯矩分量，必须取同一轴向位置；线弹性梁模型。', symbols: 'M、M_y、M_z均为N·mm；下标y、z表示弯矩矢量绕轴的方向，不是力的方向。', derivation: '互相垂直的弯矩矢量按勾股关系合成，圆截面的最大名义弯曲应力由合成幅值决定。', mistake: '直接M_y+M_z会高估幅值；只取两者较大值会低估；两个不同截面的极值也不能直接合成。' },
      { title: '教学弯扭当量弯矩与实心轴直径', tex: String.raw`M_e=\sqrt{M^2+(\alpha T)^2},\qquad\sigma_e\approx\frac{M_e}{0.1d^3}\le[\sigma],\qquad d\ge\sqrt[3]{\frac{M_e}{0.1[\sigma]}}`, condition: '实心圆轴，W=πd³/32≈0.1d³。按课件及教材PDF第270—271页，静转矩α=0.3、脉动0.6、对称循环1；性质不明通常按脉动。本例沿轴名义转矩相同、时间循环未知，故取0.6。', symbols: 'M_e、M、T为N·mm；α为按循环性质选择的无量纲扭矩折算系数；d为mm；σ_e、[σ]为MPa。', derivation: '将按循环性质折算的αT与弯曲按平方和合成，用实心圆截面抗弯系数近似求名义应力，反求d需开三次方；α取值依课程折算法，不由空间转矩图单独决定。', mistake: '把“沿轴各截面转矩相同”误认为“随时间恒定”，或把静转矩无条件取0.6；还须防止把α当压力角、开平方代替三次方或漏查局部疲劳。' },
      { title: '题目指定的单键槽增径', tex: String.raw`d_{\mathrm{key}}\ge1.05d_{\mathrm{calc}},\qquad d_{\mathrm{select}}\ge d_{\mathrm{key}}`, condition: '仅按本题给定经验对一个键槽增径5%，从未圆整的计算直径开始，最终向上选择合理结构尺寸。', symbols: 'd_calc为光轴教学计算下限，d_key为键槽补偿后下限，d_select为选择直径，均用mm；1.05为本题无量纲教学补偿。', derivation: '用相对增径5%表达题设经验补偿，d_key=d_calc+0.05d_calc；不推断它等同于某一实际应力集中系数。', mistake: '先向下圆整再加5%，或把增径5%误当作许用应力加5%，都会改变安全方向；也不能替代槽口细节校核。' },
    ],
    example: {
      title: '教学自编｜中间轴的两平面弯曲与弯扭尺寸',
      problem: '教学简化中间轴P=5 kW、n=500 r/min，支承A、B间L=400 mm，截面C距A为160 mm。C处F_t=2000 N沿−z、F_r=800 N沿−y；用理想端部力偶使沿轴各截面的名义转矩相同。时间循环资料不明，按课程约定作为脉动取α=0.6；不是已确认的静转矩工况。取[σ]=60 MPa，实心圆轴W≈0.1d³，忽略自重、轴向载荷和支承柔度，计算反力、弯矩、M_e、直径及单键槽5%增径。',
      known: ['x轴沿A到B；A:x=0，C:x=160，B:x=400 mm', 'F_t沿−z产生M_y，F_r沿−y产生M_z；报告弯矩分量大小', '沿轴名义T相同；时间循环资料不明按脉动取α=0.6，若确认为静转矩则取0.3', '端部力偶不增加横向力；实际多齿轮轴应另画分段转矩图', '[σ]=60 MPa与键槽增径5%为教学给定，不能替代完整工程校核'],
      params: { power: 5, rpm: 500, span: 400, position: 160, Ft: 2000, Fr: 800, alpha: 0.6, allowable: 60, keyway: 1 },
      steps: [
        { title: '由功率求各截面名义转矩', why: '先统一为N·mm；本题简化的是沿轴的空间分布，时间循环仍按未知处理。', tex: String.raw`T=9.55\times10^6\frac5{500}=95500\ \mathrm{N\,mm}`, result: '各截面名义T=95500 N·mm=95.5 N·m；因时间循环未知，后续取脉动折算α=0.6。' },
        { title: '在x—z平面求反力', why: 'F_t产生的弯曲应先单独满足力与力矩平衡。', tex: String.raw`R_{Az}=2000\frac{400-160}{400}=1200,\quad R_{Bz}=2000\frac{160}{400}=800\quad(\mathrm N),\quad1200+800=2000,\quad800\times400=2000\times160`, result: 'A、B沿+z反力分别1200 N、800 N，竖向力与绕A的力矩平衡同时成立。' },
        { title: '在x—y平面求反力', why: '第二个平面载荷方向与第一平面正交，不能直接相加。', tex: String.raw`R_{Ay}=800\frac{240}{400}=480,\quad R_{By}=800\frac{160}{400}=320\quad(\mathrm N),\quad480+320=800,\quad320\times400=800\times160`, result: 'A、B沿+y反力分别480 N、320 N，第二平面的力与力矩也平衡。' },
        { title: '列弯矩并定位危险截面', why: '两平面载荷都位于C，各自三角形弯矩图均在C达到最大。', tex: String.raw`M_y(x)=\begin{cases}1200x,&0\le x\le160\\800(400-x),&160\le x\le400\end{cases},\quad M_z(x)=\begin{cases}480x,&0\le x\le160\\320(400-x),&160\le x\le400\end{cases}`, result: '以x的mm数值代入可得N·mm；C截面M_y=1200×160=192000 N·mm，M_z=480×160=76800 N·mm，支承处弯矩均为零。' },
        { title: '合成同一截面的弯矩', why: '正交弯矩按平方和开方，不能代数相加或只取较大者。', tex: String.raw`M_C=\sqrt{192000^2+76800^2}=38400\sqrt{29}\approx206790.3286\ \mathrm{N\,mm}`, result: '合成弯矩约206790.33 N·mm，位于C；此处两分量极值确实在同一截面。' },
        { title: '按循环性质未知的约定折算', why: '课件规定性质不明通常按脉动取α=0.6，先乘T再参与平方和；已知静转矩应取0.3。', tex: String.raw`\alpha T=0.6\times95500=57300,\quad M_e=\sqrt{192000^2+76800^2+57300^2}=\sqrt{46045530000}\approx214582.2220\ \mathrm{N\,mm}`, result: '本题按脉动折算M_e≈214582.22 N·mm；用两弯矩分量原值计算，避免逐步舍入误差。' },
        { title: '反求光轴直径并增加键槽补偿', why: '截面系数与直径三次方相关，先算未圆整下限，再对键槽按题设增径。', tex: String.raw`d_{\mathrm{calc}}\ge\sqrt[3]{\frac{214582.2220}{0.1\times60}}\approx32.94687\ \mathrm{mm},\quad d_{\mathrm{key}}\ge1.05\times32.94687\approx34.59421\ \mathrm{mm}`, result: '光轴下限约32.95 mm；单键槽经验补偿后至少34.60 mm（向上取至0.01 mm），教学选择35 mm。' },
        { title: '返回检查名义应力并列出结构任务', why: '选择尺寸要返回原模型核对，但键槽、轴肩的局部效应不能由这一步取代。', tex: String.raw`d=35\ \mathrm{mm}>34.59421\ \mathrm{mm},\quad\sigma_e\approx\frac{214582.2220}{0.1\times35^3}\approx50.0483\ \mathrm{MPa}<60\ \mathrm{MPa}`, result: '35 mm满足本题名义弯扭模型及5%增径规则；仍需设计阶梯、配合、键与轴向定位，另验缺口疲劳、刚度、临界转速、轴承与装配。' },
      ],
      answer: 'T=95500 N·mm；A/B反力：z向1200/800 N、y向480/320 N；C截面M_y=192000、M_z=76800、M≈206790.33、M_e≈214582.22 N·mm；d_calc≈32.94687 mm，键槽补偿后≥34.59421 mm，教学选35 mm。',
    },
    misconceptions: [
      { wrong: '两个方向弯矩直接相加就是合成弯矩。', right: '同一截面按M=√(M_y²+M_z²)合成。', reason: '两者为正交矢量分量，代数求和不符合空间几何；若极值不在同一截面还要沿轴比较。' },
      { wrong: '沿轴各截面转矩相同，就能认定时间上是静转矩并任意选α。', right: '空间转矩图与时间循环是两类信息：静转矩0.3、脉动0.6、对称1，循环未知通常按脉动。', reason: '空间分布说明哪段传矩，时间循环说明材料点的载荷变化，两者独立；α选错会改变当量弯矩与尺寸。旋转轴在固定方向横向力下还可能承受交变弯曲。' },
      { wrong: '键槽加粗5%之后，疲劳、挠度和临界转速都已合格。', right: '5%是本题经验增径，只解决初步尺寸补偿。', reason: '局部缺口、轴肩、表面、配合和转速响应不在该增径规则中，不能由名义应力自动推出完整设计合格。' },
    ],
    questions: [
      { id: 'shaft-choice-01', type: 'choice', prompt: '弯矩分量M_y、M_z位于同一截面且相互垂直，合成弯矩应如何求？', options: ['√(M_y²+M_z²)', 'M_y+M_z', '只取较大者', 'M_yM_z'], answer: '√(M_y²+M_z²)', explanation: '正交弯矩矢量的幅值按勾股关系求得，且必须取同一截面。' },
      { id: 'shaft-boolean-01', type: 'boolean', prompt: '本页α=0.6表示齿轮压力角0.6 rad，可直接用于F_r=F_t tanα。', options: ['正确', '错误'], answer: '错误', explanation: '本页α是无量纲扭矩折算系数，来自指定弯扭循环折算，和齿轮压力角不是同一物理量。' },
      { id: 'shaft-fill-01', type: 'fill', prompt: '按T=9.55×10⁶P/n，P=5 kW、n=500 r/min，转矩是多少？', answer: 95500, tolerance: 0.1, unit: 'N·mm', explanation: 'T=9.55×10⁶×5/500=95500 N·mm，即95.5 N·m。' },
      { id: 'shaft-calculation-01', type: 'calculation', prompt: '简支跨度400 mm，2000 N集中载荷位于距A为160 mm处，求A端与载荷相反方向的反力大小。', answer: 1200, tolerance: 0.1, unit: 'N', explanation: 'R_A=2000(400−160)/400=1200 N，R_B=800 N；两反力之和等于载荷。' },
      { id: 'shaft-calculation-02', type: 'calculation', prompt: '同一截面M_y=192000 N·mm、M_z=76800 N·mm，求合成弯矩。', answer: 206790.33, tolerance: 0.1, unit: 'N·mm', explanation: 'M=√(192000²+76800²)=38400√29≈206790.3286 N·mm，须平方合成。' },
      { id: 'shaft-calculation-03', type: 'calculation', prompt: '教学给定当量弯矩M_e=214582.222 N·mm，[σ]=60 MPa，W≈0.1d³，求尚未增加键槽补偿的计算直径下限。', answer: 32.94687, tolerance: 0.01, unit: 'mm', explanation: 'd=[214582.222/(0.1×60)]^(1/3)≈32.94687 mm；再按本题5%规则得34.59421 mm，向上选尺寸。' },
    ],
  },
]
