import {useMemo} from 'react';
import {isActiveSidebarItem} from '@docusaurus/plugin-content-docs/client';

/**
 * 在默认 isVisibleSidebarItem 基础上：保留插件补全的空分类与空专栏，
 * 否则父级 Category 内对子项的 useVisibleSidebarItems 会先滤掉空分类。
 */
export function isCodeslamVisibleSidebarItem(item, activePath) {
  switch (item.type) {
    case 'category': {
      const bs = item.customProps?.codeslamBookSlug;
      const ss = item.customProps?.codeslamSectionSlug;
      if (typeof bs === 'string' && bs && typeof ss === 'string' && ss) return true;
      if (typeof bs === 'string' && bs && (!item.items || item.items.length === 0)) return true;
      return (
        isActiveSidebarItem(item, activePath) ||
        (typeof item.href !== 'undefined' && !item.linkUnlisted) ||
        item.items.some((sub) => isCodeslamVisibleSidebarItem(sub, activePath))
      );
    }
    case 'link':
      return !item.unlisted || isActiveSidebarItem(item, activePath);
    default:
      return true;
  }
}

export function useCodeslamVisibleSidebarItems(items, activePath) {
  return useMemo(
    () => items.filter((item) => isCodeslamVisibleSidebarItem(item, activePath)),
    [items, activePath],
  );
}
