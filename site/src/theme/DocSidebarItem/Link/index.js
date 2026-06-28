import React, {useEffect, useState} from 'react';
import clsx from 'clsx';
import {useLocation} from '@docusaurus/router';
import {ThemeClassNames} from '@docusaurus/theme-common';
import {isSamePath} from '@docusaurus/theme-common/internal';
import {isActiveSidebarItem} from '@docusaurus/plugin-content-docs/client';
import Link from '@docusaurus/Link';
import isInternalUrl from '@docusaurus/isInternalUrl';
import IconExternalLink from '@theme/Icon/ExternalLink';
import {useSortable} from '@dnd-kit/sortable';
import {CSS} from '@dnd-kit/utilities';
import {useDocActiveHeadingNav} from '../../../context/DocActiveHeadingNavContext';
import SidebarDocActions from '@site/src/components/SidebarDocActions';
import rowStyles from '@site/src/components/sidebarSectionRow.module.css';
import {docDndId} from '@site/src/lib/sidebarDndIds';
import {useKbUiMode} from '@site/src/context/KbUiModeContext';
import {wrapSortableHandleListeners} from '@site/src/lib/sidebarRowPointerGuard';

import styles from './styles.module.css';

function LinkLabel({label}) {
  return (
    <span title={label} className={styles.linkLabel}>
      {label}
    </span>
  );
}

function stripHashAndSlash(p) {
  if (!p) {
    return '';
  }
  return p.split('#')[0].replace(/\/$/, '');
}

function SortableDocLi({id, className, children}) {
  const {attributes, listeners, setNodeRef, transform, transition, isDragging} = useSortable({id});
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.45 : 1,
  };
  return (
    <li ref={setNodeRef} style={style} className={className}>
      {children({
        dragHandleProps: {...attributes, ...wrapSortableHandleListeners(listeners)},
      })}
    </li>
  );
}

export default function DocSidebarItemLink({
  item,
  onItemClick,
  activePath,
  level,
  index,
  ...props
}) {
  const {href, label, className, autoAddBaseUrl} = item;
  // 侧栏数据在运行时可能被扩展/合并：若出现缺失 href 的 link，避免整页崩溃
  if (typeof href !== 'string' || href.length === 0) {
    return null;
  }
  const {isEdit} = useKbUiMode();
  const isActive = isActiveSidebarItem(item, activePath);
  const isInternalLink = isInternalUrl(href);
  const {activeHeadingNav, activeH2Id} = useDocActiveHeadingNav();
  const {pathname} = useLocation();

  const [sideHydrated, setSideHydrated] = useState(false);
  useEffect(() => setSideHydrated(true), []);

  const docId = item.docId;
  const displayLabel = label;

  const itemPath = stripHashAndSlash(href);
  const navPermalink = stripHashAndSlash(activeHeadingNav?.permalink);
  const locPath = stripHashAndSlash(pathname);

  const isCurrentDoc =
    !!activeHeadingNav &&
    ((item.docId && activeHeadingNav.docId === item.docId) ||
      (navPermalink &&
        itemPath &&
        (navPermalink === itemPath || locPath === itemPath)) ||
      (activeHeadingNav.permalink && isSamePath(activeHeadingNav.permalink, href)));

  const h2Links =
    isCurrentDoc && activeHeadingNav?.h2Links?.length
      ? activeHeadingNav.h2Links
      : [];

  const baseHref = href.split('#')[0];

  const showDocActions = isInternalLink && docId && level >= 2;
  const sortableDoc = Boolean(isEdit && showDocActions && docId && sideHydrated);

  const docRow = (dragHandleProps) => (
    <div
      className={clsx(
        'menu__list-item-collapsible',
        styles.linkRowWithActions,
        rowStyles.actionHoverStrip,
      )}>
      {dragHandleProps ? (
        <button
          type="button"
          className={styles.dragHandle}
          aria-label="拖动排序"
          data-codeslam-sidebar-drag
          {...dragHandleProps}>
          ⋮⋮
        </button>
      ) : null}
      <Link
        className={clsx('menu__link', {
          'menu__link--active': isActive,
        })}
        autoAddBaseUrl={autoAddBaseUrl}
        aria-current={isActive ? 'page' : undefined}
        to={href}
        onClick={onItemClick ? () => onItemClick(item) : undefined}
        {...props}>
        <LinkLabel label={displayLabel} />
      </Link>
      <SidebarDocActions docId={docId} displayTitle={displayLabel} />
    </div>
  );

  const liClassName = clsx(
    ThemeClassNames.docs.docSidebarItemLink,
    ThemeClassNames.docs.docSidebarItemLinkLevel(level),
    'menu__list-item',
    className,
  );

  const h2Nav =
    h2Links.length > 0 ? (
      <ul className="menu__list menu__list--h2nav">
        {h2Links.map((h2) => (
          <li key={h2.id} className="menu__list-item">
            <Link
              className={clsx('menu__link', 'menu__link--h2nav', {
                'menu__link--active': activeH2Id === h2.id,
              })}
              aria-current={activeH2Id === h2.id ? 'location' : undefined}
              to={`${baseHref}#${h2.id}`}
              onClick={
                onItemClick && isInternalLink ? () => onItemClick(item) : undefined
              }>
              <span
                className={styles.linkLabel}
                dangerouslySetInnerHTML={{__html: h2.value}}
              />
            </Link>
          </li>
        ))}
      </ul>
    ) : null;

  if (showDocActions && sortableDoc) {
    return (
      <SortableDocLi id={docDndId(docId)} className={liClassName}>
        {({dragHandleProps}) => (
          <>
            {docRow(dragHandleProps)}
            {h2Nav}
          </>
        )}
      </SortableDocLi>
    );
  }

  return (
    <li
      className={liClassName}
      key={item.docId || href || String(index)}>
      {showDocActions ? (
        docRow(null)
      ) : (
        <Link
          className={clsx(
            'menu__link',
            !isInternalLink && styles.menuExternalLink,
            {
              'menu__link--active': isActive,
            },
          )}
          autoAddBaseUrl={autoAddBaseUrl}
          aria-current={isActive ? 'page' : undefined}
          to={href}
          {...(isInternalLink && {
            onClick: onItemClick ? () => onItemClick(item) : undefined,
          })}
          {...props}>
          <LinkLabel label={displayLabel} />
          {!isInternalLink && <IconExternalLink />}
        </Link>
      )}
      {h2Nav}
    </li>
  );
}
