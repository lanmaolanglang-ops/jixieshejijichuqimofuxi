---
name: 机理 · 机械设计基础
description: 看见运动，理解设计。
colors:
  primary: "#15796b"
  canvas: "#fbfcfa"
  background: "#f5f7f6"
  surface: "#ffffff"
  rail: "#edf2ef"
  ink: "#20352f"
  secondary-text: "#687a72"
  border: "#dde5df"
  input-part: "#ba7b40"
  output-part: "#218e83"
  force: "#c45d4a"
  reference: "#9baca2"
  diagram-blue: "#5d849c"
typography:
  heading:
    fontFamily: "Noto Sans SC Variable, Microsoft YaHei, sans-serif"
    fontSize: "30px"
    fontWeight: 650
    lineHeight: 1.4
    letterSpacing: "-0.035em"
  body:
    fontFamily: "Noto Sans SC Variable, Microsoft YaHei, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.65
  label:
    fontFamily: "Noto Sans SC Variable, Microsoft YaHei, sans-serif"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: 1.6
rounded:
  control: "6px"
  button: "7px"
  experiment: "10px"
spacing:
  compact: "8px"
  related: "16px"
  section: "34px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "#ffffff"
    rounded: "{rounded.button}"
    padding: "10px 18px"
  button-outline:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.button}"
    padding: "10px 18px"
---

# Design System: 机理

## Overview

机械图是学习主体，标准网页导航、参数、公式和解题步骤围绕它组织。界面借科技馆互动说明的直接观察尺度，使用双色工程图版的清晰语义。主色承担学习位置、主操作和正确反馈，主动与从动件、载荷、参考线各有固定角色。

轻量边框组织工作区，正文和公式保持可读。动画由几何和计算关系驱动，控制包含暂停、逐帧、角度、倍率、重置与细节放大。

## Colors

主色#15796b用于当前章节、播放和学习操作；主动件铜橙#ba7b40、从动件青绿#218e83、力箭头#c45d4a、参考尺寸#9baca2。构件同时有文字/符号，不仅依赖颜色识别。

浅色对应教室和桌面学习；深色用于夜间复习，实际深色令牌在src/theme.css，保留相同机械语义。深色背景#131f1c，表面#1b2a25，文字#dfebe2，主操作#69baa1。主色面上的文字统一使用--on-accent：浅色#fff，深色#112c22；深色常态主操作文字对比度约6.49:1。

## Typography

使用本地打包Noto Sans SC可变字体及中文系统回退。主标题30px，窄屏26px；章节小标题20px；操作标签10—13px；长篇讲解11—14px。SVG以800×440逻辑坐标绘制，主要标注12—18逻辑像素；小屏可放大画布查看。数值使用tabular-nums。数学表达式使用本地KaTeX及其字体。

## Layout

桌面固定228px课程栏，73px顶栏，内容左右34px留白；实验区为可伸缩图形与258px参数栏。850px以下课程栏变可收起抽屉；650px以下实验与参数纵向排列，参数两列。公式页采用公式/条件并排，例题采用步骤索引/当前推导，复习页为知识点行索引，模拟考试为独立作答版式。

## Elevation & Depth

默认用1px边框和色面区分层级。只有搜索浮层与放大实验区使用柔和投影。机械图的透明填色代表构件和剖面，避免光晕、装饰渐变与玻璃效果。

## Shapes

控件圆角4—7px，主实验外框10px。选中页签用下划线或完整色面；图中圆点表示铰链、三角支承表示机架约束、虚线表示参考或后平面、箭头表示力/运动方向，按图例解释。

## Components

- 课程导航：按教材章序、章节编号与主章专题组织，选中完整绿色面，完成/重点附符号。
- 参数：中文标签、单位、滑条与数值输入，范围文字，越界错误；类型切换隐藏无效参数。
- 实验画布：大幅程序化SVG、语义图例、可识别构件；控件统一在画布上下，细节放大在画布内滚动。
- 教学公式：公式、条件、单位、推导和误用同组展示。
- 分步例题：题设与已知先呈现，步骤依次展开，结果解释及图形对照，明确自编来源。
- 自测：四类题、提交后针对性反馈，错误进入本地错题本。
- 可访问状态：2px主色焦点，禁用透明度.45，按钮hover提升1px，尊重prefers-reduced-motion。

## Do's and Don'ts

- Do 使用一致的主动件、从动件、载荷和参考线颜色，同时给符号或文字。
- Do 让机械约束、参数、曲线和数值来自同一模型。
- Do 为小屏提供画布放大，避免强迫整页横向滚动。
- Don't 用无关装饰动画代替运动学或受力演示。
- Don't 把教学给定系数称为材料标准或真实工程合格结论。
- Don't 用相同卡片网格承载所有教学类型。
