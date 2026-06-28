import React from 'react';
import clsx from 'clsx';
import {useLocation} from '@docusaurus/router';
import {ThemeClassNames} from '@docusaurus/theme-common';
import {isSamePath} from '@docusaurus/theme-common/internal';
import {isActiveSidebarItem} from '@docusaurus/plugin-content-docs/client';
import Link from '@docusaurus/Link';
import isInternalUrl from '@docusaurus/isInternalUrl';
import IconExternalLink from '@theme/Icon/ExternalLink';
import {useDocActiveHeadingNav} from '../../../context/DocActiveHeadingNavContext';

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

export default function DocSidebarItemLink({
  item,
  onItemClick,
  activePath,
  level,
  index,
  ...props
}) {
  const {href, label, className, autoAddBaseUrl} = item;
  if (typeof href !== 'string' || href.length === 0) {
    return null;
  }
  const isActive = isActiveSidebarItem(item, activePath);
  const isInternalLink = isInternalUrl(href);
  const {activeHeadingNav, activeH2Id} = useDocActiveHeadingNav();
  const {pathname} = useLocation();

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
    isCurrentDoc && activeHeadingNav?.h2Links?.length ? activeHeadingNav.h2Links : [];

  const baseHref = href.split('#')[0];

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

  return (
    <li
      className={clsx(
        ThemeClassNames.docs.docSidebarItemLink,
        ThemeClassNames.docs.docSidebarItemLinkLevel(level),
        'menu__list-item',
        className,
      )}
      key={item.docId || href || String(index)}>
      <Link
        className={clsx('menu__link', !isInternalLink && styles.menuExternalLink, {
          'menu__link--active': isActive,
        })}
        autoAddBaseUrl={autoAddBaseUrl}
        aria-current={isActive ? 'page' : undefined}
        to={href}
        {...(isInternalLink && {
          onClick: onItemClick ? () => onItemClick(item) : undefined,
        })}
        {...props}>
        <LinkLabel label={label} />
        {!isInternalLink && <IconExternalLink />}
      </Link>
      {h2Nav}
    </li>
  );
}
