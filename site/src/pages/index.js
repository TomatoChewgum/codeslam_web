import React, {useEffect, useMemo, useState} from 'react';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import {usePluginData} from '@docusaurus/useGlobalData';
import Layout from '@theme/Layout';
import clsx from 'clsx';
import {
  mergeBooksWithOverrides,
  readKbOverrides,
  removeBookOverridesBySlugs,
  useKbOverridesRev,
} from '@site/src/lib/kbLocalStore';
import {getTree} from '@site/src/lib/kbApiClient';
import styles from './index.module.css';

const BOOKS_PER_PAGE = 4;
const ARTICLES_PER_PAGE = 10;

function charCountApprox(text) {
  return [...(text || '')].length;
}

function articleSummary(doc) {
  if (doc.description?.trim()) {
    const d = doc.description.trim();
    return d.length > 220 ? `${d.slice(0, 220)}…` : d;
  }
  if (doc.excerpt?.trim()) return doc.excerpt.trim();
  return '';
}

export default function Home() {
  const {siteConfig} = useDocusaurusContext();
  const avatarUrl = useBaseUrl('/img/home-profile.png');
  const pluginData = usePluginData('books-global-data-plugin', 'default') ?? {
    books: [],
    docCards: [],
  };
  const {books: pluginBooks = [], docCards = []} = pluginData;

  const [kbHydrated, setKbHydrated] = useState(false);
  useEffect(() => setKbHydrated(true), []);
  useEffect(() => {
    if (!kbHydrated) return;
    let cancelled = false;
    (async () => {
      try {
        const data = await getTree();
        if (cancelled) return;
        const serverBooks = new Set((data?.books || []).map((b) => b.slug));
        const o = readKbOverrides();
        const stale = (o.extraBooks || [])
          .map((b) => b?.slug)
          .filter((slug) => slug && !serverBooks.has(slug));
        if (stale.length > 0) {
          removeBookOverridesBySlugs(stale);
        }
      } catch {
        /* ignore: kb api 不可用时保持现状 */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [kbHydrated]);
  const kbOverrideRev = useKbOverridesRev();
  const mergedBooks = useMemo(() => {
    const o = kbHydrated
      ? readKbOverrides()
      : {
          bookTitles: {},
          hiddenBookSlugs: [],
          extraBooks: [],
          sectionTitles: {},
          hiddenSectionKeys: [],
          docTitles: {},
          hiddenDocIds: [],
        };
    return mergeBooksWithOverrides(pluginBooks, o, docCards);
  }, [pluginBooks, docCards, kbHydrated, kbOverrideRev]);

  const [bookPage, setBookPage] = useState(0);
  const [articlePage, setArticlePage] = useState(0);

  const bookPageCount = Math.max(1, Math.ceil(mergedBooks.length / BOOKS_PER_PAGE));
  const articlePageCount = Math.max(1, Math.ceil(docCards.length / ARTICLES_PER_PAGE));

  useEffect(() => {
    const max = Math.max(0, bookPageCount - 1);
    setBookPage((p) => Math.min(p, max));
  }, [mergedBooks.length, bookPageCount]);

  useEffect(() => {
    const max = Math.max(0, articlePageCount - 1);
    setArticlePage((p) => Math.min(p, max));
  }, [docCards.length, articlePageCount]);

  const booksVisible = useMemo(
    () => mergedBooks.slice(bookPage * BOOKS_PER_PAGE, (bookPage + 1) * BOOKS_PER_PAGE),
    [mergedBooks, bookPage],
  );

  const articlesVisible = useMemo(
    () =>
      docCards.slice(articlePage * ARTICLES_PER_PAGE, (articlePage + 1) * ARTICLES_PER_PAGE),
    [docCards, articlePage],
  );

  const docsHomePath =
    mergedBooks[0]?.entry != null && mergedBooks[0].entry !== ''
      ? `/books/${mergedBooks[0].entry}`
      : '/books/slam-knowledge-base/slam-core/overview';

  const articleCount = docCards.length;
  const sectionCount = new Set(docCards.map((d) => `${d.bookSlug}/${d.sectionSlug}`)).size;
  const latestSidebar = docCards.slice(0, 8);

  const showBookPager = bookPageCount > 1;
  const showArticlePager = articlePageCount > 1;

  return (
    <Layout title={siteConfig.title} description={siteConfig.tagline} wrapperClassName={styles.layoutRoot}>
      <main className={clsx('codeslam-page-main', styles.shell)}>
        <div className={styles.grid}>
          <div className={styles.mainCol}>
            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>专栏</h2>
              <div
                className={clsx(styles.bookPagerBlock, showBookPager && styles.bookPagerBlockWithNav)}>
                {showBookPager ? (
                  <button
                    type="button"
                    className={styles.pagerSideBtn}
                    disabled={bookPage <= 0}
                    onClick={() => setBookPage((p) => Math.max(0, p - 1))}
                    aria-label="上一页专栏">
                    ‹
                  </button>
                ) : null}
                <div className={styles.bookTrack}>
                  {booksVisible.map((book) => (
                    <Link
                      key={book.slug}
                      className={styles.bookChip}
                      to={
                        book.entry != null && book.entry !== ''
                          ? `/books/${book.entry}`
                          : `/compose?book=${encodeURIComponent(book.slug)}`
                      }>
                      {book.title}
                    </Link>
                  ))}
                </div>
                {showBookPager ? (
                  <button
                    type="button"
                    className={styles.pagerSideBtn}
                    disabled={bookPage >= bookPageCount - 1}
                    onClick={() => setBookPage((p) => Math.min(bookPageCount - 1, p + 1))}
                    aria-label="下一页专栏">
                    ›
                  </button>
                ) : null}
              </div>
              {showBookPager ? (
                <div className={styles.pagerMeta} aria-live="polite">
                  {bookPage + 1} / {bookPageCount}
                </div>
              ) : null}
            </section>

            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>全部文章</h2>
              <div className={styles.articleList}>
                {articlesVisible.map((doc) => {
                  const summary = articleSummary(doc);
                  const chars =
                    charCountApprox(doc.title) +
                    charCountApprox(doc.description || doc.excerpt || '');
                  return (
                    <article key={doc.id} className={styles.articleItem}>
                      <h3 className={styles.articleTitle}>
                        <Link to={doc.path}>{doc.title}</Link>
                      </h3>
                      {summary ? <p className={styles.summary}>{summary}</p> : null}
                      <div className={styles.metaRow}>
                        <span className={styles.metaItem}>{doc.sectionTitle || doc.sectionSlug}</span>
                        <span className={styles.metaDot} aria-hidden>
                          ·
                        </span>
                        <span className={styles.metaItem}>约 {chars} 字</span>
                        <span className={styles.metaDot} aria-hidden>
                          ·
                        </span>
                        <span className={styles.metaDate}>
                          {doc.dateFromFrontMatter ? '发布' : '更新'} {doc.dateLabel}
                        </span>
                      </div>
                    </article>
                  );
                })}
                {showArticlePager ? (
                  <div className={styles.articlePager}>
                    <button
                      type="button"
                      className={styles.pagerBtn}
                      disabled={articlePage <= 0}
                      onClick={() => setArticlePage((p) => Math.max(0, p - 1))}>
                      上一页
                    </button>
                    <span className={styles.pagerMetaInline}>
                      第 {articlePage + 1} / {articlePageCount} 页
                    </span>
                    <button
                      type="button"
                      className={styles.pagerBtn}
                      disabled={articlePage >= articlePageCount - 1}
                      onClick={() => setArticlePage((p) => Math.min(articlePageCount - 1, p + 1))}>
                      下一页
                    </button>
                  </div>
                ) : null}
              </div>
            </section>
          </div>

          <aside className={styles.sidebar}>
            <div className={styles.sideCard}>
              <img className={styles.avatar} src={avatarUrl} alt="" />
              <div className={styles.profileName}>TomatoChewgum</div>
              <div className={styles.profileTagline}>SLAM 与量化工程笔记</div>
              <div className={styles.statsRow}>
                <div className={styles.stat}>
                  <div className={styles.statNum}>{articleCount}</div>
                  <div className={styles.statLabel}>文章</div>
                </div>
                <div className={styles.stat}>
                  <div className={styles.statNum}>{sectionCount}</div>
                  <div className={styles.statLabel}>分类</div>
                </div>
                <div className={styles.stat}>
                  <div className={styles.statNum}>{mergedBooks.length}</div>
                  <div className={styles.statLabel}>专栏</div>
                </div>
              </div>
              <Link className={styles.aboutBtn} to={docsHomePath}>
                关于文档站
              </Link>
            </div>

            <div className={styles.sideCard}>
              <div className={styles.widgetTitle}>最新文章</div>
              <ul className={styles.widgetList}>
                {latestSidebar.map((doc) => (
                  <li key={doc.id} className={styles.widgetRow}>
                    <Link className={styles.widgetLink} to={doc.path}>
                      {doc.title}
                    </Link>
                    <span className={styles.widgetMeta}>{doc.dateLabel}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className={styles.sideCard}>
              <div className={styles.widgetTitle}>专栏入口</div>
              <p className={styles.widgetHint}>每个专栏对应仓库中独立 book 目录，可按需继续添加。</p>
              <ul className={styles.widgetList}>
                {mergedBooks.map((b) => (
                  <li key={b.slug} className={styles.widgetRow}>
                    <Link
                      className={styles.widgetLink}
                      to={
                        b.entry != null && b.entry !== ''
                          ? `/books/${b.entry}`
                          : `/compose?book=${encodeURIComponent(b.slug)}`
                      }>
                      {b.title}
                    </Link>
                    <span className={styles.widgetMeta}>{b.articleCount ?? 0} 篇</span>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>

      </main>
    </Layout>
  );
}
