# 项目协作约定

本目录原始 PDF/PPT/DOC/TXT 为用户课程资料，禁止修改、覆盖或删除。中间提取产物放会话 scratch，项目实现放 src，验证放 tests。

- 产品：中文机械设计基础交互学习平台，以陶平《机械设计基础》第2版和实际课件为依据。
- 章序按教材，原课件/教材不一致时双标来源；新增教学例题明确标注「教学自编」。不得伪造历年考试分布。
- 核心计算放 src/engine；UI 与纯计算分离，SVG为机械制图主要工具。角度接口与单位必须明确。
- 新增或修改计算需 Vitest 测试，运动学检查几何约束，力学检查平衡，例题独立核算。
- 计算简化和系数选择须在界面展示，设计结果用于课程教学，不替代完整工程校核。
- 使用 npm run dev / npm run build / npm test / npm run test:e2e。所有资源本地打包，不引入运行期付费服务。
- 维护 COURSE_MAP.md、DEVELOPMENT_PLAN.md、PROGRESS.md、VALIDATION_REPORT.md，完成情况仅以实际检查为准。
- 小改动使用 Edit，新文件使用 Write；保留用户无关变更。

动画与轨迹的四杆接口采用src/engine/course.ts（固定有向侧装配分支），src/engine/index.ts保留基础交点解；不得逐帧按全局高度切换装配支路。斜齿轮廓采用visualGeometry.ts，端面齿距与法向齿高分别处理。
