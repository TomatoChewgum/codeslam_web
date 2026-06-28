import {useEffect, useLayoutEffect, useRef} from 'react';
import {useDoc} from '@docusaurus/plugin-content-docs/client';
import {useDocActiveHeadingNav} from '../../context/DocActiveHeadingNavContext';

function collectH2FromToc(toc) {
  if (!toc?.length) {
    return [];
  }
  const out = [];
  function walk(nodes) {
    if (!nodes?.length) {
      return;
    }
    for (const n of nodes) {
      const level = Number(n.level);
      if (level === 2) {
        out.push({id: n.id, value: n.value});
      }
      if (Array.isArray(n.children) && n.children.length) {
        walk(n.children);
      }
    }
  }
  walk(toc);
  return out;
}

/**
 * 与 @docusaurus/theme-common 的 useTOCHighlight / getActiveAnchor 一致，
 * 避免「下一节 h2 尚在视口下方时仍高亮上一节」的问题（与右侧目录不同步）。
 */
function getVisibleBoundingClientRect(element) {
  const rect = element.getBoundingClientRect();
  if (rect.top === rect.bottom) {
    return getVisibleBoundingClientRect(element.parentNode);
  }
  return rect;
}

function isInViewportTopHalf(boundingRect) {
  return (
    boundingRect.top > 0 && boundingRect.bottom < window.innerHeight / 2
  );
}

/** 正文内、文档顺序的 h2.anchor，且 id 在侧栏 TOC 中 */
function getH2HeadingElements(h2Links) {
  if (!h2Links?.length) {
    return [];
  }
  const idSet = new Set(h2Links.map((l) => l.id));
  const article = document.querySelector('.theme-doc-markdown');
  if (!article) {
    return [];
  }
  return Array.from(article.querySelectorAll('h2.anchor')).filter((el) =>
    idSet.has(el.id),
  );
}

function getActiveH2AnchorElement(anchors, anchorTopOffset) {
  if (!anchors.length) {
    return null;
  }
  const nextVisibleAnchor = anchors.find((anchor) => {
    const boundingRect = getVisibleBoundingClientRect(anchor);
    return boundingRect.top >= anchorTopOffset;
  });

  if (nextVisibleAnchor) {
    const boundingRect = getVisibleBoundingClientRect(nextVisibleAnchor);
    if (isInViewportTopHalf(boundingRect)) {
      return nextVisibleAnchor;
    }
    return anchors[anchors.indexOf(nextVisibleAnchor) - 1] ?? null;
  }
  return anchors[anchors.length - 1] ?? null;
}

function computeActiveH2Id(h2Links) {
  const anchors = getH2HeadingElements(h2Links);
  if (!anchors.length) {
    return null;
  }
  const navbar = document.querySelector('.navbar');
  const anchorTopOffset = navbar?.clientHeight ?? 0;
  const active = getActiveH2AnchorElement(anchors, anchorTopOffset);
  return active?.id ?? anchors[0].id;
}

export default function DocHeadingNavSync() {
  const {toc, metadata} = useDoc();
  const {setActiveHeadingNav, setActiveH2Id} = useDocActiveHeadingNav();
  const h2LinksRef = useRef([]);

  useLayoutEffect(() => {
    const h2Links = collectH2FromToc(toc);
    h2LinksRef.current = h2Links;
    setActiveH2Id(null);
    setActiveHeadingNav({
      docId: metadata.id,
      permalink: metadata.permalink,
      h2Links,
    });
    return () => {
      setActiveHeadingNav(null);
      setActiveH2Id(null);
    };
  }, [toc, metadata.id, metadata.permalink, setActiveHeadingNav, setActiveH2Id]);

  useEffect(() => {
    const h2Links = h2LinksRef.current;
    if (!h2Links?.length) {
      return undefined;
    }

    let raf = 0;
    const run = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        setActiveH2Id(computeActiveH2Id(h2Links));
      });
    };

    run();
    window.addEventListener('scroll', run, {passive: true});
    window.addEventListener('resize', run);
    window.addEventListener('hashchange', run);

    const mo = new MutationObserver(run);
    const article = document.querySelector('.theme-doc-markdown');
    if (article) {
      mo.observe(article, {childList: true, subtree: true});
    }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', run);
      window.removeEventListener('resize', run);
      window.removeEventListener('hashchange', run);
      mo.disconnect();
    };
  }, [toc, metadata.id, setActiveH2Id]);

  return null;
}
