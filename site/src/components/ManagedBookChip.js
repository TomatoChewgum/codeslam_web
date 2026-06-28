import React, {useEffect, useMemo, useRef, useState} from 'react';
import Link from '@docusaurus/Link';
import {useHistory} from '@docusaurus/router';
import {
  readKbOverrides,
  writeKbOverrides,
} from '@site/src/lib/kbLocalStore';
import styles from './ManagedBookChip.module.css';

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

export default function ManagedBookChip({book, docCards, onChanged}) {
  const history = useHistory();
  const wrapRef = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [plusOpen, setPlusOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameValue, setRenameValue] = useState(book.title);

  const sections = useMemo(() => {
    const m = new Map();
    for (const d of docCards || []) {
      if (d.bookSlug !== book.slug) continue;
      m.set(d.sectionSlug, d.sectionTitle || d.sectionSlug);
    }
    return [...m.entries()];
  }, [docCards, book.slug]);

  useClickOutside(wrapRef, () => {
    setMenuOpen(false);
    setPlusOpen(false);
  });

  const chipTo =
    book.entry != null && book.entry !== ''
      ? `/books/${book.entry}`
      : `/compose?book=${encodeURIComponent(book.slug)}`;

  const applyRename = () => {
    const o = readKbOverrides();
    o.bookTitles = o.bookTitles || {};
    o.bookTitles[book.slug] = renameValue.trim() || book.title;
    writeKbOverrides(o);
    setRenameOpen(false);
    setMenuOpen(false);
    onChanged();
  };

  const applyDelete = () => {
    if (!window.confirm(`确定从首页隐藏专栏「${book.title}」？（仅本机生效，可清缓存恢复）`)) return;
    const o = readKbOverrides();
    o.hiddenBookSlugs = [...new Set([...(o.hiddenBookSlugs || []), book.slug])];
    writeKbOverrides(o);
    setMenuOpen(false);
    onChanged();
  };

  return (
    <div className={styles.chipWrap} ref={wrapRef}>
      <Link className={styles.bookChip} to={chipTo}>
        {book.title}
      </Link>
      <div className={styles.actions}>
        <button
          type="button"
          className={styles.iconBtn}
          aria-label="专栏菜单"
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
            <div className={styles.sectionMenu} role="menu">
              {sections.length === 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    history.push(`/compose?book=${encodeURIComponent(book.slug)}`);
                    setPlusOpen(false);
                  }}>
                  默认撰写页…
                </button>
              ) : (
                sections.map(([slug, label]) => (
                  <button
                    key={slug}
                    type="button"
                    onClick={() => {
                      history.push(
                        `/compose?book=${encodeURIComponent(book.slug)}&section=${encodeURIComponent(slug)}`,
                      );
                      setPlusOpen(false);
                    }}>
                    在「{label}」下新建
                  </button>
                ))
              )}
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
              setRenameValue(book.title);
              setRenameOpen(true);
              setMenuOpen(false);
            }}>
            重命名
          </button>
          <button type="button" className={styles.menuItemDanger} onClick={applyDelete}>
            删除（本机隐藏）
          </button>
        </div>
      ) : null}
      {renameOpen ? (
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
              <label htmlFor={`rename-book-${book.slug}`}>显示名称</label>
              <input
                id={`rename-book-${book.slug}`}
                className={styles.modalInput}
                value={renameValue}
                onChange={(e) => setRenameValue(e.target.value)}
              />
            </div>
            <div className={styles.modalFoot}>
              <button type="button" className={styles.btn} onClick={() => setRenameOpen(false)}>
                取消
              </button>
              <button type="button" className={styles.btnPrimary} onClick={applyRename}>
                确定
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
