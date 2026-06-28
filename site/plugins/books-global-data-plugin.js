import fs from 'node:fs';
import path from 'node:path';

function readJsonSafe(filePath, fallback) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  } catch {
    return fallback;
  }
}

/** 仅解析单行 title / description，满足本站现有 front matter。 */
function parseSimpleFrontMatter(fileContent) {
  const out = {};
  if (!fileContent.startsWith('---')) return out;
  const end = fileContent.indexOf('\n---', 3);
  if (end === -1) return out;
  const block = fileContent.slice(4, end);
  for (const line of block.split('\n')) {
    const m = line.match(/^([a-zA-Z0-9_]+):\s*(.*)$/);
    if (m) {
      let v = m[2].trim();
      if (
        (v.startsWith('"') && v.endsWith('"')) ||
        (v.startsWith("'") && v.endsWith("'"))
      ) {
        v = v.slice(1, -1);
      }
      out[m[1]] = v;
    }
  }
  return out;
}

/** front matter 之后的正文（用于无 description 时摘一段预览） */
function getMarkdownBody(fileContent) {
  if (!fileContent.startsWith('---')) return fileContent.trim();
  const end = fileContent.indexOf('\n---', 3);
  if (end === -1) return fileContent.trim();
  return fileContent.slice(end + 4).trim();
}

/**
 * 粗略去掉常见 Markdown 语法，取纯文本前缀（不解析 AST，构建期够用）。
 */
function excerptFromBody(body, maxLen = 200) {
  if (!body) return '';
  let t = body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]+`/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+.+$/gm, ' ')
    .replace(/^\s*[-*+]\s+/gm, ' ')
    .replace(/^\s*\d+\.\s+/gm, ' ')
    .replace(/[*_]{1,3}([^*_]+)[*_]{1,3}/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (t.length <= maxLen) return t;
  return `${t.slice(0, maxLen).trim()}…`;
}

function formatDateLabel(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}.${m}.${day}`;
}

/** front matter 的 date / last_updated，或文件 mtime；用于排序与展示 */
function resolveDocDate(fm, filePath) {
  const raw = fm.date || fm.last_updated;
  if (raw) {
    const normalized = String(raw).trim().replace(/\./g, '-').replace(/\//g, '-');
    const d = new Date(normalized);
    if (!Number.isNaN(d.getTime())) {
      return {sort: d.getTime(), label: formatDateLabel(d), fromFrontMatter: true};
    }
  }
  const st = fs.statSync(filePath);
  const d = new Date(st.mtimeMs);
  return {sort: st.mtimeMs, label: formatDateLabel(d), fromFrontMatter: false};
}

function collectDocCards(booksDir) {
  const cards = [];
  /** docId -> 磁盘上的完整 .md 原文，供页内编辑在无 raw 拉取时使用 */
  const docMarkdownById = {};

  function walk(absDir) {
    for (const ent of fs.readdirSync(absDir, {withFileTypes: true})) {
      const p = path.join(absDir, ent.name);
      if (ent.isDirectory()) walk(p);
      else if (ent.isFile() && ent.name.endsWith('.md')) {
        const rel = path.relative(booksDir, p).split(path.sep).join('/');
        if (rel === 'README.md' || rel.endsWith('/README.md')) continue;
        const id = rel.replace(/\.md$/, '');
        const parts = id.split('/');
        const raw = fs.readFileSync(p, 'utf-8');
        docMarkdownById[id] = raw;
        const fm = parseSimpleFrontMatter(raw);
        const title = fm.title || ent.name.replace(/\.md$/, '');
        const description = fm.description || '';
        const excerpt = excerptFromBody(getMarkdownBody(raw), 220);
        const {sort: dateSort, label: dateLabel, fromFrontMatter} = resolveDocDate(fm, p);
        const sectionConfigPath =
          parts.length >= 2 ? path.join(booksDir, parts[0], parts[1], 'book.config.json') : '';
        const secCfg = sectionConfigPath ? readJsonSafe(sectionConfigPath, {}) : {};
        const sectionTitle = secCfg.title || parts[1] || '';
        cards.push({
          id,
          title,
          description,
          excerpt,
          /** 不含 baseUrl，供 <Link to> 使用 */
          path: `/books/${id}`,
          bookSlug: parts[0] || '',
          sectionSlug: parts[1] || '',
          sectionTitle,
          dateLabel,
          dateSort,
          dateFromFrontMatter: fromFrontMatter,
        });
      }
    }
  }

  if (fs.existsSync(booksDir)) walk(booksDir);
  return {cards, docMarkdownById};
}

function listSectionDirs(bookPath) {
  if (!fs.existsSync(bookPath)) return [];
  return fs
    .readdirSync(bookPath, {withFileTypes: true})
    .filter((d) => d.isDirectory())
    .map((d) => d.name);
}

/** 某专栏下全部分类目录（含无 md 的空分类），顺序与 book.config.json 一致 */
function loadBookSectionsMeta(booksDir, bookSlug) {
  const bookPath = path.join(booksDir, bookSlug);
  return listSectionDirs(bookPath)
    .map((sectionSlug) => {
      const configPath = path.join(bookPath, sectionSlug, 'book.config.json');
      const defaults = {title: sectionSlug, order: 999};
      const config = {...defaults, ...readJsonSafe(configPath, {})};
      return {
        slug: sectionSlug,
        title: config.title ?? sectionSlug,
        order: config.order ?? 999,
      };
    })
    .sort(
      (a, b) =>
        a.order - b.order || String(a.slug).localeCompare(String(b.slug), 'zh-Hans'),
    );
}

function loadTopLevelBooks(booksDir) {
  if (!fs.existsSync(booksDir)) return [];
  return fs
    .readdirSync(booksDir, {withFileTypes: true})
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .map((slug) => {
      const configPath = path.join(booksDir, slug, 'book.config.json');
      const defaults = {title: slug, order: 999, description: '', entry: ''};
      const config = {...defaults, ...readJsonSafe(configPath, {})};
      return {
        slug,
        title: config.title,
        order: config.order ?? 999,
        description: config.description ?? '',
        entry: config.entry ?? '',
        sections: loadBookSectionsMeta(booksDir, slug),
      };
    })
    .sort((a, b) => a.order - b.order);
}

/**
 * 将 books 根目录下的第一层文件夹元数据注入全局，供首页展示专栏卡片。
 */
export default function booksGlobalDataPlugin(context) {
  return {
    name: 'books-global-data-plugin',
    async loadContent() {
      const booksDir = path.join(context.siteDir, 'books');
      const {cards: docCards, docMarkdownById} = collectDocCards(booksDir);
      docCards.sort((a, b) => {
        if (b.dateSort !== a.dateSort) return b.dateSort - a.dateSort;
        return a.title.localeCompare(b.title, 'zh-Hans');
      });
      const countByBook = {};
      for (const d of docCards) {
        if (d.bookSlug) countByBook[d.bookSlug] = (countByBook[d.bookSlug] || 0) + 1;
      }
      const books = loadTopLevelBooks(booksDir).map((b) => ({
        ...b,
        articleCount: countByBook[b.slug] ?? 0,
      }));
      return {
        books,
        docCards,
        docMarkdownById,
      };
    },
    async contentLoaded({content, actions}) {
      actions.setGlobalData(content);
    },
  };
}
