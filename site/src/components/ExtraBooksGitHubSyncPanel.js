import React, {useEffect, useMemo, useState} from 'react';
import {createPortal} from 'react-dom';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import useIsBrowser from '@docusaurus/useIsBrowser';
import {usePluginData} from '@docusaurus/useGlobalData';
import clsx from 'clsx';
import {useKbUiMode} from '@site/src/context/KbUiModeContext';
import {
  getLocalOnlyExtraBookEntries,
  removeExtraBooksBySlugs,
  useKbOverridesRev,
} from '@site/src/lib/kbLocalStore';
import {pushExtraBookScaffold} from '@site/src/lib/extraBookGithubSync';

import styles from './DocsSidebarToolbar.module.css';

const DEFAULT_BRANCH = 'master';
const TOKEN_KEY = 'codeslam_kb_github_pat';

export default function ExtraBooksGitHubSyncPanel() {
  const {isEdit} = useKbUiMode();
  const isBrowser = useIsBrowser();
  const {siteConfig} = useDocusaurusContext();
  const owner = siteConfig.organizationName;
  const repo = siteConfig.projectName;

  const pluginData = usePluginData('books-global-data-plugin', 'default') ?? {books: []};
  const kbRev = useKbOverridesRev();
  const entries = useMemo(
    () => getLocalOnlyExtraBookEntries(pluginData.books || []),
    [pluginData.books, kbRev],
  );

  const [syncOpen, setSyncOpen] = useState(false);
  const [token, setToken] = useState('');
  const [log, setLog] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (syncOpen && typeof window !== 'undefined') {
      setToken(localStorage.getItem(TOKEN_KEY) || '');
      setLog('');
    }
  }, [syncOpen]);

  const runSync = async () => {
    if (!token.trim()) {
      window.alert('请填写具有 repo 权限的 GitHub Personal Access Token');
      return;
    }
    if (entries.length === 0) return;
    setBusy(true);
    setLog('');
    const pushedSlugs = [];
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem(TOKEN_KEY, token.trim());
      }
      for (const e of entries) {
        setLog((l) => `${l}正在创建 ${e.slug} …\n`);
        await pushExtraBookScaffold({
          owner,
          repo,
          branch: DEFAULT_BRANCH,
          token: token.trim(),
          slug: e.slug,
          title: e.title,
        });
        pushedSlugs.push(e.slug);
        setLog((l) => `${l}  ✓ ${e.slug}\n`);
      }
      if (pushedSlugs.length > 0) {
        removeExtraBooksBySlugs(pushedSlugs);
      }
      setLog(
        (l) =>
          `${l}\n已全部写入分支 ${DEFAULT_BRANCH}。请等待 GitHub Pages 构建完成后刷新站点；正式侧栏将显示仓库中的目录。\n`,
      );
    } catch (err) {
      const msg = err?.message || String(err);
      setLog((l) => `${l}\n失败：${msg}\n`);
      if (pushedSlugs.length > 0) {
        removeExtraBooksBySlugs(pushedSlugs);
        setLog(
          (l) =>
            `${l}\n已成功创建 ${pushedSlugs.length} 个专栏，已从本机列表移除；请修复错误后单独处理未完成的项。\n`,
        );
      }
    } finally {
      setBusy(false);
    }
  };

  if (!isEdit) {
    return null;
  }

  const modal =
    syncOpen && isBrowser ? (
      <div
        className={styles.modalBackdrop}
        role="presentation"
        onClick={() => !busy && setSyncOpen(false)}>
        <div
          className={clsx(styles.modal, styles.modalWide)}
          onClick={(e) => e.stopPropagation()}
          role="dialog">
          <div className={styles.modalHead}>
            <span>同步本机专栏到 GitHub</span>
            <button
              type="button"
              className={styles.modalClose}
              disabled={busy}
              onClick={() => setSyncOpen(false)}>
              ×
            </button>
          </div>
          <div className={styles.modalBody}>
            <p className={styles.hint} style={{marginTop: 0}}>
              将下列本机专栏一次性写入仓库 <code>site/books/&lt;slug&gt;/</code>（含{' '}
              <code>book.config.json</code>、入门分类与首页 <code>overview.md</code>）。推送成功后会从本机列表移除；站点需重新构建后才能在正式侧栏看到。
            </p>
            {entries.length > 0 ? (
              <ul className={styles.syncList}>
                {entries.map((e) => (
                  <li key={e.slug}>
                    <strong>{e.title}</strong>（<code>{e.slug}</code>）
                  </li>
                ))}
              </ul>
            ) : (
              <p className={styles.hint}>当前没有待同步的本机专栏。</p>
            )}
            <label htmlFor="codeslam-kb-sync-token">GitHub Token（repo 权限）</label>
            <input
              id="codeslam-kb-sync-token"
              className={styles.modalInput}
              type="password"
              autoComplete="off"
              placeholder="ghp_…"
              value={token}
              onChange={(e) => setToken(e.target.value)}
            />
            {log ? <pre className={styles.syncLog}>{log}</pre> : null}
          </div>
          <div className={styles.modalFoot}>
            <button
              type="button"
              className={styles.modalBtn}
              disabled={busy}
              onClick={() => setSyncOpen(false)}>
              关闭
            </button>
            <button
              type="button"
              className={styles.modalBtnPrimary}
              disabled={busy || entries.length === 0}
              onClick={runSync}>
              {busy ? '推送中…' : '开始推送'}
            </button>
          </div>
        </div>
      </div>
    ) : null;

  return (
    <>
      <button
        type="button"
        className={styles.syncBtn}
        disabled={entries.length === 0}
        title={entries.length === 0 ? '请先用「新建专栏」添加' : '将本机专栏写入仓库'}
        onClick={() => setSyncOpen(true)}>
        同步到 GitHub
      </button>
      {modal ? createPortal(modal, document.body) : null}
    </>
  );
}
