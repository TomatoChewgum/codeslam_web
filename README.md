# GitHub Pages 知识库（Docusaurus 版）

本项目已新增 `site/` 子目录，作为新的知识库主站，支持：

- 多 Book 文档结构（每个目录一个 Book）
- 类似文档中心的左侧目录 + 右侧正文布局
- `/admin` 后台编辑与 Markdown 预览
- 前端直连 GitHub API 上传 Markdown

## 目录约定

- `site/books/<bookSlug>/book.config.json`：Book 配置（标题、顺序）
- `site/books/<bookSlug>/*.md`：Book 文档
- `site/src/pages/admin.js`：后台编辑页
- `site/static/reports/implementation-report.html`：交互式实施报告

## 本地运行

```bash
cd site
npm install
npm start
```

## 构建

```bash
cd site
npm run build
```

## 发布到 GitHub Pages

当前 `docusaurus.config.js` 已设置：

- `url`: `https://TomatoChewgum.github.io`
- `baseUrl`: `/codeslam_web/`
- `organizationName`: `TomatoChewgum`
- `projectName`: `codeslam_web`

你可以将 `site/build` 内容发布到 Pages 对应分支，或配置 GitHub Actions 自动部署。
