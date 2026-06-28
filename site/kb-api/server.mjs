import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const siteDir = path.resolve(__dirname, '..');
const booksDir = path.join(siteDir, 'books');
const port = Number(process.env.KB_API_PORT || 4318);

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
  });
  res.end(JSON.stringify(data));
}

async function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk.toString('utf8');
    });
    req.on('end', () => {
      if (!body) return resolve({});
      try {
        resolve(JSON.parse(body));
      } catch (e) {
        reject(new Error('JSON 解析失败'));
      }
    });
    req.on('error', reject);
  });
}

async function exists(p) {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

function safeSlug(s, fallback = '') {
  const normalized = String(s || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_\u4e00-\u9fa5]+/g, '-')
    .replace(/^-|-$/g, '');
  return normalized || fallback;
}

async function readJsonFile(filePath, fallback = {}) {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

async function writeJsonFile(filePath, data) {
  await fs.writeFile(filePath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
}

function parseFrontMatter(md) {
  if (!md.startsWith('---\n')) return {attrs: {}, body: md};
  const end = md.indexOf('\n---\n', 4);
  if (end === -1) return {attrs: {}, body: md};
  const block = md.slice(4, end);
  const body = md.slice(end + 5);
  const attrs = {};
  for (const line of block.split('\n')) {
    const m = line.match(/^([A-Za-z0-9_]+):\s*(.*)$/);
    if (!m) continue;
    let v = m[2].trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    if (/^-?\d+$/.test(v)) attrs[m[1]] = Number(v);
    else attrs[m[1]] = v;
  }
  return {attrs, body};
}

function toFrontMatter(attrs, body) {
  const lines = ['---'];
  for (const [k, v] of Object.entries(attrs)) {
    lines.push(`${k}: ${typeof v === 'number' ? v : String(v)}`);
  }
  lines.push('---', '', body.replace(/^\n+/, ''));
  return `${lines.join('\n')}\n`;
}

async function listDirNames(abs) {
  if (!(await exists(abs))) return [];
  const items = await fs.readdir(abs, {withFileTypes: true});
  return items.filter((d) => d.isDirectory()).map((d) => d.name);
}

async function listMarkdown(abs) {
  if (!(await exists(abs))) return [];
  const items = await fs.readdir(abs, {withFileTypes: true});
  return items.filter((d) => d.isFile() && d.name.endsWith('.md')).map((d) => d.name);
}

async function loadTree() {
  const books = [];
  const bookSlugs = await listDirNames(booksDir);
  for (const bookSlug of bookSlugs) {
    const bDir = path.join(booksDir, bookSlug);
    const bCfg = await readJsonFile(path.join(bDir, 'book.config.json'), {});
    const sections = [];
    const sectionSlugs = await listDirNames(bDir);
    for (const sectionSlug of sectionSlugs) {
      const sDir = path.join(bDir, sectionSlug);
      const sCfg = await readJsonFile(path.join(sDir, 'book.config.json'), {});
      const docs = [];
      const docFiles = await listMarkdown(sDir);
      for (const docFile of docFiles) {
        const slug = docFile.replace(/\.md$/, '');
        const docId = `${bookSlug}/${sectionSlug}/${slug}`;
        const md = await fs.readFile(path.join(sDir, docFile), 'utf8');
        const fm = parseFrontMatter(md).attrs;
        docs.push({
          id: docId,
          slug,
          title: fm.title || slug,
          order: Number(fm.sidebar_position ?? 999),
        });
      }
      docs.sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug, 'zh-Hans'));
      sections.push({
        key: `${bookSlug}/${sectionSlug}`,
        slug: sectionSlug,
        title: sCfg.title || sectionSlug,
        order: Number(sCfg.order ?? 999),
        docs,
      });
    }
    sections.sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug, 'zh-Hans'));
    books.push({
      slug: bookSlug,
      title: bCfg.title || bookSlug,
      order: Number(bCfg.order ?? 999),
      sections,
    });
  }
  books.sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug, 'zh-Hans'));
  return books;
}

async function updateDocOrder(docId, sidebarPosition) {
  const [bookSlug, sectionSlug, slug] = docId.split('/');
  const p = path.join(booksDir, bookSlug, sectionSlug, `${slug}.md`);
  const raw = await fs.readFile(p, 'utf8');
  const {attrs, body} = parseFrontMatter(raw);
  attrs.sidebar_position = sidebarPosition;
  await fs.writeFile(p, toFrontMatter(attrs, body), 'utf8');
}

async function route(req, res) {
  const url = new URL(req.url, `http://localhost:${port}`);
  const pathname = url.pathname;

  if (req.method === 'OPTIONS') {
    return sendJson(res, 200, {ok: true});
  }

  if (req.method === 'GET' && pathname === '/health') {
    return sendJson(res, 200, {ok: true});
  }

  if (req.method === 'GET' && pathname === '/api/tree') {
    const books = await loadTree();
    return sendJson(res, 200, {books});
  }

  if (req.method === 'GET' && pathname === '/api/doc') {
    const id = url.searchParams.get('id') || '';
    const [bookSlug, sectionSlug, slug] = id.split('/');
    if (!bookSlug || !sectionSlug || !slug) return sendJson(res, 400, {error: 'id 无效'});
    const p = path.join(booksDir, bookSlug, sectionSlug, `${slug}.md`);
    if (!(await exists(p))) return sendJson(res, 404, {error: '文档不存在'});
    const content = await fs.readFile(p, 'utf8');
    return sendJson(res, 200, {id, content});
  }

  if (req.method === 'POST' && pathname === '/api/books') {
    const body = await readJson(req);
    const slug = safeSlug(body.slug);
    const title = String(body.title || slug || '').trim();
    if (!slug) return sendJson(res, 400, {error: 'slug 必填'});
    const bDir = path.join(booksDir, slug);
    if (await exists(bDir)) return sendJson(res, 409, {error: '专栏已存在'});
    await fs.mkdir(bDir, {recursive: true});
    await writeJsonFile(path.join(bDir, 'book.config.json'), {
      title: title || slug,
      order: 998,
      description: '',
      entry: '',
    });
    return sendJson(res, 200, {ok: true});
  }

  if (req.method === 'DELETE' && pathname === '/api/books') {
    const slug = safeSlug(url.searchParams.get('slug'));
    if (!slug) return sendJson(res, 400, {error: 'slug 必填'});
    await fs.rm(path.join(booksDir, slug), {recursive: true, force: true});
    return sendJson(res, 200, {ok: true});
  }

  if (req.method === 'PATCH' && pathname === '/api/books') {
    const body = await readJson(req);
    const slug = safeSlug(body.slug);
    const title = String(body.title || '').trim();
    if (!slug || !title) return sendJson(res, 400, {error: 'slug/title 必填'});
    const p = path.join(booksDir, slug, 'book.config.json');
    const cfg = await readJsonFile(p, {title: slug, order: 999, description: '', entry: ''});
    cfg.title = title;
    await writeJsonFile(p, cfg);
    return sendJson(res, 200, {ok: true});
  }

  if (req.method === 'POST' && pathname === '/api/sections') {
    const body = await readJson(req);
    const bookSlug = safeSlug(body.bookSlug);
    const sectionSlug = safeSlug(body.sectionSlug);
    const title = String(body.title || sectionSlug || '').trim();
    if (!bookSlug || !sectionSlug) return sendJson(res, 400, {error: 'bookSlug/sectionSlug 必填'});
    const sDir = path.join(booksDir, bookSlug, sectionSlug);
    if (await exists(sDir)) return sendJson(res, 409, {error: '分类已存在'});
    await fs.mkdir(sDir, {recursive: true});
    await writeJsonFile(path.join(sDir, 'book.config.json'), {title: title || sectionSlug, order: 99});
    return sendJson(res, 200, {ok: true});
  }

  if (req.method === 'DELETE' && pathname === '/api/sections') {
    const bookSlug = safeSlug(url.searchParams.get('bookSlug'));
    const sectionSlug = safeSlug(url.searchParams.get('sectionSlug'));
    if (!bookSlug || !sectionSlug) return sendJson(res, 400, {error: 'bookSlug/sectionSlug 必填'});
    await fs.rm(path.join(booksDir, bookSlug, sectionSlug), {recursive: true, force: true});
    return sendJson(res, 200, {ok: true});
  }

  if (req.method === 'PATCH' && pathname === '/api/sections') {
    const body = await readJson(req);
    const bookSlug = safeSlug(body.bookSlug);
    const sectionSlug = safeSlug(body.sectionSlug);
    const title = String(body.title || '').trim();
    if (!bookSlug || !sectionSlug || !title) {
      return sendJson(res, 400, {error: 'bookSlug/sectionSlug/title 必填'});
    }
    const p = path.join(booksDir, bookSlug, sectionSlug, 'book.config.json');
    const cfg = await readJsonFile(p, {title: sectionSlug, order: 999});
    cfg.title = title;
    await writeJsonFile(p, cfg);
    return sendJson(res, 200, {ok: true});
  }

  if (req.method === 'POST' && pathname === '/api/docs') {
    const body = await readJson(req);
    const bookSlug = safeSlug(body.bookSlug);
    const sectionSlug = safeSlug(body.sectionSlug);
    const slug = safeSlug(body.slug, `article-${Date.now()}`);
    const title = String(body.title || slug).trim() || slug;
    const markdownBody = String(body.body || '').trim() || '# 新文档';
    const dir = path.join(booksDir, bookSlug, sectionSlug);
    await fs.mkdir(dir, {recursive: true});
    const p = path.join(dir, `${slug}.md`);
    const full = `---\ntitle: ${title}\nsidebar_position: 99\n---\n\n${markdownBody}\n`;
    await fs.writeFile(p, full, 'utf8');
    return sendJson(res, 200, {ok: true, id: `${bookSlug}/${sectionSlug}/${slug}`});
  }

  if (req.method === 'PUT' && pathname === '/api/docs') {
    const body = await readJson(req);
    const id = String(body.id || '');
    const [bookSlug, sectionSlug, slug] = id.split('/');
    if (!bookSlug || !sectionSlug || !slug) return sendJson(res, 400, {error: 'id 无效'});
    const p = path.join(booksDir, bookSlug, sectionSlug, `${slug}.md`);
    if (!(await exists(p))) return sendJson(res, 404, {error: '文档不存在'});
    const raw = await fs.readFile(p, 'utf8');
    const {attrs, body: oldBody} = parseFrontMatter(raw);
    attrs.title = String(body.title || attrs.title || slug).trim() || slug;
    const nextBody = body.body == null ? oldBody : String(body.body);
    await fs.writeFile(p, toFrontMatter(attrs, nextBody), 'utf8');
    return sendJson(res, 200, {ok: true});
  }

  if (req.method === 'PATCH' && pathname === '/api/docs') {
    const body = await readJson(req);
    const id = String(body.id || '');
    const title = String(body.title || '').trim();
    const [bookSlug, sectionSlug, slug] = id.split('/');
    if (!bookSlug || !sectionSlug || !slug || !title) {
      return sendJson(res, 400, {error: 'id/title 无效'});
    }
    const p = path.join(booksDir, bookSlug, sectionSlug, `${slug}.md`);
    if (!(await exists(p))) return sendJson(res, 404, {error: '文档不存在'});
    const raw = await fs.readFile(p, 'utf8');
    const {attrs, body: oldBody} = parseFrontMatter(raw);
    attrs.title = title;
    await fs.writeFile(p, toFrontMatter(attrs, oldBody), 'utf8');
    return sendJson(res, 200, {ok: true});
  }

  if (req.method === 'DELETE' && pathname === '/api/docs') {
    const id = url.searchParams.get('id') || '';
    const [bookSlug, sectionSlug, slug] = id.split('/');
    if (!bookSlug || !sectionSlug || !slug) return sendJson(res, 400, {error: 'id 无效'});
    await fs.rm(path.join(booksDir, bookSlug, sectionSlug, `${slug}.md`), {force: true});
    return sendJson(res, 200, {ok: true});
  }

  if (req.method === 'POST' && pathname === '/api/reorder') {
    const body = await readJson(req);
    const type = body.type;
    const ids = Array.isArray(body.ids) ? body.ids : [];
    if (!type || ids.length === 0) return sendJson(res, 400, {error: '参数无效'});

    if (type === 'books') {
      for (let i = 0; i < ids.length; i++) {
        const slug = safeSlug(ids[i]);
        const p = path.join(booksDir, slug, 'book.config.json');
        const cfg = await readJsonFile(p, {title: slug});
        cfg.order = i + 1;
        await writeJsonFile(p, cfg);
      }
      return sendJson(res, 200, {ok: true});
    }

    if (type === 'sections') {
      const bookSlug = safeSlug(body.bookSlug);
      if (!bookSlug) return sendJson(res, 400, {error: 'bookSlug 必填'});
      for (let i = 0; i < ids.length; i++) {
        const sectionSlug = safeSlug(ids[i]);
        const p = path.join(booksDir, bookSlug, sectionSlug, 'book.config.json');
        const cfg = await readJsonFile(p, {title: sectionSlug});
        cfg.order = i + 1;
        await writeJsonFile(p, cfg);
      }
      return sendJson(res, 200, {ok: true});
    }

    if (type === 'docs') {
      for (let i = 0; i < ids.length; i++) {
        await updateDocOrder(String(ids[i]), i + 1);
      }
      return sendJson(res, 200, {ok: true});
    }

    return sendJson(res, 400, {error: 'type 无效'});
  }

  return sendJson(res, 404, {error: 'Not Found'});
}

const server = http.createServer(async (req, res) => {
  try {
    await route(req, res);
  } catch (e) {
    sendJson(res, 500, {error: e?.message || '服务异常'});
  }
});

server.listen(port, () => {
  // eslint-disable-next-line no-console
  console.log(`[kb-api] running at http://localhost:${port}`);
});
