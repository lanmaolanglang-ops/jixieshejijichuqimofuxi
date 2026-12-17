import { describe, expect, it } from 'vitest';
import {
  bearingEquivalent, bearingLife, bearingPair, beltDrive, boltDiameter, boltJoint,
  camMotion, fatigue, fourBar, gearForces, gearGeometry, gearStrength, geneva,
  involuteGearPath, keyStress, mobility, planetary, shaftAnalysis, sliderCrank, wormDrive,
} from './engine';
import type { BeltDriveInput, MotionLaw, PlanetarySolve, ShaftAnalysisInput } from './engine';

const TAU = 2 * Math.PI;
const DEG = Math.PI / 180;

function expectFinite(value: unknown): void {
  if (typeof value === 'number') expect(Number.isFinite(value)).toBe(true);
  else if (value !== null && typeof value === 'object') Object.values(value).forEach(expectFinite);
}

interface SvgCommand {
  kind: string;
  values: number[];
  x: number;
  y: number;
}

/** Read the generated absolute M/L/A commands without depending on a browser SVG implementation. */
function svgCommands(path: string): SvgCommand[] {
  return [...path.matchAll(/([MLAZ])([^MLAZ]*)/g)]
    .filter((match) => match[1] !== 'Z')
    .map((match) => {
      const values = match[2].trim().split(/\s+/).map(Number);
      return { kind: match[1], values, x: values[values.length - 2], y: values[values.length - 1] };
    });
}

const shaftInput: ShaftAnalysisInput = {
  power: 5, rpm: 1000, span: 400, position: 150, Ft: 1200, Fr: 600,
  alpha: 0.6, allowable: 60, keyway: false,
};
const beltInput: BeltDriveInput = {
  d1: 100, d2: 200, center: 500, rpm: 1200, power: 1,
  mu: 0.3, pretension: 300, slip: 0.02,
};

describe('planar mobility', () => {
  it('counts moving links, scalar redundant constraints and local freedoms explicitly', () => {
    expect(mobility(3, 4, 0)).toBe(1);
    expect(mobility(4, 5, 1, 1, 2)).toBe(2);
    expect(mobility(0, 0, 0)).toBe(0);
    expect(mobility(1, 3, 0)).toBe(-3);
  });
});

describe('four-bar linkage', () => {
  it('closes all four lengths through a full crank revolution and selects the upper intersection', () => {
    for (let i = 0; i <= 144; i++) {
      const pose = fourBar(30, 80, 70, 90, TAU * i / 144);
      expect(pose.valid).toBe(true);
      expect(Math.hypot(pose.A.x, pose.A.y)).toBeCloseTo(30, 9);
      expect(Math.hypot(pose.B.x - pose.A.x, pose.B.y - pose.A.y)).toBeCloseTo(80, 9);
      expect(Math.hypot(pose.B.x - 90, pose.B.y)).toBeCloseTo(70, 9);
      // The other circle intersection is the reflection through the center line.
      const dx = 90 - pose.A.x;
      const dy = -pose.A.y;
      const fraction = ((pose.B.x - pose.A.x) * dx + (pose.B.y - pose.A.y) * dy) / (dx ** 2 + dy ** 2);
      const baseY = pose.A.y + fraction * dy;
      expect(pose.B.y).toBeGreaterThanOrEqual(2 * baseY - pose.B.y - 1e-10);
      const cross = (pose.A.x - pose.B.x) * (-pose.B.y) - (pose.A.y - pose.B.y) * (90 - pose.B.x);
      expect(Math.sin(pose.transmissionAngle * DEG)).toBeCloseTo(Math.abs(cross) / (80 * 70), 10);
      expect(pose.pressureAngle + pose.transmissionAngle).toBeCloseTo(90, 10);
      expect(pose.rockerAngle).toBeCloseTo(Math.atan2(pose.B.y, pose.B.x - 90), 12);
    }
  });

  it('classifies links relative to the fixed frame, with non-Grashof and change-point cases', () => {
    expect(fourBar(30, 80, 70, 90, 0).type).toBe('曲柄摇杆机构');
    expect(fourBar(80, 70, 90, 30, 0).type).toBe('双曲柄机构');
    expect(fourBar(80, 30, 70, 90, 0).type).toBe('双摇杆机构');
    const nonGrashof = fourBar(50, 60, 70, 100, 0);
    expect(nonGrashof.grashof).toBe(false);
    expect(nonGrashof.type).toBe('双摇杆机构');
    expect(fourBar(40, 80, 60, 100, 0).type).toContain('变位点');
  });

  it('handles tangent, coincident circles and impossible closure with finite fields', () => {
    const tangent = fourBar(1, 1, 1, 3, 0);
    expect(tangent.valid).toBe(true);
    expect(tangent.B.x).toBeCloseTo(2, 12);
    expect(tangent.B.y).toBeCloseTo(0, 12);
    expect(tangent.transmissionAngle).toBeCloseTo(0, 8);
    const coincident = fourBar(10, 20, 20, 10, 0);
    expect(coincident.valid).toBe(true);
    expect(coincident.B).toEqual({ x: 10, y: 20 });
    for (const invalid of [fourBar(10, 10, 10, 100, 0), fourBar(10, 20, 10, 10, 0)]) {
      expect(invalid.valid).toBe(false);
      expectFinite(invalid);
    }
  });
});

describe('slider crank', () => {
  it('matches dead centers and the independent connecting-rod length constraint', () => {
    expect(sliderCrank(30, 100, 0).x).toBeCloseTo(130, 12);
    expect(sliderCrank(30, 100, Math.PI).x).toBeCloseTo(70, 12);
    expect(sliderCrank(30, 100, Math.PI / 2).x).toBeCloseTo(Math.sqrt(9100), 10);
    for (let i = 0; i <= 72; i++) {
      const theta = TAU * i / 72;
      const pose = sliderCrank(30, 100, theta);
      const dx = pose.x - 30 * Math.cos(theta);
      expect(Math.hypot(dx, pose.y)).toBeCloseTo(100, 10);
      expect(100 * Math.sin(pose.rodAngle)).toBeCloseTo(-pose.y, 10);
    }
  });

  it('accepts a locally feasible short rod and rejects infeasible closure', () => {
    expect(sliderCrank(2, 1, 0).x).toBe(3);
    expect(() => sliderCrank(2, 1, Math.PI / 2)).toThrow(RangeError);
    expectFinite(sliderCrank(1, 1, Math.PI / 2));
  });
});

describe('cam displacement and angular derivatives', () => {
  it.each(['harmonic', 'cycloidal', 'uniform'] as const)('uses mm/rad derivatives for %s, checked with finite differences', (law) => {
    const delta = 1e-3; // degrees; denominator converts to radians independently
    for (const theta of [31, 73, 211, 253]) {
      const before = camMotion(theta - delta, 24, 120, 60, 120, law);
      const center = camMotion(theta, 24, 120, 60, 120, law);
      const after = camMotion(theta + delta, 24, 120, 60, 120, law);
      const dr = delta * DEG;
      expect(center.v).toBeCloseTo((after.s - before.s) / (2 * dr), 6);
      expect(center.a).toBeCloseTo((after.v - before.v) / (2 * dr), 6);
    }
  });

  it('has cycloidal displacement, velocity AND acceleration continuous at all dwell boundaries and wrap', () => {
    const epsilon = 1e-6;
    for (const boundary of [0, 120, 180, 300, 360]) {
      const left = camMotion(boundary - epsilon, 20);
      const exact = camMotion(boundary, 20);
      const right = camMotion(boundary + epsilon, 20);
      for (const field of ['s', 'v', 'a'] as const) {
        expect(left[field]).toBeCloseTo(exact[field], 5);
        expect(right[field]).toBeCloseTo(exact[field], 5);
      }
    }
    expect(camMotion(150, 20)).toEqual({ s: 20, v: 0, a: 0, phase: 'high-dwell' });
    expect(camMotion(330, 20)).toEqual({ s: 0, v: 0, a: 0, phase: 'low-dwell' });
    expect(camMotion(-30, 20)).toEqual(camMotion(330, 20));
    expect(camMotion(780, 20)).toEqual(camMotion(60, 20));
  });

  it('checks harmonic endpoints and the expected uniform-law velocity discontinuity', () => {
    const harmonicMiddle = camMotion(60, 20, 120, 60, 120, 'harmonic');
    expect(harmonicMiddle.s).toBeCloseTo(10, 12);
    expect(harmonicMiddle.v).toBeCloseTo(15, 12);
    for (const boundary of [0, 120, 180, 300]) {
      expect(camMotion(boundary - 1e-6, 20, 120, 60, 120, 'harmonic').s)
        .toBeCloseTo(camMotion(boundary + 1e-6, 20, 120, 60, 120, 'harmonic').s, 8);
      expect(camMotion(boundary - 1e-6, 20, 120, 60, 120, 'harmonic').v).toBeCloseTo(0, 5);
      expect(camMotion(boundary + 1e-6, 20, 120, 60, 120, 'harmonic').v).toBeCloseTo(0, 5);
    }
    expect(camMotion(119, 20, 120, 60, 120, 'uniform').v).toBeCloseTo(30 / Math.PI, 12);
    expect(camMotion(120, 20, 120, 60, 120, 'uniform').v).toBe(0);
    expect(camMotion(210, 20, 120, 60, 120, 'uniform').v).toBeCloseTo(-30 / Math.PI, 12);
    expect(camMotion(359.999, 20, 180, 0, 180).s).toBeCloseTo(0, 9);
    expectFinite(camMotion(37, 0));
  });
});

describe('gear geometry and involute outline', () => {
  it('matches standard full-depth spur-gear dimensions and the undercut limit', () => {
    const geometry = gearGeometry(2, 20, 40);
    expect(geometry.d1).toBe(40);
    expect(geometry.d2).toBe(80);
    expect(geometry.da1).toBe(44);
    expect(geometry.da2).toBe(84);
    expect(geometry.df1).toBe(35);
    expect(geometry.df2).toBe(75);
    expect(geometry.center).toBe(60);
    expect(geometry.ratio).toBe(2);
    expect(geometry.db1).toBeCloseTo(37.5877048314, 9);
    expect(geometry.undercutLimit).toBeCloseTo(17.0972643408, 9);
  });

  it('uses normal-to-transverse conversion for helical pitch AND base circles', () => {
    const geometry = gearGeometry(3, 20, 60, 20, 30);
    const normalPitch = geometry.d1 / 20 * Math.cos(30 * DEG);
    expect(normalPitch).toBeCloseTo(3, 12);
    const transverseAlpha = Math.acos(geometry.db1 / geometry.d1);
    expect(Math.tan(transverseAlpha) * Math.cos(30 * DEG)).toBeCloseTo(Math.tan(20 * DEG), 12);
    expect(geometry.center).toBeCloseTo((geometry.d1 + geometry.d2) / 2, 12);
    expect(geometry.da1 - geometry.d1).toBeCloseTo(6, 12);
    expect(geometry.undercutLimit / gearGeometry(3, 20, 60).undercutLimit).toBeCloseTo(Math.cos(30 * DEG) ** 3, 12);
    expect(gearGeometry(3, 20, 60, 20, -30)).toEqual(geometry);
  });

  it.each([12, 20, 40, 80])('makes a closed %i-tooth path with correct pitch thickness, tooth tips and root radii', (z) => {
    const m = 2;
    const path = involuteGearPath(z, m);
    expect(path.startsWith('M ')).toBe(true);
    expect(path.endsWith(' Z')).toBe(true);
    expect(path).not.toMatch(/NaN|Infinity/);
    const commands = svgCommands(path);
    const pitch = z;
    const tip = pitch + 2;
    const root = pitch - 2.5;
    const pitchPoints = commands.filter(({ x, y }) => Math.abs(Math.hypot(x, y) - pitch) < 1e-9);
    expect(pitchPoints).toHaveLength(2 * z);
    const firstToothPitch = pitchPoints.filter(({ x, y }) => Math.abs(Math.atan2(y, x)) < Math.PI / z);
    expect(firstToothPitch).toHaveLength(2);
    const pitchAngles = firstToothPitch.map(({ x, y }) => Math.atan2(y, x)).sort((a, b) => a - b);
    expect(pitch * (pitchAngles[1] - pitchAngles[0])).toBeCloseTo(Math.PI * m / 2, 9);
    const arcs = commands.filter(({ kind }) => kind === 'A');
    expect(arcs).toHaveLength(2 * z);
    expect(arcs.filter(({ values }) => Math.abs(values[0] - tip) < 1e-10)).toHaveLength(z);
    expect(arcs.filter(({ values }) => Math.abs(values[0] - root) < 1e-10)).toHaveLength(z);
    const firstTipIndex = commands.findIndex(({ kind }) => kind === 'A');
    const leftTip = commands[firstTipIndex - 1];
    const rightTip = commands[firstTipIndex];
    const alpha = 20 * DEG;
    const base = pitch * Math.cos(alpha);
    const alphaTip = Math.acos(base / tip);
    const expectedTipThickness = 2 * tip * (Math.PI / (2 * z) + Math.tan(alpha) - alpha - (Math.tan(alphaTip) - alphaTip));
    expect(tip * (Math.atan2(rightTip.y, rightTip.x) - Math.atan2(leftTip.y, leftTip.x)))
      .toBeCloseTo(expectedTipThickness, 9);
    for (const { x, y } of commands) {
      expect(Math.hypot(x, y)).toBeGreaterThanOrEqual(root - 1e-9);
      expect(Math.hypot(x, y)).toBeLessThanOrEqual(tip + 1e-9);
    }
    expect(commands[commands.length - 1].x).toBeCloseTo(commands[0].x, 9);
    expect(commands[commands.length - 1].y).toBeCloseTo(commands[0].y, 9);
  });

  it('recovers involute parameter independently from each first-flank coordinate', () => {
    const z = 20;
    const pitch = 20;
    const base = pitch * Math.cos(20 * DEG);
    const commands = svgCommands(involuteGearPath(z, 2));
    const firstTip = commands.findIndex(({ kind }) => kind === 'A');
    for (const { x, y } of commands.slice(1, firstTip)) {
      const radius = Math.hypot(x, y);
      const tangentAngle = Math.acos(Math.min(1, base / radius));
      const involute = Math.tan(tangentAngle) - tangentAngle;
      const baseHalfThickness = Math.PI / (2 * z) + Math.tan(20 * DEG) - 20 * DEG;
      expect(Math.atan2(y, x) + baseHalfThickness).toBeCloseTo(involute, 10);
    }
    const rootPoint = commands[0];
    const basePoint = commands[1];
    expect(Math.hypot(basePoint.x, basePoint.y)).toBeCloseTo(base, 10);
    expect(rootPoint.x * basePoint.y - rootPoint.y * basePoint.x).toBeCloseTo(0, 9);
  });
});

describe('gear loads and illustrative strength', () => {
  it('reconstructs torque from tangential force and compares with SI power balance', () => {
    const result = gearForces(5, 1000, 100);
    expect(result.torque).toBe(47750);
    expect(result.Ft).toBe(955);
    expect(result.Fa).toBe(0);
    expect(result.Ft * 50).toBeCloseTo(result.torque, 10);
    // 9.55e6 is the specified rounded conversion, so use relative SI tolerance.
    const siTorque = 5000 / (1000 * TAU / 60) * 1000;
    expect(Math.abs(result.torque / siTorque - 1)).toBeLessThan(1e-4);
    const helical = gearForces(5, 1000, 100, 20, 30);
    expect(helical.Fr / helical.Ft * Math.cos(30 * DEG)).toBeCloseTo(Math.tan(20 * DEG), 12);
    expect(helical.Fa / helical.Ft).toBeCloseTo(Math.tan(30 * DEG), 12);
    expect(gearForces(5, 1000, 100, 20, -30).Fa).toBeCloseTo(-helical.Fa, 12);
  });

  it('checks numeric stresses and linear versus square-root load scaling', () => {
    const result = gearStrength(1000, 30, 3, 60);
    expect(result.bending).toBeCloseTo(62.68888888888889, 10);
    expect(result.contact ** 2).toBeCloseTo(243912.77083333334, 6);
    const quadruple = gearStrength(4000, 30, 3, 60);
    expect(quadruple.bending / result.bending).toBeCloseTo(4, 12);
    expect(quadruple.contact / result.contact).toBeCloseTo(2, 12);
    expect(gearStrength(0, 30, 3, 60)).toEqual({ bending: 0, contact: 0 });
  });
});

describe('planetary Willis equation', () => {
  it.each(['sun', 'ring', 'carrier'] as const)('solves %s while independently balancing relative mesh speeds', (solve) => {
    const result = planetary(20, 60, solve === 'sun' ? 0 : 1200, solve === 'ring' ? 0 : -100, solve === 'carrier' ? 0 : 225, solve);
    expect(result.sun).toBeCloseTo(1200, 12);
    expect(result.ring).toBeCloseTo(-100, 12);
    expect(result.carrier).toBeCloseTo(225, 12);
    expect(20 * (result.sun - result.carrier) + 60 * (result.ring - result.carrier)).toBeCloseTo(0, 10);
    expect(result.ratio).toBeCloseTo(16 / 3, 12);
  });

  it('checks fixed ring reduction and explicitly handles stationary-carrier ratios', () => {
    expect(planetary(20, 60, 1200, 0, 0, 'carrier').carrier).toBe(300);
    expect(planetary(20, 60, 1200, 0, 0, 'carrier').ratio).toBe(4);
    expect(planetary(20, 60, 1200, 0, 0, 'ring').ring).toBe(-400);
    expect(planetary(20, 60, 1200, 0, 0, 'ring').ratio).toBe(Infinity);
    expect(planetary(20, 60, -1200, 0, 0, 'ring').ratio).toBe(-Infinity);
    expect(planetary(20, 60, 0, 0, 0, 'carrier').ratio).toBe(0);
    expect(() => planetary(20, 61, 1200, 0, 0, 'carrier')).toThrow(RangeError);
    expect(() => planetary(60, 20, 1200, 0, 0, 'carrier')).toThrow(RangeError);
  });
});

describe('simply supported shaft', () => {
  it('satisfies independent force/moment equilibrium in both planes and the critical section', () => {
    const result = shaftAnalysis(shaftInput);
    expect(result.RAy + result.RBy).toBeCloseTo(1200, 12);
    expect(result.RAz + result.RBz).toBeCloseTo(600, 12);
    expect(result.RBy * 400 - 1200 * 150).toBeCloseTo(0, 10);
    expect(result.RBz * 400 - 600 * 150).toBeCloseTo(0, 10);
    expect(result.RAy).toBe(750);
    expect(result.RAz).toBe(375);
    expect(result.My).toBe(112500);
    expect(result.Mz).toBe(56250);
    expect(result.M ** 2).toBeCloseTo(result.My ** 2 + result.Mz ** 2, 3);
    expect(result.Me ** 2).toBeCloseTo(result.M ** 2 + (0.6 * 47750) ** 2, 3);
    expect(0.1 * 60 * result.diameter ** 3).toBeCloseTo(result.Me, 7);
    expect(result.designDiameter).toBe(Math.ceil(result.diameter));
  });

  it('samples 81 points with zero support bending and the documented constant torque', () => {
    const result = shaftAnalysis(shaftInput);
    expect(result.points).toHaveLength(81);
    expect(result.points[0]).toMatchObject({ x: 0, My: 0, Mz: 0, M: 0, T: 47750 });
    expect(result.points[80]).toMatchObject({ x: 400, My: 0, Mz: 0, M: 0, T: 47750 });
    for (const point of result.points) {
      expect(point.T).toBe(47750);
      // Cut equilibrium independently of the piecewise implementation.
      expect(point.My).toBeCloseTo(result.RAy * point.x - 1200 * Math.max(0, point.x - 150), 8);
      expect(point.Mz).toBeCloseTo(result.RAz * point.x - 600 * Math.max(0, point.x - 150), 8);
    }
    const gearPoint = result.points[30];
    expect(gearPoint.Me).toBeCloseTo(result.Me, 10);
  });

  it('uses the exact gear position between samples and applies 5% before rounding', () => {
    const plain = shaftAnalysis({ ...shaftInput, position: 153.7 });
    const keyed = shaftAnalysis({ ...shaftInput, position: 153.7, keyway: true });
    expect(plain.My).toBeCloseTo(1200 * 153.7 * (400 - 153.7) / 400, 8);
    expect(Math.max(...plain.points.map(({ M }) => M))).toBeLessThan(plain.M);
    expect(keyed.diameter / plain.diameter).toBeCloseTo(1.05, 12);
    expect(keyed.designDiameter).toBe(Math.ceil(keyed.diameter));
    const reversed = shaftAnalysis({ ...shaftInput, Ft: -1200, Fr: -600 });
    expect(reversed.M).toBeCloseTo(shaftAnalysis(shaftInput).M, 10);
    for (const position of [0, 400]) {
      const supported = shaftAnalysis({ ...shaftInput, position, power: 0 });
      expect(supported.M).toBe(0);
      expect(supported.diameter).toBe(0);
      expectFinite(supported);
    }
  });
});

describe('bearing life and equivalent loads', () => {
  it('uses million revolutions, hours, temperature and the ball/roller exponents', () => {
    const ball = bearingLife(30, 3, 1000);
    expect(ball.exponent).toBe(3);
    expect(ball.L10).toBe(1000);
    expect(ball.L10h).toBeCloseTo(16666.666666666668, 9);
    const roller = bearingLife(8, 1, 1000, 'roller');
    expect(roller.exponent).toBe(10 / 3);
    expect(roller.L10).toBeCloseTo(1024, 9);
    expect(bearingLife(30, 3, 1000, 'ball', 0.8).L10).toBe(512);
    expect(bearingLife(30000, 3000, 1000)).toEqual(ball); // N/N versus kN/kN
    expect(bearingLife(30, 3, 2000).L10h).toBeCloseTo(ball.L10h / 2, 10);
  });

  it('selects effective X/Y at the boundary and treats zero radial load without division', () => {
    expect(bearingEquivalent(1000, 300)).toEqual({ P: 1000, X: 1, Y: 0, combined: false });
    expect(bearingEquivalent(1000, 500)).toEqual({ P: 1360, X: 0.56, Y: 1.6, combined: true });
    expect(bearingEquivalent(0, 100)).toEqual({ P: 160, X: 0.56, Y: 1.6, combined: true });
    expect(bearingEquivalent(0, 0)).toEqual({ P: 0, X: 1, Y: 0, combined: false });
  });

  it('balances either direction of external axial load while meeting induced-load minima', () => {
    for (const axial of [-1000, -200, 0, 200, 1000]) {
      const pair = bearingPair(3200, 1600, axial);
      expect(pair.S1).toBe(1000);
      expect(pair.S2).toBe(500);
      expect(pair.Fa1 - pair.Fa2).toBeCloseTo(axial, 12);
      expect(pair.Fa1).toBeGreaterThanOrEqual(pair.S1);
      expect(pair.Fa2).toBeGreaterThanOrEqual(pair.S2);
      expect(Math.min(pair.Fa1 - pair.S1, pair.Fa2 - pair.S2)).toBeCloseTo(0, 12);
    }
    expect(bearingPair(3200, 1600, 1000)).toEqual({ S1: 1000, S2: 500, Fa1: 1500, Fa2: 500 });
    expect(bearingPair(3200, 1600, -1000)).toEqual({ S1: 1000, S2: 500, Fa1: 1000, Fa2: 2000 });
  });
});

describe('preloaded bolt joint', () => {
  it('balances bolt force and residual clamp before and after separation', () => {
    expect(boltJoint(1000, 0)).toEqual({ Fb: 1000, Fr: 1000, delta: 0, separated: false });
    expect(boltJoint(1000, 800)).toEqual({ Fb: 1200, Fr: 400, delta: 200, separated: false });
    const threshold = 1000 / 0.75;
    for (const F of [800, threshold - 1e-6, threshold, threshold + 1e-6, 2000]) {
      const result = boltJoint(1000, F);
      expect(result.Fb - result.Fr).toBeCloseTo(F, 9);
      expect(result.delta).toBeCloseTo(result.Fb - 1000, 9);
      expect(result.Fr).toBeGreaterThanOrEqual(0);
      expect(result.separated).toBe(F >= threshold);
    }
    expect(boltJoint(1000, 2000)).toEqual({ Fb: 2000, Fr: 0, delta: 1000, separated: true });
    expect(boltJoint(0, 500).Fb).toBe(500);
    expect(boltJoint(1000, 500, 0).Fb).toBe(1000);
  });

  it('converts effective diameter back into the allowable combined stress', () => {
    const loaded = boltDiameter(10000, 100);
    const plain = boltDiameter(10000, 100, false);
    expect(1.3 * 10000 / (Math.PI * loaded ** 2 / 4)).toBeCloseTo(100, 10);
    expect(loaded / plain).toBeCloseTo(Math.sqrt(1.3), 12);
    expect(boltDiameter(0, 100)).toBe(0);
  });
});

describe('open flat belt', () => {
  it('preserves tension difference, pretension sum, power units and prescribed slip speed', () => {
    const result = beltDrive(beltInput);
    expect(result.speed).toBeCloseTo(TAU, 12);
    expect(result.alpha).toBeCloseTo((Math.PI - 2 * Math.asin(0.1)) / DEG, 10);
    expect(result.F1 - result.F2).toBeCloseTo(result.Ft, 10);
    expect(result.F1 + result.F2).toBeCloseTo(600, 10);
    expect(result.Ft * result.speed / 1000).toBeCloseTo(1, 12);
    expect(result.ratio).toBe(2);
    expect(result.n2).toBe(588);
    expect(result.efficiency).toBe(0.98);
    expect(result.slipping).toBe(false);
  });

  it('independently derives the traction capacity from the Euler tension ratio', () => {
    const result = beltDrive(beltInput);
    const exponent = Math.exp(0.3 * result.alpha * DEG);
    const capacity = 600 * (exponent - 1) / (exponent + 1);
    expect(result.capacity).toBeCloseTo(capacity, 10);
    const limitingPower = capacity * result.speed / 1000;
    const limit = beltDrive({ ...beltInput, power: limitingPower });
    expect(limit.F1 / limit.F2).toBeCloseTo(exponent, 10);
    expect(limit.slipping).toBe(false);
    expect(beltDrive({ ...beltInput, power: limitingPower * 1.0001 }).slipping).toBe(true);
    const slack = beltDrive({ ...beltInput, power: 10 });
    expect(slack.F2).toBeLessThan(0);
    expect(slack.slipping).toBe(true);
    expect(beltDrive({ ...beltInput, mu: 0 }).slipping).toBe(true);
    expect(beltDrive({ ...beltInput, mu: 0, power: 0 }).slipping).toBe(false);
  });

  it('handles the slip bounds and the explicit driver-wrap convention in a speed-increasing drive', () => {
    expect(beltDrive({ ...beltInput, slip: 0 }).efficiency).toBe(1);
    expect(beltDrive({ ...beltInput, slip: 0.08 }).n2).toBe(552);
    expect(beltDrive({ ...beltInput, d1: 200, d2: 100 }).alpha).toBeGreaterThan(180);
  });
});

describe('worm drive', () => {
  it('checks geometry, speed, friction efficiency and input/output power balance', () => {
    const result = wormDrive(2, 40, 4, 10, 1500, 2);
    expect(result.ratio).toBe(20);
    expect(result.d1).toBe(40);
    expect(result.d2).toBe(160);
    expect(result.center).toBe(100);
    expect(result.n2).toBe(75);
    expect(result.gamma).toBeCloseTo(Math.atan(0.2) / DEG, 12);
    // tan(gamma+rho)=(tan(gamma)+mu)/(1-mu*tan(gamma)).
    expect(result.efficiency).toBeCloseTo(0.2 * (1 - 0.2 * 0.05) / (0.2 + 0.05), 12);
    const inputTorque = 9.55e6 * 2 / 1500;
    expect(result.T2 / inputTorque).toBeCloseTo(result.ratio * result.efficiency, 10);
    const outputKW = result.T2 / 1000 * (result.n2 * TAU / 60) / 1000;
    expect(Math.abs(outputKW / (2 * result.efficiency) - 1)).toBeLessThan(1e-4);
    expect(wormDrive(2, 40, 4, 10, 1500, 2, 0).efficiency).toBeCloseTo(1, 12);
  });

  it('detects reverse self locking, including the equality threshold', () => {
    expect(wormDrive(1, 40, 4, 40, 1500, 2).selfLocking).toBe(true);
    expect(wormDrive(1, 40, 4, 20, 1500, 2).selfLocking).toBe(true);
    expect(wormDrive(2, 40, 4, 10, 1500, 2).selfLocking).toBe(false);
    expect(wormDrive(2, 40, 4, 10, 1500, 0).T2).toBe(0);
  });
});

describe('key and axial-stress fatigue examples', () => {
  it('recovers the tangential key load from independent shear and bearing areas', () => {
    const result = keyStress(100000, 40, 12, 8, 50);
    expect(result.shear).toBeCloseTo(5000 / 600, 12);
    expect(result.pressure).toBe(25);
    expect(result.shear * (12 * 50) * 20).toBeCloseTo(100000, 8);
    expect(result.pressure * (8 * 50 / 2) * 20).toBeCloseTo(100000, 8);
    expect(keyStress(0, 40, 12, 8, 50)).toEqual({ shear: 0, pressure: 0 });
  });

  it('uses modified Goodman and grants no benefit for compressive mean stress', () => {
    expect(fatigue(100, -100, 200, 500)).toEqual({ mean: 0, amplitude: 100, safety: 2 });
    const tensile = fatigue(200, 0, 200, 500);
    expect(tensile.mean).toBe(100);
    expect(tensile.amplitude).toBe(100);
    expect(tensile.safety).toBeCloseTo(10 / 7, 12);
    expect(fatigue(0, -200, 200, 500).safety).toBe(2);
    expect(fatigue(100, 100, 200, 500).safety).toBe(5);
    expect(fatigue(0, 0, 200, 500).safety).toBe(Infinity);
    expect(fatigue(-100, -100, 200, 500).safety).toBe(Infinity);
  });
});

describe('continuous external Geneva indexing', () => {
  it.each([3, 4, 6, 8, 12])('advances exactly one %i-slot index per revolution with flat dwells', (slots) => {
    const step = TAU / slots;
    const window = Math.PI / 2 - Math.PI / slots;
    expect(geneva(-window, slots).angle).toBeCloseTo(0, 12);
    expect(geneva(0, slots).angle).toBeCloseTo(step / 2, 12);
    expect(geneva(window, slots).angle).toBeCloseTo(step, 12);
    expect(geneva(0, slots).progress).toBeCloseTo(0.5, 12);
    expect(geneva(window + 0.1, slots).engaged).toBe(false);
    expect(geneva(-window - 0.1, slots).engaged).toBe(false);
    expect(geneva(window + 0.1, slots).angle).toBeCloseTo(geneva(Math.PI, slots).angle, 12);
    for (const theta of [-13, -TAU, -2, -0.1, 0, 0.4, 2, 7, 17]) {
      expect(geneva(theta + TAU, slots).angle - geneva(theta, slots).angle).toBeCloseTo(step, 11);
    }
    let previous = geneva(-2 * TAU, slots).angle;
    for (let i = 1; i <= 720; i++) {
      const result = geneva(-2 * TAU + 4 * TAU * i / 720, slots);
      expect(result.angle).toBeGreaterThanOrEqual(previous - 1e-12);
      expect(result.progress).toBeGreaterThanOrEqual(0);
      expect(result.progress).toBeLessThanOrEqual(1);
      previous = result.angle;
    }
  });

  it('joins the dwell continuously in angle and velocity, including signed cycle boundaries', () => {
    const epsilon = 1e-5;
    for (const boundary of [-3 * Math.PI, -TAU - Math.PI / 4, -Math.PI, -Math.PI / 4, Math.PI / 4, Math.PI, TAU + Math.PI / 4]) {
      const left = geneva(boundary - epsilon).angle;
      const exact = geneva(boundary).angle;
      const right = geneva(boundary + epsilon).angle;
      expect(left).toBeCloseTo(exact, 8);
      expect(right).toBeCloseTo(exact, 8);
      expect((exact - left) / epsilon).toBeCloseTo(0, 4);
      expect((right - exact) / epsilon).toBeCloseTo(0, 4);
    }
  });

  it('matches pin geometry during engagement independently of unwrapping', () => {
    const theta = 0.3;
    const r = Math.SQRT1_2;
    const geometric = Math.atan2(r * Math.sin(theta), 1 - r * Math.cos(theta));
    expect(geneva(theta).angle - Math.PI / 4).toBeCloseTo(geometric, 12);
    expect(geneva(theta).engaged).toBe(true);
  });
});

describe('invalid parameters never escape as NaN', () => {
  const invalidCalls: Array<[string, () => unknown]> = [
    ['fractional link count', () => mobility(2.5, 3, 0)],
    ['negative constraint count', () => mobility(3, -1, 0)],
    ['nonfinite mobility', () => mobility(Infinity, 4, 0)],
    ['zero four-bar length', () => fourBar(0, 2, 3, 4, 0)],
    ['nonfinite four-bar angle', () => fourBar(1, 2, 3, 4, NaN)],
    ['negative slider length', () => sliderCrank(1, -2, 0)],
    ['nonfinite slider angle', () => sliderCrank(1, 2, Infinity)],
    ['negative cam lift', () => camMotion(0, -1)],
    ['zero rise', () => camMotion(0, 1, 0)],
    ['negative dwell', () => camMotion(0, 1, 120, -1)],
    ['cam phases exceed cycle', () => camMotion(0, 1, 180, 60, 180)],
    ['nonfinite cam angle', () => camMotion(NaN, 1)],
    ['unknown cam law', () => camMotion(0, 1, 120, 60, 120, 'invalid' as MotionLaw)],
    ['negative module', () => gearGeometry(-1, 20, 40)],
    ['fractional tooth count', () => gearGeometry(2, 20.5, 40)],
    ['invalid pressure angle', () => gearGeometry(2, 20, 40, 90)],
    ['invalid helix angle', () => gearGeometry(2, 20, 40, 20, -90)],
    ['nonpositive root diameter', () => gearGeometry(2, 2, 40)],
    ['too few path teeth', () => involuteGearPath(11, 2)],
    ['too many path teeth', () => involuteGearPath(81, 2)],
    ['zero path module', () => involuteGearPath(20, 0)],
    ['nonfinite path angle', () => involuteGearPath(20, 2, NaN)],
    ['zero gear rpm', () => gearForces(1, 0, 100)],
    ['negative gear power', () => gearForces(-1, 1000, 100)],
    ['zero face width', () => gearStrength(1000, 0, 3, 60)],
    ['zero ratio factor', () => gearStrength(1000, 30, 3, 60, 1.3, 2.8, 1.55, 189.8, 2.5, 0)],
    ['invalid planet teeth', () => planetary(20, 61, 1000, 0, 0, 'carrier')],
    ['nonfinite planetary speed', () => planetary(20, 60, NaN, 0, 0, 'carrier')],
    ['unknown planetary solve', () => planetary(20, 60, 1000, 0, 0, 'other' as PlanetarySolve)],
    ['shaft load outside span', () => shaftAnalysis({ ...shaftInput, position: 401 })],
    ['zero shaft allowable stress', () => shaftAnalysis({ ...shaftInput, allowable: 0 })],
    ['negative shaft coefficient', () => shaftAnalysis({ ...shaftInput, alpha: -0.6 })],
    ['nonfinite shaft force', () => shaftAnalysis({ ...shaftInput, Ft: NaN })],
    ['zero bearing dynamic load', () => bearingLife(30, 0, 1000)],
    ['zero bearing speed', () => bearingLife(30, 3, 0)],
    ['zero temperature factor', () => bearingLife(30, 3, 1000, 'ball', 0)],
    ['negative radial bearing load', () => bearingEquivalent(-1, 2)],
    ['negative axial bearing magnitude', () => bearingEquivalent(1, -2)],
    ['zero bearing pair Y', () => bearingPair(1000, 1000, 0, 0)],
    ['negative bolt preload', () => boltJoint(-1, 1000)],
    ['negative external bolt load', () => boltJoint(1000, -1)],
    ['bolt fraction equals one', () => boltJoint(1000, 1000, 1)],
    ['negative bolt fraction', () => boltJoint(1000, 1000, -0.1)],
    ['zero bolt allowable', () => boltDiameter(1000, 0)],
    ['overlapping belt pulleys', () => beltDrive({ ...beltInput, center: 100 })],
    ['negative belt friction', () => beltDrive({ ...beltInput, mu: -0.1 })],
    ['excessive slip', () => beltDrive({ ...beltInput, slip: 0.081 })],
    ['negative slip', () => beltDrive({ ...beltInput, slip: -0.01 })],
    ['zero belt rpm', () => beltDrive({ ...beltInput, rpm: 0 })],
    ['fractional worm starts', () => wormDrive(1.5, 40, 4, 10, 1000, 1)],
    ['zero worm quotient', () => wormDrive(1, 40, 4, 0, 1000, 1)],
    ['negative worm friction', () => wormDrive(1, 40, 4, 10, 1000, 1, -0.05)],
    ['impossible worm efficiency domain', () => wormDrive(2, 40, 4, 1, 1000, 1, 1)],
    ['zero key length', () => keyStress(100000, 40, 12, 8, 0)],
    ['reversed stress extrema', () => fatigue(-100, 100, 200, 500)],
    ['zero endurance', () => fatigue(100, -100, 0, 500)],
    ['too few Geneva slots', () => geneva(0, 2)],
    ['fractional Geneva slots', () => geneva(0, 4.5)],
    ['nonfinite Geneva angle', () => geneva(Infinity)],
    ['force calculation overflow', () => gearForces(Number.MAX_VALUE, 1, 100)],
    ['geometry calculation overflow', () => gearGeometry(Number.MAX_VALUE, 20, 40)],
    ['bearing calculation overflow', () => bearingLife(1e300, 1e-300, 1000)],
  ];
  it.each(invalidCalls)('rejects %s with RangeError', (_name, call) => {
    expect(call).toThrow(RangeError);
  });

  it('returns finite numeric fields for normal examples, including valid zero loads', () => {
    [
      mobility(3, 4, 0), fourBar(30, 80, 70, 90, 1), sliderCrank(30, 100, 1),
      camMotion(45, 20), gearGeometry(2, 20, 40), gearForces(0, 1000, 100),
      gearStrength(0, 30, 3, 60), planetary(20, 60, 1200, 0, 0, 'carrier'),
      shaftAnalysis(shaftInput), bearingLife(30, 3, 1000), bearingEquivalent(0, 0),
      bearingPair(0, 0, -100), boltJoint(0, 0), boltDiameter(0, 100),
      beltDrive({ ...beltInput, power: 0 }), wormDrive(1, 40, 4, 10, 1000, 0),
      keyStress(0, 40, 12, 8, 50), fatigue(100, -100, 200, 500), geneva(-7),
    ].forEach(expectFinite);
  });
});
