import React, {useEffect, useState} from 'react';
import {createPortal} from 'react-dom';
import useIsBrowser from '@docusaurus/useIsBrowser';
import {useKbUiMode} from '@site/src/context/KbUiModeContext';
import {createBook, getTree} from '@site/src/lib/kbApiClient';
import {dispatchRefreshBooksSidebar} from '@site/src/lib/useBooksSidebarTreeSync';
import styles from './DocsSidebarToolbar.module.css';

function slugifyBookDir(s) {
  return s
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-|-$/g, '');
}

export default function DocsSidebarToolbar() {
  const {isEdit} = useKbUiMode();
  const isBrowser = useIsBrowser();
  const [open, setOpen] = useState(false);
  const [slug, setSlug] = useState('');
  const [title, setTitle] = useState('');

  useEffect(() => {
    if (open) {
      setSlug('');
      setTitle('');
    }
  }, [open]);

  const confirm = async () => {
    const s = slugifyBookDir(slug);
    const t = title.trim() || s || '新专栏';
    if (!s) {
      window.alert('请填写有效的目录名（英文小写、数字、连字符）');
      return;
    }
    try {
      await createBook({slug: s, title: t});
      const data = await getTree();
      setOpen(false);
      dispatchRefreshBooksSidebar({books: data.books || []});
    } catch (e) {
      window.alert(e.message || '创建失败');
    }
  };

  const modal =
    open && isBrowser ? (
      <div
        className={styles.modalBackdrop}
        role="presentation"
        onClick={() => setOpen(false)}>
        <div className={styles.modal} onClick={(e) => e.stopPropagation()} role="dialog">
          <div className={styles.modalHead}>
            <span>新建专栏</span>
            <button type="button" className={styles.modalClose} onClick={() => setOpen(false)}>
              ×
            </button>
          </div>
          <div className={styles.modalBody}>
            <label htmlFor="docs-sidebar-new-book-slug">目录名（仓库路径，如 my-book）</label>
            <input
              id="docs-sidebar-new-book-slug"
              className={styles.modalInput}
              placeholder="my-new-column"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
            />
            <label htmlFor="docs-sidebar-new-book-title">显示名称</label>
            <input
              id="docs-sidebar-new-book-title"
              className={styles.modalInput}
              placeholder="我的新专栏"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <p className={styles.hint}>创建后会通过本地服务写入 books 目录，侧栏会从接口自动刷新。</p>
          </div>
          <div className={styles.modalFoot}>
            <button type="button" className={styles.modalBtn} onClick={() => setOpen(false)}>
              取消
            </button>
            <button type="button" className={styles.modalBtnPrimary} onClick={confirm}>
              确定
            </button>
          </div>
        </div>
      </div>
    ) : null;

  if (!isEdit) {
    return null;
  }

  return (
    <>
      <div className={styles.toolbar}>
        <div className={styles.toolbarRow}>
          <button type="button" className={styles.newBookBtn} onClick={() => setOpen(true)}>
            + 新建专栏
          </button>
        </div>
      </div>
      {modal ? createPortal(modal, document.body) : null}
    </>
  );
}
