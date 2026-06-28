# 页内编辑与专栏管理 — 任务进度

## 步骤

- [x] 首页接入 `mergedBooks`；专栏 chip 为普通链接（管理控件在文档侧栏）
- [x] 移除导航「后台编辑」、删除 `admin` 页面
- [x] SSR 水合：专栏合并延后到 `useEffect` 后再读 `localStorage`
- [x] 更新实施报告文案（去除 `/admin` 描述）
- [x] `npm run build` 验证通过
- [x] 编辑页正文：构建期注入 `docMarkdownById`，避免 raw 404 时只剩标题模板；预览去掉 front matter 并强化代码块样式
- [x] 文档侧栏顶部「+ 新建专栏」；二级分类（如「SLAM 核心算法」）悬停 ⋯ / +

## 说明

本地专栏状态键：`codeslam_kb_overrides_v1`（`bookTitles` / `hiddenBookSlugs` / `extraBooks` / `sectionTitles` / `hiddenSectionKeys`）。
