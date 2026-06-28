/** 浏览器本地知识库状态（专栏显隐、重命名、虚拟专栏） */

import {useEffect, useState} from 'react';

const OVERRIDES_KEY = 'codeslam_kb_overrides_v1';

const emptyOverrides = () => ({
  bookTitles: {},
  hiddenBookSlugs: [],
  extraBooks: [],
  sectionTitles: {},
  hiddenSectionKeys: [],
  docTitles: {},
  hiddenDocIds: [],
});

export function readKbOverrides() {
  if (typeof window === 'undefined') {
    return emptyOverrides();
  }
  try {
    const raw = localStorage.getItem(OVERRIDES_KEY);
    if (!raw) return emptyOverrides();
    const o = JSON.parse(raw);
    return {
      bookTitles: o.bookTitles || {},
      hiddenBookSlugs: o.hiddenBookSlugs || [],
      extraBooks: Array.isArray(o.extraBooks) ? o.extraBooks : [],
      sectionTitles: o.sectionTitles && typeof o.sectionTitles === 'object' ? o.sectionTitles : {},
      hiddenSectionKeys: Array.isArray(o.hiddenSectionKeys) ? o.hiddenSectionKeys : [],
      docTitles: o.docTitles && typeof o.docTitles === 'object' ? o.docTitles : {},
      hiddenDocIds: Array.isArray(o.hiddenDocIds) ? o.hiddenDocIds : [],
    };
  } catch {
    return emptyOverrides();
  }
}

export function writeKbOverrides(data) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(OVERRIDES_KEY, JSON.stringify(data));
  try {
    window.dispatchEvent(new CustomEvent('codeslam-kb-overrides-changed'));
  } catch {
    /* ignore */
  }
}

/** 侧栏等于栏目标题等组件订阅，writeKbOverrides 后会触发 */
export function useKbOverridesRev() {
  const [rev, setRev] = useState(0);
  useEffect(() => {
    const fn = () => setRev((r) => r + 1);
    window.addEventListener('codeslam-kb-overrides-changed', fn);
    return () => window.removeEventListener('codeslam-kb-overrides-changed', fn);
  }, []);
  return rev;
}

export function docDraftKey(docId) {
  return `codeslam_kb_doc_draft:${docId}`;
}

export function saveDocDraft(docId, markdown) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(docDraftKey(docId), markdown);
}

export function loadDocDraft(docId) {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(docDraftKey(docId));
}

export function clearDocDraft(docId) {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(docDraftKey(docId));
}

/**
 * 仅浏览器、且尚未出现在本次构建的 pluginBooks 中的 extraBooks（用于侧栏「本机专栏」与 GitHub 同步列表）
 */
export function getLocalOnlyExtraBookEntries(pluginBooks = []) {
  if (typeof window === 'undefined') return [];
  const o = readKbOverrides();
  const hidden = new Set(o.hiddenBookSlugs || []);
  const builtIn = new Set((pluginBooks || []).map((b) => b.slug));
  const titles = o.bookTitles || {};
  return (o.extraBooks || [])
    .filter((eb) => eb?.slug && !builtIn.has(eb.slug) && !hidden.has(eb.slug))
    .map((eb) => ({
      slug: eb.slug,
      title: (titles[eb.slug] ?? eb.title ?? eb.slug).trim() || eb.slug,
    }));
}

export function removeExtraBooksBySlugs(slugs) {
  if (typeof window === 'undefined' || !slugs?.length) return;
  const o = readKbOverrides();
  const set = new Set(slugs);
  o.extraBooks = (o.extraBooks || []).filter((eb) => !set.has(eb.slug));
  writeKbOverrides(o);
}

/** 删除专栏后清理对应本地覆盖，避免首页继续显示“已删专栏” */
export function removeBookOverridesBySlugs(slugs) {
  if (typeof window === 'undefined' || !slugs?.length) return;
  const set = new Set(slugs.filter(Boolean));
  if (set.size === 0) return;
  const o = readKbOverrides();
  o.extraBooks = (o.extraBooks || []).filter((eb) => !set.has(eb?.slug));
  o.hiddenBookSlugs = (o.hiddenBookSlugs || []).filter((slug) => !set.has(slug));
  o.bookTitles = Object.fromEntries(
    Object.entries(o.bookTitles || {}).filter(([slug]) => !set.has(slug)),
  );
  o.sectionTitles = Object.fromEntries(
    Object.entries(o.sectionTitles || {}).filter(([k]) => !set.has(String(k).split('/')[0])),
  );
  o.hiddenSectionKeys = (o.hiddenSectionKeys || []).filter(
    (k) => !set.has(String(k).split('/')[0]),
  );
  o.docTitles = Object.fromEntries(
    Object.entries(o.docTitles || {}).filter(([id]) => !set.has(String(id).split('/')[0])),
  );
  o.hiddenDocIds = (o.hiddenDocIds || []).filter((id) => !set.has(String(id).split('/')[0]));
  writeKbOverrides(o);
}

/** 合并插件下发的 books 与本地覆盖 */
export function mergeBooksWithOverrides(pluginBooks, overrides, docCards) {
  const hidden = new Set(overrides.hiddenBookSlugs || []);
  const titles = overrides.bookTitles || {};
  const seen = new Set();
  const list = [];

  const countByBook = {};
  for (const d of docCards || []) {
    if (!d.bookSlug) continue;
    countByBook[d.bookSlug] = (countByBook[d.bookSlug] || 0) + 1;
  }

  for (const b of pluginBooks || []) {
    if (hidden.has(b.slug)) continue;
    list.push({
      ...b,
      title: titles[b.slug] ?? b.title,
      articleCount: countByBook[b.slug] ?? b.articleCount ?? 0,
    });
    seen.add(b.slug);
  }
  for (const eb of overrides.extraBooks || []) {
    if (!eb?.slug || hidden.has(eb.slug)) continue;
    if (seen.has(eb.slug)) continue;
    list.push({
      slug: eb.slug,
      title: titles[eb.slug] ?? eb.title ?? eb.slug,
      order: eb.order ?? 998,
      description: eb.description ?? '',
      entry: eb.entry ?? '',
      articleCount: countByBook[eb.slug] ?? eb.articleCount ?? 0,
    });
    seen.add(eb.slug);
  }
  return list.sort((a, b) => (a.order ?? 999) - (b.order ?? 999));
}
