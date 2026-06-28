import React, {useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import useIsBrowser from '@docusaurus/useIsBrowser';
import {useDocSidebarItemsExpandedState} from '@docusaurus/plugin-content-docs/client';
import {useKbUiMode} from '@site/src/context/KbUiModeContext';
import {deleteDoc, getTree, renameDoc, reorder} from '@site/src/lib/kbApiClient';
import {useSidebarDrag} from '@site/src/context/SidebarDragContext';
import rowStyles from '@site/src/components/sidebarSectionRow.module.css';
import {stopSidebarRowPointer} from '@site/src/lib/sidebarRowPointerGuard';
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

export default function SidebarDocActions({docId, displayTitle}) {
  const {isEdit} = useKbUiMode();
  const {setExpandedItem} = useDocSidebarItemsExpandedState();
  const dragCtx = useSidebarDrag();
  const isBrowser = useIsBrowser();
  const wrapRef = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameValue, setRenameValue] = useState(displayTitle);

  useEffect(() => {
    setRenameValue(displayTitle);
  }, [displayTitle]);

  useClickOutside(wrapRef, () => setMenuOpen(false));

  if (!isEdit || !docId) {
    return null;
  }

  const moveDoc = async (dir) => {
    setExpandedItem(null);
    if (dragCtx?.moveDoc) {
      return dragCtx.moveDoc(docId, dir);
    }
    const [bookSlug, sectionSlug] = docId.split('/');
    try {
      const data = await getTree();
      const book = (data.books || []).find((b) => b.slug === bookSlug);
      const section = (book?.sections || []).find((s) => s.slug === sectionSlug);
      const ids = (section?.docs || []).map((d) => d.id);
      const from = ids.indexOf(docId);
      const to = from + dir;
      if (from < 0 || to < 0 || to >= ids.length) return;
      ids.splice(to, 0, ids.splice(from, 1)[0]);
      await reorder({type: 'docs', ids});
      setMenuOpen(false);
    } catch (e) {
      window.alert(e.message || '排序失败');
    }
  };

  const applyRename = async () => {
    try {
      await renameDoc(docId, renameValue.trim() || displayTitle);
      setRenameOpen(false);
      setMenuOpen(false);
    } catch (e) {
      window.alert(e.message || '重命名失败');
    }
  };

  const applyDeleteDoc = async () => {
    if (!window.confirm(`确定删除文章「${displayTitle}」？`)) return;
    try {
      const [bookSlug, sectionSlug] = docId.split('/');
      const currentPath = String(window.location?.pathname || '');
      const inDeletedDocPath = currentPath.includes(`/books/${docId}`);
      await deleteDoc(docId);
      // 删除当前页文档后，按最新树选择仍存在的文档，避免基于历史态跳到 404
      if (inDeletedDocPath) {
        const data = await getTree();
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
      }
      // 触发分类树重拉；若该分类已空，侧栏将渲染空态提示而不是残留旧 doc link
      window.dispatchEvent(
        new CustomEvent('codeslam-refresh-book-sections', {detail: {bookSlug, sectionSlug}}),
      );
      setMenuOpen(false);
    } catch (e) {
      window.alert(e.message || '删除失败');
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
          aria-label="文章上移"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            moveDoc(-1);
          }}>
          ↑
        </button>
        <button
          type="button"
          className={styles.iconBtn}
          aria-label="文章下移"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            moveDoc(1);
          }}>
          ↓
        </button>
        <button
          type="button"
          className={styles.iconBtn}
          aria-label="文章菜单"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setMenuOpen((v) => !v);
          }}>
          ⋯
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
          <button type="button" className={styles.menuItemDanger} onClick={applyDeleteDoc}>
            删除文章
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
                  <span>编辑文章标题（侧栏显示）</span>
                  <button type="button" className={styles.modalClose} onClick={() => setRenameOpen(false)}>
                    ×
                  </button>
                </div>
                <div className={styles.modalBody}>
                  <label htmlFor={`doc-rename-${docId.replace(/\//g, '-')}`}>显示名称</label>
                  <input
                    id={`doc-rename-${docId.replace(/\//g, '-')}`}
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
    </div>
  );
}
