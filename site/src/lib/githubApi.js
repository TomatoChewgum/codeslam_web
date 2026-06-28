import CryptoJS from 'crypto-js';

const API_BASE = 'https://api.github.com';

export function encryptToken(token, secret) {
  return CryptoJS.AES.encrypt(token, secret).toString();
}

export function decryptToken(ciphertext, secret) {
  if (!ciphertext || !secret) return '';
  try {
    return CryptoJS.AES.decrypt(ciphertext, secret).toString(CryptoJS.enc.Utf8);
  } catch (err) {
    return '';
  }
}

async function requestJson(url, token, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `token ${token}`,
      Accept: 'application/vnd.github+json',
      ...(options.headers || {}),
    },
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`GitHub API ${res.status}: ${text}`);
  }
  return res.json();
}

export async function listBookDirs({owner, repo, token}) {
  const data = await requestJson(
    `${API_BASE}/repos/${owner}/${repo}/contents/site/books`,
    token,
  );
  return data.filter((item) => item.type === 'dir').map((item) => item.name);
}

/** 列出某本 book 下的分类目录（与本地 books/<bookRoot>/ 结构一致） */
export async function listSectionDirs({owner, repo, token, bookRoot}) {
  const data = await requestJson(
    `${API_BASE}/repos/${owner}/${repo}/contents/site/books/${encodeURIComponent(bookRoot)}`,
    token,
  );
  return data.filter((item) => item.type === 'dir').map((item) => item.name);
}

function decodeBase64Utf8(b64) {
  const clean = b64.replace(/\s/g, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder('utf-8').decode(bytes);
}

/** 读取仓库文件（需 token；公开库也可用未认证 API，有频次限制） */
export async function getRepoFile({owner, repo, branch, path, token}) {
  const enc = path
    .split('/')
    .map((s) => encodeURIComponent(s))
    .join('/');
  const url = `${API_BASE}/repos/${owner}/${repo}/contents/${enc}?ref=${encodeURIComponent(branch)}`;
  const headers = {
    Accept: 'application/vnd.github+json',
    ...(token ? {Authorization: `token ${token}`} : {}),
  };
  const res = await fetch(url, {headers});
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`GitHub ${res.status}: ${text}`);
  }
  const data = await res.json();
  if (data.type !== 'file' || data.encoding !== 'base64') {
    throw new Error('路径不是文件');
  }
  return {content: decodeBase64Utf8(data.content), sha: data.sha};
}

export async function deleteRepoFile({owner, repo, branch, token, path, message}) {
  const enc = path
    .split('/')
    .map((s) => encodeURIComponent(s))
    .join('/');
  const endpoint = `${API_BASE}/repos/${owner}/${repo}/contents/${enc}`;
  const existing = await requestJson(`${endpoint}?ref=${branch}`, token);
  const res = await fetch(endpoint, {
    method: 'DELETE',
    headers: {
      Authorization: `token ${token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      message,
      sha: existing.sha,
      branch,
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`GitHub ${res.status}: ${text}`);
  }
  try {
    return await res.json();
  } catch {
    return null;
  }
}

export async function upsertMarkdown({
  owner,
  repo,
  branch,
  token,
  path,
  content,
  message,
}) {
  const endpoint = `${API_BASE}/repos/${owner}/${repo}/contents/${encodeURIComponent(
    path,
  ).replace(/%2F/g, '/')}`;
  let sha = undefined;
  try {
    const existing = await requestJson(`${endpoint}?ref=${branch}`, token);
    sha = existing.sha;
  } catch (err) {
    sha = undefined;
  }
  const payload = {
    message,
    content: btoa(unescape(encodeURIComponent(content))),
    branch,
    sha,
  };
  return requestJson(endpoint, token, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}
