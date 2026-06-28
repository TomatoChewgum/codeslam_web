const API_BASE = (typeof window !== 'undefined' && window.CODESLAM_KB_API_BASE) || 'http://localhost:4318';

async function req(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {'Content-Type': 'application/json', ...(options.headers || {})},
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `请求失败: ${res.status}`);
  }
  return data;
}

export function getTree() {
  return req('/api/tree');
}

export function getDoc(id) {
  return req(`/api/doc?id=${encodeURIComponent(id)}`);
}

export function createBook(payload) {
  return req('/api/books', {method: 'POST', body: JSON.stringify(payload)});
}

export function deleteBook(slug) {
  return req(`/api/books?slug=${encodeURIComponent(slug)}`, {method: 'DELETE'});
}

export function renameBook(slug, title) {
  return req('/api/books', {method: 'PATCH', body: JSON.stringify({slug, title})});
}

export function createSection(payload) {
  return req('/api/sections', {method: 'POST', body: JSON.stringify(payload)});
}

export function deleteSection(bookSlug, sectionSlug) {
  return req(
    `/api/sections?bookSlug=${encodeURIComponent(bookSlug)}&sectionSlug=${encodeURIComponent(sectionSlug)}`,
    {method: 'DELETE'},
  );
}

export function renameSection(bookSlug, sectionSlug, title) {
  return req('/api/sections', {method: 'PATCH', body: JSON.stringify({bookSlug, sectionSlug, title})});
}

export function createDoc(payload) {
  return req('/api/docs', {method: 'POST', body: JSON.stringify(payload)});
}

export function updateDoc(payload) {
  return req('/api/docs', {method: 'PUT', body: JSON.stringify(payload)});
}

export function deleteDoc(id) {
  return req(`/api/docs?id=${encodeURIComponent(id)}`, {method: 'DELETE'});
}

export function renameDoc(id, title) {
  return req('/api/docs', {method: 'PATCH', body: JSON.stringify({id, title})});
}

export function reorder(payload) {
  return req('/api/reorder', {method: 'POST', body: JSON.stringify(payload)});
}
