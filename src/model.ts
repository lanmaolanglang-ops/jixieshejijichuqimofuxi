export type LabId = 'mobility' | 'linkage' | 'cam' | 'gear' | 'train' | 'intermittent' | 'fatigue' | 'bolt' | 'gear-strength' | 'worm' | 'belt' | 'bearing' | 'shaft' | 'key' | 'coupling' | 'spring' | 'screw' | 'journal'
export type Params = Record<string, number>
export interface ParamDef { key: string; label: string; unit?: string; min: number; max: number; step?: number; value: number; options?: {label: string; value: number}[] }
export interface Metric { label: string; value: string; unit?: string; tone?: string }
export interface LabDefinition { params: ParamDef[]; metrics: (p: Params) => Metric[]; insight: (p: Params) => string; assumption: string }
export interface Formula { title: string; tex: string; condition: string; symbols: string; derivation: string; mistake: string }
export interface Step { title: string; why: string; tex: string; result: string; visual?: string }
export interface WorkedExample { title: string; problem: string; known: string[]; steps: Step[]; answer: string; params?: Params }
export interface Question { id: string; type: 'choice' | 'boolean' | 'fill' | 'calculation'; prompt: string; options?: string[]; answer: string | number; tolerance?: number; unit?: string; explanation: string; wrongFeedback?: string[] }
export interface Chapter { id: string; number: number | string; title: string; shortTitle: string; lab: LabId; subtitle: string; objective: string; topics: string[]; source: string; page: number; priority: '核心实验' | '综合设计' | '基础理解'; principle: {title: string; body: string}[]; formulas: Formula[]; example: WorkedExample; misconceptions: {wrong: string; right: string; reason: string}[]; questions: Question[] }
