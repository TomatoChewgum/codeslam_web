import {upsertMarkdown} from './githubApi';

const BOOKS_PREFIX = 'site/books';

function overviewMarkdown() {
  return `---
title: 概览
sidebar_position: 1
---

# 概览

本专栏由站点「同步到 GitHub」创建。构建完成后将出现在正式侧栏；可继续撰写或调整目录结构。
`;
}

/**
 * 在仓库中创建一本新 book 的最小可构建结构（与 sidebars 自动扫描一致）
 */
export async function pushExtraBookScaffold({
  owner,
  repo,
  branch,
  token,
  slug,
  title,
}) {
  const displayTitle = (title || slug).trim() || slug;
  const files = [
    {
      path: `${BOOKS_PREFIX}/${slug}/book.config.json`,
      content:
        `${JSON.stringify(
          {
            title: displayTitle,
            order: 998,
            description: '',
            entry: `${slug}/intro/overview`,
          },
          null,
          2,
        )}\n`,
      message: `chore(books): add ${slug}/book.config.json`,
    },
    {
      path: `${BOOKS_PREFIX}/${slug}/intro/book.config.json`,
      content: `${JSON.stringify({title: '入门', order: 1}, null, 2)}\n`,
      message: `chore(books): add ${slug}/intro/book.config.json`,
    },
    {
      path: `${BOOKS_PREFIX}/${slug}/intro/overview.md`,
      content: overviewMarkdown(),
      message: `chore(books): add ${slug}/intro/overview.md`,
    },
  ];
  for (const f of files) {
    await upsertMarkdown({
      owner,
      repo,
      branch,
      token,
      path: f.path,
      content: f.content,
      message: f.message,
    });
  }
}
