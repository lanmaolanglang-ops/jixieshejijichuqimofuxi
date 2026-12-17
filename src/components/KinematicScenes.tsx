import { useId, useMemo, type ReactNode } from 'react'
import * as E from '../engine/course'
import { C, Joint, Label, deg, fmt, type SceneProps } from './drawing'

type Point = E.Point
type Sample = { u: number; v: number; move?: boolean }
const TAU = 2 * Math.PI
const RAD = Math.PI / 180
const mod = (value: number, period = TAU) => ((value % period) + period) % period
const polar = (center: Point, radius: number, phase: number): Point => ({ x: center.x + radius * Math.cos(phase), y: center.y + radius * Math.sin(phase) })
const mid = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
const phaseNames: Record<E.CamPhase, string> = { rise: '推程', 'high-dwell': '远休止', fall: '回程', 'low-dwell': '近休止' }
const laws: E.MotionLaw[] = ['cycloidal', 'harmonic', 'uniform']

function Pick({ scene, name, detail, children }: { scene: SceneProps; name: string; detail: string; children: ReactNode }) {
  const value = `${name}：${detail}`
  return <g role="button" tabIndex={0} aria-label={value} aria-pressed={scene.selected === value} data-part={name}
    style={{ cursor: 'pointer' }} onClick={event => { event.stopPropagation(); scene.onSelect(value) }}
    onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); event.stopPropagation(); scene.onSelect(value) } }}>
    <title>{value}</title>{children}
  </g>
}

function Ground({ p, label }: { p: Point; label?: string }) {
  return <g><path d={`M${p.x} ${p.y}l-14 22h28Z`} fill="url(#hatch)" stroke={C.ref} strokeWidth={1.8} />
    <path d={`M${p.x - 21} ${p.y + 26}h42`} stroke={C.ref} strokeWidth={1.8} />
    {label && <Label x={p.x} y={p.y + 44} size={12} color={C.muted}>{label}</Label>}</g>
}

function Rod({ a, b, color = C.ink, label, offset = -15, width = 10, dashed = false }: { a: Point; b: Point; color?: string; label?: string; offset?: number; width?: number; dashed?: boolean }) {
  const length = Math.hypot(b.x - a.x, b.y - a.y) || 1
  const center = mid(a, b)
  return <g><line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={dashed ? '8 5' : undefined} />
    {label && <Label x={center.x - (b.y - a.y) / length * offset} y={center.y + (b.x - a.x) / length * offset} size={12} color={color}>{label}</Label>}</g>
}

function Hinge({ scene, p, name, detail, color = C.blue, label, dx = 12, dy = -12 }: { scene: SceneProps; p: Point; name: string; detail: string; color?: string; label?: string; dx?: number; dy?: number }) {
  return <Pick scene={scene} name={name} detail={detail}><circle cx={p.x} cy={p.y} r={14} fill="transparent" />
    <Joint x={p.x} y={p.y} color={color} />{label && <Label x={p.x + dx} y={p.y + dy} anchor={dx < 0 ? 'end' : 'start'} size={12} color={color}>{label}</Label>}</Pick>
}

function Vector({ a, b, label, color = C.force }: { a: Point; b: Point; label?: string; color?: string }) {
  return <g><line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={color} strokeWidth={2.3} markerEnd={color === C.force ? 'url(#force-arrow)' : 'url(#ink-arrow)'} />
    {label && <Label x={b.x + 7} y={b.y - 8} anchor="start" size={12} color={color}>{label}</Label>}</g>
}

function CurveArrow({ center, radius, phase = 0, reverse = false, color = C.input }: { center: Point; radius: number; phase?: number; reverse?: boolean; color?: string }) {
  const start = polar(center, radius, phase + (reverse ? 1.05 : -1.05))
  const end = polar(center, radius, phase + (reverse ? -1.05 : 1.05))
  const tangent = phase + (reverse ? -1.05 - Math.PI / 2 : 1.05 + Math.PI / 2)
  const left = polar(end, 8, tangent + 2.6), right = polar(end, 8, tangent - 2.6)
  return <g stroke={color} fill="none" strokeWidth={2}><path d={`M${start.x} ${start.y}A${radius} ${radius} 0 0 ${reverse ? 0 : 1} ${end.x} ${end.y}`} />
    <path d={`M${left.x} ${left.y}L${end.x} ${end.y}L${right.x} ${right.y}`} /></g>
}

function pathOf(points: (Point | null)[]): string {
  let open = false
  return points.map(point => {
    if (!point || !Number.isFinite(point.x + point.y)) { open = false; return '' }
    const command = `${open ? 'L' : 'M'}${point.x.toFixed(2)} ${point.y.toFixed(2)}`
    open = true
    return command
  }).join(' ')
}

function fit(xMin: number, xMax: number, yMin: number, yMax: number, box: { x: number; y: number; w: number; h: number }) {
  const scale = Math.min(box.w / Math.max(1, xMax - xMin), box.h / Math.max(1, yMax - yMin))
  const cx = box.x + box.w / 2, cy = box.y + box.h / 2
  return (p: Point): Point => ({ x: cx + (p.x - (xMin + xMax) / 2) * scale, y: cy - (p.y - (yMin + yMax) / 2) * scale })
}

function Plot({ data, x, y, w, h, title, color = C.output, current, value, range, bottom = true }: { data: Sample[]; x: number; y: number; w: number; h: number; title: string; color?: string; current?: number; value?: number; range?: [number, number]; bottom?: boolean }) {
  const values = data.filter(p => Number.isFinite(p.v)).map(p => p.v)
  const lo = range?.[0] ?? Math.min(0, ...values), hi = range?.[1] ?? Math.max(1, ...values)
  const span = hi - lo || 1, py = (v: number) => y + h - (v - lo) / span * h
  let open = false
  const d = data.map(p => {
    if (!Number.isFinite(p.v)) { open = false; return '' }
    const command = `${open && !p.move ? 'L' : 'M'}${(x + p.u * w).toFixed(2)} ${py(p.v).toFixed(2)}`
    open = true
    return command
  }).join(' ')
  return <g><Label x={x} y={y - 17} anchor="start" size={12} color={color}>{title}</Label>
    <line x1={x} x2={x + w} y1={py(0)} y2={py(0)} stroke={C.ref} />
    <line x1={x} x2={x} y1={y} y2={y + h} stroke={C.ref} />
    <path d={d} stroke={color} strokeWidth={2.4} fill="none" />
    <Label x={x - 8} y={y + 5} anchor="end" size={12} color={C.muted}>{fmt(hi, 0)}</Label>
    <Label x={x - 8} y={y + h} anchor="end" size={12} color={C.muted}>{fmt(lo, 0)}</Label>
    {bottom && <><Label x={x} y={y + h + 18} anchor="start" size={12} color={C.muted}>0°</Label><Label x={x + w} y={y + h + 18} anchor="end" size={12} color={C.muted}>360°</Label></>}
    {current !== undefined && <line x1={x + current * w} x2={x + current * w} y1={y - 5} y2={y + h} stroke={C.force} strokeDasharray="4 4" />}
    {current !== undefined && value !== undefined && Number.isFinite(value) && <circle cx={x + current * w} cy={py(value)} r={4.5} fill={C.force} />}
  </g>
}

function SceneError({ text }: { text: string }) {
  return <g><Label x={400} y={195} color={C.force}>当前参数不能建立有效机构</Label><Label x={400} y={228} size={14}>{text}</Label><Label x={400} y={266} size={12} color={C.muted}>请调整参数；无效位形不绘制闭合构件。</Label></g>
}

/** Fixed topologies: [moving links, lower pairs, higher pairs, local DOF, redundant scalar constraints]. */
const mobilityCounts = [[3, 4, 0, 0, 0], [5, 7, 0, 0, 0], [3, 3, 1, 1, 0], [4, 6, 0, 0, 1]] as const

export function MobilityScene(scene: SceneProps) {
  const { p, angle } = scene
  const which = Math.max(0, Math.min(3, Math.round(p.case)))
  const actual = mobilityCounts[which]
  const same = ['n', 'pl', 'ph', 'local', 'redundant'].every((key, i) => p[key] === actual[i])
  const blue = C.blue, high = C.force
  const titles = ['四杆：四个转动副', '复合铰链：三构件共用销轴 A', '局部自由度：滚子可独立自转', '虚约束：增加一根等长平行杆']
  let mechanism: ReactNode
  if (which === 0 || which === 1) {
    const first = E.fourBar(50, 150, 110, 160, angle)
    const second = E.fourBar(50, 160, 120, 205, angle)
    const map = fit(-60, which ? 250 : 230, -75, 160, { x: 45, y: 90, w: 440, h: 225 })
    const O = map(first.O2), A = map(first.A), B = map(first.B), D = map(first.O4)
    const Q = map(second.O4), T = map(second.B)
    mechanism = <g>
      <Pick scene={scene} name="机架" detail={which ? '固定 O₂、O₄、O₅，机架不计入活动构件数。' : '固定 O₂、O₄，机架不计入 n。'}>
        <Rod a={O} b={which ? Q : D} color={C.ref} width={4} dashed /><Ground p={O} /><Ground p={D} />{which === 1 && <Ground p={Q} />}
        <Label x={(O.x + D.x) / 2} y={O.y + 45} size={12} color={C.muted}>机架 0</Label>
      </Pick>
      {which === 1 && <><Pick scene={scene} name="第二连杆 4" detail="与输入杆、第一连杆在 A 同轴；其姿态由第二套四杆约束独立确定。"><Rod a={A} b={T} color={C.muted} label="连杆 4" offset={20} /></Pick>
        <Pick scene={scene} name="第二输出杆 5" detail="绕固定铰链 O₅ 转动，与第一输出杆有各自的闭环。"><Rod a={Q} b={T} color={C.blue} label="输出 5" offset={21} /></Pick></>}
      <Pick scene={scene} name="输入杆 1" detail="绕 O₂ 转动，输入为实际转角 θ。"><Rod a={O} b={A} color={C.input} label="输入 1" offset={-22} /></Pick>
      <Pick scene={scene} name="连杆 2" detail="连接 A 与 B，运动由四杆圆交点约束确定。"><Rod a={A} b={B} color={C.ink} label="连杆 2" /></Pick>
      <Pick scene={scene} name="输出杆 3" detail="绕 O₄ 转动的输出杆。"><Rod a={D} b={B} color={C.output} label="输出 3" offset={20} /></Pick>
      <Hinge scene={scene} p={O} name="O₂ 转动副" detail="输入杆与机架之间的一个低副。" label="O₂" dx={-12} />
      <Hinge scene={scene} p={D} name="O₄ 转动副" detail="输出杆 3 与机架之间的一个低副。" label="O₄" dx={14} dy={24} />
      <Hinge scene={scene} p={B} name="B 转动副" detail="连杆 2 与输出杆 3 组成一个低副。" label="B" />
      {which === 0 ? <Hinge scene={scene} p={A} name="A 转动副" detail="输入杆和连杆组成一个低副。" label="A" /> : <>
        <Pick scene={scene} name="A 复合铰链" detail="输入杆 1、连杆 2、连杆 4 三个构件同轴，等效为 3−1=2 个转动低副；不是三个低副。">
          <circle cx={A.x} cy={A.y} r={15} fill={C.base} stroke={blue} strokeWidth={2} /><circle cx={A.x} cy={A.y} r={9} fill="none" stroke={blue} strokeWidth={2} /><circle cx={A.x} cy={A.y} r={3} fill={blue} />
          <Label x={A.x - 22} y={A.y - 24} anchor="end" size={12} color={blue}>A：3 构件 / 2 低副</Label>
        </Pick>
        <Hinge scene={scene} p={Q} name="O₅ 转动副" detail="第二输出杆 5 与机架之间的一个低副。" label="O₅" dx={15} dy={22} />
        <Hinge scene={scene} p={T} name="C 转动副" detail="第二连杆 4 与第二输出杆 5 之间的一个低副。" label="C" dx={13} dy={-17} />
      </>}
      <CurveArrow center={O} radius={29} phase={-1.5} reverse />
    </g>
  } else if (which === 2) {
    // The concentric circular cam fixes follower height. Roller spin remains a free coordinate.
    const motion = E.camMotion(deg(angle), 0, 120, 60, 120, 'cycloidal')
    const center = { x: 244, y: 252 }, radius = 78, rollerR = 23
    const roller = { x: center.x, y: center.y - radius - rollerR - motion.s }
    const mark = polar(center, radius * .73, -angle)
    mechanism = <g>
      <Pick scene={scene} name="凸轮 1" detail="圆形凸轮绕固定中心旋转；接触保持推杆高度不变。"><circle cx={center.x} cy={center.y} r={radius} fill={C.body} stroke={C.input} strokeWidth={3} /><Rod a={center} b={mark} color={C.input} width={4} /><Label x={center.x} y={center.y + 32} color={C.input}>凸轮 1</Label></Pick>
      <Pick scene={scene} name="推杆 2" detail="推杆仅能沿竖直导路平移；滚子装在推杆端部。"><Rod a={{ x: roller.x, y: 67 }} b={roller} color={C.output} width={9} /><Label x={291} y={88} anchor="start" size={12} color={C.output}>推杆 2</Label></Pick>
      <Pick scene={scene} name="机架与移动副" detail="推杆与机架构成一个移动低副，凸轮中心与机架还有一个转动低副。"><path d="M215 83h17v38h-17M273 83h-17v38h17" fill="url(#hatch)" stroke={blue} strokeWidth={2.5} /><Ground p={center} /><Label x={175} y={104} anchor="end" size={12} color={blue}>移动副</Label></Pick>
      <Pick scene={scene} name="滚子 3 与局部自由度 q′" detail="滚子自转不改变推杆位移。未施加无滑动约束，两组虚实辐条表示独立姿态，不规定滚子与凸轮的转速比。"><circle cx={roller.x} cy={roller.y} r={rollerR} fill={C.base} stroke={C.ink} strokeWidth={2.5} />
        <path d={`M${roller.x - 17} ${roller.y}h34M${roller.x} ${roller.y - 17}v34`} stroke={C.ink} strokeWidth={2} />
        <path d={`M${roller.x - 12} ${roller.y - 12}l24 24M${roller.x - 12} ${roller.y + 12}l24-24`} stroke={C.muted} strokeDasharray="4 3" />
        <CurveArrow center={roller} radius={33} phase={0} /><Label x={310} y={roller.y - 5} anchor="start" size={12}>滚子 3；自由自转 q′</Label>
      </Pick>
      <Hinge scene={scene} p={roller} name="滚子销轴" detail="滚子与推杆之间一个转动低副。" color={blue} />
      <Hinge scene={scene} p={center} name="凸轮中心转动副" detail="凸轮与机架之间一个转动低副。" color={blue} />
      <Pick scene={scene} name="凸轮—滚子高副" detail="点接触只限制法向分离；允许切向滑动，因此不消除滚子的局部自转。"><circle cx={center.x} cy={center.y - radius} r={6} fill={high} /><Label x={130} y={185} anchor="end" size={12} color={high}>点接触高副</Label><line x1={139} y1={183} x2={236} y2={175} stroke={high} /></Pick>
    </g>
  } else {
    // Select the translating parallelogram branch explicitly; every added leg has the same exact vector.
    const pose = E.fourBar(75, 160, 75, 160, angle)
    const map = fit(-85, 245, -85, 100, { x: 46, y: 92, w: 440, h: 215 })
    const bases = [0, 80, 160].map(x => map({ x, y: 0 }))
    const tops = [0, 80, 160].map(x => map({ x: pose.A.x + x, y: pose.A.y }))
    mechanism = <g>
      <Pick scene={scene} name="机架" detail="三个固定铰链共线，间距与横梁上的三个铰点相同。"><Rod a={bases[0]} b={bases[2]} color={C.ref} width={4} dashed />{bases.map((b, i) => <Ground p={b} key={i} />)}</Pick>
      <Pick scene={scene} name="刚性横梁 3" detail="三铰点共线且间距固定，横梁保持与机架平行。"><Rod a={tops[0]} b={tops[2]} color={C.ink} width={12} /><Label x={mid(tops[0], tops[2]).x} y={mid(tops[0], tops[2]).y - 24} size={12}>刚性横梁 3</Label></Pick>
      {[0, 2, 1].map(i => <g key={i}><Pick scene={scene} name={i === 1 ? '附加平行杆 4' : `等长侧杆 ${i === 0 ? 1 : 2}`} detail={i === 1 ? '与两侧杆等长、平行；几何条件满足时增加一个重复的标量约束。改变长度或安装位置将破坏此条件。' : '两侧杆与横梁、机架构成平行四边形。'}><Rod a={bases[i]} b={tops[i]} color={i === 1 ? C.force : i === 0 ? C.input : C.output} width={i === 1 ? 7 : 10} dashed={i === 1} /></Pick>
        <Hinge scene={scene} p={bases[i]} name={`固定铰链 ${i + 1}`} detail="一个转动低副；三根杆共六个转动低副。" />
        <Hinge scene={scene} p={tops[i]} name={`横梁铰链 ${i + 1}`} detail="一个转动低副；附加杆仍须计入两个实际低副。" />
      </g>)}
      <Label x={262} y={345} size={12} color={C.force}>虚线杆 4：增加 1 个重复标量约束</Label>
    </g>
  }
  return <g aria-label={titles[which]}><Label x={30} y={29} anchor="start" size={18}>{titles[which]}</Label>
    {mechanism}
    <Label x={536} y={90} anchor="start" size={14}>图形的真实拓扑</Label>
    <Label x={536} y={125} anchor="start">n = {actual[0]}　Pᴸ = {actual[1]}　Pᴴ = {actual[2]}</Label>
    <Label x={536} y={156} anchor="start">F′ = {actual[3]}　p′ = {actual[4]}</Label>
    <Label x={536} y={193} anchor="start" color={C.output}>F = {E.mobility(actual[0],actual[1],actual[2],actual[3],actual[4])}</Label>
    <Label x={536} y={233} anchor="start" size={12} color={same ? C.muted : C.force}>{same ? '手动统计与图形一致' : '手动统计不同：图形拓扑保持固定'}</Label>
    <Label x={536} y={271} anchor="start" size={12} color={blue}>蓝色圆点 / 导路：低副</Label>
    <Label x={536} y={297} anchor="start" size={12} color={high}>红色接触点：高副</Label>
    <Label x={30} y={386} anchor="start" size={13}>{which === 1 ? 'A 处两根连杆有各自姿态；其余 5 个转动副，加 A 处 2 个，共 Pᴸ=7。' : which === 2 ? '未修正自由度为 2；扣除滚子局部自转 F′=1，机构有效自由度为 1。' : which === 3 ? 'F=3×4−2×6+1=1；附加杆的等长、平行、对应铰点条件必须同时成立。' : 'F=3×3−2×4=1；机架不计入 n，每一普通铰链计一个低副。'}</Label>
    <Label x={30} y={418} anchor="start" size={12} color={C.muted}>{which === 2 ? '理想平面圆凸轮接触；允许切向滑动；滚子姿态为局部自由度示意。' : which === 3 ? '理想刚性、等长平行杆；共线位形是特殊奇异位形，不能用普通位形计数代替瞬时分析。' : '理想刚性平面杆件与无间隙低副；点击构件或运动副查看其计数依据。'}</Label>
  </g>
}

interface LinkSamples { poses: (E.FourBarResult | null)[]; middle: (Point | null)[]; output: Sample[]; quick: string; phases: string }
function fourBarSamples(a: number, b: number, c: number, d: number): LinkSamples {
  const count = 720
  const poses = Array.from({ length: count + 1 }, (_, i) => E.fourBar(a, b, c, d, i / count * TAU))
  const middle = poses.map(g => g.valid ? mid(g.A, g.B) : null)
  const output = poses.map((g, i) => ({ u: i / count, v: g.valid ? deg(g.rockerAngle) : NaN }))
  const result: LinkSamples = { poses, middle, output, quick: '输入不可整周闭合；不定义整周急回系数。', phases: '轨迹在无效位形处断开。' }
  if (poses.some(g => !g.valid)) return result
  let accumulated = poses[0].rockerAngle
  const angles = [accumulated]
  let branchJump = false
  for (let i = 1; i <= count; i++) {
    const delta = mod(poses[i].rockerAngle - poses[i - 1].rockerAngle + Math.PI) - Math.PI
    if (Math.abs(delta) > .35) branchJump = true
    accumulated += delta
    angles.push(accumulated)
  }
  result.output = angles.map((v, i) => ({ u: i / count, v: deg(v) }))
  if (branchJump) { result.quick = '所选支路存在跳变或奇异点，未估算急回。'; result.phases = '请结合实际可连续装配支路判断。'; return result }
  if (Math.abs(angles[count] - angles[0]) > Math.PI) { result.quick = '输出为整周旋转；没有往返急回系数。'; result.phases = '转向与角位移由当前闭环支路确定。'; return result }
  const values = angles.slice(0, count), min = Math.min(...values), max = Math.max(...values)
  if (max - min < .001) { result.quick = '输出行程趋近零；不估算急回系数。'; result.phases = '当前杆长为退化几何。'; return result }
  const low = values.indexOf(min), high = values.indexOf(max)
  const forward = mod((high - low) / count * TAU), back = TAU - forward
  const short = Math.min(forward, back), long = Math.max(forward, back)
  const theta = Math.abs(Math.PI - forward), K = long / short
  result.quick = `${K < 1.01 ? '往返近对称' : '存在不等时往返'}：K≈${fmt(K, 3)}（0.5°数值采样估计）`
  result.phases = `极小/极大相位 ${fmt(low / count * 360, 1)}° / ${fmt(high / count * 360, 1)}°；θ≈${fmt(deg(theta), 1)}°`
  return result
}

function sliderPose(a: number, b: number, angle: number) {
  const A = { x: a * Math.cos(angle), y: a * Math.sin(angle) }
  try { const g = E.sliderCrank(a, b, angle); return { valid: true, A, B: { x: g.x, y: 0 }, pressure: Math.abs(deg(g.rodAngle)) } }
  catch { return { valid: false, A, B: { x: 0, y: 0 }, pressure: 0 } }
}

export function LinkageScene(scene: SceneProps) {
  const { p, angle, view } = scene
  const slider = p.kind === 1
  const positiveLengths = [p.a, p.b, ...(slider ? [] : [p.c, p.d])].every(v => Number.isFinite(v) && v > 0)
  const sampled = useMemo(() => positiveLengths && !slider ? fourBarSamples(p.a, p.b, p.c, p.d) : null, [positiveLengths, slider, p.a, p.b, p.c, p.d])
  const sliderData = useMemo(() => positiveLengths && slider ? Array.from({ length: 361 }, (_, i) => sliderPose(p.a, p.b, i * RAD)) : [], [positiveLengths, slider, p.a, p.b])
  if (!positiveLengths) return <SceneError text="杆长必须为正数。" />
  const g = slider ? null : E.fourBar(p.a, p.b, p.c, p.d, angle)
  const s = slider ? sliderPose(p.a, p.b, angle) : null
  const valid = slider ? s!.valid : g!.valid
  const maxY = slider ? p.a : Math.max(p.a, p.c)
  const map = fit(-p.a - 18, slider ? p.a + p.b + 24 : p.d + p.c + 18, -maxY - 12, maxY + 16, { x: 45, y: 77, w: 438, h: 213 })
  const O = map({ x: 0, y: 0 }), D = map({ x: p.d, y: 0 })
  const rawA = slider ? s!.A : g!.A, rawB = slider ? s!.B : g!.B
  const A = map(rawA), B = map(rawB)
  const trace = slider ? sliderData.map(q => q.valid ? mid(q.A, q.B) : null) : sampled!.middle
  const curve = slider ? sliderData.map((q, i) => ({ u: i / 360, v: q.valid ? q.B.x : NaN })) : sampled!.output
  const pressure = slider ? s!.pressure : g!.pressureAngle
  const transmission = slider ? 90 - pressure : g!.transmissionAngle
  const dead = valid && (slider ? Math.abs(Math.sin(angle)) < .025 : Math.abs(rawA.x * (rawB.y - rawA.y) - rawA.y * (rawB.x - rawA.x)) / (p.a * p.b) < .025)
  const next = slider ? sliderPose(p.a, p.b, angle + .001) : E.fourBar(p.a, p.b, p.c, p.d, angle + .001)
  const nextB = next.B
  const velocity = valid && next.valid ? { x: nextB.x - rawB.x, y: nextB.y - rawB.y } : { x: 0, y: 0 }
  const speed = Math.hypot(velocity.x, velocity.y)
  const numericValue = slider ? rawB.x : g!.rockerAngle * 180 / Math.PI
  const chartAt = Math.round(mod(angle) / TAU * (curve.length - 1))
  const currentValue = slider ? numericValue : curve[chartAt]?.v
  return <g aria-label={slider ? '曲柄滑块精确闭环' : '铰链四杆精确闭环'}>
    <Label x={28} y={28} anchor="start" size={18}>{slider ? '对心曲柄滑块' : g!.type}</Label>
    <Label x={774} y={28} anchor="end" size={12} color={valid ? C.muted : C.force}>θ = {fmt(mod(angle) / RAD)}°　{valid ? '几何闭合' : '不可达位形'}</Label>
    {p.trace === 0 && <Pick scene={scene} name="连杆中点轨迹" detail="逐个输入相位调用引擎闭环求解；无效位形处断开，不跨空缺连线。"><path d={pathOf(trace.map(q => q && map(q)))} fill="none" stroke={C.blue} strokeWidth={1.8} strokeDasharray="4 4" /></Pick>}
    <Pick scene={scene} name={slider ? '机架与直线导轨' : '机架 d'} detail={slider ? '导轨通过曲柄转轴 O；滑块中心严格位于 y=0。' : `两固定铰链间距 d=${fmt(p.d)} mm。`}>
      {slider ? <><line x1={34} x2={495} y1={O.y - 16} y2={O.y - 16} stroke={C.ref} strokeWidth={2} /><line x1={34} x2={495} y1={O.y + 16} y2={O.y + 16} stroke={C.ref} strokeWidth={2} /><line x1={34} x2={495} y1={O.y} y2={O.y} stroke={C.ref} strokeDasharray="8 5" /></> : <><Rod a={O} b={D} color={C.ref} width={4} dashed /><Ground p={D} /></>}
      <Ground p={O} />
    </Pick>
    <Pick scene={scene} name="输入杆 a" detail={`长度 ${fmt(p.a)} mm；当前实际输入转角 ${fmt(deg(angle))}°。`}><Rod a={O} b={A} color={C.input} label="a" offset={-19} /></Pick>
    {valid ? <>
      <Pick scene={scene} name="连杆 b" detail={`长度 ${fmt(p.b)} mm，由引擎的几何闭环确定两端位置。`}><Rod a={A} b={B} color={C.ink} label="b" offset={-18} /></Pick>
      {slider ? <Pick scene={scene} name="滑块与移动副" detail={`滑块只能沿过 O 的导轨移动；当前位置 x=${fmt(rawB.x)} mm。`}><rect x={B.x - 23} y={B.y - 13} width={46} height={26} rx={3} fill={C.body} stroke={C.output} strokeWidth={3} /><Label x={B.x} y={B.y + 42} size={12} color={C.output}>滑块</Label></Pick> : <Pick scene={scene} name="输出杆 c" detail={`长度 ${fmt(p.c)} mm，绕 O₄ 转动。`}><Rod a={D} b={B} color={C.output} label="c" offset={19} /></Pick>}
      <Hinge scene={scene} p={B} name="B 转动副" detail={slider ? '连杆与滑块之间的转动低副。' : '连杆与输出杆之间的转动低副。'} label="B" />
      {p.trace === 0 && <circle cx={map(mid(rawA, rawB)).x} cy={map(mid(rawA, rawB)).y} r={4.5} fill={C.blue} />}
      {speed > .00001 && view !== '受力' && <Vector a={B} b={{ x: B.x + velocity.x / speed * 31, y: B.y - velocity.y / speed * 31 }} color={C.ref} />}
      {view === '受力' && <Vector a={B} b={{ x: B.x + (A.x - B.x) / Math.hypot(A.x - B.x, A.y - B.y) * 44, y: B.y + (A.y - B.y) / Math.hypot(A.x - B.x, A.y - B.y) * 44 }} />}
    </> : <Label x={265} y={310} size={13} color={C.force}>当前不能闭合；不绘制连杆与输出杆的假位形。</Label>}
    <Hinge scene={scene} p={O} name="O 输入转动副" detail="输入杆与机架的固定铰链。" label={slider ? 'O' : 'O₂'} dx={-11} dy={-13} />
    <Hinge scene={scene} p={A} name="A 转动副" detail="输入杆与连杆之间的转动低副。" label="A" />
    {!slider && <Hinge scene={scene} p={D} name="O₄ 输出转动副" detail="输出杆与机架的固定铰链。" label="O₄" dx={13} dy={-11} />}
    <CurveArrow center={O} radius={28} phase={-1.5} reverse />
    <Plot data={curve} x={556} y={91} w={207} h={105} title={slider ? '滑块位移 x / mm' : '输出角 φ / °'} current={mod(angle) / TAU} value={valid ? currentValue : undefined} />
    <Label x={535} y={250} anchor="start" size={12} color={C.muted}>{slider ? '死点输入相位：0°、180°' : '输出往复极值由闭环采样确定'}</Label>
    <Label x={535} y={276} anchor="start" size={12} color={C.muted}>{slider ? 'a≤b 时，正反行程各占 180°' : 'K=(π+θ)/(π−θ)，输入匀速'}</Label>
    <Label x={28} y={335} anchor="start" size={13}>a={fmt(p.a)}　b={fmt(p.b)}{slider ? ' mm；导轨通过 O' : `　c=${fmt(p.c)}　d=${fmt(p.d)} mm`}</Label>
    <Label x={28} y={361} anchor="start" size={13} color={valid ? C.output : C.force}>{valid ? `当前传动角 γ=${fmt(transmission)}°；压力角 α=${fmt(pressure)}°` : '当前传动角 / 压力角：无定义'}</Label>
    <Label x={774} y={361} anchor="end" size={12} color={dead ? C.force : C.muted}>{dead ? '输出死点附近：输入杆与连杆近共线' : view === '受力' ? '红箭头仅示沿杆传力方向，未给定载荷' : '箭头表示当前输出速度方向'}</Label>
    <Label x={28} y={386} anchor="start" size={12}>{slider ? p.a <= p.b ? '对心滑块往返时间相同：K=1；该机构无急回。' : 'a>b 时存在不能闭合的输入区间；不定义整周急回。' : sampled!.quick}</Label>
    <Label x={28} y={409} anchor="start" size={12} color={C.muted}>{slider ? '死点由共线条件识别；轨迹仅绘制真实可闭合点。' : sampled!.phases}</Label>
    <Label x={774} y={431} anchor="end" size={12} color={C.muted}>刚性杆、理想铰链；{slider ? '右侧装配支路' : '固定有向侧装配支路'}；长度单位 mm。</Label>
  </g>
}

export function CamScene(scene: SceneProps) {
  const { p, angle } = scene
  const law = laws[p.law] ?? 'cycloidal'
  const valid = p.h >= 0 && p.base > 0 && p.rise > 0 && p.dwell >= 0 && p.fall > 0 && p.rise + p.dwell + p.fall <= 360
  const data = useMemo(() => {
    if (!valid) return null
    const stops = [0, p.rise, p.rise + p.dwell, p.rise + p.dwell + p.fall, 360]
    const curves: Record<'s' | 'v' | 'a', Sample[]> = { s: [], v: [], a: [] }
    for (let stage = 0; stage < 4; stage++) {
      const start = stops[stage], end = stops[stage + 1]
      if (end <= start) continue
      const count = Math.max(12, Math.ceil(end - start))
      for (let i = 0; i <= count; i++) {
        const theta = start + (end - start) * i / count
        // One-sided derivatives at joins: do not connect velocity/acceleration jumps.
        const g = E.camMotion(i === count ? theta - 1e-7 : theta, p.h, p.rise, p.dwell, p.fall, law)
        for (const key of ['s', 'v', 'a'] as const) curves[key].push({ u: theta / 360, v: g[key], move: i === 0 })
      }
    }
    const scale = Math.min(1.25, 112 / (p.base + p.h))
    const profile = Array.from({ length: 721 }, (_, i) => {
      const phi = i / 720 * TAU
      // Local polar radius: r(phi)=r0+s(pi/2-phi). CCW rotation theta places s(theta) at the top.
      const radius = (p.base + E.camMotion(90 - deg(phi), p.h, p.rise, p.dwell, p.fall, law).s) * scale
      return { x: radius * Math.cos(phi), y: -radius * Math.sin(phi) }
    })
    return { curves, profile: `${pathOf(profile)} Z`, scale, stops }
  }, [valid, p.h, p.base, p.rise, p.dwell, p.fall, law])
  if (!valid || !data) return <SceneError text="推程角＋远休止角＋回程角须≤360°；基圆及运动角须为正。" />
  const motion = E.camMotion(deg(angle), p.h, p.rise, p.dwell, p.fall, law)
  const center = { x: 218, y: 209 }, radius = (p.base + motion.s) * data.scale
  const tip = { x: center.x, y: center.y - radius }
  const pressure = deg(Math.atan(Math.abs(motion.v) / (p.base + motion.s)))
  const phaseColors = [C.input, C.ref, C.output, C.muted]
  const current = mod(angle) / TAU
  return <g aria-label="对心直动尖顶凸轮及运动曲线">
    <Label x={28} y={27} anchor="start" size={18}>对心直动尖顶凸轮 · 理论廓线</Label>
    <Label x={772} y={27} anchor="end" size={12} color={C.muted}>θ={fmt(current * 360)}°　{phaseNames[motion.phase]}</Label>
    <line x1={center.x} x2={center.x} y1={50} y2={327} stroke={C.ref} strokeDasharray="6 5" />
    <Pick scene={scene} name="凸轮理论廓线" detail="局部极径 r(φ)=r₀+s(π/2−φ)，按实际输入转角逆时针旋转；顶端接触极径始终为 r₀+s(θ)。">
      <g transform={`translate(${center.x} ${center.y}) rotate(${-deg(mod(angle))})`}><path d={data.profile} fill={C.body} stroke={C.input} strokeWidth={2.8} /><line x1={0} y1={0} x2={p.base * data.scale * .8} y2={0} stroke={C.input} strokeWidth={3} /></g>
      <circle cx={center.x} cy={center.y} r={p.base * data.scale} fill="none" stroke={C.ref} strokeDasharray="5 4" />
    </Pick>
    <Pick scene={scene} name="尖顶从动件" detail={`尖端直接接触理论廓线，无滚子半径。当前升程 s=${fmt(motion.s)} mm。`}>
      <path d={`M${center.x - 6} 53V${tip.y - 12}L${tip.x} ${tip.y}L${center.x + 6} ${tip.y - 12}V53`} fill={C.output} stroke={C.output} strokeWidth={1.5} />
      <Label x={center.x + 27} y={67} anchor="start" size={12} color={C.output}>直动尖顶</Label>
    </Pick>
    <Pick scene={scene} name="移动导路" detail="对心直动导路通过凸轮轴心，忽略间隙和从动件弹性。"><path d="M194 63h13v27h-13M242 63h-13v27h13" fill="url(#hatch)" stroke={C.ref} strokeWidth={2} /></Pick>
    <Hinge scene={scene} p={center} name="凸轮固定转轴" detail="输入为实际凸轮转角 θ；逆时针为正。" />
    <Pick scene={scene} name="尖顶接触高副" detail="尖端接触，不使用未偏置的滚子轮廓。压力角由 atan(|ds/dθ|/(r₀+s)) 得到。"><circle cx={tip.x} cy={tip.y} r={4} fill={C.force} /></Pick>
    <CurveArrow center={center} radius={34} phase={1.7} reverse />
    <Label x={28} y={335} anchor="start" size={13}>s={fmt(motion.s)} mm　r₀+s={fmt(p.base + motion.s)} mm</Label>
    <Label x={28} y={358} anchor="start" size={13} color={C.force}>当前压力角 α={fmt(pressure)}°</Label>
    <Label x={28} y={379} anchor="start" size={12} color={C.muted}>v、a 对弧度求导；实际速度 = ωv。</Label>
    <Plot data={data.curves.s} x={516} y={76} w={246} h={66} title="位移 s / mm" current={current} value={motion.s} bottom={false} />
    <Plot data={data.curves.v} x={516} y={183} w={246} h={66} title="速度导数 v / (mm/rad)" color={C.input} current={current} value={motion.v} bottom={false} />
    <Plot data={data.curves.a} x={516} y={289} w={246} h={66} title="加速度导数 a / (mm/rad²)" color={C.blue} current={current} value={motion.a} />
    {data.stops.slice(0, -1).map((start, i) => {
      const width = (data.stops[i + 1] - start) / 360 * 730
      return width > 0 && <g key={i}><rect x={35 + start / 360 * 730} y={393} width={width} height={13} fill={phaseColors[i]} opacity={.65} />
        {width > 61 && <Label x={35 + start / 360 * 730 + width / 2} y={403} size={12} color={C.ink}>{['推程', '远休止', '回程', '近休止'][i]}</Label>}</g>
    })}
    <line x1={35 + current * 730} x2={35 + current * 730} y1={388} y2={410} stroke={C.force} strokeWidth={2} />
    <Label x={28} y={430} anchor="start" size={12} color={p.law === 2 ? C.force : C.muted}>{p.law === 2 ? '等速规律：换段处速度跃变；脉冲加速度不画成有限峰值。' : p.law === 1 ? '简谐规律：位移、速度连续；换段处加速度跃变。' : '摆线规律：与休止段相接时 s、v、a 连续。'}　理想几何；未计惯性力。</Label>
  </g>
}

const toothCache = new Map<string, string>()
function externalTeeth(z: number, m: number) {
  const key = `${z}:${m}`
  const cached = toothCache.get(key)
  if (cached) return cached
  let path: string
  if (z >= 12 && z <= 80) path = E.involuteGearPath(z, m)
  else {
    const radius = z * m / 2
    const points = Array.from({ length: z }, (_, i) => [-.5, -.28, -.16, .16, .28, .5].map((t, j) => polar({ x: 0, y: 0 }, radius + (j === 2 || j === 3 ? m : -1.25 * m), (i + t) / z * TAU))).flat()
    path = `${pathOf(points)} Z`
  }
  if (toothCache.size >= 80) { const oldest = toothCache.keys().next().value; if (oldest !== undefined) toothCache.delete(oldest) }
  toothCache.set(key, path)
  return path
}

function ringTeeth(z: number, m: number) {
  const radius = z * m / 2, outer = radius + 3 * m
  const outerPath = `M${outer} 0A${outer} ${outer} 0 1 1 ${-outer} 0A${outer} ${outer} 0 1 1 ${outer} 0Z`
  const points = Array.from({ length: z }, (_, i) => [-.5, -.3, -.18, .18, .3, .5].map((t, j) => polar({ x: 0, y: 0 }, radius + (j === 2 || j === 3 ? -m : 1.25 * m), (i + t) / z * TAU))).flat()
  return `${outerPath} ${pathOf(points)} Z`
}

function Wheel({ scene, center, z, m, theta, name, color, detail, rear = false }: { scene: SceneProps; center: Point; z: number; m: number; theta: number; name: string; color: string; detail: string; rear?: boolean }) {
  const radius = z * m / 2
  return <Pick scene={scene} name={name} detail={detail}><g transform={`translate(${center.x} ${center.y}) rotate(${-deg(theta)})`}>
    <path d={externalTeeth(z, m)} fill={C.body} stroke={color} strokeWidth={1.8} strokeDasharray={rear ? '5 3' : undefined} />
    <circle r={radius} fill="none" stroke={color} strokeWidth={1} strokeDasharray="4 4" opacity={.55} />
    <line x1={8} x2={radius * .75} y1={0} y2={0} stroke={color} strokeWidth={3} />
    <circle r={7} fill={C.base} stroke={color} strokeWidth={2} />
  </g></Pick>
}

function PlanetaryScene(scene: SceneProps) {
  const { p, angle, view } = scene
  const zs = p.zs, zr = p.zr, zp = (zr - zs) / 2
  if (![zs, zr, zp].every(z => Number.isSafeInteger(z) && z > 0) || !(p.rpm > 0)) return <SceneError text="须满足 zᵣ=zₛ+2zₚ，齿数为正整数，输入转速大于零。" />
  const speeds = p.fixed === 0 ? E.planetary(zs, zr, p.rpm, 0, 0, 'carrier') : p.fixed === 1 ? E.planetary(zs, zr, 0, p.rpm, 0, 'carrier') : E.planetary(zs, zr, p.rpm, 0, 0, 'ring')
  const np = speeds.carrier - zs / zp * (speeds.sun - speeds.carrier)
  const relative = view === '转化轮系'
  const frameSpeed = relative ? speeds.carrier : 0
  const ns = speeds.sun - frameSpeed, nr = speeds.ring - frameSpeed, nc = speeds.carrier - frameSpeed, planetSpeed = np - frameSpeed
  const m = 276 / zr, rs = m * zs / 2, rp = m * zp / 2, rr = m * zr / 2
  const center = { x: 237, y: 211 }
  const orbit = angle * nc / p.rpm
  const planet = { x: center.x + (rs + rp) * Math.cos(orbit), y: center.y - (rs + rp) * Math.sin(orbit) }
  const sunTheta = angle * ns / p.rpm
  const planetTheta = angle * planetSpeed / p.rpm + Math.PI - Math.PI / zp
  // At the pitch contact, the ring tooth and the planet tooth must differ by half a tooth pitch.
  const ringTheta = angle * nr / p.rpm + (zp % 2) * Math.PI / zr
  const innerContact = { x: center.x + rr * Math.cos(orbit), y: center.y - rr * Math.sin(orbit) }
  const outerContact = { x: center.x + rs * Math.cos(orbit), y: center.y - rs * Math.sin(orbit) }
  return <g aria-label="单行星轮的简单行星轮系">
    <Label x={28} y={28} anchor="start" size={18}>{relative ? '转化轮系：叠加 −nᴴ' : '简单行星轮系 · 单个行星轮'}</Label>
    <Pick scene={scene} name="内齿圈 R" detail={`zᵣ=${zr}；内齿向内伸出，采用简化直线齿形，内啮合相位与行星轮同步。nᵣ=${fmt(speeds.ring)} r/min。`}>
      <g transform={`translate(${center.x} ${center.y}) rotate(${-deg(ringTheta)})`}><path d={ringTeeth(zr, m)} fill={C.body} fillRule="evenodd" stroke={C.ink} strokeWidth={1.5} /><line x1={rr + m * 1.5} x2={rr + m * 2.8} y1={0} y2={0} stroke={C.ink} strokeWidth={4} /></g>
      <circle cx={center.x} cy={center.y} r={rr} fill="none" stroke={C.ref} strokeDasharray="5 5" />
    </Pick>
    <Wheel scene={scene} center={center} z={zs} m={m} theta={sunTheta} name="太阳轮 S" color={C.input} detail={`zₛ=${zs}；nₛ=${fmt(speeds.sun)} r/min。太阳轮与行星轮为外啮合。`} />
    <Wheel scene={scene} center={planet} z={zp} m={m} theta={planetTheta} name="行星轮 P" color={C.blue} detail={`zₚ=(zᵣ−zₛ)/2=${zp}，同模数；绝对自转 nₚ=${fmt(np)} r/min。`} />
    <Pick scene={scene} name="行星架 H" detail={`连接太阳轮轴心与行星轮轴心；nᴴ=${fmt(speeds.carrier)} r/min。转化轮系中相对架速为零。`}>
      <Rod a={center} b={planet} color={C.output} width={7} /><circle cx={center.x} cy={center.y} r={10} fill={C.base} stroke={C.output} strokeWidth={2.5} /><circle cx={planet.x} cy={planet.y} r={7} fill={C.base} stroke={C.output} strokeWidth={2.5} />
    </Pick>
    <Pick scene={scene} name="太阳轮—行星轮外啮合" detail="相对行星架，太阳轮与行星轮反向；zₛ(nₛ−nᴴ)+zₚ(nₚ−nᴴ)=0。"><circle cx={outerContact.x} cy={outerContact.y} r={4.5} fill={C.input} /></Pick>
    <Pick scene={scene} name="行星轮—齿圈内啮合" detail="相对行星架，行星轮与内齿圈同向；zᵣ(nᵣ−nᴴ)=zₚ(nₚ−nᴴ)。"><circle cx={innerContact.x} cy={innerContact.y} r={4.5} fill={C.force} /></Pick>
    <Label x={center.x - 19} y={center.y - 15} size={12} color={C.input}>S</Label><Label x={planet.x} y={planet.y - rp - m - 10} size={12} color={C.blue}>P</Label>
    <Label x={237} y={385} size={12} color={C.muted}>同模数；zₛ={zs}，zₚ={zp}，zᵣ={zr}</Label>
    <Label x={463} y={76} anchor="start" size={14}>Willis 方程</Label>
    <Label x={463} y={105} anchor="start" size={13}>zₛ(nₛ−nᴴ)+zᵣ(nᵣ−nᴴ)=0</Label>
    <Label x={463} y={143} anchor="start" size={13} color={C.input}>太阳轮 nₛ = {fmt(speeds.sun)} r/min</Label>
    <Label x={463} y={171} anchor="start" size={13}>齿圈 nᵣ = {fmt(speeds.ring)} r/min</Label>
    <Label x={463} y={199} anchor="start" size={13} color={C.output}>行星架 nᴴ = {fmt(speeds.carrier)} r/min</Label>
    <Label x={463} y={227} anchor="start" size={13} color={C.blue}>行星轮 nₚ = {fmt(np)} r/min</Label>
    <Label x={463} y={264} anchor="start" size={12}>nₚ=nᴴ−(zₛ/zₚ)(nₛ−nᴴ)</Label>
    <Label x={463} y={293} anchor="start" size={12} color={C.muted}>{['齿圈固定，太阳轮输入', '太阳轮固定，齿圈输入', '行星架固定，太阳轮输入'][p.fixed] ?? '行星架固定'}</Label>
    <Label x={463} y={322} anchor="start" size={12} color={C.force}>相对转速 n′ = n − nᴴ（r/min）</Label>
    <Label x={463} y={347} anchor="start" size={12}>S: {fmt(speeds.sun - speeds.carrier)}　R: {fmt(speeds.ring - speeds.carrier)}</Label>
    <Label x={463} y={372} anchor="start" size={12}>P: {fmt(np - speeds.carrier)}　H: 0</Label>
    <Label x={28} y={414} anchor="start" size={12} color={C.muted}>{relative ? '图中所有角运动均为相对行星架运动；架固定，公转为零。' : '逆时针为正；角运动按各构件绝对转速同步。'}　内齿采用简化齿形。</Label>
    {zp < 12 && <Label x={28} y={434} anchor="start" size={12} color={C.muted}>小齿数行星轮采用简化齿形；不作根切与接触强度校核。</Label>}
  </g>
}

export function TrainScene(scene: SceneProps) {
  const { p, angle, view } = scene
  if (p.kind === 0) return <PlanetaryScene {...scene} />
  const z1 = p.zs, z2 = p.kind === 1 ? (p.zr - p.zs) / 2 : p.zr, z3 = p.kind === 1 ? p.zr : p.zs, z4 = p.zr
  if (![z1, z2, z3, z4].every(z => Number.isSafeInteger(z) && z > 0) || !(p.rpm > 0)) return <SceneError text="各轮齿数须为正整数；输入转速须为正。" />
  const n1 = p.rpm, n2 = -n1 * z1 / z2, n3 = p.kind === 1 ? -n2 * z2 / z3 : n2, n4 = -n3 * z3 / z4
  const t1 = angle, t2 = -z1 / z2 * angle + Math.PI - Math.PI / z2
  const t3 = p.kind === 1 ? -z2 / z3 * t2 + Math.PI - Math.PI / z3 : t2
  const t4 = -z3 / z4 * t3 + Math.PI - Math.PI / z4
  if (p.kind === 1) {
    const unit = Math.min(110 / Math.max(z1, z2, z3), 660 / (2 * (z1 + z2 + z3)))
    const r1 = unit * z1, r2 = unit * z2, r3 = unit * z3, left = (800 - 2 * (r1 + r2 + r3)) / 2
    const centers = [{ x: left + r1, y: 208 }, { x: left + 2 * r1 + r2, y: 208 }, { x: left + 2 * r1 + 2 * r2 + r3, y: 208 }]
    return <g aria-label="三轮定轴轮系"><Label x={28} y={28} anchor="start" size={18}>定轴三轮 · 两次外啮合</Label>
      <Label x={774} y={28} anchor="end" size={12} color={C.muted}>{view === '转化轮系' ? '固定轴架 nᴴ=0；相对转速等于绝对转速' : '逆时针为正；箭头对应各轮实际转向'}</Label>
      {[z1, z2, z3].map((z, i) => <g key={i}><Wheel scene={scene} center={centers[i]} z={z} m={2 * unit} theta={[t1, t2, t3][i]} name={`齿轮 ${i + 1}`} color={[C.input, C.ink, C.output][i]} detail={`z${i + 1}=${z}；n${i + 1}=${fmt([n1, n2, n3][i])} r/min。${i === 1 ? '中间惰轮改变转向，不改变首末齿数比。' : '固定轴外啮合。'}`} /><CurveArrow center={centers[i]} radius={Math.max(17, z * unit * .55)} phase={-1.5} reverse={[n1, n2, n3][i] > 0} /><Label x={centers[i].x} y={345} size={13} color={[C.input, C.ink, C.output][i]}>轮 {i + 1}：z={z}</Label><Label x={centers[i].x} y={370} size={12}>n={fmt([n1, n2, n3][i])} r/min</Label></g>)}
      <Label x={28} y={405} anchor="start" size={13}>i₁₃ = (−z₂/z₁)(−z₃/z₂) = z₃/z₁ = {fmt(z3 / z1, 3)}；首末同向。</Label>
      <Label x={28} y={431} anchor="start" size={12} color={C.muted}>理想无滑动、同模数；12～80 齿采用引擎渐开线，范围外用简化齿形。</Label>
    </g>
  }
  const unit = Math.min(112 / Math.max(z1, z2, z3, z4), 650 / (2 * z1 + z2 + z3 + 2 * z4))
  const radii = [z1, z2, z3, z4].map(z => z * unit)
  const spanLeft = 2 * radii[0] + radii[1], spanRight = radii[2] + 2 * radii[3]
  const common = { x: (800 - spanLeft - spanRight) / 2 + spanLeft, y: 213 }
  const first = { x: common.x - radii[0] - radii[1], y: common.y }, last = { x: common.x + radii[2] + radii[3], y: common.y }
  return <g aria-label="四轮复合轮系，中间二三轮同轴"><Label x={28} y={28} anchor="start" size={18}>复合四轮 · 2、3 刚性同轴</Label>
    <Label x={774} y={52} anchor="end" size={12} color={C.muted}>两齿轮平面的端面投影；虚线为后平面</Label>
    <Wheel scene={scene} center={first} z={z1} m={2 * unit} theta={t1} name="输入轮 1（后平面）" color={C.input} rear detail={`n₁=${fmt(n1)} r/min；与后平面大轮 2 外啮合。`} />
    <Wheel scene={scene} center={common} z={z2} m={2 * unit} theta={t2} name="大轮 2（后平面）" color={C.muted} rear detail={`z₂=${z2}，n₂=${fmt(n2)} r/min；与轮 3 刚性同轴。`} />
    <Wheel scene={scene} center={last} z={z4} m={2 * unit} theta={t4} name="输出轮 4（前平面）" color={C.output} detail={`z₄=${z4}，n₄=${fmt(n4)} r/min；与前平面小轮 3 外啮合。`} />
    <Wheel scene={scene} center={common} z={z3} m={2 * unit} theta={t3} name="小轮 3（前平面）" color={C.blue} detail={`z₃=${z3}；与轮 2 共用同一根轴，n₃=n₂=${fmt(n3)} r/min，角运动严格同步。`} />
    <Pick scene={scene} name="中间公共轴" detail="齿轮 2、3 刚性联接，同轴同速；两级分别处于前后平面。"><circle cx={common.x} cy={common.y} r={12} fill="url(#hatch)" stroke={C.ink} strokeWidth={2} /><line x1={common.x} x2={common.x} y1={common.y - radii[1] - 9} y2={common.y + radii[1] + 9} stroke={C.ref} strokeDasharray="10 4 2 4" /></Pick>
    <Label x={first.x} y={348} size={13} color={C.input}>1：z={z1}</Label><Label x={common.x} y={84} size={13} color={C.muted}>2（后）：z={z2}</Label><Label x={common.x} y={348} size={13} color={C.blue}>3（前）：z={z3}</Label><Label x={last.x} y={348} size={13} color={C.output}>4：z={z4}</Label>
    <Label x={28} y={379} anchor="start" size={12}>n₁={fmt(n1)}　n₂=n₃={fmt(n2)}　n₄={fmt(n4)} r/min；两次外啮合，首末同向。</Label>
    <Label x={28} y={405} anchor="start" size={13}>i₁₄=(−z₂/z₁)(−z₄/z₃)={fmt(z2 * z4 / (z1 * z3), 3)}</Label>
    <Label x={28} y={431} anchor="start" size={12} color={C.muted}>固定轴架 nᴴ=0；n′=n。理想无滑动；齿形范围外采用简化示意。</Label>
  </g>
}

function circlePath(center: Point, radius: number) {
  return `M${center.x + radius} ${center.y}A${radius} ${radius} 0 1 1 ${center.x - radius} ${center.y}A${radius} ${radius} 0 1 1 ${center.x + radius} ${center.y}Z`
}

function GenevaScene(scene: SceneProps) {
  const { p, angle, view } = scene
  const clip = useId().replace(/:/g, '')
  const N = p.slots
  if (!Number.isSafeInteger(N) || N < 3 || N > 8) return <SceneError text="此教学图支持 3～8 槽的标准外槽轮。" />
  const g = E.geneva(angle, N), half = Math.PI / N, step = TAU / N, a = 240, r = a * Math.sin(half)
  const driver = { x: 260, y: 220 }, output = { x: 500, y: 220 }
  const pin = polar(driver, r, angle)
  const radius = a * Math.cos(half) - 5, inner = Math.max(17, a - r - 13), lock = a - radius + 20
  // E.geneva is +pi/N at the engagement center; slot direction there must be exactly pi.
  const slotPhase = Math.PI + half - g.angle
  const local = mod(angle + Math.PI) - Math.PI
  const chart = Array.from({ length: 361 }, (_, i) => ({ u: i / 360, v: deg(E.geneva(i / 360 * TAU - Math.PI, N).angle) }))
  if (view === '曲线') return <g aria-label="槽轮分度位移曲线"><Label x={28} y={29} anchor="start" size={18}>槽轮分度位移 · N={N}</Label>
    <Plot data={chart} x={100} y={100} w={625} h={225} title="输出累计分度角 φ / °（本周期）" current={(local + Math.PI) / TAU} value={deg(E.geneva(local, N).angle)} bottom={false} />
    <Label x={100} y={352} anchor="start" size={12}>−180°</Label><Label x={412} y={352} size={12}>输入 θ=0°，啮合中心</Label><Label x={725} y={352} anchor="end" size={12}>180°</Label>
    <Label x={28} y={391} anchor="start" size={13} color={g.engaged ? C.input : C.output}>{g.engaged ? '接触驱动' : '锁止停歇'}；啮合区间 ±{fmt(90 - 180 / N)}°；每次分度 {fmt(360 / N)}°。</Label>
    <Label x={28} y={425} anchor="start" size={12} color={C.muted}>标准外槽轮；r/a=sin(π/N)。φ 为正累计分度量，图中槽轮实际旋向与拨盘相反。</Label>
  </g>
  return <g aria-label="标准外槽轮，拨销与槽严格对齐">
    <defs><clipPath id={clip}><circle cx={output.x} cy={output.y} r={radius + 2} /></clipPath></defs>
    <circle cx={driver.x} cy={driver.y} r={r} fill="none" stroke={C.ref} strokeDasharray="5 5" />
    <Pick scene={scene} name="槽轮" detail={`N=${N}；输出累计分度 φ=${fmt(deg(g.angle))}°。实际画槽相位 ψ=π+π/N−φ，保证槽中心线与拨销共线。`}>
      <circle cx={output.x} cy={output.y} r={radius} fill={C.body} stroke={C.output} strokeWidth={2.5} />
      <g clipPath={`url(#${clip})`}>{Array.from({ length: N }, (_, i) => {
        const pocket = polar(output, a, slotPhase + (i + .5) * step)
        return <circle key={i} cx={pocket.x} cy={pocket.y} r={lock + .7} fill={C.base} stroke={C.output} strokeWidth={2} />
      })}</g>
    </Pick>
    <g clipPath={`url(#${clip})`}>{Array.from({ length: N }, (_, i) => {
      const phi = slotPhase + i * step, start = polar(output, inner, phi), end = polar(output, radius + 12, phi)
      const nx = -Math.sin(phi) * 8, ny = Math.cos(phi) * 8
      return <Pick key={i} scene={scene} name={`径向槽 ${i + 1}`} detail="拨销接触时，槽的径向中心线与输出中心—拨销连线一致；槽口在轮缘敞开。"><line x1={start.x} y1={start.y} x2={end.x} y2={end.y} stroke={C.base} strokeWidth={16} strokeLinecap="round" />
        <path d={`M${end.x + nx} ${end.y + ny}L${start.x + nx} ${start.y + ny}A8 8 0 0 1 ${start.x - nx} ${start.y - ny}L${end.x - nx} ${end.y - ny}`} fill="none" stroke={C.output} strokeWidth={2} />
      </Pick>
    })}</g>
    <Pick scene={scene} name="锁止弧" detail={g.engaged ? '拨销进入槽时，拨盘锁止弧的缺口让位；示意弧面不用于接触应力计算。' : '停歇时圆弧与槽轮凹弧配合，限制槽轮转动。'}>
      <circle cx={driver.x} cy={driver.y} r={lock} fill={C.body} stroke={C.input} strokeWidth={2} />
      <path d={`M${driver.x} ${driver.y}L${polar(driver, lock + 2, angle - half - .12).x} ${polar(driver, lock + 2, angle - half - .12).y}A${lock + 2} ${lock + 2} 0 0 1 ${polar(driver, lock + 2, angle + half + .12).x} ${polar(driver, lock + 2, angle + half + .12).y}Z`} fill={C.base} />
    </Pick>
    <Pick scene={scene} name="输入拨盘与拨销" detail={`中心距 a=240 图示单位，拨销半径 r=a sin(π/N)=${fmt(r)}。θ=0 位于接触中心；屏幕中拨盘正向为顺时针。`}><Rod a={driver} b={pin} color={C.input} width={9} /><circle cx={pin.x} cy={pin.y} r={6.5} fill={C.force} stroke={C.ink} strokeWidth={1.5} /></Pick>
    {g.engaged && <line x1={output.x} y1={output.y} x2={pin.x} y2={pin.y} stroke={C.force} strokeDasharray="5 4" />}
    <Hinge scene={scene} p={driver} name="拨盘固定轴" detail="输入实际转角 θ，接触中心为 θ=0。" />
    <Hinge scene={scene} p={output} name="槽轮固定轴" detail="拨销退出后输出角保持不变；每个输入周期只分度一次。" />
    <Label x={driver.x} y={driver.y + 30} size={12}>拨盘</Label><Label x={output.x} y={output.y + 30} size={12}>槽轮 N={N}</Label>
    <rect x={602} y={18} width={185} height={116} fill={C.base} />
    <Plot data={chart} x={636} y={55} w={134} h={51} title="分度 φ / °" current={(local + Math.PI) / TAU} value={deg(E.geneva(local, N).angle)} bottom={false} />
    <Label x={636} y={124} anchor="start" size={12} color={C.muted}>−180°　θ　180°</Label>
    <Label x={28} y={28} anchor="start" size={17}>标准外槽轮 · r/a=sin(π/N)</Label>
    <Label x={28} y={54} anchor="start" size={12} color={g.engaged ? C.force : C.output}>{g.engaged ? '拨销接触驱动；锁止弧让位' : '拨销脱离；锁止弧保持'}</Label>
    <Label x={28} y={414} anchor="start" size={12}>θ={fmt(deg(mod(angle)))}°　累计 φ={fmt(deg(g.angle))}°；槽线 ψ=π+π/N−φ。</Label>
    <Label x={28} y={435} anchor="start" size={12} color={C.muted}>引擎连续分度；轮缘、凹弧与拨销直径为接触教学示意；轴心和拨销位置遵守标准几何。</Label>
  </g>
}

function RatchetScene(scene: SceneProps) {
  const { p, angle } = scene
  const N = p.slots
  if (!Number.isSafeInteger(N) || N < 3 || N > 8) return <SceneError text="时序示例分度数须为 3～8。" />
  const g = E.geneva(angle, N), window = Math.PI / 2 - Math.PI / N, step = TAU / N
  const u = mod(angle + window), drive = u <= 2 * window
  const progress = drive ? E.geneva(u - window, N).angle : step
  const returnFraction = drive ? 0 : (u - 2 * window) / (TAU - 2 * window)
  const reset = E.camMotion(returnFraction * 180, step, 180, 0, 180, 'harmonic').s
  const lift = drive ? 0 : E.camMotion(returnFraction * 360, 13, 180, 0, 180, 'harmonic').s
  const lever = -Math.PI * .78 + (drive ? progress : step - reset)
  const center = { x: 425, y: 226 }, radius = 101, teeth = 3 * N
  const outline = Array.from({ length: teeth }, (_, i) => [polar(center, radius - 11, i / teeth * TAU + g.angle), polar(center, radius, (i + .76) / teeth * TAU + g.angle), polar(center, radius - 11, (i + 1) / teeth * TAU + g.angle)]).flat()
  const pawlPivot = polar(center, radius + 41, lever - .18), tip = polar(center, radius + lift, lever)
  const input = { x: 132, y: 227 }, inputTip = polar(input, 38, angle)
  const local = mod(angle + Math.PI) - Math.PI
  const chart = Array.from({ length: 361 }, (_, i) => ({ u: i / 360, v: deg(E.geneva(i / 360 * TAU - Math.PI, N).angle) }))
  return <g aria-label="棘轮棘爪单向步进时序">
    <Label x={28} y={29} anchor="start" size={18}>棘轮棘爪 · 单向步进时序示意</Label>
    <Label x={28} y={59} anchor="start" size={13} color={drive ? C.input : C.output}>{drive ? '工作行程：驱动爪随轮推进' : '复位空回：驱动爪抬起，止动爪保持输出'}</Label>
    <Pick scene={scene} name="输入相位" detail="连续输入 θ 决定工作、空回时序；本图不构造额外曲柄连杆的接触解析模型。"><circle cx={input.x} cy={input.y} r={43} fill="none" stroke={C.ref} strokeWidth={2} /><Rod a={input} b={inputTip} color={C.input} width={6} /><Joint x={input.x} y={input.y} /><Label x={input.x} y={input.y + 72} size={12}>输入 θ</Label></Pick>
    <Pick scene={scene} name="棘轮" detail={`示例齿数 z=3N=${teeth}，每次前进 3 齿，即 ${fmt(360 / N)}°。输出使用引擎单调分度角；正输入时绝不反向。`}><path d={`${pathOf(outline)} Z`} fill={C.body} stroke={C.output} strokeWidth={2.5} /><Rod a={center} b={polar(center, 70, g.angle)} color={C.output} width={4} /></Pick>
    <Pick scene={scene} name="摆杆与驱动棘爪" detail={drive ? '工作段摆杆随分度量推进，爪尖保持在轮缘；棘爪轮廓简化。' : '空回采用引擎简谐运动复位和抬爪；输出停歇，不跟随摆杆回转。'}><Rod a={center} b={pawlPivot} color={C.input} width={7} /><path d={`M${pawlPivot.x} ${pawlPivot.y}L${tip.x} ${tip.y}l-8-5`} fill="none" stroke={C.ink} strokeWidth={5} strokeLinejoin="round" /><Joint x={pawlPivot.x} y={pawlPivot.y} /><Label x={pawlPivot.x - 16} y={pawlPivot.y - 20} size={12} color={C.input}>驱动爪</Label></Pick>
    <Pick scene={scene} name="止动棘爪" detail="机架上的止动爪阻止输出倒转；示意只表达单向约束，不求解齿面冲击和接触应力。"><path d="M596 315L548 269L523 264" fill="none" stroke={C.ink} strokeWidth={5} strokeLinejoin="round" /><Ground p={{ x: 596, y: 315 }} /><Joint x={596} y={315} /><Label x={629} y={308} anchor="start" size={12}>止动爪</Label></Pick>
    <Hinge scene={scene} p={center} name="棘轮轴" detail="输出角在空回段保持；正向输入的累计输出角单调不减。" />
    <CurveArrow center={center} radius={65} phase={.6} color={C.output} />
    <Plot data={chart} x={631} y={105} w={140} h={80} title="单调输出 φ / °" current={(local + Math.PI) / TAU} value={deg(E.geneva(local, N).angle)} bottom={false} />
    <Label x={631} y={207} anchor="start" size={12} color={C.muted}>−180°　θ　180°</Label>
    <Label x={28} y={377} anchor="start" size={13}>累计输出 φ={fmt(deg(g.angle))}°；正向分度，空回保持。轮廓为教学简化。</Label>
    <Label x={28} y={404} anchor="start" size={12} color={C.muted}>分度时序采用 E.geneva 单调角；复位、抬爪采用 E.camMotion，不作棘爪接触解析。</Label>
    <Label x={28} y={430} anchor="start" size={12} color={C.muted}>假设输入沿正向连续转动；不包含弹簧、摩擦、反驱和冲击动力学。</Label>
  </g>
}

export function IntermittentScene(scene: SceneProps) {
  return scene.p.kind === 1 ? <RatchetScene {...scene} /> : <GenevaScene {...scene} />
}

export function FatigueScene(scene: SceneProps) {
  const { p, angle, view } = scene
  if (![p.max, p.min, p.endurance, p.ultimate].every(Number.isFinite) || p.max < p.min || p.endurance <= 0 || p.ultimate <= 0) return <SceneError text="σmax≥σmin，Sₑ、Sᵤ须为正数。" />
  const g = E.fatigue(p.max, p.min, p.endurance, p.ultimate)
  const current = mod(angle) / TAU, stress = g.mean + g.amplitude * Math.cos(angle)
  const history = Array.from({ length: 361 }, (_, i) => ({ u: i / 360, v: g.mean + g.amplitude * Math.cos(i * RAD) }))
  const stressLo = Math.min(0, p.min), stressHi = Math.max(1, p.max), stressY = (v: number) => 275 - (v - stressLo) / (stressHi - stressLo) * 175
  const safeMean = Number.isFinite(g.safety) ? g.mean * g.safety : 0, safeAmp = Number.isFinite(g.safety) ? g.amplitude * g.safety : 0
  const minX = Math.min(-.16 * p.ultimate, g.mean * 1.18, safeMean * 1.08), maxX = p.ultimate
  const maxY = Math.max(p.endurance * 1.15, g.amplitude * 1.2, 1)
  const px = (v: number) => 473 + (v - minX) / (maxX - minX) * 282, py = (v: number) => 301 - v / maxY * 201
  const origin = { x: px(0), y: py(0) }, point = { x: px(g.mean), y: py(g.amplitude) }, limit = { x: px(safeMean), y: py(safeAmp) }
  const unsafe = g.safety < 1
  return <g aria-label="应力循环与修正 Goodman 图">
    <Label x={28} y={28} anchor="start" size={18}>应力循环与修正 Goodman 校核</Label>
    <Plot data={history} x={74} y={100} w={293} h={175} title="循环应力 σ / MPa" color={C.input} current={current} value={stress} range={[stressLo, stressHi]} />
    <Pick scene={scene} name="平均应力 σₘ" detail={`σₘ=(σmax+σmin)/2=${fmt(g.mean)} MPa；虚线为整个循环的平均应力。`}><line x1={74} x2={367} y1={stressY(g.mean)} y2={stressY(g.mean)} stroke={C.ref} strokeDasharray="6 4" /><Label x={375} y={stressY(g.mean) + 4} anchor="start" size={12} color={C.muted}>σₘ</Label></Pick>
    <Label x={74} y={321} anchor="start" size={12}>σₘ={fmt(g.mean)}　σₐ={fmt(g.amplitude)} MPa</Label>
    <Label x={74} y={344} anchor="start" size={12} color={C.input}>当前 σ={fmt(stress)} MPa</Label>
    <Pick scene={scene} name="疲劳裂纹示意" detail="裂纹只标示可能的疲劳损伤位置；图中不计算裂纹扩展率、剩余寿命或循环次数。"><rect x={96} y={365} width={226} height={29} fill={C.body} stroke={C.ink} strokeWidth={2} /><path d="M223 365l-5 7 6 5-6 6 4 5" fill="none" stroke={C.force} strokeWidth={2.5} /><Label x={209} y={414} size={12} color={C.muted}>裂纹位置示意 · 非寿命预测</Label></Pick>
    {view === '受力' && <><Vector a={{ x: 94, y: 379 }} b={{ x: stress >= 0 ? 65 : 117, y: 379 }} /><Vector a={{ x: 324, y: 379 }} b={{ x: stress >= 0 ? 353 : 301, y: 379 }} /></>}
    <Label x={473} y={65} anchor="start" size={13}>Goodman：σₐ / Sₑ + max(σₘ,0) / Sᵤ = 1</Label>
    <Label x={473} y={87} anchor="start" size={12} color={C.muted}>纵轴 σₐ / MPa</Label>
    <Pick scene={scene} name="Goodman 安全边界" detail="正平均应力按 Goodman 直线；负平均应力段水平延伸，不计压应力的有利修正，与引擎安全系数一致。"><path d={`M${px(minX)} ${py(0)}L${px(minX)} ${py(p.endurance)}L${px(0)} ${py(p.endurance)}L${px(p.ultimate)} ${py(0)}Z`} fill={C.output} opacity={.09} /><path d={`M${px(minX)} ${py(p.endurance)}L${px(0)} ${py(p.endurance)}L${px(p.ultimate)} ${py(0)}`} stroke={C.output} fill="none" strokeWidth={2.5} /></Pick>
    <line x1={px(minX)} x2={px(maxX)} y1={py(0)} y2={py(0)} stroke={C.ref} /><line x1={px(0)} x2={px(0)} y1={py(0)} y2={py(maxY)} stroke={C.ref} />
    <Label x={px(minX)} y={321} anchor="start" size={12} color={C.muted}>{fmt(minX, 0)}</Label><Label x={px(0)} y={321} size={12} color={C.muted}>0</Label><Label x={px(maxX)} y={321} anchor="end" size={12} color={C.muted}>Sᵤ={fmt(p.ultimate, 0)}</Label>
    <Label x={px(0) + 8} y={py(p.endurance) - 10} anchor="start" size={12} color={C.output}>Sₑ={fmt(p.endurance, 0)}</Label>
    <Label x={614} y={346} size={12}>平均应力 σₘ / MPa</Label>
    <line x1={origin.x} y1={origin.y} x2={point.x} y2={point.y} stroke={C.force} strokeWidth={1.5} />
    {Number.isFinite(g.safety) && <Pick scene={scene} name="当前应力比的安全线" detail={`沿当前平均应力与应力幅的比例放大至安全边界；简化安全系数为 ${fmt(g.safety, 3)}。`}><line x1={origin.x} y1={origin.y} x2={limit.x} y2={limit.y} stroke={C.ref} strokeDasharray="5 4" /><circle cx={limit.x} cy={limit.y} r={4} fill={C.base} stroke={C.output} strokeWidth={2} /></Pick>}
    <Pick scene={scene} name="当前循环应力点" detail={`(σₘ,σₐ)=(${fmt(g.mean)}, ${fmt(g.amplitude)}) MPa；安全系数 ${Number.isFinite(g.safety) ? fmt(g.safety, 3) : '∞'}。`}><path d={`M${point.x} ${py(0)}V${point.y}H${px(0)}`} fill="none" stroke={C.force} strokeDasharray="4 4" /><circle cx={point.x} cy={point.y} r={6} fill={unsafe ? C.force : C.input} /></Pick>
    <Label x={473} y={372} anchor="start" size={12}>当前点 ({fmt(g.mean)}, {fmt(g.amplitude)}) MPa</Label>
    <Label x={473} y={397} anchor="start" size={13} color={unsafe ? C.force : C.output}>简化安全系数 n={Number.isFinite(g.safety) ? fmt(g.safety, 3) : '∞'}　{unsafe ? '超过给定安全边界' : '位于给定安全边界内'}</Label>
    <Label x={28} y={436} anchor="start" size={12} color={C.muted}>修正 Goodman 教学模型；Sₑ 视为给定修正值；不计算寿命、裂纹扩展或完整工程安全系数。</Label>
  </g>
}
