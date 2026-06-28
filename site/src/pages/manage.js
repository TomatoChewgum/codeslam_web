import React, {useEffect, useMemo, useState} from 'react';
import Layout from '@theme/Layout';
import clsx from 'clsx';
import {dispatchRefreshBooksSidebar} from '@site/src/lib/useBooksSidebarTreeSync';
import {
  createBook,
  createDoc,
  createSection,
  deleteBook,
  deleteDoc,
  deleteSection,
  getDoc,
  getTree,
  reorder,
  updateDoc,
} from '@site/src/lib/kbApiClient';
import {removeBookOverridesBySlugs} from '@site/src/lib/kbLocalStore';
import styles from './manage.module.css';

function parseBody(md) {
  if (!md.startsWith('---\n')) return md;
  const end = md.indexOf('\n---\n', 4);
  if (end === -1) return md;
  return md.slice(end + 5).replace(/^\n+/, '');
}

function moveItem(list, from, to) {
  if (from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const next = [...list];
  next.splice(to, 0, next.splice(from, 1)[0]);
  return next;
}

export default function ManagePage() {
  const [tree, setTree] = useState([]);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [selectedDocId, setSelectedDocId] = useState('');
  const [docTitle, setDocTitle] = useState('');
  const [docBody, setDocBody] = useState('');
  const [newBook, setNewBook] = useState({slug: '', title: ''});
  const [newSection, setNewSection] = useState({bookSlug: '', sectionSlug: '', title: ''});
  const [newDoc, setNewDoc] = useState({bookSlug: '', sectionSlug: '', slug: '', title: ''});

  const loadTreeData = async () => {
    const data = await getTree();
    setTree(data.books || []);
    if (!newSection.bookSlug && data.books?.length) {
      setNewSection((v) => ({...v, bookSlug: data.books[0].slug}));
      setNewDoc((v) => ({
        ...v,
        bookSlug: data.books[0].slug,
        sectionSlug: data.books[0]?.sections?.[0]?.slug || '',
      }));
    }
  };

  useEffect(() => {
    loadTreeData().catch((e) => setStatus(`加载失败: ${e.message}`));
  }, []);

  const allDocIds = useMemo(
    () =>
      tree.flatMap((b) =>
        b.sections.flatMap((s) =>
          s.docs.map((d) => ({id: d.id, title: d.title, path: `${b.title} / ${s.title}`})),
        ),
      ),
    [tree],
  );

  const loadDocById = async (id) => {
    setSelectedDocId(id);
    const doc = await getDoc(id);
    const raw = doc.content || '';
    const m = raw.match(/^---\n([\s\S]*?)\n---\n/);
    const titleLine = m?.[1]
      ?.split('\n')
      .map((x) => x.trim())
      .find((x) => x.startsWith('title:'));
    setDocTitle(titleLine ? titleLine.replace(/^title:\s*/, '').trim() : id.split('/').pop());
    setDocBody(parseBody(raw));
  };

  const doAction = async (fn, okText) => {
    setBusy(true);
    setStatus('');
    try {
      await fn();
      await loadTreeData();
      setStatus(okText);
    } catch (e) {
      setStatus(e.message);
    } finally {
      setBusy(false);
    }
  };

  const onDropReorder = async (e, type, ctx) => {
    e.preventDefault();
    const from = e.dataTransfer.getData('text/plain');
    const to = e.currentTarget.dataset.id;
    if (!from || !to || from === to) return;

    if (type === 'books') {
      const ids = tree.map((x) => x.slug);
      const a = ids.indexOf(from);
      const b = ids.indexOf(to);
      if (a < 0 || b < 0) return;
      ids.splice(b, 0, ids.splice(a, 1)[0]);
      await doAction(() => reorder({type: 'books', ids}), '专栏顺序已保存');
      return;
    }

    if (type === 'sections') {
      const book = tree.find((x) => x.slug === ctx.bookSlug);
      if (!book) return;
      const ids = book.sections.map((x) => x.slug);
      const a = ids.indexOf(from);
      const b = ids.indexOf(to);
      if (a < 0 || b < 0) return;
      ids.splice(b, 0, ids.splice(a, 1)[0]);
      await doAction(() => reorder({type: 'sections', bookSlug: ctx.bookSlug, ids}), '分类顺序已保存');
      return;
    }

    if (type === 'docs') {
      const book = tree.find((x) => x.slug === ctx.bookSlug);
      const section = book?.sections.find((x) => x.slug === ctx.sectionSlug);
      if (!section) return;
      const ids = section.docs.map((x) => x.id);
      const a = ids.indexOf(from);
      const b = ids.indexOf(to);
      if (a < 0 || b < 0) return;
      ids.splice(b, 0, ids.splice(a, 1)[0]);
      await doAction(() => reorder({type: 'docs', ids}), '文档顺序已保存');
    }
  };

  const moveBook = async (slug, dir) => {
    const ids = tree.map((x) => x.slug);
    const from = ids.indexOf(slug);
    const to = from + dir;
    if (from < 0 || to < 0 || to >= ids.length) return;
    const next = moveItem(ids, from, to);
    await doAction(() => reorder({type: 'books', ids: next}), '专栏顺序已保存');
  };

  const moveSection = async (bookSlug, sectionSlug, dir) => {
    const book = tree.find((x) => x.slug === bookSlug);
    if (!book) return;
    const ids = book.sections.map((x) => x.slug);
    const from = ids.indexOf(sectionSlug);
    const to = from + dir;
    if (from < 0 || to < 0 || to >= ids.length) return;
    const next = moveItem(ids, from, to);
    await doAction(() => reorder({type: 'sections', bookSlug, ids: next}), '分类顺序已保存');
  };

  const moveDoc = async (bookSlug, sectionSlug, docId, dir) => {
    const book = tree.find((x) => x.slug === bookSlug);
    const section = book?.sections.find((x) => x.slug === sectionSlug);
    if (!section) return;
    const ids = section.docs.map((x) => x.id);
    const from = ids.indexOf(docId);
    const to = from + dir;
    if (from < 0 || to < 0 || to >= ids.length) return;
    const next = moveItem(ids, from, to);
    await doAction(() => reorder({type: 'docs', ids: next}), '文档顺序已保存');
  };

  return (
    <Layout title="知识库管理" description="本地知识库可视化管理">
      <main className={clsx('codeslam-page-main', styles.main)}>
        <div className={styles.page}>
          <h1>知识库管理台（本地）</h1>
          <p className={styles.hint}>
            请先启动本地服务：`npm run kb:api`。侧栏编辑模式支持拖拽排序；新建专栏不会自动创建分类与概览页。
          </p>
          <div className={styles.status}>{status}</div>

          <section className={styles.card}>
            <h2>新建专栏</h2>
            <div className={styles.row}>
              <input
                placeholder="book slug"
                value={newBook.slug}
                onChange={(e) => setNewBook((v) => ({...v, slug: e.target.value}))}
              />
              <input
                placeholder="标题"
                value={newBook.title}
                onChange={(e) => setNewBook((v) => ({...v, title: e.target.value}))}
              />
              <button
                disabled={busy}
                onClick={() =>
                  doAction(async () => {
                    await createBook(newBook);
                    const data = await getTree();
                    dispatchRefreshBooksSidebar({books: data.books || []});
                  }, '专栏创建成功')
                }>
                创建
              </button>
            </div>
          </section>

          <section className={styles.card}>
            <h2>新建分类</h2>
            <div className={styles.row}>
              <input
                placeholder="book slug"
                value={newSection.bookSlug}
                onChange={(e) => setNewSection((v) => ({...v, bookSlug: e.target.value}))}
              />
              <input
                placeholder="section slug"
                value={newSection.sectionSlug}
                onChange={(e) => setNewSection((v) => ({...v, sectionSlug: e.target.value}))}
              />
              <input
                placeholder="标题"
                value={newSection.title}
                onChange={(e) => setNewSection((v) => ({...v, title: e.target.value}))}
              />
              <button disabled={busy} onClick={() => doAction(() => createSection(newSection), '分类创建成功')}>
                创建
              </button>
            </div>
          </section>

          <section className={styles.card}>
            <h2>新建文档</h2>
            <div className={styles.row}>
              <input
                placeholder="book slug"
                value={newDoc.bookSlug}
                onChange={(e) => setNewDoc((v) => ({...v, bookSlug: e.target.value}))}
              />
              <input
                placeholder="section slug"
                value={newDoc.sectionSlug}
                onChange={(e) => setNewDoc((v) => ({...v, sectionSlug: e.target.value}))}
              />
              <input
                placeholder="doc slug"
                value={newDoc.slug}
                onChange={(e) => setNewDoc((v) => ({...v, slug: e.target.value}))}
              />
              <input
                placeholder="标题"
                value={newDoc.title}
                onChange={(e) => setNewDoc((v) => ({...v, title: e.target.value}))}
              />
              <button disabled={busy} onClick={() => doAction(() => createDoc(newDoc), '文档创建成功')}>
                创建
              </button>
            </div>
          </section>

          <section className={styles.card}>
            <h2>树形管理（拖拽排序）</h2>
            <ul className={styles.tree}>
              {tree.map((book) => (
                <li
                  key={book.slug}
                  data-id={book.slug}
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData('text/plain', book.slug)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => onDropReorder(e, 'books', {})}>
                  <div className={styles.itemRow}>
                    <strong>{book.title}</strong>
                    <code>{book.slug}</code>
                    <button disabled={busy} onClick={() => moveBook(book.slug, -1)}>
                      上移
                    </button>
                    <button disabled={busy} onClick={() => moveBook(book.slug, 1)}>
                      下移
                    </button>
                    <button
                      disabled={busy}
                      onClick={() =>
                        doAction(async () => {
                          await deleteBook(book.slug);
                          removeBookOverridesBySlugs([book.slug]);
                          const data = await getTree();
                          dispatchRefreshBooksSidebar({books: data.books || []});
                        }, '专栏已删除')
                      }>
                      删除专栏
                    </button>
                  </div>
                  <ul>
                    {book.sections.map((section) => (
                      <li
                        key={section.key}
                        data-id={section.slug}
                        draggable
                        onDragStart={(e) => e.dataTransfer.setData('text/plain', section.slug)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => onDropReorder(e, 'sections', {bookSlug: book.slug})}>
                        <div className={styles.itemRow}>
                          <span>{section.title}</span>
                          <code>{section.slug}</code>
                          <button disabled={busy} onClick={() => moveSection(book.slug, section.slug, -1)}>
                            上移
                          </button>
                          <button disabled={busy} onClick={() => moveSection(book.slug, section.slug, 1)}>
                            下移
                          </button>
                          <button
                            disabled={busy}
                            onClick={() =>
                              doAction(() => deleteSection(book.slug, section.slug), '分类已删除')
                            }>
                            删除分类
                          </button>
                        </div>
                        <ul>
                          {section.docs.map((doc) => (
                            <li
                              key={doc.id}
                              data-id={doc.id}
                              draggable
                              onDragStart={(e) => e.dataTransfer.setData('text/plain', doc.id)}
                              onDragOver={(e) => e.preventDefault()}
                              onDrop={(e) =>
                                onDropReorder(e, 'docs', {
                                  bookSlug: book.slug,
                                  sectionSlug: section.slug,
                                })
                              }>
                              <div className={styles.itemRow}>
                                <span>{doc.title}</span>
                                <code>{doc.slug}</code>
                                <button
                                  disabled={busy}
                                  onClick={() => moveDoc(book.slug, section.slug, doc.id, -1)}>
                                  上移
                                </button>
                                <button
                                  disabled={busy}
                                  onClick={() => moveDoc(book.slug, section.slug, doc.id, 1)}>
                                  下移
                                </button>
                                <button
                                  disabled={busy}
                                  onClick={() => doAction(() => loadDocById(doc.id), '已加载文档')}>
                                  编辑
                                </button>
                                <button
                                  disabled={busy}
                                  onClick={() => doAction(() => deleteDoc(doc.id), '文档已删除')}>
                                  删除
                                </button>
                              </div>
                            </li>
                          ))}
                        </ul>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </section>

          <section className={styles.card}>
            <h2>文档编辑器</h2>
            <div className={styles.row}>
              <select value={selectedDocId} onChange={(e) => loadDocById(e.target.value)}>
                <option value="">请选择文档</option>
                {allDocIds.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.path} / {d.title}
                  </option>
                ))}
              </select>
            </div>
            <div className={styles.row}>
              <input value={docTitle} onChange={(e) => setDocTitle(e.target.value)} placeholder="标题" />
            </div>
            <textarea
              className={styles.editor}
              value={docBody}
              onChange={(e) => setDocBody(e.target.value)}
              placeholder="Markdown 内容"
            />
            <div className={styles.row}>
              <button
                disabled={busy || !selectedDocId}
                onClick={() =>
                  doAction(() => updateDoc({id: selectedDocId, title: docTitle, body: docBody}), '文档已保存')
                }>
                保存文档
              </button>
            </div>
          </section>
        </div>
      </main>
    </Layout>
  );
}
