import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import clsx from 'clsx';
import {useDoc} from '@docusaurus/plugin-content-docs/client';
import {usePluginData} from '@docusaurus/useGlobalData';
import {useLocation} from '@docusaurus/router';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import {marked} from 'marked';
import {useKbUiMode} from '@site/src/context/KbUiModeContext';
import {deleteDoc as deleteDocApi, getDoc, getTree, updateDoc} from '@site/src/lib/kbApiClient';
import {dispatchRefreshBooksSidebar} from '@site/src/lib/useBooksSidebarTreeSync';
import styles from './DocPageEditor.module.css';

function bodyAfterFrontMatter(md) {
  if (!md || !md.startsWith('---')) return md || '';
  const end = md.indexOf('\n---\n', 3);
  if (end === -1) return md;
  return md.slice(end + 4).replace(/^\n/, '');
}

function splitTitleBodyForSave(md) {
  if (!md || !md.startsWith('---\n')) {
    return {title: '未命名', body: md || ''};
  }
  const end = md.indexOf('\n---\n', 4);
  if (end === -1) {
    return {title: '未命名', body: md};
  }
  const block = md.slice(4, end);
  const body = md.slice(end + 5).replace(/^\n/, '');
  let title = '未命名';
  for (const line of block.split('\n')) {
    const m = line.match(/^title:\s*(.+)$/);
    if (m) {
      let t = m[1].trim();
      if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
        t = t.slice(1, -1);
      }
      title = t || title;
    }
  }
  return {title, body};
}

export default function DocPageEditor({children}) {
  const {isEdit} = useKbUiMode();
  const {metadata} = useDoc();
  const {siteConfig} = useDocusaurusContext();
  const location = useLocation();
  const kbGlobal = usePluginData('books-global-data-plugin', 'default');
  const builtInMarkdown = kbGlobal?.docMarkdownById?.[metadata.id];

  const docId = metadata.id;
  const [open, setOpen] = useState(false);
  const [md, setMd] = useState('');
  const [loadedSource, setLoadedSource] = useState(false);
  const [status, setStatus] = useState('');
  const saveTimer = useRef(null);

  const previewHtml = useMemo(() => {
    try {
      return marked.parse(bodyAfterFrontMatter(md));
    } catch {
      return '<p>预览解析失败</p>';
    }
  }, [md]);

  const loadInitial = useCallback(async () => {
    try {
      const remote = await getDoc(docId);
      if (remote?.content) {
        setMd(remote.content);
        setStatus('已从本地服务加载');
        setLoadedSource(true);
        return;
      }
    } catch {
      /* fall through */
    }
    if (typeof builtInMarkdown === 'string' && builtInMarkdown.length > 0) {
      setMd(builtInMarkdown);
      setStatus('已加载构建中的正文');
      setLoadedSource(true);
      return;
    }
    setMd(
      `---\ntitle: ${metadata.title || '未命名'}\nsidebar_position: 99\n---\n\n# ${metadata.title || '未命名'}\n\n`,
    );
    setStatus('未找到远程正文，已给出模板（请确认已启动 kb:api）');
    setLoadedSource(true);
  }, [builtInMarkdown, docId, metadata.title]);

  useEffect(() => {
    if (!open) return;
    if (loadedSource) return;
    loadInitial();
  }, [open, loadedSource, loadInitial]);

  useEffect(() => {
    setOpen(false);
    setLoadedSource(false);
    setMd('');
    setStatus('');
  }, [docId]);

  useEffect(() => {
    if (!isEdit) {
      setOpen(false);
    }
  }, [isEdit]);

  useEffect(() => {
    if (!isEdit) return;
    const sp = new URLSearchParams(location.search);
    if (sp.get('edit') === '1') {
      setOpen(true);
    }
  }, [location.search, isEdit]);

  const flushSave = useCallback(async () => {
    if (!md) return;
    const {title, body} = splitTitleBodyForSave(md);
    try {
      await updateDoc({id: docId, title, body});
      setStatus('已保存到本地文件');
    } catch (e) {
      setStatus(`保存失败：${e.message || e}`);
    }
  }, [docId, md]);

  useEffect(() => {
    if (!open || !md) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      flushSave();
    }, 900);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [md, open, flushSave]);

  const downloadMd = () => {
    const blob = new Blob([md], {type: 'text/markdown;charset=utf-8'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${docId.replace(/\//g, '_')}.md`;
    a.click();
    URL.revokeObjectURL(a.href);
    setStatus('已下载 Markdown');
  };

  const removeDoc = async () => {
    if (!window.confirm('确定从本地删除该文档吗？')) return;
    try {
      const [bookSlug, sectionSlug] = String(docId || '').split('/');
      await deleteDocApi(docId);
      const data = await getTree();
      dispatchRefreshBooksSidebar({books: data.books || []});
      window.dispatchEvent(
        new CustomEvent('codeslam-refresh-book-sections', {detail: {bookSlug, sectionSlug}}),
      );
      setOpen(false);
      const book = (data.books || []).find((b) => b.slug === bookSlug);
      const section = (book?.sections || []).find((s) => s.slug === sectionSlug);
      const sameSectionFirst = (section?.docs || [])[0]?.id;
      let fallbackId = sameSectionFirst || null;
      if (!fallbackId) {
        for (const s of book?.sections || []) {
          const first = (s.docs || [])[0];
          if (first?.id) {
            fallbackId = first.id;
            break;
          }
        }
      }
      if (!fallbackId) {
        for (const b of data.books || []) {
          for (const s of b.sections || []) {
            const first = (s.docs || [])[0];
            if (first?.id) {
              fallbackId = first.id;
              break;
            }
          }
          if (fallbackId) break;
        }
      }
      window.location.assign(fallbackId ? `/books/${fallbackId}` : '/');
    } catch (e) {
      window.alert(e.message || '删除失败');
    }
  };

  const closeEditor = () => {
    setOpen(false);
    flushSave();
  };

  return (
    <div className={styles.wrap}>
      {isEdit ? (
        <button type="button" className={styles.fabEdit} onClick={() => setOpen((v) => !v)}>
          {open ? '阅读' : '编辑'}
        </button>
      ) : null}
      {open ? (
        <>
          <div
            className={clsx('theme-doc-markdown', 'markdown', styles.livePreview)}
            dangerouslySetInnerHTML={{__html: previewHtml}}
          />
          <div className={styles.editorDock}>
            <div className={styles.dockTop}>
              <span className={styles.status}>{status}</span>
              <div className={styles.overlayActions}>
                <button type="button" className={styles.btn} onClick={downloadMd}>
                  下载 .md
                </button>
                <button type="button" className={styles.btn} onClick={removeDoc}>
                  删除文档
                </button>
                <button type="button" className={styles.btnPrimary} onClick={closeEditor}>
                  完成
                </button>
              </div>
            </div>
            <textarea
              className={styles.dockTextarea}
              value={md}
              onChange={(e) => setMd(e.target.value)}
              spellCheck={false}
              aria-label="Markdown 源码"
            />
          </div>
        </>
      ) : (
        children
      )}
    </div>
  );
}
