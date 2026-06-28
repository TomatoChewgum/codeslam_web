import React, {useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import useIsBrowser from '@docusaurus/useIsBrowser';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import {useHistory} from '@docusaurus/router';
import {useDocSidebarItemsExpandedState} from '@docusaurus/plugin-content-docs/client';
import {useKbUiMode} from '@site/src/context/KbUiModeContext';
import {
  createDoc,
  deleteSection,
  getTree,
  renameSection,
  reorder,
} from '@site/src/lib/kbApiClient';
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

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export default function SidebarSectionActions({bookSlug, sectionSlug, displayTitle}) {
  const {isEdit} = useKbUiMode();
  const {setExpandedItem} = useDocSidebarItemsExpandedState();
  const dragCtx = useSidebarDrag();
  const isBrowser = useIsBrowser();
  const history = useHistory();
  const {siteConfig} = useDocusaurusContext();
  const wrapRef = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [plusOpen, setPlusOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameValue, setRenameValue] = useState(displayTitle);

  useEffect(() => {
    setRenameValue(displayTitle);
  }, [displayTitle]);

  useClickOutside(wrapRef, () => {
    setMenuOpen(false);
    setPlusOpen(false);
  });

  if (!isEdit) {
    return null;
  }

  const moveSection = async (dir) => {
    setExpandedItem(null);
    if (dragCtx?.moveSection) {
      return dragCtx.moveSection(sectionSlug, dir);
    }
    try {
      const data = await getTree();
      const book = (data.books || []).find((b) => b.slug === bookSlug);
      const ids = (book?.sections || []).map((s) => s.slug);
      const from = ids.indexOf(sectionSlug);
      const to = from + dir;
      if (from < 0 || to < 0 || to >= ids.length) return;
      ids.splice(to, 0, ids.splice(from, 1)[0]);
      await reorder({type: 'sections', bookSlug, ids});
      setMenuOpen(false);
    } catch (e) {
      window.alert(e.message || '排序失败');
    }
  };

  const applyRename = async () => {
    try {
      await renameSection(bookSlug, sectionSlug, renameValue.trim() || displayTitle);
      setRenameOpen(false);
      setMenuOpen(false);
    } catch (e) {
      window.alert(e.message || '重命名失败');
    }
  };

  const applyDelete = async () => {
    if (!window.confirm(`确定删除分类「${displayTitle}」？`)) return;
    try {
      await deleteSection(bookSlug, sectionSlug);
      setMenuOpen(false);
    } catch (e) {
      window.alert(e.message || '删除失败');
    }
  };

  const createArticle = async () => {
    const slug = `article-${Date.now()}`;
    const base = siteConfig.baseUrl || '/';
    const prefix = base.endsWith('/') ? base : `${base}/`;
    try {
      const created = await createDoc({
        bookSlug,
        sectionSlug,
        slug,
        title: '未命名文档',
        body: '# 未命名文档\n\n在此编辑正文。\n',
      });
      const docId =
        typeof created?.id === 'string' && created.id
          ? created.id
          : `${bookSlug}/${sectionSlug}/${slug}`;
      const target = `${prefix}books/${docId}?edit=1`;
      // dev 下 docs 路由热更新有短暂延迟：过早 push 会先落到 404，再被 HMR 拉回
      // 这里直接等一小段时间，避免用户看到“页面不存在”闪烁。
      await sleep(1200);
      history.push(target);
    } catch (e) {
      window.alert(e.message || '创建文档失败');
    }
    setPlusOpen(false);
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
          aria-label="分类上移"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            moveSection(-1);
          }}>
          ↑
        </button>
        <button
          type="button"
          className={styles.iconBtn}
          aria-label="分类下移"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            moveSection(1);
          }}>
          ↓
        </button>
        <button
          type="button"
          className={styles.iconBtn}
          aria-label="分类菜单"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setMenuOpen((v) => !v);
            setPlusOpen(false);
          }}>
          ⋯
        </button>
        <div className={styles.plusWrap}>
          <button
            type="button"
            className={styles.iconBtn}
            aria-label="新增文章"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setPlusOpen((v) => !v);
              setMenuOpen(false);
            }}>
            +
          </button>
          {plusOpen ? (
            <div className={styles.menu} role="menu">
              <button type="button" className={styles.menuItem} onClick={createArticle}>
                新建文章
              </button>
            </div>
          ) : null}
        </div>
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
          <button type="button" className={styles.menuItemDanger} onClick={applyDelete}>
            删除分类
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
                  <span>编辑分类名称</span>
                  <button
                    type="button"
                    className={styles.modalClose}
                    onClick={() => setRenameOpen(false)}>
                    ×
                  </button>
                </div>
                <div className={styles.modalBody}>
                  <label htmlFor={`sec-rename-${bookSlug}-${sectionSlug}`}>显示名称</label>
                  <input
                    id={`sec-rename-${bookSlug}-${sectionSlug}`}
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
