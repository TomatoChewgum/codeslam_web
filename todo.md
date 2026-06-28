## GitHub Pages 知识库重构任务清单

- [x] 初始化 Docusaurus 站点并配置 GitHub Pages 发布基础参数
- [x] 建立 books 目录规范与 book.config.json 的读取及排序机制
- [x] 定制主题布局与样式，贴近目标站风格
- [x] 实现后台编辑页（Markdown编辑、预览、保存）
- [x] 实现前端直连 GitHub API 上传与更新流程
- [x] 生成独立的交互式实施报告页面并记录过程结果

## 本轮样式对齐任务

- [x] 调整 Book 页面主题贴近目标文档站（导航、侧栏、正文排版）
- [x] 本地构建验证并输出使用说明

## 极简文档站观感（对齐参考站风格）

- [x] 文档路由隐藏大页脚、精简顶栏与全局排版（独立实现，非复制第三方资源）

## 本轮内容补充

- [x] 为 Book 增加长文本示例内容用于样式对比

## 抓取与对齐任务

- [x] 抓取目标站公开文本与目录信息
- [x] 生成 books 内容骨架与章节文档
- [x] 生成来源映射与抓取过程记录

## 本轮样式微调（对照截图）

- [x] 隐藏文档顶部路径（breadcrumbs）
- [x] 一级目录分组增加浅灰分隔线
- [x] 左侧激活项增加蓝色虚线定位标识

## 侧栏显示文内 h2（对齐 Tdx 行为）

- [x] 当前文档存在 h2 时，在左侧该文章下展示 h2 子导航

## 修复：h2 下划线与侧栏子导航未生效

- [x] 修正正文 h2 选择器（MDX 内容非 `theme-doc-markdown` 直接子节点）
- [x] 使用 `useLayoutEffect` 同步 TOC，并加强路径与 `level` 匹配

## 侧栏 h2 子导航样式

- [x] 子目录项不使用蓝色虚线、文字与普通目录同色（灰）

## 侧栏 h2 滚动定位与高亮

- [x] 滚动时计算当前所在 h2，子链项使用与 `menu__link--active` 一致的浅蓝底 + 深蓝字
- [x] 滚动算法与右侧 TOC（`useTOCHighlight` / `getActiveAnchor`）一致，避免「下一节 h2 在视口下方时仍高亮上一节」

## 侧栏分组箭头

- [x] 收起时箭头朝右，展开时朝下（统一 `sublist` / `caret` 伪元素）

## 文档阅读宽度

- [x] 文章顶栏「居中 / 全宽」切换：侧栏 + 正文 + TOC 整体居中留白或铺满（偏好存 localStorage）

## 正文代码块（VS Code 风格）

- [x] Prism 使用 `prism-react-renderer` 内置 `vsDark`；顶栏显示 `title` 或语言名
- [x] 行号 / 标题 / 高亮等写法与 [官方代码块文档](https://www.docusaurus.io/zh-CN/docs/markdown-features/code-blocks) 一致；`additionalLanguages` 含 java、csharp、php 等
