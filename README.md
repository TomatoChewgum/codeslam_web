# GitHub Pages 知识库（Docusaurus 版）

本项目在 `site/` 目录下提供静态文档站，支持：

- 多 Book 文档结构（每个目录一个 Book）
- 类似文档中心的左侧目录 + 右侧正文布局
- 首页专栏与文章列表浏览

## 目录约定

- `site/books/<bookSlug>/book.config.json`：Book 配置（标题、顺序）
- `site/books/<bookSlug>/*.md`：Book 文档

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

推送到 `master` 分支后，GitHub Actions 会自动构建并部署到 Pages。

## 写文章

在 `site/books/` 下新增或修改 Markdown 文件，提交并 push 即可更新线上站点。
