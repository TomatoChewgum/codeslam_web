import React, {useEffect, useMemo, useState} from 'react';
import Layout from '@theme/Layout';
import clsx from 'clsx';
import {useLocation} from '@docusaurus/router';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import {marked} from 'marked';
import {docDraftKey, saveDocDraft} from '@site/src/lib/kbLocalStore';
import {upsertMarkdown} from '@site/src/lib/githubApi';
import styles from './compose.module.css';

const DEFAULT_BRANCH = 'master';
const BOOKS_PREFIX = 'site/books';

function slugifyFilename(s) {
  return (
    s
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9\u4e00-\u9fff]+/gi, '-')
      .replace(/^-|-$/g, '') || `article-${Date.now()}`
  );
}

export default function ComposePage() {
  const {siteConfig} = useDocusaurusContext();
  const {organizationName, projectName} = siteConfig;
  const location = useLocation();
  const params = useMemo(() => new URLSearchParams(location.search), [location.search]);

  const book = params.get('book') || 'slam-knowledge-base';
  const section = params.get('section') || 'slam-core';

  const [title, setTitle] = useState('无标题文章');
  const [fileSlug, setFileSlug] = useState(() => `untitled-${Date.now()}`);
  const safeSlug = slugifyFilename(fileSlug);
  const [body, setBody] = useState('# 无标题文章\n\n在此输入正文，左侧为 Markdown 源码，右侧实时预览。\n');
  const [status, setStatus] = useState('');
  const [showGh, setShowGh] = useState(false);
  const [ghToken, setGhToken] = useState('');
  const [ghBusy, setGhBusy] = useState(false);

  const docId = `${book}/${section}/${safeSlug}`;

  const fullMarkdown = useMemo(() => {
    const t = title.trim() || '无标题文章';
    return `---\ntitle: ${t}\nsidebar_position: 99\n---\n\n${body}`;
  }, [title, body]);

  const previewHtml = useMemo(() => {
    try {
      return marked.parse(body || '');
    } catch {
      return '<p>预览失败</p>';
    }
  }, [body]);

  useEffect(() => {
    const t = setTimeout(() => {
      saveDocDraft(docId, fullMarkdown);
      setStatus('已自动保存草稿到本地浏览器');
    }, 400);
    return () => clearTimeout(t);
  }, [fullMarkdown, docId]);

  const downloadMd = () => {
    const blob = new Blob([fullMarkdown], {type: 'text/markdown;charset=utf-8'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${safeSlug}.md`;
    a.click();
    URL.revokeObjectURL(a.href);
    setStatus('已下载，可将文件放入仓库对应目录后构建');
  };

  const pushGithub = async () => {
    if (!ghToken.trim()) {
      setStatus('请填写 Token');
      return;
    }
    setGhBusy(true);
    try {
      const path = `${BOOKS_PREFIX}/${docId}.md`;
      await upsertMarkdown({
        owner: organizationName,
        repo: projectName,
        branch: DEFAULT_BRANCH,
        token: ghToken.trim(),
        path,
        content: fullMarkdown,
        message: `docs: create ${docId}.md`,
      });
      setStatus('已创建/更新远程文件，构建站点后即可从侧边栏访问');
    } catch (e) {
      setStatus(`GitHub：${e.message}`);
    } finally {
      setGhBusy(false);
    }
  };

  return (
    <Layout title="撰写文章" description="新建 Markdown 草稿">
      <main className={clsx('codeslam-page-main', styles.composeMain)}>
        <div className={styles.page}>
          <header className={styles.head}>
            <h1 style={{fontSize: 22, margin: '0 0 8px'}}>撰写新文章</h1>
            <p className={styles.hint}>
              专栏目录：<code>{book}</code> / 分类：<code>{section}</code> · 本地草稿键{' '}
              <code>{docDraftKey(docId)}</code>
            </p>
          </header>
          <div className={styles.field}>
            <label htmlFor="compose-title">标题</label>
            <input
              id="compose-title"
              className={styles.input}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className={styles.field}>
            <label htmlFor="compose-slug">文件名（不含 .md，用于保存路径）</label>
            <input
              id="compose-slug"
              className={styles.input}
              value={fileSlug}
              onChange={(e) => setFileSlug(e.target.value)}
            />
          </div>
          <div className={styles.bar}>
            <span className={styles.status}>{status}</span>
            <button type="button" className={styles.btn} onClick={downloadMd}>
              下载 .md
            </button>
            <button type="button" className={styles.btn} onClick={() => setShowGh((s) => !s)}>
              同步 GitHub…
            </button>
          </div>
          {showGh ? (
            <div className={styles.ghRow}>
              <input
                className={styles.ghInput}
                type="password"
                autoComplete="off"
                placeholder="GitHub Personal Token"
                value={ghToken}
                onChange={(e) => setGhToken(e.target.value)}
              />
              <button type="button" className={styles.btnPrimary} disabled={ghBusy} onClick={pushGithub}>
                {ghBusy ? '提交中…' : '提交到仓库'}
              </button>
            </div>
          ) : null}
          <div className={styles.grid}>
            <textarea
              className={styles.textarea}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              spellCheck={false}
              aria-label="正文 Markdown"
            />
            <div className={styles.preview} dangerouslySetInnerHTML={{__html: previewHtml}} />
          </div>
        </div>
      </main>
    </Layout>
  );
}
