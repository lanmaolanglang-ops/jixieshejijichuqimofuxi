import type { Chapter, Question } from '../model'
import { introductoryChapters } from './intro'
import { mechanismChapters } from './mechanisms'
import { connectionChapters } from './connections'
import { screwChapters } from './screw'
import { transmissionChapters } from './transmissions'
import { supportChapters } from './supports'
import { couplingChapters } from './coupling'
import { innovationChapters } from './innovation'

/**
 * 陶平《机械设计基础》第2版，第1—18章，以及第9章键销／螺旋传动、
 * 第13章滑动轴承三个专题。专题沿用所属章号并紧随主章排列。
 * page统一为教材PDF章首页；source另标已核实的印刷页、专题节页与课件页。
 * 所有例题均标为「教学自编」，题设系数未查样本时明确标为教学给定。
 * 课件练习与自学要求仅为学习线索；资料未提供考试范围或历年考频。
 * 创新章复用基础实验并说明简化边界，设计结果不替代完整工程校核。
 */
export const chapters: Chapter[] = [
  ...introductoryChapters,
  ...mechanismChapters,
  ...connectionChapters,
  ...screwChapters,
  ...transmissionChapters,
  ...supportChapters,
  ...couplingChapters,
  ...innovationChapters,
]

/** 返回按课程顺序排列的全部题目；ID使用章节前缀，不依赖计算引擎。 */
export function allQuestions(): Question[] {
  return chapters.flatMap((chapter) => chapter.questions)
}
