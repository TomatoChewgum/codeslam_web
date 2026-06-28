export function bookDndId(slug) {
  return `book:${slug}`;
}

export function sectionDndId(bookSlug, sectionSlug) {
  return `section:${bookSlug}/${sectionSlug}`;
}

export function docDndId(docId) {
  return `doc:${docId}`;
}

export function parseBookDndId(id) {
  const s = String(id);
  return s.startsWith('book:') ? s.slice(5) : null;
}

export function parseSectionDndId(id) {
  const s = String(id);
  if (!s.startsWith('section:')) return null;
  const rest = s.slice(8);
  const i = rest.indexOf('/');
  if (i === -1) return null;
  return {bookSlug: rest.slice(0, i), sectionSlug: rest.slice(i + 1)};
}

export function parseDocDndId(id) {
  const s = String(id);
  return s.startsWith('doc:') ? s.slice(4) : null;
}
