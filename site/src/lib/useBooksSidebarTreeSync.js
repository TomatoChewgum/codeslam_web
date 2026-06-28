import {useEffect, useMemo, useRef, useState} from 'react';
import {usePluginData} from '@docusaurus/useGlobalData';
import {getTree} from '@site/src/lib/kbApiClient';
import {
  buildBooksSidebarFromTree,
  mergeDocsTopSidebarWithPluginBooks,
  listSortedSectionSlugsUnderBookCategory,
} from '@site/src/lib/sidebarFromTree';
import {findFirstDocId, parseBookSlugFromDocId} from '@site/src/lib/sidebarMeta';

export const REFRESH_BOOKS_SIDEBAR_EVENT = 'codeslam-refresh-books-sidebar';

/** @param {{ books?: unknown[] }} [detail] 若传入 `books` 则侧栏不再二次请求 getTree（更可靠） */
export function dispatchRefreshBooksSidebar(detail = {}) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(REFRESH_BOOKS_SIDEBAR_EVENT, {detail}));
  }
}

/** 与 Desktop Content 同步逻辑一致：含无子文档的专栏及空分类（子级 slug 变化会更新 key） */
export function sidebarBooksStructureKey(sidebar) {
  const lines = [];
  for (const it of sidebar || []) {
    if (it.type !== 'category') continue;
    const bookSlug =
      (it.customProps?.codeslamBookSlug && String(it.customProps.codeslamBookSlug)) ||
      parseBookSlugFromDocId(findFirstDocId(it.items));
    if (!bookSlug) continue;
    const secs = listSortedSectionSlugsUnderBookCategory(it);
    lines.push(secs.length ? `${bookSlug}\t${secs.join(',')}` : bookSlug);
  }
  return lines.sort().join('\0');
}

/** 顶层 books 侧栏：随 props 结构集合同步；监听事件从 /api/tree 拉取 */
export function useBooksSidebarLiveState(sidebar) {
  const pluginData = usePluginData('books-global-data-plugin', 'default') ?? {books: []};
  const pluginBooks = pluginData.books || [];
  const mergedFromProps = useMemo(
    () => mergeDocsTopSidebarWithPluginBooks(sidebar, pluginBooks),
    [sidebar, pluginBooks],
  );
  const structureKey = useMemo(() => sidebarBooksStructureKey(mergedFromProps), [mergedFromProps]);
  const [items, setItems] = useState(mergedFromProps);
  const mergedRef = useRef(mergedFromProps);
  mergedRef.current = mergedFromProps;
  useEffect(() => {
    setItems(mergedRef.current);
  }, [structureKey]);
  useEffect(() => {
    const fn = async (e) => {
      try {
        let books = e?.detail?.books;
        if (!Array.isArray(books)) {
          const data = await getTree();
          books = data.books;
        }
        setItems(buildBooksSidebarFromTree(books || []));
      } catch (err) {
        // 未启动 kb:api 或混合内容拦截时此前会静默失败，用户看不到新专栏
        if (typeof console !== 'undefined' && console.warn) {
          console.warn('[codeslam] 侧栏同步 /api/tree 失败:', err?.message || err);
        }
      }
    };
    window.addEventListener(REFRESH_BOOKS_SIDEBAR_EVENT, fn);
    return () => window.removeEventListener(REFRESH_BOOKS_SIDEBAR_EVENT, fn);
  }, []);
  return [items, setItems];
}
