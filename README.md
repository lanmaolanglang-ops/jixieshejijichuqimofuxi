# 机理 · 机械设计基础交互学习平台

依据陶平《机械设计基础》第2版与本目录实际课件开发的中文机械学习实验室。主线18章、键销/螺旋传动/滑动轴承3个专题，共21学习页，含67组公式、21个教学自编例题（112步）、63条易错辨析及95题。所有课程资源本地提供，无登录、付费API或运行期网络字体。

## 直接使用

需要 Node.js 20.19+ 或22.12+，本机已安装Node 24。项目已带生产构建 `dist`，直接在本目录执行：

```powershell
npm start
```

打开 http://127.0.0.1:4173 。此命令只使用Node内置模块，使用已交付dist时无需安装开发依赖。端口被占用时可设置：

```powershell
$env:PORT = '4174'
npm start
```

验收结果见 `VALIDATION_REPORT.md`；运行 `npx playwright show-report reports/browser` 可查看最近一次浏览器验收报告及截图。

## 从 GitHub 克隆使用

仓库保存源码、课程原始资料和最终验收报告；`node_modules`、`dist`、`public/materials` 等可重新生成的内容不纳入版本管理。首次克隆后执行：

```powershell
git clone https://github.com/lanmaolanglang-ops/jixieshejijichuqimofuxi.git
cd jixieshejijichuqimofuxi
npm ci
npm run build
npm start
```

构建会从根目录课程原件生成资料副本并打包。随后打开 http://127.0.0.1:4173 。

## 开发、构建与验证

```powershell
npm ci
npm run dev
npm test
npm run build
npm run test:e2e
```

- `npm run dev`：Vite开发服务器，默认 http://127.0.0.1:5173 。
- `npm test`：Vitest计算、几何约束、平衡、单位、例题及课程数据验证。
- `npm run build`：TypeScript严格检查、生产打包、生成离线缓存。
- `npm run preview`：Vite生产预览；日常学习推荐 `npm start`。
- `npm run test:e2e`：Playwright启动生产版并验收，需先构建，当前使用本机Microsoft Edge。其他环境可安装Chromium并删除 `playwright.config.ts` 的 `channel:'msedge'`。
- Playwright的HTML报告保存在项目 `reports/browser`；检测到 `PI_SCRATCH_DIR` 时，临时trace和测试截图写入当前会话scratch，减少项目磁盘小文件写入；普通终端使用 `test-results`。应用和开发依赖不依赖这些临时文件。
- 首次安装若网络较慢，可使用 `npm ci --registry=https://registry.npmmirror.com`。

`predev`/`prebuild`将根目录PDF/PPT/DOC/TXT复制到 `public/materials`，不修改原件。构建将资料副本带入 `dist/materials`，字体与KaTeX资源在 `dist/assets`。为避免本机F盘反复删除大量小文件，构建采用覆盖输出；清理旧版本时只能删除生成目录dist，不删除原始课程文件。

## 学习流程

1. 选章观察机械演示。播放/暂停、2°逐帧、速度倍率、角度滑条和重置均可用；速度倍率作用于实际输入转速。高转速宜选择0.1×或暂停逐帧。
2. 调整参数，查看图内当前值与结果栏。连杆结果栏明确为60°参考构型，图内标明当前位形；无法闭合时不绘制假杆件。
3. 在“公式理解”查看适用条件、符号单位、推导与常见误用。
4. 在“典型例题”逐步展开。12个可直接匹配模型的例题支持载入参数；轴例题按步骤自动切换相应受力平面。其他题目按题设条件解答，不以不同系数的实验冒充同一题。
5. 完成四类即时自测，查看解释；错误进入错题本，回练答对后移除。
6. 考前复习提供章节/知识点索引、可打印公式速查、计算练习、易错点、收藏重点和学习记录。
7. 模拟考试随机抽取自编题；截止时间计时、到时交卷、会话恢复、结果保存。未提供实际考试大纲或试卷，不推断真实考试权重。

小屏可打开章节菜单，机械图支持“放大细节”并在画布内滚动，不需要放大整页。放大实验区可按Esc退出。深浅主题、控件焦点、键盘构件选择和减少动态效果设置均已适配。

## 离线和数据

生产版首次正常打开并完成缓存后，可以断网刷新、切章、计算、答题和复习。缓存只包含应用、公式、字体和图标，较大的PDF/PPT/DOC通过本地服务提供；即使没有互联网，只要本地服务在运行仍可访问资料。完整离线刷新已通过浏览器检查。

学习记录保存在当前浏览器的LocalStorage，考试中的作答保存在SessionStorage。更换浏览器或清除站点数据会影响记录，请在“考前复习→学习记录”导出JSON备份。导入采用合并，已有笔记/答案优先保留。实验参数/计算结果可导出JSON，机械图可导出SVG。

## 计算与来源边界

本平台用于课程理解，模型假设在各实验旁显示。渐开线根部过渡简化；斜齿/锥齿/蜗杆为注明的投影；凸轮为尖顶理论廓线；轴为单齿轮集中载荷两平面简支、跨内恒转矩教学模型；轴承e/X/Y为教学给定，派生轴向力按类型区分；带为无离心力开口平带，链为平均运动示意；Goodman线为教学扩展。设计参数不能替代完整工程校核。

教材章序和页码依据已核验目录。课件末页任务、章号差异和原稿疑点在应用“资料依据”及 `COURSE_MAP.md` 记录。例题和题库统一标为“教学自编”，不是历年考题。

## 项目结构与状态

- `src/engine`：纯计算与几何。
- `src/content`：课程、公式、分步例题、误区和题库。
- `src/components`：SVG实验、控件、教学与复习界面。
- `src/storage.ts`：版本化学习记录与判分。
- `tests`：实际浏览器验收。
- `COURSE_MAP.md`：课程矩阵与真实资料任务。
- `DEVELOPMENT_PLAN.md`、`PROGRESS.md`：架构、完成状态与恢复入口。
- `VALIDATION_REPORT.md`：实际检查结果与边界。
- `DESIGN.md`：界面与机械制图语义。

原始PDF/PPT/DOC/TXT是用户课程资料，禁止覆盖或删除。中间OCR产物在会话scratch，持久化核查结论已写入课程矩阵与应用。
