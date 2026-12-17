/**
 * Pure mechanical calculation functions. Lengths are mm, forces N, stresses MPa
 * (= N/mm²), power kW and speed r/min unless stated otherwise. Angle units are
 * documented per function. Invalid/non-finite inputs and numeric overflow throw
 * RangeError. No function mutates its inputs or depends on browser APIs.
 */

const TAU = 2 * Math.PI;
const DEG = Math.PI / 180;
const ROUND_OFF = 64 * Number.EPSILON;

function finite(name: string, value: number): void {
  if (!Number.isFinite(value)) throw new RangeError(`${name} must be finite`);
}

function positive(name: string, value: number): void {
  finite(name, value);
  if (value <= 0) throw new RangeError(`${name} must be greater than zero`);
}

function nonnegative(name: string, value: number): void {
  finite(name, value);
  if (value < 0) throw new RangeError(`${name} must be nonnegative`);
}

function integer(name: string, value: number, minimum = 0): void {
  if (!Number.isSafeInteger(value) || value < minimum) {
    throw new RangeError(`${name} must be a safe integer >= ${minimum}`);
  }
}

function boolean(name: string, value: boolean): void {
  if (typeof value !== 'boolean') throw new RangeError(`${name} must be boolean`);
}

function pressureAngle(alpha: number): number {
  finite('alpha', alpha);
  if (alpha <= 0 || alpha >= 90) throw new RangeError('alpha must be between 0 and 90 degrees');
  return alpha * DEG;
}

function helixAngle(beta: number): number {
  finite('beta', beta);
  if (Math.abs(beta) >= 90) throw new RangeError('|beta| must be less than 90 degrees');
  return beta * DEG;
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.max(minimum, Math.min(maximum, value));
}

/** Prevent finite inputs that overflow intermediate arithmetic from leaking NaN/Infinity. */
function checked<T>(result: T): T {
  const visit = (value: unknown): void => {
    if (typeof value === 'number') finite('calculation result', value);
    else if (value !== null && typeof value === 'object') Object.values(value).forEach(visit);
  };
  visit(result);
  return result;
}

export interface Point {
  x: number;
  y: number;
}

export interface FourBarResult {
  valid: boolean;
  A: Point;
  B: Point;
  O2: Point;
  O4: Point;
  type: string;
  grashof: boolean;
  transmissionAngle: number;
  pressureAngle: number;
  rockerAngle: number;
}

/** Planar mobility. n excludes the frame; compound hinges must be counted by the caller. */
export function mobility(n: number, pL: number, pH: number, local = 0, redundant = 0): number {
  for (const [name, value] of Object.entries({ n, pL, pH, local, redundant })) integer(name, value);
  return checked(3 * n - 2 * pL - pH - local + redundant);
}

/**
 * Four-bar lengths a=O2A, b=AB, c=O4B, d=O2O4; theta in radians.
 * Selects the circle intersection with the larger global y (then larger x).
 * Chinese type labels follow the shortest link relative to the frame d; equality
 * in Grashof's condition is marked as a change point. Transmission is the acute
 * coupler/rocker angle in degrees, pressure = 90 - transmission; rocker is rad.
 * If valid=false, B/angle fields are finite placeholders and do not describe a pose.
 */
export function fourBar(a: number, b: number, c: number, d: number, theta: number): FourBarResult {
  for (const [name, value] of Object.entries({ a, b, c, d })) positive(name, value);
  finite('theta', theta);
  const scale = Math.max(a, b, c, d);
  const [an, bn, cn, dn] = [a, b, c, d].map((length) => length / scale);
  const sorted = [an, bn, cn, dn].sort((x, y) => x - y);
  const difference = sorted[0] + sorted[3] - sorted[1] - sorted[2];
  const grashof = difference <= ROUND_OFF;
  const shortest = sorted[0];
  let type = '双摇杆机构';
  if (grashof) {
    if (Math.abs(dn - shortest) <= ROUND_OFF) type = '双曲柄机构';
    else if (Math.abs(an - shortest) <= ROUND_OFF || Math.abs(cn - shortest) <= ROUND_OFF) {
      type = '曲柄摇杆机构';
    }
    if (Math.abs(difference) <= ROUND_OFF) type += '（变位点）';
  }
  const ax = an * Math.cos(theta);
  const ay = an * Math.sin(theta);
  const A = { x: a * Math.cos(theta), y: a * Math.sin(theta) };
  const O2 = { x: 0, y: 0 };
  const O4 = { x: d, y: 0 };
  const invalid = (): FourBarResult => ({
    valid: false, A, B: { ...O4 }, O2, O4, type, grashof,
    transmissionAngle: 0, pressureAngle: 0, rockerAngle: 0,
  });
  const dx = dn - ax;
  const dy = -ay;
  const distance = Math.hypot(dx, dy);
  let bx: number;
  let by: number;
  if (distance <= ROUND_OFF) {
    if (Math.abs(bn - cn) > ROUND_OFF) return invalid();
    // Coincident equal circles: infinitely many poses; choose their top point.
    bx = ax;
    by = ay + bn;
  } else {
    if (distance > bn + cn + ROUND_OFF || distance < Math.abs(bn - cn) - ROUND_OFF) return invalid();
    const along = (bn * bn - cn * cn + distance * distance) / (2 * distance);
    const heightSquared = bn * bn - along * along;
    if (heightSquared < -ROUND_OFF) return invalid();
    const height = Math.sqrt(Math.max(0, heightSquared));
    const baseX = ax + along * dx / distance;
    const baseY = ay + along * dy / distance;
    const offsetX = -dy * height / distance;
    const offsetY = dx * height / distance;
    const sign = offsetY > 0 || (offsetY === 0 && offsetX >= 0) ? 1 : -1;
    bx = baseX + sign * offsetX;
    by = baseY + sign * offsetY;
  }
  const ux = (ax - bx) / bn;
  const uy = (ay - by) / bn;
  const vx = (dn - bx) / cn;
  const vy = -by / cn;
  // atan2 is well conditioned at tangent/dead-center positions; acos(dot) is not.
  const transmissionAngle = Math.atan2(Math.abs(ux * vy - uy * vx), Math.abs(ux * vx + uy * vy)) / DEG;
  return checked({
    valid: true, A, B: { x: bx * scale, y: by * scale }, O2, O4, type, grashof,
    transmissionAngle, pressureAngle: 90 - transmissionAngle,
    rockerAngle: Math.atan2(by, bx - dn),
  });
}

/**
 * Inline slider-crank, right-hand assembly, theta in radians. x is slider position,
 * y is crank-pin height; rodAngle is the signed CCW angle from crank pin to slider.
 * l<r is allowed only at angles where this assembly can actually close.
 */
export function sliderCrank(r: number, l: number, theta: number): { x: number; y: number; rodAngle: number } {
  positive('r', r);
  positive('l', l);
  finite('theta', theta);
  const scale = Math.max(r, l);
  const normalizedY = r / scale * Math.sin(theta);
  const radicand = (l / scale) ** 2 - normalizedY ** 2;
  if (radicand < -ROUND_OFF) throw new RangeError('slider-crank cannot close at this angle');
  const horizontal = scale * Math.sqrt(Math.max(0, radicand));
  const y = r * Math.sin(theta);
  return checked({ x: r * Math.cos(theta) + horizontal, y, rodAngle: Math.atan2(-y, horizontal) });
}

export type MotionLaw = 'harmonic' | 'cycloidal' | 'uniform';
export type CamPhase = 'rise' | 'high-dwell' | 'fall' | 'low-dwell';
export interface CamMotionResult {
  s: number;
  v: number;
  a: number;
  phase: CamPhase;
}

/**
 * theta/rise/dwell/fall are degrees; h and s are mm. v=ds/dtheta is mm/rad and
 * a=d²s/dtheta² is mm/rad², NOT derivatives with respect to time. Unused angle
 * is low dwell. Cycloidal motion joins dwells with continuous s/v/a; harmonic
 * joins with continuous s/v, uniform has velocity jumps at the phase boundaries.
 */
export function camMotion(
  theta: number, h: number, rise = 120, dwell = 60, fall = 120, law: MotionLaw = 'cycloidal',
): CamMotionResult {
  finite('theta', theta);
  nonnegative('h', h);
  positive('rise', rise);
  nonnegative('dwell', dwell);
  positive('fall', fall);
  if (rise + dwell + fall > 360) throw new RangeError('cam phase angles must sum to at most 360 degrees');
  if (!['harmonic', 'cycloidal', 'uniform'].includes(law)) throw new RangeError('unknown cam law');
  const angle = ((theta % 360) + 360) % 360;
  let phase: CamPhase;
  let u: number;
  let duration: number;
  let direction: number;
  if (angle < rise) {
    phase = 'rise'; u = angle / rise; duration = rise * DEG; direction = 1;
  } else if (angle < rise + dwell) {
    return { s: h, v: 0, a: 0, phase: 'high-dwell' };
  } else if (angle < rise + dwell + fall) {
    phase = 'fall'; u = (angle - rise - dwell) / fall; duration = fall * DEG; direction = -1;
  } else {
    return { s: 0, v: 0, a: 0, phase: 'low-dwell' };
  }
  let f: number;
  let first: number;
  let second: number;
  if (law === 'uniform') {
    f = u; first = 1; second = 0;
  } else if (law === 'harmonic') {
    f = (1 - Math.cos(Math.PI * u)) / 2;
    first = Math.PI / 2 * Math.sin(Math.PI * u);
    second = Math.PI ** 2 / 2 * Math.cos(Math.PI * u);
  } else {
    f = u - Math.sin(TAU * u) / TAU;
    first = 1 - Math.cos(TAU * u);
    second = TAU * Math.sin(TAU * u);
  }
  return checked({
    s: h * (direction === 1 ? f : 1 - f),
    v: direction * h * first / duration,
    a: direction * h * second / duration ** 2,
    phase,
  });
}

/**
 * Standard full-depth external gears: normal module m (mm), normal pressure angle
 * alpha and helix angle beta (degrees). da=d+2m, df=d-2.5m. Pitch/base circles use
 * transverse module m/cos(beta) and alpha_t=atan(tan(alpha_n)/cos(beta)).
 * undercutLimit is the theoretical real-valued minimum actual tooth count
 * 2 cos³(beta)/sin²(alpha_n), based on virtual teeth and an unshifted rack cutter.
 */
export function gearGeometry(m: number, z1: number, z2: number, alpha = 20, beta = 0) {
  positive('m', m);
  integer('z1', z1, 1);
  integer('z2', z2, 1);
  const normalAlpha = pressureAngle(alpha);
  const helix = helixAngle(beta);
  const cosBeta = Math.cos(helix);
  const transverseAlpha = Math.atan(Math.tan(normalAlpha) / cosBeta);
  const d1 = m * z1 / cosBeta;
  const d2 = m * z2 / cosBeta;
  const df1 = d1 - 2.5 * m;
  const df2 = d2 - 2.5 * m;
  if (df1 <= 0 || df2 <= 0) throw new RangeError('gear root diameters must be positive');
  return checked({
    d1, d2, da1: d1 + 2 * m, da2: d2 + 2 * m, df1, df2,
    db1: d1 * Math.cos(transverseAlpha), db2: d2 * Math.cos(transverseAlpha),
    center: (d1 + d2) / 2, ratio: z2 / z1,
    undercutLimit: 2 * cosBeta ** 3 / Math.sin(normalAlpha) ** 2,
  });
}

/**
 * Complete closed SVG outline for a spur gear centered at (0,0), z=12..80.
 * Full-depth unshifted teeth: rp=mz/2, ra=rp+m, rf=rp-1.25m.
 * Every flank vertex lies on the actual involute r=rb*sqrt(1+t²), inv=t-atan(t).
 * The pitch-circle vertex is included explicitly so tooth thickness is pi*m/2.
 * Flanks are sampled polylines (24 subdivisions), tips and roots are circular arcs.
 * ROOT SIMPLIFICATION: no generated trochoid/undercut fillet is modeled. Where
 * rf<rb a radial straight segment joins the root circle to the base circle;
 * involutes start at max(rb,rf). Low tooth counts remain illustrative profiles.
 */
export function involuteGearPath(z: number, m: number, alpha = 20): string {
  integer('z', z, 12);
  if (z > 80) throw new RangeError('z must be between 12 and 80');
  positive('m', m);
  const alphaRad = pressureAngle(alpha);
  const pitch = m * z / 2;
  const base = pitch * Math.cos(alphaRad);
  const tip = pitch + m;
  const root = pitch - 1.25 * m;
  checked({ pitch, base, tip, root });
  positive('base radius', base);
  positive('root radius', root);
  const start = Math.max(base, root);
  const startT = Math.sqrt(Math.max(0, (start / base) ** 2 - 1));
  const endT = Math.sqrt((tip / base) ** 2 - 1);
  const pitchT = Math.tan(alphaRad);
  const pitchHalfAngle = Math.PI / (2 * z);
  const involuteAlpha = pitchT - alphaRad;
  const halfAngle = (t: number): number => pitchHalfAngle + involuteAlpha - (t - Math.atan(t));
  const rootHalfAngle = halfAngle(startT);
  if (!(halfAngle(endT) > 0 && rootHalfAngle < Math.PI / z)) {
    throw new RangeError('pressure angle produces overlapping or pointed teeth');
  }
  const samples = Array.from({ length: 25 }, (_, i) => startT + (endT - startT) * i / 24);
  samples.push(pitchT);
  samples.sort((x, y) => x - y);
  const parameters = samples.filter((t, i) => i === 0 || Math.abs(t - samples[i - 1]) > 1e-14);
  const format = (value: number): string => Number(value.toPrecision(14)).toString();
  const polar = (radius: number, angle: number): string => `${format(radius * Math.cos(angle))} ${format(radius * Math.sin(angle))}`;
  const flank = (center: number, t: number, side: number): string => (
    polar(base * Math.hypot(1, t), center + side * halfAngle(t))
  );
  const commands = [`M ${polar(root, -rootHalfAngle)}`];
  for (let tooth = 0; tooth < z; tooth++) {
    const center = TAU * tooth / z;
    if (root < start) commands.push(`L ${flank(center, startT, -1)}`);
    for (let i = 1; i < parameters.length; i++) commands.push(`L ${flank(center, parameters[i], -1)}`);
    commands.push(`A ${format(tip)} ${format(tip)} 0 0 1 ${flank(center, endT, 1)}`);
    for (let i = parameters.length - 2; i >= 0; i--) commands.push(`L ${flank(center, parameters[i], 1)}`);
    if (root < start) commands.push(`L ${polar(root, center + rootHalfAngle)}`);
    commands.push(`A ${format(root)} ${format(root)} 0 0 1 ${polar(root, TAU * (tooth + 1) / z - rootHalfAngle)}`);
  }
  commands.push('Z');
  return commands.join(' ');
}

/** T in N mm; Ft/Fr/Fa in N. alpha is normal, beta signed, both in degrees. */
export function gearForces(powerKW: number, rpm: number, dMm: number, alpha = 20, beta = 0) {
  nonnegative('powerKW', powerKW);
  positive('rpm', rpm);
  positive('dMm', dMm);
  const normalAlpha = pressureAngle(alpha);
  const helix = helixAngle(beta);
  const torque = 9.55e6 * powerKW / rpm;
  const Ft = 2 * torque / dMm;
  return checked({ torque, Ft, Fr: Ft * Math.tan(normalAlpha) / Math.cos(helix), Fa: Ft * Math.tan(helix) });
}

/**
 * Illustrative bending/contact stresses (MPa), b/m/d in mm, Ft in N.
 * Default K/YF/YS/ZE/ZH/u are teaching coefficients, NOT material standards.
 * ZE has units sqrt(MPa); the other factors are dimensionless.
 */
export function gearStrength(Ft: number, b: number, m: number, d: number, K = 1.3, YF = 2.8, YS = 1.55, ZE = 189.8, ZH = 2.5, u = 2) {
  nonnegative('Ft', Ft);
  for (const [name, value] of Object.entries({ b, m, d, K, YF, YS, ZE, ZH, u })) positive(name, value);
  return checked({
    bending: K * Ft * YF * YS / (b * m),
    contact: ZH * ZE * Math.sqrt(K * Ft / (b * d) * (u + 1) / u),
  });
}

export type PlanetarySolve = 'sun' | 'ring' | 'carrier';

/**
 * Simple planetary set; signed speeds in r/min, planet teeth=(zr-zs)/2 must be
 * positive integers. The speed selected by solve is overwritten (supply any
 * finite placeholder). ratio=sun/carrier: stationary carrier gives signed
 * Infinity for a moving sun, and all stopped is defined as ratio=0 (no NaN).
 */
export function planetary(zs: number, zr: number, ns: number, nr: number, nc: number, solve: PlanetarySolve) {
  integer('zs', zs, 1);
  integer('zr', zr, 1);
  if (zr <= zs || (zr - zs) % 2 !== 0) throw new RangeError('ring must exceed sun with an integer planet tooth count');
  for (const [name, value] of Object.entries({ ns, nr, nc })) finite(name, value);
  let sun = ns;
  let ring = nr;
  let carrier = nc;
  if (solve === 'sun') sun = ((zs + zr) * nc - zr * nr) / zs;
  else if (solve === 'ring') ring = ((zs + zr) * nc - zs * ns) / zr;
  else if (solve === 'carrier') carrier = (zs * ns + zr * nr) / (zs + zr);
  else throw new RangeError('unknown planetary member to solve');
  checked({ sun, ring, carrier });
  const ratio = carrier === 0 ? (sun === 0 ? 0 : Math.sign(sun) * Infinity) : sun / carrier;
  if (carrier !== 0) finite('planetary ratio', ratio);
  return { sun, ring, carrier, ratio };
}

export interface ShaftAnalysisInput {
  power: number;
  rpm: number;
  span: number;
  position: number;
  Ft: number;
  Fr: number;
  alpha: number;
  allowable: number;
  keyway: boolean;
}

export interface ShaftPoint {
  x: number;
  My: number;
  Mz: number;
  M: number;
  T: number;
  Me: number;
}

export interface ShaftAnalysisResult {
  T: number;
  RAy: number;
  RBy: number;
  RAz: number;
  RBz: number;
  My: number;
  Mz: number;
  M: number;
  Me: number;
  diameter: number;
  designDiameter: number;
  points: ShaftPoint[];
}

/**
 * Simply supported shaft carrying one gear. span/position in mm, Ft/Fr in N,
 * allowable in MPa; alpha>=0 is the bending/torsion equivalence coefficient.
 * Ft and Fr load the y and z planes respectively; My/Mz name these plane
 * diagrams, not vector moments about the corresponding Cartesian axes.
 * Reaction signs oppose the corresponding external force. My/Mz/M/Me at the
 * top level are evaluated exactly at the gear, independent of the 81 samples.
 * SIMPLIFICATION: torque is constant throughout both supports, including the
 * endpoints. diameter includes a 5% keyway increase when requested;
 * designDiameter rounds upward by 1 mm, with no claim of a standard size.
 */
export function shaftAnalysis(input: ShaftAnalysisInput): ShaftAnalysisResult {
  const { power, rpm, span, position, Ft, Fr, alpha, allowable, keyway } = input;
  nonnegative('power', power);
  positive('rpm', rpm);
  positive('span', span);
  nonnegative('position', position);
  if (position > span) throw new RangeError('position must lie between supports');
  finite('Ft', Ft);
  finite('Fr', Fr);
  nonnegative('alpha', alpha);
  positive('allowable', allowable);
  boolean('keyway', keyway);
  const T = 9.55e6 * power / rpm;
  const fraction = position / span;
  const RAy = Ft * (1 - fraction);
  const RBy = Ft * fraction;
  const RAz = Fr * (1 - fraction);
  const RBz = Fr * fraction;
  const at = (x: number): ShaftPoint => {
    const My = x <= position ? RAy * x : RBy * (span - x);
    const Mz = x <= position ? RAz * x : RBz * (span - x);
    const M = Math.hypot(My, Mz);
    return { x, My, Mz, M, T, Me: Math.hypot(M, alpha * T) };
  };
  const critical = at(position);
  const diameter = Math.cbrt(critical.Me / (0.1 * allowable)) * (keyway ? 1.05 : 1);
  return checked({
    T, RAy, RBy, RAz, RBz,
    My: critical.My, Mz: critical.Mz, M: critical.M, Me: critical.Me,
    diameter, designDiameter: Math.ceil(diameter),
    points: Array.from({ length: 81 }, (_, i) => at(span * (i / 80))),
  });
}

export type BearingKind = 'ball' | 'roller';

/** C and P must use the SAME unit (normally kN); L10 in million rev, L10h hours. */
export function bearingLife(C: number, P: number, n: number, kind: BearingKind = 'ball', temperature = 1) {
  for (const [name, value] of Object.entries({ C, P, n, temperature })) positive(name, value);
  if (kind !== 'ball' && kind !== 'roller') throw new RangeError('unknown bearing kind');
  const exponent = kind === 'ball' ? 3 : 10 / 3;
  const L10 = (temperature * C / P) ** exponent;
  return checked({ L10, L10h: 1e6 / (60 * n) * L10, exponent });
}

/** Nonnegative radial/axial loads in matching units; returned X/Y are the factors actually used. */
export function bearingEquivalent(Fr: number, Fa: number, e = 0.3, X = 0.56, Y = 1.6) {
  for (const [name, value] of Object.entries({ Fr, Fa, e, X })) nonnegative(name, value);
  positive('Y', Y);
  if (Fa <= e * Fr) return { P: Fr, X: 1, Y: 0, combined: false };
  return checked({ P: X * Fr + Y * Fa, X, Y, combined: true });
}

/**
 * Simplified opposed bearings. FrA/FrB are nonnegative, all forces share a unit.
 * Positive external axial load points RIGHT; bearing 1 carries the opposing
 * leftward reaction: Fa1-Fa2=axial. Negative axial reverses this loading.
 * S=Fr/(2Y) is a teaching approximation, not a bearing-catalog calculation.
 */
export function bearingPair(FrA: number, FrB: number, axial: number, Y = 1.6) {
  nonnegative('FrA', FrA);
  nonnegative('FrB', FrB);
  finite('axial', axial);
  positive('Y', Y);
  const S1 = FrA / (2 * Y);
  const S2 = FrB / (2 * Y);
  const Fa1 = Math.max(S1, S2 + axial);
  return checked({ S1, S2, Fa1, Fa2: Fa1 - axial });
}

/**
 * Preload F0 and tensile external F in N; 0<=Cb<1. At F>=F0/(1-Cb) the joint
 * separates. delta is added bolt FORCE (N), not displacement: Fb-F0.
 */
export function boltJoint(F0: number, F: number, Cb = 0.25) {
  nonnegative('F0', F0);
  nonnegative('F', F);
  nonnegative('Cb', Cb);
  if (Cb >= 1) throw new RangeError('Cb must be less than 1');
  const separated = F >= F0 / (1 - Cb);
  if (separated) return checked({ Fb: F, Fr: 0, delta: F - F0, separated });
  return checked({ Fb: F0 + Cb * F, Fr: F0 - (1 - Cb) * F, delta: Cb * F, separated });
}

/** Required effective bolt diameter (mm), Fb N, allowable MPa; preload adds factor 1.3. */
export function boltDiameter(Fb: number, allowable: number, preloaded = true): number {
  nonnegative('Fb', Fb);
  positive('allowable', allowable);
  boolean('preloaded', preloaded);
  return checked(Math.sqrt(4 * (preloaded ? 1.3 : 1) * Fb / (Math.PI * allowable)));
}

export interface BeltDriveInput {
  d1: number;
  d2: number;
  center: number;
  rpm: number;
  power: number;
  mu: number;
  pretension: number;
  slip: number;
}

/**
 * Open flat belt, nonoverlapping pulleys, diameters/center mm, power kW, F0 N.
 * alpha is the DRIVER wrap in degrees (small-pulley wrap when d2>=d1); speed m/s.
 * ratio=d2/d1 is the geometric ratio. efficiency=1-slip models the prescribed
 * speed-slip loss only; excess demanded traction flags slipping, without
 * predicting an additional slip rate. Centrifugal force and other losses omitted.
 */
export function beltDrive(input: BeltDriveInput) {
  const { d1, d2, center, rpm, power, mu, pretension, slip } = input;
  for (const [name, value] of Object.entries({ d1, d2, center, rpm })) positive(name, value);
  for (const [name, value] of Object.entries({ power, mu, pretension, slip })) nonnegative(name, value);
  if (slip > 0.08) throw new RangeError('slip must be between 0 and 0.08');
  if (center <= (d1 + d2) / 2) throw new RangeError('open-belt pulleys must not overlap or touch');
  const wrap = Math.PI - 2 * Math.asin((d2 - d1) / (2 * center));
  const speed = Math.PI * (d1 / 1000) * (rpm / 60);
  positive('belt speed', speed);
  const Ft = 1000 * power / speed;
  const F1 = pretension + Ft / 2;
  const F2 = pretension - Ft / 2;
  const capacity = 2 * pretension * Math.tanh(mu * wrap / 2);
  const tolerance = ROUND_OFF * Math.max(1, Ft, capacity);
  return checked({
    alpha: wrap / DEG, ratio: d2 / d1, speed, Ft, F1, F2, capacity,
    slipping: Ft > capacity + tolerance || F2 < 0,
    n2: rpm * d1 / d2 * (1 - slip), efficiency: 1 - slip,
  });
}

/** Worm drive: z1 starts, z2 wheel teeth, axial module m mm, diameter quotient q. */
export function wormDrive(z1: number, z2: number, m: number, q: number, rpm: number, power: number, friction = 0.05) {
  integer('z1', z1, 1);
  integer('z2', z2, 1);
  for (const [name, value] of Object.entries({ m, q, rpm })) positive(name, value);
  nonnegative('power', power);
  nonnegative('friction', friction);
  const gammaRad = Math.atan(z1 / q);
  const frictionAngle = Math.atan(friction);
  if (gammaRad + frictionAngle >= Math.PI / 2) throw new RangeError('worm lead/friction combination cannot transmit forward power');
  const ratio = z2 / z1;
  const d1 = m * q;
  const d2 = m * z2;
  const efficiency = Math.tan(gammaRad) / Math.tan(gammaRad + frictionAngle);
  const n2 = rpm / ratio;
  positive('output speed', n2);
  return checked({
    ratio, d1, d2, center: (d1 + d2) / 2, gamma: gammaRad / DEG,
    efficiency, n2, T2: 9.55e6 * power * efficiency / n2,
    selfLocking: gammaRad <= frictionAngle,
  });
}

/** Parallel key, T N mm and d/b/h/l mm; shear and bearing pressure in MPa. */
export function keyStress(T: number, d: number, b: number, h: number, l: number) {
  nonnegative('T', T);
  for (const [name, value] of Object.entries({ d, b, h, l })) positive(name, value);
  return checked({ shear: 2 * T / (d * b * l), pressure: 4 * T / (d * h * l) });
}

/**
 * Modified Goodman AXIAL-STRESS EXAMPLE, all stress inputs share a unit (MPa).
 * This is not a complete textbook fatigue design (no notch/size/load corrections).
 * Compression receives no beneficial mean-stress credit; zero utilization gives
 * safety=Infinity, including zero loading and entirely static compression.
 */
export function fatigue(sigmaMax: number, sigmaMin: number, endurance: number, ultimate: number) {
  finite('sigmaMax', sigmaMax);
  finite('sigmaMin', sigmaMin);
  if (sigmaMax < sigmaMin) throw new RangeError('sigmaMax must be >= sigmaMin');
  positive('endurance', endurance);
  positive('ultimate', ultimate);
  const mean = sigmaMax / 2 + sigmaMin / 2;
  const amplitude = sigmaMax / 2 - sigmaMin / 2;
  checked({ mean, amplitude });
  const utilization = amplitude / endurance + Math.max(mean, 0) / ultimate;
  return { mean, amplitude, safety: utilization === 0 ? Infinity : 1 / utilization };
}

/**
 * External Geneva, theta and unwrapped output angle in radians, slots integer>=3.
 * theta=0 is the MIDDLE of engagement. Engagement window is +/- (pi/2-pi/N),
 * center distance a=1, pin radius r=sin(pi/N). Positive output direction is chosen
 * to give +2pi/N each positive input revolution (reverse it for opposite axes).
 * Output is zero at the first engagement's start (-window), and pi/N at theta=0.
 * Dwell output remains continuous, including negative/multiple revolutions.
 * progress is 0..1 in this revolution's index, resets in the middle of dwell;
 * engaged includes the zero-velocity window endpoints.
 */
export function geneva(theta: number, slots = 4): { angle: number; engaged: boolean; progress: number } {
  finite('theta', theta);
  integer('slots', slots, 3);
  const halfStep = Math.PI / slots;
  const step = 2 * halfStep;
  const window = Math.PI / 2 - halfStep;
  const radius = Math.sin(halfStep);
  const remainder = theta % TAU;
  const local = remainder >= Math.PI ? remainder - TAU : remainder < -Math.PI ? remainder + TAU : remainder;
  const turns = Math.round((theta - local) / TAU);
  if (local < -window) return checked({ angle: turns * step, engaged: false, progress: 0 });
  if (local > window) return checked({ angle: (turns + 1) * step, engaged: false, progress: 1 });
  const deflection = Math.atan2(radius * Math.sin(local), 1 - radius * Math.cos(local));
  const progress = clamp((deflection + halfStep) / step, 0, 1);
  return checked({ angle: turns * step + progress * step, engaged: true, progress });
}
