import React, {useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import useIsBrowser from '@docusaurus/useIsBrowser';
import {useDocSidebarItemsExpandedState} from '@docusaurus/plugin-content-docs/client';
import {useKbUiMode} from '@site/src/context/KbUiModeContext';
import {
  createSection,
  deleteBook,
  getTree,
  renameBook,
  reorder,
} from '@site/src/lib/kbApiClient';
import {useSidebarDrag} from '@site/src/context/SidebarDragContext';
import rowStyles from '@site/src/components/sidebarSectionRow.module.css';
import {stopSidebarRowPointer} from '@site/src/lib/sidebarRowPointerGuard';
import {dispatchRefreshBooksSidebar} from '@site/src/lib/useBooksSidebarTreeSync';
import {removeBookOverridesBySlugs} from '@site/src/lib/kbLocalStore';
import styles from './SidebarSectionActions.module.css';

function useClickOutside(ref, onOutside) {
  useEffect(() => {
    function handler(e) {
      if (!ref.current || ref.current.contains(e.target)) return;
      onOutside();
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [ref, onOutside]);
}

function slugifySectionDir(s) {
  return s
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-|-$/g, '');
}

export default function SidebarBookActions({bookSlug, displayTitle}) {
  const {isEdit} = useKbUiMode();
  const {setExpandedItem} = useDocSidebarItemsExpandedState();
  const dragCtx = useSidebarDrag();
  const isBrowser = useIsBrowser();
  const wrapRef = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [newSectionOpen, setNewSectionOpen] = useState(false);
  const [renameValue, setRenameValue] = useState(displayTitle);
  const [newSectionSlug, setNewSectionSlug] = useState('');

  useEffect(() => {
    setRenameValue(displayTitle);
  }, [displayTitle]);

  useClickOutside(wrapRef, () => {
    setMenuOpen(false);
  });

  if (!isEdit) {
    return null;
  }

  const moveBook = async (dir) => {
    setExpandedItem(null);
    if (dragCtx?.moveBook) {
      return dragCtx.moveBook(bookSlug, dir);
    }
    try {
      const data = await getTree();
      const ids = (data.books || []).map((b) => b.slug);
      const from = ids.indexOf(bookSlug);
      const to = from + dir;
      if (from < 0 || to < 0 || to >= ids.length) return;
      ids.splice(to, 0, ids.splice(from, 1)[0]);
      await reorder({type: 'books', ids});
      setMenuOpen(false);
    } catch (e) {
      window.alert(e.message || '排序失败');
    }
  };

  const applyRename = async () => {
    try {
      await renameBook(bookSlug, renameValue.trim() || displayTitle);
      setRenameOpen(false);
      setMenuOpen(false);
    } catch (e) {
      window.alert(e.message || '重命名失败');
    }
  };

  const applyDeleteBook = async () => {
    if (!window.confirm(`确定删除专栏「${displayTitle}」？`)) return;
    try {
      const currentPath = String(window.location?.pathname || '');
      const inDeletedBook =
        currentPath.includes(`/books/${bookSlug}/`) || currentPath.endsWith(`/books/${bookSlug}`);
      await deleteBook(bookSlug);
      removeBookOverridesBySlugs([bookSlug]);
      setMenuOpen(false);
      const data = await getTree();
      dispatchRefreshBooksSidebar({books: data.books || []});
      // 若当前正在被删专栏内，基于最新树跳到可用文档（无则回站点根），避免路由历史态错位
      if (inDeletedBook) {
        const books = data.books || [];
        let target = '/';
        for (const b of books) {
          for (const s of b.sections || []) {
            const first = (s.docs || [])[0];
            if (first?.id) {
              target = `/books/${first.id}`;
              break;
            }
          }
          if (target !== '/') break;
        }
        window.location.assign(target);
      }
    } catch (e) {
      window.alert(e.message || '删除失败');
    }
  };

  const confirmNewSection = async () => {
    const slug = slugifySectionDir(newSectionSlug);
    if (!slug) {
      window.alert('请填写有效的分类目录名（小写、数字、连字符）');
      return;
    }
    try {
      await createSection({bookSlug, sectionSlug: slug, title: slug});
      setNewSectionOpen(false);
      setNewSectionSlug('');
      window.dispatchEvent(
        new CustomEvent('codeslam-refresh-book-sections', {detail: {bookSlug}}),
      );
    } catch (e) {
      window.alert(e.message || '新建分类失败');
    }
  };

  return (
    <div className={styles.wrap} ref={wrapRef} data-codeslam-sidebar-actions>
      <div
        className={rowStyles.sectionActions}
        onPointerDown={stopSidebarRowPointer}
        onMouseDown={stopSidebarRowPointer}>
        <button
          type="button"
          className={styles.iconBtn}
          aria-label="专栏上移"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            moveBook(-1);
          }}>
          ↑
        </button>
        <button
          type="button"
          className={styles.iconBtn}
          aria-label="专栏下移"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            moveBook(1);
          }}>
          ↓
        </button>
        <button
          type="button"
          className={styles.iconBtn}
          aria-label="专栏菜单"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setMenuOpen((v) => !v);
          }}>
          ⋯
        </button>
        <button
          type="button"
          className={styles.iconBtn}
          aria-label="新建分类"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setMenuOpen(false);
            setNewSectionOpen(true);
          }}>
          +
        </button>
      </div>
      {menuOpen ? (
        <div className={styles.menu} role="menu">
          <button
            type="button"
            className={styles.menuItem}
            onClick={() => {
              setRenameValue(displayTitle);
              setRenameOpen(true);
              setMenuOpen(false);
            }}>
            重命名
          </button>
          <button type="button" className={styles.menuItemDanger} onClick={applyDeleteBook}>
            删除专栏
          </button>
        </div>
      ) : null}
      {renameOpen && isBrowser
        ? createPortal(
            <div
              className={styles.modalBackdrop}
              role="presentation"
              onClick={() => setRenameOpen(false)}>
              <div className={styles.modal} onClick={(e) => e.stopPropagation()} role="dialog">
                <div className={styles.modalHead}>
                  <span>编辑专栏名称</span>
                  <button type="button" className={styles.modalClose} onClick={() => setRenameOpen(false)}>
                    ×
                  </button>
                </div>
                <div className={styles.modalBody}>
                  <label htmlFor={`book-rename-${bookSlug}`}>显示名称</label>
                  <input
                    id={`book-rename-${bookSlug}`}
                    className={styles.modalInput}
                    value={renameValue}
                    onChange={(e) => setRenameValue(e.target.value)}
                  />
                </div>
                <div className={styles.modalFoot}>
                  <button type="button" className={styles.modalBtn} onClick={() => setRenameOpen(false)}>
                    取消
                  </button>
                  <button type="button" className={styles.modalBtnPrimary} onClick={applyRename}>
                    确定
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
      {newSectionOpen && isBrowser
        ? createPortal(
            <div
              className={styles.modalBackdrop}
              role="presentation"
              onClick={() => setNewSectionOpen(false)}>
              <div className={styles.modal} onClick={(e) => e.stopPropagation()} role="dialog">
                <div className={styles.modalHead}>
                  <span>新建分类</span>
                  <button type="button" className={styles.modalClose} onClick={() => setNewSectionOpen(false)}>
                    ×
                  </button>
                </div>
                <div className={styles.modalBody}>
                  <label htmlFor={`new-sec-slug-${bookSlug}`}>分类目录名（如 intro、faq）</label>
                  <input
                    id={`new-sec-slug-${bookSlug}`}
                    className={styles.modalInput}
                    placeholder="my-section"
                    value={newSectionSlug}
                    onChange={(e) => setNewSectionSlug(e.target.value)}
                  />
                  <p className={styles.hintInline}>
                    将在当前专栏下创建分类目录与 `book.config.json`。
                  </p>
                </div>
                <div className={styles.modalFoot}>
                  <button type="button" className={styles.modalBtn} onClick={() => setNewSectionOpen(false)}>
                    取消
                  </button>
                  <button type="button" className={styles.modalBtnPrimary} onClick={confirmNewSection}>
                    创建分类
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
