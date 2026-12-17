import type { ReactNode } from 'react'
import * as E from '../engine'
import {bearingArrangement,springModel} from '../engine/extra'
import {chainDrive} from '../engine/extra'
import { Arrow, C, Dimension, Label, PolylineChart, Support, deg, fmt } from './drawing'
import type { SceneProps } from './drawing'

const TAU = Math.PI * 2
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))
const polar = (x: number, y: number, r: number, a: number) => ({ x: x + r * Math.cos(a), y: y + r * Math.sin(a) })

function Frame({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return <g className="engineering-scene" fontSize={12}>
    <style>{'.engineering-scene .engineering-chart text[font-size="10"]{font-size:12px}.engineering-scene [role="button"]:focus-visible{outline:2px solid var(--blue);outline-offset:4px}'}</style>
    <Label x={30} y={29} anchor="start" size={17}>{title}</Label>
    {children}
    <Label x={30} y={429} anchor="start" size={12} color={C.muted}>{note}</Label>
  </g>
}

function Part({ scene, id, label, children }: { scene: SceneProps; id: string; label: string; children: ReactNode }) {
  const active = scene.selected === label
  return <g role="button" tabIndex={0} aria-label={label} aria-pressed={active}
    onClick={() => scene.onSelect(label)}
    onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); scene.onSelect(label) } }}
    style={{ cursor: 'pointer', opacity: active ? 1 : .98 }}>
    <title>{label}</title>{children}
  </g>
}

function Axis({ x1, y1, x2, y2 }: { x1: number; y1: number; x2: number; y2: number }) {
  return <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={C.ref} strokeWidth={1} strokeDasharray="12 4 2 4" />
}

function Turn({ x, y, r, angle = 0, color = C.input }: { x: number; y: number; r: number; angle?: number; color?: string }) {
  const a = -2.6 + angle, b = -.45 + angle
  const start = polar(x, y, r, a), end = polar(x, y, r, b)
  const tx = -Math.sin(b), ty = Math.cos(b), nx = Math.cos(b), ny = Math.sin(b)
  return <g fill={color}>
    <path d={`M${start.x} ${start.y}A${r} ${r} 0 0 1 ${end.x} ${end.y}`} fill="none" stroke={color} strokeWidth={2} />
    <path d={`M${end.x} ${end.y}L${end.x - 9 * tx + 4 * nx} ${end.y - 9 * ty + 4 * ny}L${end.x - 9 * tx - 4 * nx} ${end.y - 9 * ty - 4 * ny}Z`} />
  </g>
}

function SpinMark({ x, y, r, angle, color = C.input }: { x: number; y: number; r: number; angle: number; color?: string }) {
  const end = polar(x, y, r, angle)
  return <g><line x1={x} y1={y} x2={end.x} y2={end.y} stroke={color} strokeWidth={3} /><circle cx={end.x} cy={end.y} r={3.5} fill={color} /></g>
}

function VerticalDimension({ x, y1, y2, from, label }: { x: number; y1: number; y2: number; from: number; label: string }) {
  return <g stroke={C.ref} strokeWidth={1}>
    <line x1={from} x2={x - 7} y1={y1} y2={y1} /><line x1={from} x2={x - 7} y1={y2} y2={y2} />
    <line x1={x} x2={x} y1={y1 + 1} y2={y2 - 1} markerStart="url(#ink-arrow)" markerEnd="url(#ink-arrow)" />
    <g transform={`translate(${x - 10} ${(y1 + y2) / 2}) rotate(-90)`}><rect x={-64} y={-14} width={128} height={22} fill={C.base} stroke="none" /><Label x={0} y={2} size={12} color={C.muted}>{label}</Label></g>
  </g>
}

function Chart({ values, x, y, w, h, label, unit, color = C.output, current }: { values: number[]; x: number; y: number; w: number; h: number; label: string; unit?: string; color?: string; current?: number }) {
  return <g className="engineering-chart"><PolylineChart values={values} x={x} y={y} w={w} h={h} label={label} unit={unit} color={color} current={current} /></g>
}

function teeth(x: number, y: number, r: number, count: number, angle: number, depth = 5) {
  return Array.from({ length: count * 4 }, (_, i) => {
    const a = angle + (i + .5) * TAU / (count * 4)
    const q = polar(x, y, i % 4 === 0 || i % 4 === 3 ? r - depth : r + depth, a)
    return `${q.x},${q.y}`
  }).join(' ')
}

export function ShaftScene(scene: SceneProps) {
  const { p, angle, view } = scene
  const g = E.shaftAnalysis({ ...p, keyway: !!p.keyway } as unknown as Parameters<typeof E.shaftAnalysis>[0])
  const L = p.span, a = p.position, xA = 120, xB = 690, gx = xA + a / L * (xB - xA)
  const plane = view === '水平面' || view === '垂直面'
  const horizontal = view === '水平面'
  const shaftY = plane ? 162 : 132, half = clamp(g.designDiameter * .35, 9, 19)
  const load = horizontal ? p.Fr : p.Ft, ra = horizontal ? g.RAz : g.RAy, rb = horizontal ? g.RBz : g.RBy
  const bending = horizontal ? g.Mz : g.My
  const forceName = horizontal ? 'Fᵣ' : 'Fₜ', direction = horizontal ? 'y（水平）' : 'z（竖直）'
  return <Frame title={plane ? `轴的${view}受力与弯矩` : '轴 · 两平面合成与弯扭校核'}
    note={plane ? `${forceName} 沿 ${direction}；图示将该平面展开。Mₕ、Mᵥ表示平面弯矩的大小。` : 'Fₜ 沿竖直 z，Fᵣ 沿水平 y；M = √(Mₕ² + Mᵥ²)。轴上红虚线为危险截面。'}>
    <Label x={30} y={55} anchor="start" size={12} color={C.muted}>{plane ? `x 轴向右，${direction}向下；反力与集中力平衡` : `设计轴径 d = ${fmt(g.designDiameter, 0)} mm　·　a = ${fmt(a, 0)} mm`}</Label>
    <Axis x1={75} y1={shaftY} x2={740} y2={shaftY} />
    <Part scene={scene} id="shaft" label="轴：功率与转速决定转矩，直径由弯扭合成确定">
      <path d={`M90 ${shaftY - half * .7}H${xA - 23}V${shaftY - half}H${xB + 23}V${shaftY - half * .7}H730V${shaftY + half * .7}H${xB + 23}V${shaftY + half}H${xA - 23}V${shaftY + half * .7}H90Z`} fill={C.input} stroke={C.ink} strokeWidth={1.8} />
      <line x1={94} x2={726} y1={shaftY + Math.sin(angle) * half * .65} y2={shaftY + Math.sin(angle) * half * .65} stroke={C.base} strokeWidth={2} />
    </Part>
    <Part scene={scene} id="support-a" label={`支承 A：水平反力 ${fmt(g.RAz, 0)} N；竖直反力 ${fmt(g.RAy, 0)} N`}><Support x={xA} y={shaftY + half} label="A" /></Part>
    <Part scene={scene} id="support-b" label={`支承 B：水平反力 ${fmt(g.RBz, 0)} N；竖直反力 ${fmt(g.RBy, 0)} N`}><Support x={xB} y={shaftY + half} label="B" /></Part>
    <Part scene={scene} id="shaft-gear" label={`齿轮安装截面 x = ${fmt(a, 0)} mm`}>
      {plane ? <rect x={gx - 11} y={shaftY - 25} width={22} height={50} fill={C.output} stroke={C.ink} strokeWidth={1.5} /> : <>
        <ellipse cx={gx} cy={shaftY} rx={21} ry={51} fill={C.body} stroke={C.ink} strokeWidth={2} />
        {Array.from({ length: 16 }, (_, i) => {
          const t = angle + i * TAU / 16
          return <line key={i} x1={gx + 17 * Math.cos(t)} y1={shaftY + 47 * Math.sin(t)} x2={gx + 24 * Math.cos(t)} y2={shaftY + 55 * Math.sin(t)} stroke={C.output} strokeWidth={5} />
        })}
        <ellipse cx={gx} cy={shaftY} rx={8} ry={half + 3} fill={C.input} stroke={C.ink} />
        <line x1={gx} y1={shaftY} x2={gx + 17 * Math.cos(angle)} y2={shaftY + 44 * Math.sin(angle)} stroke={C.ink} strokeWidth={2} />
      </>}
    </Part>
    <line x1={gx} x2={gx} y1={shaftY - (plane ? 30 : 60)} y2={plane ? 272 : 206} stroke={C.force} strokeWidth={1.5} strokeDasharray="5 4" />
    {plane ? <>
      <Arrow x1={gx} y1={81} x2={gx} y2={shaftY - 27} />
      <Label x={gx + 17} y={94} anchor="start" color={C.force} size={13}>{forceName} = {fmt(load, 0)} N</Label>
      <Arrow x1={xA} y1={278} x2={xA} y2={shaftY + half + 37} color={C.output} />
      <Arrow x1={xB} y1={278} x2={xB} y2={shaftY + half + 37} color={C.output} />
      <Label x={xA} y={299} color={C.output} size={13}>Rₐ = {fmt(ra, 0)} N</Label><Label x={xB} y={299} color={C.output} size={13}>Rᵦ = {fmt(rb, 0)} N</Label>
      <Dimension x1={xA} x2={xB} y={258} from={226} label={`支承跨距 L = ${fmt(L, 0)} mm`} />
      <Chart values={g.points.map(point => (horizontal ? point.Mz : point.My) / 1000)} x={xA} y={351} w={xB - xA} h={44} label={`${horizontal ? 'Mₕ' : 'Mᵥ'} max = ${fmt(bending / 1000)} N·m`} current={a / L} />
      <Label x={xA} y={413} size={12}>0</Label><Label x={xB} y={413} size={12}>{fmt(L, 0)} mm</Label>
    </> : <>
      {view === '受力' && <>
        <Arrow x1={gx} y1={61} x2={gx} y2={shaftY - 26} />
        <Label x={gx + 18} y={80} anchor="start" size={12} color={C.force}>Fₜ = {fmt(p.Ft, 0)} N ↓</Label>
        <circle cx={gx + 49} cy={shaftY} r={8} fill={C.base} stroke={C.force} strokeWidth={2} />
        <path d={`M${gx + 44} ${shaftY - 5}l10 10m0-10l-10 10`} stroke={C.force} strokeWidth={1.8} />
        <Label x={gx + 66} y={shaftY + 4} anchor="start" size={12} color={C.force}>Fᵣ 入纸面</Label>
      </>}
      <Label x={530} y={83} anchor="start" size={12} color={C.muted}>Mₕ = {fmt(g.Mz / 1000)} N·m</Label>
      <Label x={530} y={104} anchor="start" size={12} color={C.muted}>Mᵥ = {fmt(g.My / 1000)} N·m</Label>
      <Dimension x1={xA} x2={xB} y={239} from={206} label={`L = ${fmt(L, 0)} mm`} />
      <Chart values={g.points.map(point => point.M / 1000)} x={xA} y={284} w={xB - xA} h={41} label={`合成弯矩 M（峰值 ${fmt(g.M / 1000)}）`} unit="N·m" current={a / L} />
      <Chart values={g.points.map(point => point.T / 1000)} x={xA} y={369} w={xB - xA} h={28} color={C.input} label={`转矩 T = ${fmt(g.T / 1000)}；折算弯矩 Mₑ = ${fmt(g.Me / 1000)}`} unit="N·m" current={a / L} />
      <Label x={xA} y={414} size={12}>0</Label><Label x={gx} y={414} size={12} color={C.force}>a = {fmt(a, 0)}</Label><Label x={xB} y={414} size={12}>x / mm</Label>
    </>}
  </Frame>
}

function BearingSection({ x, kind, direction, label }: { x: number; kind: number; direction: number; label: string }) {
  const cy = 200, contact = kind === 0 ? 0 : direction * (kind === 2 ? 13 : 10)
  return <g>
    <Label x={x} y={88} size={13}>{label}</Label>
    {[1, -1].map(side => <g key={side} transform={`translate(${x} ${cy}) scale(1 ${side})`}>
      <path d={kind === 0 ? 'M-37 -91H37V-67H17Q0 -85 -17 -67H-37Z' : `M-37 -91H37V${-68 + contact}L-37 ${-68 - contact}Z`} fill="url(#hatch)" stroke={C.ink} strokeWidth={1.8} />
      <path d={kind === 0 ? 'M-37 -15H37V-38H17Q0 -22 -17 -38H-37Z' : `M-37 -15H37V${-37 + contact}L-37 ${-37 - contact}Z`} fill={C.input} stroke={C.ink} strokeWidth={1.8} />
      {kind === 2 ? <path d={`M${-14 - contact * .25} -68L${13 - contact * .25} -62L${12 + contact * .25} -36L${-12 + contact * .25} -42Z`} fill={C.output} stroke={C.ink} strokeWidth={1.7} /> : <circle cx={0} cy={-52} r={15} fill={C.output} stroke={C.ink} strokeWidth={1.8} />}
      {kind !== 0 && <line x1={-direction * 66} y1={0} x2={direction * 65} y2={-103} stroke={C.force} strokeWidth={1.4} strokeDasharray="5 3" />}
    </g>)}
    {kind !== 0 && <circle cx={x - direction * 66} cy={cy} r={3.5} fill={C.force} />}
  </g>
}

export function BearingScene(scene: SceneProps) {
  const { p, angle, view } = scene
  const kind = p.kind, paired = p.pair !== 0, db = p.pair === 1
  const pair = bearingArrangement(p.fr, p.frB, p.fa, p.Y, p.kind, p.pair)
  const eq = E.bearingEquivalent(p.fr, paired ? pair.Fa1 : p.fa, .3, .56, p.Y)
  const life = E.bearingLife(p.C, eq.P, p.rpm, kind === 2 ? 'roller' : 'ball')
  const cx = 172, cy = 205, pitchR = 77, ballR = 17, innerR = pitchR - ballR
  const cageRatio = innerR / (2 * pitchR), cage = angle * cageRatio
  const spin = -angle * innerR / (2 * ballR)
  const ax = paired ? 454 : 554, bx = 654
  const dirA = paired ? (db ? 1 : -1) : 1, dirB = -dirA
  const names = ['深沟球轴承', '角接触球轴承', '圆锥滚子轴承']
  return <Frame title={`${names[kind]} · ${paired ? db ? '背对背 DB' : '面对面 DF' : '单轴承'}`}
    note={paired && kind === 0 ? '深沟球轴承无固定接触角；DB / DF 压力中心模型仅适用于角接触球或圆锥滚子轴承。' : '外圈固定；保持架 n꜀/n = Rᵢ/(2Rₚ)。滚动动画为无滑动近似，载荷单位均为 kN。'}>
    <Label x={30} y={57} anchor="start" size={12} color={C.muted}>端视：内圈转动、滚动体公转与自转</Label>
    <Part scene={scene} id="bearing-outer" label="固定外圈与外滚道">
      <circle cx={cx} cy={cy} r={104} fill="none" stroke={C.body} strokeWidth={20} />
      <circle cx={cx} cy={cy} r={114} fill="none" stroke={C.ink} strokeWidth={2} /><circle cx={cx} cy={cy} r={94} fill="none" stroke={C.ink} strokeWidth={2} />
      {[0, 1, 2, 3].map(i => { const q = polar(cx, cy, 119, i * Math.PI / 2 + Math.PI / 4); return <line key={i} x1={q.x - 5} x2={q.x + 5} y1={q.y + 5} y2={q.y - 5} stroke={C.ref} strokeWidth={2} /> })}
    </Part>
    <Part scene={scene} id="bearing-inner" label="旋转内圈与内滚道">
      <circle cx={cx} cy={cy} r={49} fill="none" stroke={C.input} strokeWidth={22} />
      <circle cx={cx} cy={cy} r={60} fill="none" stroke={C.ink} strokeWidth={2} /><circle cx={cx} cy={cy} r={38} fill="none" stroke={C.ink} strokeWidth={2} />
      <SpinMark x={cx} y={cy} r={53} angle={angle} /><circle cx={cx} cy={cy} r={7} fill={C.ink} />
    </Part>
    <Part scene={scene} id="bearing-rollers" label={kind === 2 ? '圆锥滚子：公转与滚动自转示意' : '滚珠：公转与反向自转'}>
      <circle cx={cx} cy={cy} r={pitchR} fill="none" stroke={C.ref} strokeWidth={1} strokeDasharray="4 5" />
      {Array.from({ length: 10 }, (_, i) => {
        const t = cage + i * TAU / 10, q = polar(cx, cy, pitchR, t), mark = spin + i * TAU / 10
        return <g key={i}>
          {kind === 2 ? <path d="M-13 -15H13L10 15H-10Z" transform={`translate(${q.x} ${q.y}) rotate(${deg(t) - 90})`} fill={C.output} stroke={C.ink} strokeWidth={1.5} /> : <circle cx={q.x} cy={q.y} r={ballR} fill={C.output} stroke={C.ink} strokeWidth={1.5} />}
          <line x1={q.x - Math.cos(mark) * 9} y1={q.y - Math.sin(mark) * 9} x2={q.x + Math.cos(mark) * 9} y2={q.y + Math.sin(mark) * 9} stroke={C.ink} strokeWidth={1.7} />
        </g>
      })}
    </Part>
    <Arrow x1={cx} y1={77} x2={cx} y2={105} /><Label x={cx + 19} y={83} anchor="start" size={12} color={C.force}>Fᵣ = {fmt(p.fr)} ↓</Label>
    <Turn x={cx} y={cy} r={29} />
    <Label x={cx} y={347} size={12}>n = {fmt(p.rpm, 0)}　n꜀ ≈ {fmt(p.rpm * cageRatio, 0)} r/min</Label>
    <Label x={cx} y={371} size={12} color={C.muted}>{kind === 2 ? '端视简化；锥度见右侧轴向剖面' : `保持架速比 = ${fmt(cageRatio, 3)}；滚珠标记显示自转`}</Label>
    <Axis x1={326} y1={200} x2={769} y2={200} />
    <Part scene={scene} id="bearing-shaft" label="轴向剖面中的轴；Fa沿轴线，Fr垂直轴线"><rect x={335} y={186} width={422} height={28} fill={C.input} stroke={C.ink} strokeWidth={1.5} /></Part>
    <Part scene={scene} id="bearing-a" label={`轴承 A，实际轴向载荷 ${fmt(paired ? pair.Fa1 : p.fa)} kN`}>
      <BearingSection x={ax} kind={kind} direction={dirA} label={paired ? 'A 端轴向剖面' : '轴向剖面'} />
    </Part>
    {paired && <Part scene={scene} id="bearing-b" label={`轴承 B，实际轴向载荷 ${fmt(pair.Fa2)} kN`}><BearingSection x={bx} kind={kind} direction={dirB} label="B 端轴向剖面" /></Part>}
    <Arrow x1={343} y1={200} x2={401} y2={200} /><Label x={365} y={237} size={12} color={C.force}>Fₐ → {fmt(p.fa)}</Label>
    {paired ? <>
      <Label x={ax} y={310} size={12} color={C.force}>Fₐ₁ = {fmt(pair.Fa1)}</Label><Label x={bx} y={310} size={12} color={C.force}>Fₐ₂ = {fmt(pair.Fa2)}</Label>
      <Arrow x1={ax} y1={283} x2={ax + (db ? -38 : 38)} y2={283} color={C.output} /><Arrow x1={bx} y1={283} x2={bx + (db ? 38 : -38)} y2={283} color={C.output} />
      <Label x={ax} y={333} size={12} color={C.output}>内部 S₁ = {fmt(pair.S1)}</Label><Label x={bx} y={333} size={12} color={C.output}>内部 S₂ = {fmt(pair.S2)}</Label>
      {kind !== 0 && <Label x={555} y={58} size={12} color={C.muted}>{db ? '压力中心向外展开，支承作用跨距增大' : '压力中心向内收拢，支承作用跨距减小'}</Label>}
    </> : <>
      <Arrow x1={554} y1={275} x2={620} y2={275} color={C.output} /><Label x={560} y={307} size={12}>Fₐ = {fmt(p.fa)}，沿轴线；Fᵣ 垂直轴线</Label>
    </>}
    {view === '曲线' ? <>
      <Chart values={Array.from({ length: 41 }, (_, i) => E.bearingLife(p.C, eq.P, 200 + 45 * i, kind === 2 ? 'roller' : 'ball').L10h)} x={395} y={370} w={328} h={30} label="L₁₀h 随转速变化 / h" current={clamp((p.rpm - 200) / 1800, 0, 1)} />
      <Label x={395} y={415} size={12}>200</Label><Label x={723} y={415} size={12}>2000 r/min</Label>
    </> : <>
      <Label x={351} y={370} anchor="start" size={13}>Pₐ = {fmt(eq.P)} kN　L₁₀ = {fmt(life.L10)} 百万转</Label>
      <Label x={351} y={395} anchor="start" size={13} color={C.output}>L₁₀h = {fmt(life.L10h, 0)} h　寿命指数 = {fmt(life.exponent, 3)}</Label>
    </>}
  </Frame>
}

export function BoltScene(scene: SceneProps) {
  const { p, angle } = scene
  const g = E.boltJoint(p.f0 * 1000, p.load * 1000, p.phi)
  const diameter = E.boltDiameter(g.Fb, p.allowable)
  const critical = p.f0 / (1 - p.phi)
  const gap = g.separated ? clamp((p.load - critical) * 2, 7, 30) : 0
  const top = 154 - gap / 2, bottom = 272 + gap / 2, joint = 213
  const boltHalf = clamp(diameter * .8, 10, 21)
  const delta = g.separated ? (p.load - p.f0) / p.phi : p.load
  const deltaMax = Math.max(delta * 1.2, critical * 1.25, 12)
  const forceMax = Math.max(p.f0 + p.phi * deltaMax, g.Fb / 1000, p.f0) * 1.12
  const px = (v: number) => 470 + v / deltaMax * 267
  const py = (v: number) => 304 - v / forceMax * 183
  const curX = px(delta), yb = py(g.Fb / 1000), yr = py(g.Fr / 1000)
  return <Frame title="预紧螺栓连接 · 载荷分担与接合面分离"
    note="当前 F₀、F 均为设定稳态值；角度只驱动端面观察标记，不改变预紧力或工作载荷。">
    <Label x={30} y={57} anchor="start" size={12} color={g.separated ? C.force : C.output}>{g.separated ? '接合面已张开：Fᵣ = 0，Fᵦ = F' : '接合面保持压紧：Fᵦ − Fᵣ = F'}</Label>
    <Axis x1={210} y1={83} x2={210} y2={367} />
    <Part scene={scene} id="clamped-plates" label={g.separated ? '两块被连接件：接合面已分离，残余压紧力为零' : '两块被连接件：预紧产生接合面压紧力'}>
      <path d={`M109 ${top}H${210 - boltHalf - 3}V${joint - gap / 2}H109ZM${210 + boltHalf + 3} ${top}H326V${joint - gap / 2}H${210 + boltHalf + 3}Z`} fill="url(#hatch)" stroke={C.ink} strokeWidth={1.7} />
      <path d={`M109 ${joint + gap / 2}H${210 - boltHalf - 3}V${bottom}H109ZM${210 + boltHalf + 3} ${joint + gap / 2}H326V${bottom}H${210 + boltHalf + 3}Z`} fill={C.body} stroke={C.ink} strokeWidth={1.7} />
      <line x1={111} x2={325} y1={joint - gap / 2} y2={joint - gap / 2} stroke={g.separated ? C.force : C.ink} strokeWidth={2} />
      {g.separated && <line x1={111} x2={325} y1={joint + gap / 2} y2={joint + gap / 2} stroke={C.force} strokeWidth={2} />}
    </Part>
    <Part scene={scene} id="bolt" label={`螺栓：总拉力 ${fmt(g.Fb / 1000)} kN；计算最小小径 ${fmt(diameter)} mm`}>
      <rect x={210 - boltHalf} y={top - 18} width={boltHalf * 2} height={bottom - top + 67} fill={C.input} stroke={C.ink} strokeWidth={1.8} />
      <path d={`M179 ${top - 46}H241L249 ${top - 30}L241 ${top - 14}H179L171 ${top - 30}Z`} fill={C.input} stroke={C.ink} strokeWidth={2} />
      <rect x={168} y={top - 12} width={84} height={9} fill={C.body} stroke={C.ink} strokeWidth={1.4} />
      {Array.from({ length: 15 }, (_, i) => { const y = bottom - 55 + i * 6; return <line key={i} x1={210 - boltHalf + 1} y1={y} x2={210 + boltHalf - 1} y2={y - 5} stroke={C.ink} strokeWidth={1} /> })}
      <ellipse cx={210} cy={top - 35} rx={20} ry={5} fill="none" stroke={C.ink} /><line x1={210} y1={top - 35} x2={210 + 18 * Math.cos(angle)} y2={top - 35 + 4 * Math.sin(angle)} stroke={C.base} strokeWidth={3} />
    </Part>
    <Part scene={scene} id="nut" label="螺母与垫圈：维持轴向预紧">
      <rect x={168} y={bottom + 3} width={84} height={9} fill={C.body} stroke={C.ink} />
      <path d={`M179 ${bottom + 13}H241L249 ${bottom + 28}L241 ${bottom + 43}H179L171 ${bottom + 28}Z`} fill={C.output} stroke={C.ink} strokeWidth={2} />
      <line x1={184} x2={184} y1={bottom + 16} y2={bottom + 40} stroke={C.ink} /><line x1={236} x2={236} y1={bottom + 16} y2={bottom + 40} stroke={C.ink} />
    </Part>
    <Arrow x1={82} y1={185} x2={82} y2={111} /><Arrow x1={82} y1={246} x2={82} y2={322} />
    <Label x={82} y={96} size={13} color={C.force}>F = {fmt(p.load)} kN</Label>
    <Label x={82} y={344} size={12} color={C.force}>F</Label>
    {!g.separated && <><Arrow x1={302} y1={top + 9} x2={302} y2={joint - 8} color={C.output} /><Arrow x1={302} y1={bottom - 9} x2={302} y2={joint + 8} color={C.output} /></>}
    <Label x={330} y={joint + 5} anchor="start" size={12} color={g.separated ? C.force : C.output}>{g.separated ? '开缝' : 'Fᵣ'}</Label>
    <Label x={210} y={369} size={13}>F₀ = {fmt(p.f0)} kN　d₁ ≥ {fmt(diameter)} mm</Label>
    <Label x={210} y={395} size={12} color={C.muted}>{p.mode === 1 ? `分离临界外载 F꜀ = ${fmt(critical)} kN` : '工作载荷两端大小相等、方向相反'}</Label>
    <Label x={466} y={64} anchor="start" size={14}>刚度与变形协调</Label>
    <Label x={466} y={88} anchor="start" size={12} color={C.input}>螺栓 cᵦ / (cᵦ+cₘ) = {fmt(p.phi, 2)}</Label>
    <Axis x1={470} y1={304} x2={758} y2={304} /><line x1={470} x2={470} y1={107} y2={306} stroke={C.ref} />
    <Label x={461} y={113} anchor="end" size={12}>kN</Label>
    <path d={`M470 ${py(p.f0)}L${px(deltaMax)} ${py(p.f0 + p.phi * deltaMax)}`} fill="none" stroke={C.input} strokeWidth={2.7} />
    <path d={`M470 ${py(p.f0)}L${px(critical)} ${py(0)}H${px(deltaMax)}`} fill="none" stroke={C.output} strokeWidth={2.7} />
    <circle cx={470} cy={py(p.f0)} r={4} fill={C.ink} /><Label x={458} y={py(p.f0) + 4} anchor="end" size={12}>F₀</Label>
    <line x1={px(critical)} x2={px(critical)} y1={121} y2={307} stroke={C.ref} strokeDasharray="4 4" />
    <line x1={curX} x2={curX} y1={yb} y2={yr} stroke={C.force} strokeWidth={3} />
    <circle cx={curX} cy={yb} r={4.5} fill={C.input} /><circle cx={curX} cy={yr} r={4.5} fill={C.output} />
    <Label x={Math.min(curX + 12, 739)} y={(yb + yr) / 2 - 6} anchor={curX > 700 ? 'end' : 'start'} size={12} color={C.force}>F = {fmt(p.load)}</Label>
    <Label x={603} y={329} size={12} color={C.muted}>δ：按总刚度归一化的相对变形</Label>
    <Label x={470} y={360} anchor="start" size={13} color={C.input}>Fᵦ = {fmt(g.Fb / 1000)} kN　增量 ΔFᵦ = {fmt(g.delta / 1000)}</Label>
    <Label x={470} y={385} anchor="start" size={13} color={C.output}>Fᵣ = {fmt(g.Fr / 1000)} kN</Label>
    <Label x={470} y={409} anchor="start" size={12} color={C.muted}>{g.separated ? '分离后：连接件压缩力为零，螺栓承担全部 F' : '两条斜线间的竖向差值即外载 F；虚线为分离点'}</Label>
  </Frame>
}

export function BeltScene(scene: SceneProps) {
  const { p, angle, view } = scene
  const g = E.beltDrive(p as unknown as Parameters<typeof E.beltDrive>[0])
  const chain = p.kind === 1
  const scale = Math.min(610 / (p.center + (p.d1 + p.d2) / 2), 205 / Math.max(p.d1, p.d2))
  const r1 = p.d1 * scale / 2, r2 = p.d2 * scale / 2, a = p.center * scale
  const x1 = (800 - (a + r1 + r2)) / 2 + r1, x2 = x1 + a, cy = 202
  const beta = Math.asin((r2 - r1) / a), sn = Math.sin(beta), cs = Math.cos(beta)
  const t1 = { x: x1 - r1 * sn, y: cy - r1 * cs }, t2 = { x: x2 - r2 * sn, y: cy - r2 * cs }
  const b1 = { x: t1.x, y: cy + r1 * cs }, b2 = { x: t2.x, y: cy + r2 * cs }
  const beltPath = `M${t1.x} ${t1.y}L${t2.x} ${t2.y}A${r2} ${r2} 0 ${Math.PI + 2 * beta > Math.PI ? 1 : 0} 1 ${b2.x} ${b2.y}L${b1.x} ${b1.y}A${r1} ${r1} 0 ${Math.PI - 2 * beta > Math.PI ? 1 : 0} 1 ${t1.x} ${t1.y}`
  const straight = Math.sqrt(a * a - (r2 - r1) ** 2), arc2 = r2 * (Math.PI + 2 * beta), arc1 = r1 * (Math.PI - 2 * beta)
  const perimeter = 2 * straight + arc1 + arc2
  const beltPoint = (distance: number) => {
    let s = ((distance % perimeter) + perimeter) % perimeter
    if (s < straight) return { x: t1.x + (t2.x - t1.x) * s / straight, y: t1.y + (t2.y - t1.y) * s / straight }
    s -= straight
    if (s < arc2) return polar(x2, cy, r2, -Math.PI / 2 - beta + s / r2)
    s -= arc2
    if (s < straight) return { x: b2.x + (b1.x - b2.x) * s / straight, y: b2.y + (b1.y - b2.y) * s / straight }
    s -= straight
    return polar(x1, cy, r1, Math.PI / 2 + beta + s / r1)
  }
  const chainResult=chainDrive(p.d1,p.d2,p.rpm,p.power),z1=chainResult.z1,z2=chainResult.z2
  const outAngle = angle * (chain ? z1 / z2 : p.d1 / p.d2 * (1 - p.slip))
  const count = Math.round(clamp(perimeter / (12.7 * scale), 36, 110))
  const chainPoints = Array.from({ length: count }, (_, i) => beltPoint(i * perimeter / count + angle * r1))
  const midTop = { x: (t1.x + t2.x) / 2, y: (t1.y + t2.y) / 2 }, midBottom = { x: (b1.x + b2.x) / 2, y: (b1.y + b2.y) / 2 }
  return <Frame title={chain ? '链传动 · 节圆啮合与多边形效应' : '开口带传动 · 包角、张力与滑动'}
    note={chain ? '链为理想节圆与滚子节距示意；多边形效应未作瞬时动力学计算，摩擦容量不用于判定链承载。' : g.slipping ? '已超过摩擦容量；从动标记仅按给定 ε 演示，实际打滑后的转速未求解。' : '输入顺时针：下边为紧边、上边为松边；移动纹理的路程由主动轮实际转角乘半径确定。'}>
    <Label x={30} y={56} anchor="start" size={12} color={chain ? C.muted : g.slipping ? C.force : C.output}>{chain ? `理想齿数 z₁ = ${z1}，z₂ = ${z2}；取整后 z₂/z₁ ≈ d₂/d₁` : `α₁ = ${fmt(g.alpha)}°　v = ${fmt(g.speed)} m/s　${g.slipping ? '整体打滑 / 牵引模型失效' : `弹性滑动 ε = ${fmt(p.slip * 100)}%`}`}</Label>
    <Axis x1={x1 - r1 - 18} y1={cy} x2={x2 + r2 + 18} y2={cy} />
    {[{ x: x1, r: r1, phase: angle, id: 'driver', label: '主动轮', z: z1 }, { x: x2, r: r2, phase: outAngle, id: 'driven', label: '从动轮', z: z2 }].map(wheel => <Part key={wheel.id} scene={scene} id={wheel.id} label={`${wheel.label}，${chain ? '节圆啮合' : '带轮'}`}>
      {chain ? <><polygon points={teeth(wheel.x, cy, wheel.r - 3, wheel.z, wheel.phase, 3)} fill={C.body} stroke={C.ink} strokeWidth={1.5} /><circle cx={wheel.x} cy={cy} r={wheel.r} fill="none" stroke={C.ref} strokeDasharray="5 4" /></> : <circle cx={wheel.x} cy={cy} r={wheel.r - 3} fill={C.body} stroke={C.ink} strokeWidth={2} />}
      {[0, 1, 2].map(i => { const end = polar(wheel.x, cy, Math.max(8, wheel.r - 12), wheel.phase + i * TAU / 3); return <line key={i} x1={wheel.x} y1={cy} x2={end.x} y2={end.y} stroke={wheel.id === 'driver' ? C.input : C.output} strokeWidth={5} /> })}
      <circle cx={wheel.x} cy={cy} r={Math.max(8, wheel.r * .18)} fill={wheel.id === 'driver' ? C.input : C.output} stroke={C.ink} strokeWidth={1.5} />
    </Part>)}
    <Part scene={scene} id={chain ? 'chain' : 'belt'} label={chain ? '滚子链：啮合传力，链节沿闭合路径运动' : '传动带：外公切线与两轮接触圆弧'}>
      {chain ? <>
        <polygon points={chainPoints.map(q => `${q.x},${q.y}`).join(' ')} fill="none" stroke={C.ink} strokeWidth={5} strokeLinejoin="round" />
        {chainPoints.map((q, i) => <circle key={i} cx={q.x} cy={q.y} r={3} fill={C.output} stroke={C.ink} strokeWidth={1} />)}
      </> : <><path d={beltPath} fill="none" stroke={C.ink} strokeWidth={9} strokeLinejoin="round" /><path d={beltPath} fill="none" stroke={C.output} strokeWidth={5} strokeDasharray="12 12" strokeDashoffset={-angle * r1} /></>}
    </Part>
    <Arrow x1={midTop.x - 35 * cs} y1={midTop.y + 17 + 35 * sn} x2={midTop.x + 35 * cs} y2={midTop.y + 17 - 35 * sn} color={C.output} />
    <Arrow x1={midBottom.x + 35 * cs} y1={midBottom.y - 17 + 35 * sn} x2={midBottom.x - 35 * cs} y2={midBottom.y - 17 - 35 * sn} color={C.output} />
    <Label x={midTop.x} y={midTop.y - 17} size={13} color={C.muted}>{chain ? '回程边' : `松边 F₂ = ${fmt(g.F2, 0)} N`}</Label>
    <Label x={midBottom.x} y={midBottom.y + 28} size={13} color={C.force}>{chain ? '工作边 / 啮合传力' : `紧边 F₁ = ${fmt(g.F1, 0)} N`}</Label>
    {view === '受力' && <><Arrow x1={b2.x - 7 * cs} y1={b2.y - 7 * sn} x2={b2.x - 74 * cs} y2={b2.y - 74 * sn} /><Label x={x2 + r2 - 3} y={cy + 20} anchor="end" size={12} color={C.force}>Fₜ ←</Label></>}
    <Label x={x1} y={cy + 25} size={12}>n₁ = {fmt(p.rpm, 0)}</Label><Label x={x2} y={cy + 25} size={12}>n₂ {chain || g.slipping ? '≈' : '='} {fmt(chain ? p.rpm * z1 / z2 : g.n2, 0)}</Label>
    <Dimension x1={x1} x2={x2} y={344} from={cy + Math.max(r1, r2) + 8} label={`中心距 a = ${fmt(p.center, 0)} mm`} />
    {view === '曲线' && !chain ? <>
      <Chart values={Array.from({ length: 41 }, (_, i) => 2 * p.pretension * Math.tanh((.1 + i * .01) * g.alpha * Math.PI / 360))} x={126} y={381} w={560} h={25} label="张力差容量随 μ 变化 / N" current={clamp((p.mu - .1) / .4, 0, 1)} />
    </> : <>
      <Label x={40} y={382} anchor="start" size={13}>{chain ? `d₁ = ${fmt(p.d1, 0)}，d₂ = ${fmt(p.d2, 0)} mm；平均速比约 ${fmt(z2 / z1)}` : `Fₜ = F₁ − F₂ = ${fmt(g.Ft, 0)} N　容量 = ${fmt(g.capacity, 0)} N`}</Label>
      <Label x={40} y={406} anchor="start" size={12} color={!chain && g.F2 < 0 ? C.force : C.muted}>{chain ? '节距离散使链速产生周期波动；滚子路径展示平均运动。' : g.F2 < 0 ? 'F₂ < 0：初拉力不足；负张力无物理意义，当前张力解不能实现。' : '轮与带在切点相接；ε 对应弹性滑动，超过牵引容量才判为打滑。'}</Label>
    </>}
  </Frame>
}

export function WormScene(scene: SceneProps) {
  const { p, angle, view } = scene
  const g = E.wormDrive(p.z1, p.z2, p.m, p.q, p.rpm, p.power, p.mu)
  const scale = 290 / (g.d1 + g.d2), r1 = g.d1 * scale / 2, r2 = g.d2 * scale / 2
  const wx = 342, wy = 111, gy = wy + r1 + r2, left = 105, right = 579
  const lead = Math.PI * p.m * p.z1 * scale, outAngle = angle * p.z1 / p.z2
  const ft = 2 * g.T2 / g.d2, fa = ft * Math.tan(g.gamma * Math.PI / 180), fr = ft * Math.tan(20 * Math.PI / 180) / Math.cos(g.gamma * Math.PI / 180)
  const helices = Array.from({ length: p.z1 }, (_, start) => {
    let front = '', back = '', lastFront: boolean | undefined
    for (let i = 0; i <= 300; i++) {
      const x = left + (right - left) * i / 300, phase = TAU * (x - left) / lead - angle + start * TAU / p.z1
      const y = wy + (r1 - 2) * Math.sin(phase), visible = Math.cos(phase) >= 0
      if (visible !== lastFront && i > 0) {
        const oldX = left + (right - left) * (i - 1) / 300, oldPhase = TAU * (oldX - left) / lead - angle + start * TAU / p.z1
        const oldY = wy + (r1 - 2) * Math.sin(oldPhase)
        if (visible) front += `M${oldX} ${oldY}`
        else back += `M${oldX} ${oldY}`
      }
      if (visible) front += `${lastFront === visible ? 'L' : i === 0 ? 'M' : 'L'}${x} ${y}`
      else back += `${lastFront === visible ? 'L' : i === 0 ? 'M' : 'L'}${x} ${y}`
      lastFront = visible
    }
    return { front, back }
  })
  return <Frame title="蜗杆蜗轮 · 交错 90° 的轴与螺旋传动"
    note="外形为非精确啮合齿面示意。力分解为教学自编：αₙ = 20°、忽略摩擦修正，选定旋向如图。">
    <Label x={30} y={56} anchor="start" size={12} color={C.muted}>i = {fmt(g.ratio)}　γ = {fmt(g.gamma)}°　a = {fmt(g.center)} mm</Label>
    <Part scene={scene} id="worm-wheel" label={`蜗轮：${p.z2} 齿，转速 ${fmt(g.n2)} r/min`}>
      <polygon points={teeth(wx, gy, r2 - 4, p.z2, outAngle, 5)} fill={C.output} stroke={C.ink} strokeWidth={1.6} />
      <circle cx={wx} cy={gy} r={r2 * .74} fill={C.body} stroke={C.ink} strokeWidth={1.7} />
      {[0, 1, 2, 3].map(i => { const q = polar(wx, gy, r2 * .62, outAngle + i * TAU / 4); return <line key={i} x1={wx} y1={gy} x2={q.x} y2={q.y} stroke={C.output} strokeWidth={12} /> })}
      <circle cx={wx} cy={gy} r={24} fill={C.output} stroke={C.ink} strokeWidth={2} /><SpinMark x={wx} y={gy} r={20} angle={outAngle} color={C.ink} />
      <circle cx={wx} cy={gy} r={6} fill={C.base} stroke={C.ink} /><circle cx={wx} cy={gy} r={2} fill={C.ink} />
    </Part>
    <Axis x1={wx} y1={gy - r2 - 15} x2={wx} y2={Math.min(406, gy + r2 + 12)} />
    <Part scene={scene} id="worm" label={`${p.z1} 头蜗杆；螺纹相位随输入轴实际转角变化`}>
      <rect x={65} y={wy - 11} width={570} height={22} fill={C.input} stroke={C.ink} strokeWidth={1.6} />
      <rect x={left} y={wy - r1} width={right - left} height={r1 * 2} fill={C.body} stroke={C.ink} strokeWidth={2} />
      <ellipse cx={left} cy={wy} rx={9} ry={r1} fill={C.body} stroke={C.ink} strokeWidth={1.6} />
      {helices.map((helix, i) => <g key={i}><path d={helix.back} fill="none" stroke={C.ref} strokeWidth={1.5} strokeDasharray="3 3" /><path d={helix.front} fill="none" stroke={C.input} strokeWidth={3.5} /></g>)}
      <ellipse cx={right} cy={wy} rx={9} ry={r1} fill={C.input} stroke={C.ink} strokeWidth={1.6} />
      <line x1={right} y1={wy} x2={right + 7 * Math.cos(angle)} y2={wy + (r1 - 3) * Math.sin(angle)} stroke={C.base} strokeWidth={2.5} />
    </Part>
    <Axis x1={49} y1={wy} x2={647} y2={wy} />
    <Label x={83} y={wy + r1 + 27} size={12}>n₁ = {fmt(p.rpm, 0)}</Label><Label x={wx} y={gy + r2 + 23 > 410 ? 409 : gy + r2 + 23} size={12}>n₂ = {fmt(g.n2)} r/min</Label>
    <Turn x={wx} y={gy} r={35} color={C.output} />
    <Label x={596} y={189} anchor="start" size={12}>输出轴垂直纸面 ⊙</Label>
    <Label x={596} y={212} anchor="start" size={12} color={C.muted}>与水平蜗杆轴交错 90°</Label>
    {view === '曲线' ? <>
      <Chart values={Array.from({ length: 37 }, (_, i) => E.wormDrive(p.z1, p.z2, p.m, p.q, p.rpm, p.power, .02 + i * .005).efficiency * 100)} x={619} y={278} w={133} h={75} label="效率 η / %，μ = .02… .20" current={clamp((p.mu - .02) / .18, 0, 1)} />
    </> : <>
      <Arrow x1={630} y1={268} x2={703} y2={268} /><Arrow x1={630} y1={268} x2={630} y2={328} color={C.output} />
      <circle cx={630} cy={268} r={7} fill={C.base} stroke={C.force} strokeWidth={1.5} /><circle cx={630} cy={268} r={2.5} fill={C.force} />
      <Label x={713} y={273} anchor="start" size={12} color={C.force}>Fₜ₂</Label><Label x={642} y={329} anchor="start" size={12} color={C.output}>Fᵣ₂</Label>
      <Label x={607} y={245} size={12} color={C.force}>Fₐ₂ ⊙</Label>
      <Label x={594} y={356} anchor="start" size={12}>Fₜ₂ = Fₐ₁ ≈ {fmt(ft, 0)} N</Label>
      <Label x={594} y={377} anchor="start" size={12}>Fₐ₂ ≈ {fmt(fa, 0)}；Fᵣ₂ ≈ {fmt(fr, 0)} N</Label>
    </>}
    <Label x={30} y={391} anchor="start" size={13} color={C.output}>η ≈ {fmt(g.efficiency * 100)}%</Label>
    <Label x={30} y={412} anchor="start" size={12} color={g.selfLocking ? C.force : C.muted}>{g.selfLocking ? '满足静态自锁简化判据' : '不满足静态自锁简化判据'}</Label>
    <Label x={594} y={404} anchor="start" size={12}>T₂ = {fmt(g.T2 / 1000)} N·m</Label>
  </Frame>
}

export function KeyScene(scene: SceneProps) {
  const { p, angle, view } = scene
  const stress = E.keyStress(p.torque * 1000, p.diameter, p.b, p.h, p.length)
  const force = 2 * p.torque * 1000 / p.diameter
  const sx = 260, sy = 232, scale = 2.35, radius = p.diameter * scale / 2
  const length = p.length * 2.9, keyH = p.h * scale, keyX = sx - length / 2, shaftTop = sy - radius
  const keyTop = shaftTop - keyH / 2, hubLeft = keyX - 23, hubRight = keyX + length + 23
  const cx = 635, cy = 227, er = p.diameter * 1.02, ew = p.b * 2.04, eh = p.h * 2.04
  const et = cy - er - eh / 2, ex = cx - ew / 2
  return <Frame title="平键连接 · 侧面传力、剪切与挤压"
    note="l 直接为有效工作长度；工作高度取 h/2。转角仅改变端视观察位置，轴、键、轮毂保持同步。">
    <Label x={30} y={57} anchor="start" size={12} color={C.muted}>{view === '曲线' ? '工作长度改变接触面积：两种应力均与 l 成反比' : '纵剖 A—A：键顶留隙，侧面接触；无轴向工作载荷'}</Label>
    {view === '曲线' ? <>
      <Chart values={Array.from({ length: 81 }, (_, i) => E.keyStress(p.torque * 1000, p.diameter, p.b, p.h, 20 + i).shear)} x={99} y={142} w={323} h={70} label="剪切应力 τ / MPa" current={clamp((p.length - 20) / 80, 0, 1)} />
      <Chart values={Array.from({ length: 81 }, (_, i) => E.keyStress(p.torque * 1000, p.diameter, p.b, p.h, 20 + i).pressure)} x={99} y={282} w={323} h={70} label="挤压应力 σₚ / MPa" color={C.force} current={clamp((p.length - 20) / 80, 0, 1)} />
      <Label x={99} y={375} size={12}>20</Label><Label x={422} y={375} size={12}>l = 100 mm</Label>
    </> : <>
      <Axis x1={55} y1={sy} x2={475} y2={sy} />
      <Part scene={scene} id="key-hub" label="轮毂剖面：键顶与槽顶之间留有间隙">
        <path d={`M${hubLeft} 99H${hubRight}V${shaftTop}H${keyX + length}V${keyTop - 5}H${keyX}V${shaftTop}H${hubLeft}ZM${hubLeft} ${sy + radius}H${hubRight}V346H${hubLeft}Z`} fill="url(#hatch)" stroke={C.ink} strokeWidth={1.8} />
      </Part>
      <Part scene={scene} id="key-shaft" label={`轴径 d = ${fmt(p.diameter, 0)} mm`}><rect x={64} y={shaftTop} width={398} height={radius * 2} fill={C.input} stroke={C.ink} strokeWidth={1.8} /></Part>
      <Part scene={scene} id="parallel-key" label={`平键：宽 ${fmt(p.b)}，高 ${fmt(p.h)}，有效长度 ${fmt(p.length)} mm`}>
        <rect x={keyX} y={keyTop} width={length} height={keyH} fill={C.output} stroke={C.ink} strokeWidth={1.8} />
        <line x1={keyX + 4} x2={keyX + length - 4} y1={shaftTop} y2={shaftTop} stroke={C.force} strokeWidth={1.5} strokeDasharray="5 3" />
      </Part>
      <path d={`M${sx + 15} ${keyTop - 3}L${sx + 42} ${keyTop - 30}H${sx + 115}`} fill="none" stroke={C.ref} /><Label x={sx + 116} y={keyTop - 36} anchor="end" size={12}>顶隙（夸大显示）</Label>
      <Dimension x1={keyX} x2={keyX + length} y={377} from={349} label={`有效长度 l = ${fmt(p.length, 0)} mm`} />
      <VerticalDimension x={49} from={64} y1={shaftTop} y2={sy + radius} label={`d = ${fmt(p.diameter)} mm`} />
      <Label x={sx} y={408} size={12} color={C.muted}>虚线为剪切面；纵剖不表示周向挤压力方向</Label>
    </>}
    <Label x={cx} y={85} size={13}>端视：侧面挤压方向</Label>
    <Part scene={scene} id="key-end-view" label="同步旋转的轴、键和轮毂端视；相对侧面承受挤压">
      <g transform={`rotate(${deg(angle)} ${cx} ${cy})`}>
        <circle cx={cx} cy={cy} r={er + 37} fill={C.body} stroke={C.ink} strokeWidth={2} />
        <circle cx={cx} cy={cy} r={er + 2} fill={C.base} stroke={C.ink} strokeWidth={1.5} />
        <rect x={ex - 2} y={et - 5} width={ew + 4} height={eh + 6} fill={C.base} stroke={C.ink} strokeWidth={1.5} />
        <circle cx={cx} cy={cy} r={er} fill={C.input} stroke={C.ink} strokeWidth={1.5} />
        <rect x={ex} y={et} width={ew} height={eh} fill={C.output} stroke={C.ink} strokeWidth={1.8} />
        <line x1={ex} x2={ex + ew} y1={cy - er} y2={cy - er} stroke={C.force} strokeDasharray="4 3" />
        <Arrow x1={ex - 38} y1={et + eh * .76} x2={ex - 2} y2={et + eh * .76} color={C.output} />
        <Arrow x1={ex + ew + 38} y1={et + eh * .24} x2={ex + ew + 2} y2={et + eh * .24} />
        <line x1={cx} x2={cx} y1={cy + 6} y2={cy + er - 10} stroke={C.base} strokeWidth={2.5} />
        <circle cx={cx} cy={cy} r={4} fill={C.ink} />
      </g>
    </Part>
    <Label x={cx} y={365} size={12}>绿：轴→键；红：轮毂→键</Label>
    <Label x={cx} y={387} size={13} color={C.force}>F = {fmt(force, 0)} N</Label>
    <Label x={cx} y={409} size={12}>τ = {fmt(stress.shear)}；σₚ = {fmt(stress.pressure)} MPa</Label>
  </Frame>
}

export function CouplingScene(scene: SceneProps) {
  const { p, angle, view } = scene
  const clutch = p.kind === 2, engaged = !clutch || p.engagement > 60, slipping = clutch && p.engagement > 0 && !engaged
  const outAngle = engaged ? angle : 0, gap = clutch && p.engagement === 0 ? 49 : 0
  const sy = 190, sh = clamp(13 + Math.cbrt(p.torque) * 1.5, 15, 26), tc = p.K * p.torque
  const names = ['刚性套筒联轴器', '弹性销联轴器', '摩擦离合器']
  return <Frame title={`${names[p.kind]} · 结构与传递状态`}
    note={slipping ? '滑摩阶段未求解摩擦转矩、输出角加速度或发热；输出观察标记固定，不能据此读取转速。' : clutch ? '接合阈值采用页面教学约定 >60%；分离后输出轴停止是演示假设，未模拟惯性减速。' : '两轴同轴连接、无相对滑转；工况系数用于选型，不代表联轴器主动增大输出转矩。'}>
    <Label x={30} y={57} anchor="start" size={12} color={engaged ? C.output : C.force}>{clutch ? engaged ? '压紧接合：输入输出同步' : slipping ? '摩擦片接触、部分压紧：滑摩状态' : '摩擦片分离：输出标记停止' : p.kind === 1 ? '弹性元件连接两半联轴器，缓和冲击' : '套筒、键与紧固件把两根轴刚性连接'}</Label>
    <Axis x1={46} y1={sy} x2={754} y2={sy} />
    <Part scene={scene} id="coupling-input" label={`输入轴，转速 ${fmt(p.rpm, 0)} r/min`}>
      <rect x={67} y={sy - sh} width={clutch ? 300 : 333} height={sh * 2} fill={C.input} stroke={C.ink} strokeWidth={1.8} />
      <line x1={72} x2={295} y1={sy + sh * .72 * Math.sin(angle)} y2={sy + sh * .72 * Math.sin(angle)} stroke={C.base} strokeWidth={3} />
    </Part>
    <Part scene={scene} id="coupling-output" label={engaged ? '输出轴与输入轴同步旋转' : slipping ? '输出轴：滑摩动力学未求解' : '分离后的输出轴，教学假设为静止'}>
      <rect x={clutch ? 386 + gap : 400} y={sy - sh} width={clutch ? 347 - gap : 333} height={sh * 2} fill={C.output} stroke={C.ink} strokeWidth={1.8} />
      <line x1={505} x2={728} y1={sy + sh * .72 * Math.sin(outAngle)} y2={sy + sh * .72 * Math.sin(outAngle)} stroke={C.base} strokeWidth={3} />
    </Part>
    {p.kind === 0 && <Part scene={scene} id="rigid-sleeve" label="刚性套筒、平键与紧定螺钉">
      <path d={`M282 139H518V${sy - sh}H282ZM282 ${sy + sh}H518V241H282Z`} fill={C.body} stroke={C.ink} strokeWidth={2} />
      <line x1={400} x2={400} y1={sy - sh} y2={sy + sh} stroke={C.ink} strokeWidth={2} />
      <rect x={307} y={sy - sh - 7} width={64} height={10} fill={C.output} stroke={C.ink} /><rect x={429} y={sy - sh - 7} width={64} height={10} fill={C.input} stroke={C.ink} />
      {[325, 475].map(x => <g key={x}><rect x={x - 7} y={131} width={14} height={28} fill={C.ink} /><rect x={x - 13} y={125} width={26} height={9} fill={C.body} stroke={C.ink} /></g>)}
      <line x1={288} x2={512} y1={145 + Math.sin(angle) * 4} y2={145 + Math.sin(angle) * 4} stroke={C.input} strokeWidth={2} />
    </Part>}
    {p.kind === 1 && <Part scene={scene} id="elastic-pins" label="弹性销与橡胶套：传递转矩并缓和冲击">
      <rect x={293} y={114} width={40} height={152} rx={4} fill={C.input} stroke={C.ink} strokeWidth={2} /><rect x={467} y={114} width={40} height={152} rx={4} fill={C.output} stroke={C.ink} strokeWidth={2} />
      {Array.from({ length: 6 }, (_, i) => { const t = angle + i * TAU / 6, y = sy + 58 * Math.sin(t); return <g key={i}>
        <line x1={322} x2={480} y1={y} y2={y} stroke={C.ink} strokeWidth={7} /><rect x={366} y={y - 10} width={68} height={20} rx={7} fill={C.body} stroke={C.output} strokeWidth={4} /><ellipse cx={320} cy={y} rx={7} ry={9} fill={C.body} stroke={C.ink} /><ellipse cx={481} cy={y} rx={7} ry={9} fill={C.body} stroke={C.ink} />
      </g> })}
    </Part>}
    {clutch && <Part scene={scene} id="clutch-plates" label={`摩擦片：压紧程度 ${fmt(p.engagement, 0)}%，${engaged ? '接合' : slipping ? '滑摩' : '分离'}`}>
      <path d="M304 134H333V246H304Z" fill={C.input} stroke={C.ink} strokeWidth={2} />
      <rect x={349} y={112} width={22} height={156} fill={C.input} stroke={C.ink} strokeWidth={2} /><rect x={371} y={117} width={6} height={146} fill={C.force} stroke={C.ink} />
      <rect x={377 + gap} y={117} width={6} height={146} fill={C.output} stroke={C.ink} /><rect x={383 + gap} y={112} width={22} height={156} fill={C.output} stroke={C.ink} strokeWidth={2} />
      <path d={`M${421 + gap} 134H${450 + gap}V246H${421 + gap}Z`} fill={C.output} stroke={C.ink} strokeWidth={2} />
      <line x1={353} x2={367} y1={sy + 61 * Math.sin(angle)} y2={sy + 61 * Math.sin(angle)} stroke={C.base} strokeWidth={4} />
      <line x1={388 + gap} x2={401 + gap} y1={sy + 61 * Math.sin(outAngle)} y2={sy + 61 * Math.sin(outAngle)} stroke={C.base} strokeWidth={4} />
      {p.engagement > 0 && <><Arrow x1={497} y1={93} x2={430} y2={93} /><Label x={510} y={98} anchor="start" size={12} color={C.force}>轴向压紧 {fmt(p.engagement, 0)}%</Label></>}
      {gap > 0 && <Label x={401} y={292} size={12} color={C.force}>轴向分离间隙</Label>}
    </Part>}
    <Label x={160} y={286} size={13} color={C.input}>输入 T = {fmt(p.torque, 0)} N·m</Label>
    <Label x={637} y={286} size={13} color={C.output}>{engaged ? '输出与输入同速' : slipping ? '输出转速未求解' : '输出 n₂ = 0（示意）'}</Label>
    {[{ x: 173, a: angle, color: C.input, label: `n₁ = ${fmt(p.rpm, 0)} r/min` }, { x: 628, a: outAngle, color: C.output, label: engaged ? `n₂ = ${fmt(p.rpm, 0)} r/min` : slipping ? '滑摩观察标记' : '输出已分离' }].map(end => <g key={end.x}>
      <circle cx={end.x} cy={354} r={34} fill={C.body} stroke={C.ink} strokeWidth={1.7} /><SpinMark x={end.x} y={354} r={27} angle={end.a} color={end.color} />
      <Turn x={end.x} y={354} r={45} color={end.color} /><Label x={end.x} y={412} size={12}>{end.label}</Label>
    </g>)}
    {view === '曲线' ? <>
      <Chart values={Array.from({ length: 31 }, (_, i) => (1 + i * .05) * p.torque)} x={326} y={347} w={150} h={49} label="T꜀ 随 Kₐ / N·m" current={clamp((p.K - 1) / 1.5, 0, 1)} />
    </> : <>
      <Label x={400} y={344} size={14}>选型计算转矩 T꜀</Label><Label x={400} y={373} size={18} color={C.output}>{fmt(tc, 0)} N·m</Label><Label x={400} y={399} size={12}>Kₐ = {fmt(p.K, 2)}；额定转矩 ≥ T꜀</Label>
    </>}
  </Frame>
}

export function SpringScene(scene: SceneProps) {
  const { p, angle } = scene
  // L0 is a declared teaching dimension: the parameter set does not contain a free length.
  const model = springModel(p.force,p.wire,p.diameter,p.coils,p.G)
  const stiffness = model.stiffness, deflection = model.deflection
  const solidLength = (p.coils + 2) * p.wire
  const freeLength = solidLength + 1.2 * p.diameter
  const travel = freeLength - solidLength, shown = Math.min(deflection, travel), limited = deflection >= travel
  const scale = Math.min(2.8, 246 / freeLength, 152 / (p.diameter + p.wire))
  const cx = 219, bottom = 369, freeTop = bottom - freeLength * scale, top = bottom - (freeLength - shown) * scale
  const radius = p.diameter / 2 * scale, wire = p.wire * scale
  const helix = (start: number, height: number) => {
    let front = '', back = '', previous: boolean | undefined
    const samples = p.coils * 40
    for (let i = 0; i <= samples; i++) {
      const phase = i / samples * p.coils * TAU + angle
      const x = cx + radius * Math.cos(phase), y = start + wire / 2 + (height - wire) * i / samples
      const visible = Math.sin(phase) >= 0
      if (visible !== previous && i > 0) {
        const t = (i - 1) / samples, oldPhase = t * p.coils * TAU + angle
        const q = `${cx + radius * Math.cos(oldPhase)} ${start + wire / 2 + (height - wire) * t}`
        if (visible) front += `M${q}`
        else back += `M${q}`
      }
      if (visible) front += `${previous === visible ? 'L' : i === 0 ? 'M' : 'L'}${x} ${y}`
      else back += `${previous === visible ? 'L' : i === 0 ? 'M' : 'L'}${x} ${y}`
      previous = visible
    }
    return { front, back }
  }
  const ghost = helix(freeTop, freeLength * scale), loaded = helix(top, (freeLength - shown) * scale)
  const x0 = 510, y0 = 322, w = 229, h = 170, xMax = Math.max(travel * 1.15, deflection * 1.08), fMax = Math.max(p.force, stiffness * travel) * 1.18
  const px = (d: number) => x0 + d / xMax * w, py = (f: number) => y0 - f / fMax * h
  return <Frame title="圆柱螺旋压缩弹簧 · 刚度与轴向变形"
    note="教学自编自由长度 L₀ = (n+2)d + 1.2D；并紧长度取 (n+2)d。角度仅转动观察相位，F 恒为设定值。">
    <Label x={30} y={57} anchor="start" size={12} color={limited ? C.force : C.muted}>{limited ? '线性预测超过并紧行程：图形已限位，后续载荷响应超出模型范围' : '实线为受载形态，虚线为自由长度；有效圈数 n，端圈合计按 2 圈估算'}</Label>
    <Axis x1={cx} y1={82} x2={cx} y2={397} />
    <Part scene={scene} id="spring-free" label={`自由长度虚影 L₀ = ${fmt(freeLength)} mm，为教学给定`}>
      <path d={`${ghost.back} ${ghost.front}`} fill="none" stroke={C.ref} strokeWidth={2} strokeDasharray="6 4" />
      <line x1={cx - radius - 25} x2={cx + radius + 25} y1={freeTop - 4} y2={freeTop - 4} stroke={C.ref} strokeWidth={2} strokeDasharray="6 4" />
    </Part>
    <Part scene={scene} id="spring-coil" label={`有效圈数 ${p.coils}，钢丝直径 ${fmt(p.wire)} mm，中径 ${fmt(p.diameter)} mm`}>
      <path d={loaded.back} fill="none" stroke={C.ink} strokeWidth={wire + 1.5} strokeLinecap="round" /><path d={loaded.back} fill="none" stroke={C.muted} strokeWidth={Math.max(2, wire - 1)} strokeLinecap="round" />
      <path d={loaded.front} fill="none" stroke={C.ink} strokeWidth={wire + 1.5} strokeLinecap="round" /><path d={loaded.front} fill="none" stroke={C.output} strokeWidth={Math.max(2, wire - 1)} strokeLinecap="round" />
    </Part>
    <Part scene={scene} id="spring-seats" label="上下支承座；受载后上座下移，下座固定">
      <rect x={cx - radius - 22} y={top - 9} width={2 * radius + 44} height={9} fill={C.body} stroke={limited ? C.force : C.ink} strokeWidth={1.5} />
      <rect x={cx - radius - 28} y={bottom} width={2 * radius + 56} height={13} fill="url(#hatch)" stroke={C.ink} strokeWidth={1.8} />
      <line x1={cx - radius - 34} x2={cx + radius + 34} y1={bottom + 18} y2={bottom + 18} stroke={C.ref} strokeWidth={2} />
    </Part>
    <Arrow x1={cx} y1={Math.max(81, top - 75)} x2={cx} y2={top - 13} />
    <Label x={cx + 18} y={Math.max(96, top - 54)} anchor="start" size={13} color={C.force}>F = {fmt(p.force, 0)} N</Label>
    <VerticalDimension x={79} from={cx - radius - 27} y1={freeTop} y2={bottom} label={`L₀ = ${fmt(freeLength)} mm`} />
    <VerticalDimension x={365} from={cx + radius + 24} y1={top} y2={bottom} label={`L = ${fmt(freeLength - shown)} mm`} />
    <Label x={cx} y={409} size={12}>d = {fmt(p.wire)} mm　D = {fmt(p.diameter)} mm　n = {p.coils}</Label>
    <Label x={476} y={91} anchor="start" size={14}>F–λ 特性与显示限位</Label>
    <Label x={476} y={115} anchor="start" size={12} color={C.output}>k = Gd⁴ / (8D³n) = {fmt(stiffness, 3)} N/mm</Label>
    <line x1={x0} x2={x0 + w + 13} y1={y0} y2={y0} stroke={C.ref} /><line x1={x0} x2={x0} y1={y0 - h - 10} y2={y0} stroke={C.ref} />
    <Label x={x0 - 9} y={y0 - h - 7} anchor="end" size={12}>F / N</Label><Label x={x0 + w} y={y0 + 24} size={12}>λ / mm</Label>
    <path d={`M${x0} ${y0}L${px(travel)} ${py(stiffness * travel)}`} fill="none" stroke={C.output} strokeWidth={2.8} />
    <path d={`M${px(travel)} ${py(stiffness * travel)}L${px(xMax)} ${py(stiffness * xMax)}`} fill="none" stroke={C.ref} strokeWidth={1.7} strokeDasharray="5 4" />
    <line x1={px(travel)} x2={px(travel)} y1={y0 - h} y2={y0} stroke={C.force} strokeWidth={1.5} strokeDasharray="4 4" />
    <Label x={px(travel)} y={y0 + 23} size={12} color={C.force}>并紧</Label>
    <circle cx={px(deflection)} cy={py(p.force)} r={5} fill={C.force} />
    <line x1={x0} x2={px(deflection)} y1={py(p.force)} y2={py(p.force)} stroke={C.force} strokeDasharray="3 4" />
    <Label x={x0 - 9} y={py(p.force) + 4} anchor="end" size={12} color={C.force}>{fmt(p.force, 0)}</Label>
    <Label x={476} y={372} anchor="start" size={13}>线性预测 λ = F/k = {fmt(deflection)} mm</Label>
    <Label x={476} y={395} anchor="start" size={12} color={limited ? C.force : C.muted}>{limited ? `实际显示压缩 ${fmt(shown)} mm；虚线为超范围外推` : `可用行程 ${fmt(travel)} mm；当前未并紧`}</Label>
    <Label x={476} y={414} anchor="start" size={12} color={C.muted}>未计端圈刚度、屈曲、曲率修正与疲劳</Label>
  </Frame>
}
