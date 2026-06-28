/**
 * 侧栏行内排序按钮、拖动手柄与分类折叠箭头需阻止 pointer/mouse 冒泡，
 * 否则会穿透到带 href="#" 的 category Link，误触发展开/折叠。
 *
 * 「在 ↑ 上按下、在标题链接上抬起」时，浏览器会在 <a> 上合成 click，
 * 触发 Docusaurus 的 updateCollapsed(false) 强制展开 —— 用 data 标记 + Category 行内 ref 抑制。
 */

export function isSidebarRowControlTarget(target) {
  return (
    target instanceof Element &&
    Boolean(
      target.closest('[data-codeslam-sidebar-actions]') ||
        target.closest('[data-codeslam-sidebar-drag]'),
    )
  );
}

export function stopSidebarRowPointer(e) {
  e.stopPropagation();
}

/** @param {Record<string, unknown>} listeners dnd-kit useSortable listeners */
export function wrapSortableHandleListeners(listeners) {
  if (!listeners) return {};
  const out = {...listeners};
  for (const key of Object.keys(out)) {
    const fn = out[key];
    if (typeof fn !== 'function') continue;
    if (!/^(onPointer|onMouse|onTouch)/.test(key)) continue;
    out[key] = (e) => {
      fn(e);
      e.stopPropagation();
    };
  }
  return out;
}
