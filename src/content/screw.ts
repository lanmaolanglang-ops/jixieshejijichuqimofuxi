import type { Chapter } from '../model'

export const screwChapters: Chapter[] = [
  {
    id: 'screw', number: '9·专题', title: '螺旋传动', shortTitle: '螺旋传动', lab: 'screw',
    subtitle: '由导程建立位移，再由升角与摩擦求转矩和自锁',
    objective: '能区分导程与螺距，明确普通螺纹牙型半角和等效摩擦系数；计算准静态提升转矩、螺纹副效率及轴向位移，并解释理想自锁条件的边界。',
    topics: ['螺旋传动', '螺纹', '螺杆', '螺母', '导程', '螺距', '多线螺纹', '螺纹中径', '升角', '牙型半角', '等效摩擦角', '效率', '自锁'],
    source: '陶平《机械设计基础》第2版，第9章连接的螺旋传动专题；page为第9章PDF首页130，并非本专题节首页。采用螺旋副准静态提升的教学模型；实际摩擦系数、支承摩擦、螺纹强度、磨损及稳定性需另查，例题不冒充课件原题。',
    page: 130, priority: '核心实验',
    principle: [
      { title: '一转前进一个导程', body: '螺杆与螺母相对转动时，受约束不能随转的输出件沿轴线移动。导程S是一转的轴向前进量，螺距p是相邻同侧牙型的轴向距离；多线螺纹的导程等于线数乘螺距。必须说明哪一件转、哪一件轴向移动以及正向；以下仅规定提升方向位移为正。' },
      { title: '把螺旋展开成有摩擦斜面', body: '在螺纹中径圆柱面上展开一周，得到以πd₂为底、导程S为高的斜面。升角λ由两者比值决定。普通三角螺纹牙型半角β=30°，本教学近似用μ/cosβ折算牙侧附加法向作用；矩形螺纹β=0°，梯形螺纹需使用其实际半角，不能把30°当成所有牙型常数。' },
      { title: '效率、自锁与强度分别讨论', body: '本页只计算螺旋副在准静态提升载荷时的驱动转矩和效率，忽略端面及支承摩擦，不直接用于下降或反驱状态。λ≤ρ_v是本摩擦模型的理想静态自锁条件，等号是边界而非可靠保持的余量；摩擦会随润滑、磨损和振动变化。自锁检查不能替代安全保持机构，也不覆盖螺纹剪切、压强、杆件强度与失稳。' },
    ],
    formulas: [
      { title: '导程、轴向位移与速度', tex: String.raw`S=z_s p,\qquad x=SN,\qquad v_x=\frac{Sn}{60}`, condition: '螺旋副无明显轴向间隙、刚性无弹性变形；x从参考位置起算，N为有符号相对转数；n用r/min且正向对应提升。', symbols: 'S为导程、p为螺距，mm；z_s为螺纹线数，无量纲；x为mm，N为转数；n为r/min；v_x为mm/s。', derivation: '每转轴向移动S，N转累积SN；每秒转数为n/60，乘导程得到轴向速度。', mistake: '多线螺纹用螺距代替导程，或把r/min直接当r/s，会分别少算线数倍或多算60倍。' },
      { title: '升角与等效摩擦角', tex: String.raw`\lambda=\arctan\frac{S}{\pi d_2},\qquad f'=\frac{\mu}{\cos\beta},\qquad\rho_v=\arctan f'`, condition: '中径圆柱展开的教学近似；普通三角螺纹β=30°=π/6 rad，矩形β=0；三角函数内部统一使用rad，显示时可换为°。', symbols: 'd₂为螺纹中径，S为导程，同用mm；μ为牙面摩擦系数，f′为等效摩擦系数，均无量纲；λ为升角、β为牙型半角、ρ_v为等效摩擦角。', derivation: '展开斜面的高底比为S/(πd₂)；牙侧倾斜通过1/cosβ增大等效法向摩擦作用，再以正切定义摩擦角。', mistake: '把公称外径替代中径，或将完整牙型角60°当半角β，会使升角、摩擦与驱动转矩同时出错。' },
      { title: '提升轴向载荷的驱动转矩', tex: String.raw`T_{\uparrow}=F\frac{d_2}{2}\tan(\lambda+\rho_v)`, condition: 'F为阻碍提升的轴向载荷大小，准静态、螺纹副摩擦模型，0≤λ+ρ_v<π/2；不计端面与支承摩擦，不能直接套用下降状态。', symbols: 'T_↑为N·mm；F为N；d₂为mm；λ、ρ_v为rad；如需N·m结果应除以1000。', derivation: '展开斜面提升所需周向力为F tan(λ+ρ_v)，再乘中径半径d₂/2得到转矩。', mistake: '漏掉半径中的1/2，或把上升用的λ+ρ_v改成差角，会低估驱动转矩或混入下降工况。' },
      { title: '提升效率与理想静态自锁', tex: String.raw`\eta_s=\frac{\tan\lambda}{\tan(\lambda+\rho_v)},\qquad\lambda\le\rho_v\ \Longleftrightarrow\ \frac{S}{\pi d_2}\le f'`, condition: 'η_s仅是上述提升螺纹副效率；自锁指本模型下轴向载荷不能自行反驱，等号为临界边界；不含支承、润滑状态变化与振动影响。', symbols: 'η_s无量纲；S、d₂用同一长度单位；λ、ρ_v为角，f′无量纲；各角位于正切单调的有效区间。', derivation: '一转有用功FS，输入功2πT_↑，代入转矩式及S=πd₂tanλ得效率；下降反驱的摩擦边界对应λ=ρ_v。', mistake: '把螺旋副效率直接称为整机效率，或把边界自锁条件当作所有运行工况下的可靠制动保证。' },
    ],
    example: {
      title: '教学自编｜普通牙型的提升转矩和位移',
      problem: '为便于独立手算，取教学螺旋副中径d₂=20 mm、导程S=2π mm、普通牙型半角β=30°、牙面摩擦系数μ=√3/10。提升轴向力F=3000 N，转速30 r/min，螺母受约束只作轴向运动。忽略端面与支承摩擦，求提升转矩、效率、静态自锁条件及正转3转的位移。上述含π的导程是教学指定，不是标准螺纹规格。',
      known: ['S=2π mm，d₂=20 mm，F=3000 N，n=30 r/min', 'β=π/6 rad，μ=√3/10；使用μ/cosβ折算', '提升方向为位移正向；准静态且不计端面／支承摩擦'],
      params: { load: 3000, d2: 20, lead: 6.283185307179586, rpm: 30, mu: 0.17320508075688773, kind: 0 },
      steps: [
        { title: '由导程和中径求升角', why: '驱动与自锁都依赖升角，应先使用中径几何建立正切值。', tex: String.raw`\tan\lambda=\frac{2\pi}{\pi\times20}=\frac1{10},\qquad\lambda=\arctan0.1\approx5.7106^\circ`, result: '升角约5.71°，保留tanλ=0.1可减少后续三角函数舍入误差。' },
        { title: '折算牙面摩擦并求和角', why: '普通三角牙型的等效摩擦系数大于牙面摩擦系数，不能漏掉半角影响。', tex: String.raw`f'=\frac{\sqrt3/10}{\cos30^\circ}=\frac15,\quad\rho_v=\arctan0.2\approx11.3099^\circ,\quad\tan(\lambda+\rho_v)=\frac{0.1+0.2}{1-0.1\times0.2}=\frac{15}{49}`, result: '等效摩擦角约11.31°，和角正切为15/49。' },
        { title: '计算提升转矩并核对单位', why: '周向驱动力作用于中径半径，结果首先为N·mm。', tex: String.raw`T_{\uparrow}=3000\times\frac{20}{2}\times\frac{15}{49}=\frac{450000}{49}\approx9183.67\ \mathrm{N\,mm}`, result: '驱动转矩约9.184 N·m；真实支承摩擦会增加所需驱动转矩。' },
        { title: '计算效率并用功核对', why: '效率应等于一转轴向有用功与转动输入功之比。', tex: String.raw`\eta_s=\frac{1/10}{15/49}=\frac{49}{150}\approx0.326667,\qquad\frac{FS}{2\pi T_{\uparrow}}=\frac{3000(2\pi)}{2\pi(450000/49)}=\frac{49}{150}`, result: '螺纹副提升效率约32.67%，正切法与一转功平衡一致；尚未包含其他机械损失。' },
        { title: '独立判断静态自锁', why: '效率计算不能替代明确的升角与摩擦角比较。', tex: String.raw`\tan\lambda=0.1<0.2=\tan\rho_v\quad\Longrightarrow\quad\lambda<\rho_v`, result: '按给定摩擦模型满足理想静态自锁；润滑变化、振动和安全保持要求仍需独立处理。' },
        { title: '计算轴向位移及速度', why: '螺母前进量由每转导程累积，不由螺纹外观牙数推测。', tex: String.raw`x=SN=(2\pi)\times3=6\pi\approx18.8496\ \mathrm{mm},\qquad v_x=\frac{2\pi\times30}{60}=\pi\ \mathrm{mm/s}`, result: '正转3转前进约18.85 mm，轴向速度约3.142 mm/s；3转历时6 s，位移与速度乘时间一致。' },
      ],
      answer: 'λ≈5.7106°，ρ_v≈11.3099°；T_↑=450000/49≈9183.67 N·mm，η_s=49/150≈32.67%；满足本模型静态自锁，3转位移6π≈18.85 mm。',
    },
    misconceptions: [
      { wrong: '任何螺纹一转都只前进一个螺距。', right: '一转前进一个导程，多线时S=z_s p。', reason: '多条螺旋线共同构成轴向推进关系，用螺距会少算线数倍的位移和升角。' },
      { wrong: '普通螺纹牙型角60°，所以折算式直接用cos60°。', right: '此式用牙型半角β，普通牙型取30°。', reason: '法向力投影取决于单侧牙面倾斜，使用完整夹角会过度放大等效摩擦。' },
      { wrong: '满足λ≤ρ_v，就无需支承、强度或安全保持设计。', right: '该条件只描述指定摩擦模型的静态反驱边界。', reason: '摩擦可能变化，杆件还可能剪切、压溃或失稳，自锁与结构承载及安全制动是不同问题。' },
    ],
    questions: [
      { id: 'screw-choice-01', type: 'choice', prompt: '受约束螺母相对螺杆转过一整转时，其理想轴向位移等于什么？', options: ['一个导程', '总是一个螺距', '中径周长', '牙型半角'], answer: '一个导程', explanation: '一转前进S，多线螺纹S=线数×螺距，只有单线时才等于一个螺距。' },
      { id: 'screw-boolean-01', type: 'boolean', prompt: '本页普通三角螺纹的等效摩擦式f′=μ/cosβ中，β取牙型半角30°。', options: ['正确', '错误'], answer: '正确', explanation: '普通牙型完整夹角为60°，本模型用半角30°；矩形取0°，其他牙型应按实际半角。' },
      { id: 'screw-fill-01', type: 'fill', prompt: '螺旋副导程6 mm，忽略间隙，正向转5转的轴向位移是多少？', answer: 30, tolerance: 0, unit: 'mm', explanation: 'x=SN=6×5=30 mm，题目已给导程，无需再乘螺纹线数。' },
      { id: 'screw-calculation-01', type: 'calculation', prompt: '教学螺旋副F=3000 N、d₂=20 mm，tanλ=0.1、tanρ_v=0.2，忽略支承摩擦，求准静态提升转矩。', answer: 9183.67, tolerance: 0.1, unit: 'N·mm', explanation: 'tan(λ+ρ_v)=(0.1+0.2)/(1−0.1×0.2)=15/49，T=3000×10×15/49≈9183.67 N·mm。' },
      { id: 'screw-calculation-02', type: 'calculation', prompt: '教学提升模型tanλ=0.1、tanρ_v=0.2，求螺纹副效率，用0至1的小数作答。', answer: 0.3266667, tolerance: 0.0001, explanation: 'η_s=0.1/[(0.1+0.2)/(1−0.02)]=49/150≈0.326667，即32.67%；不含端面和支承损失。' },
      { id: 'screw-calculation-03', type: 'calculation', prompt: '教学静态自锁模型d₂=20 mm、等效摩擦系数f′=0.2，求刚好到自锁边界的最大导程。', answer: 12.56637, tolerance: 0.01, unit: 'mm', explanation: 'S/(πd₂)≤f′，边界S=π×20×0.2=4π≈12.56637 mm；等号不代表实际工况下有可靠保持余量。' },
    ],
  },
]
