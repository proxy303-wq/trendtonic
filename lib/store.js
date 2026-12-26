// Shared idea persistence: GitHub repo (when GITHUB_* env vars are set) else a local JSON file.
const fs = require('fs');
const path = require('path');

const LOCAL_FILE = path.join(__dirname, '..', 'data', 'saved-ideas.json');
const OWNER = process.env.GITHUB_OWNER;
const REPO = process.env.GITHUB_REPO;
const TOKEN = process.env.GITHUB_TOKEN;
const REPO_PATH = process.env.GITHUB_PATH || 'saved-ideas.json';

function useGitHub() { return !!(OWNER && REPO && TOKEN); }

async function gh(method, url, body) {
  const controller = new AbortController();
  const t = setTimeout(function () { controller.abort(); }, 15000);
  try {
    const res = await fetch(url, {
      method: method,
      signal: controller.signal,
      headers: {
        'Authorization': 'Bearer ' + TOKEN,
        'Accept': 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'Content-Type': 'application/json'
      },
      body: body ? JSON.stringify(body) : undefined
    });
    const text = await res.text();
    if (!res.ok) throw new Error('GitHub ' + res.status + ' ' + text.slice(0, 140));
    return text ? JSON.parse(text) : {};
  } finally { clearTimeout(t); }
}

function apiUrl() { return 'https://api.github.com/repos/' + OWNER + '/' + REPO + '/contents/' + REPO_PATH; }

function readLocal() {
  try { return JSON.parse(fs.readFileSync(LOCAL_FILE, 'utf8')); } catch (e) { return []; }
}
function writeLocal(items) { fs.writeFileSync(LOCAL_FILE, JSON.stringify(items, null, 2)); }

async function readStore() {
  if (!useGitHub()) return readLocal();
  try {
    const data = await gh('GET', apiUrl());
    const content = Buffer.from(data.content || '', 'base64').toString('utf8');
    const arr = JSON.parse(content || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch (e) {
    if (String(e.message).indexOf('404') !== -1) return [];
    throw e;
  }
}

async function writeStore(items) {
  if (!useGitHub()) { writeLocal(items); return; }
  let sha = null;
  try { const data = await gh('GET', apiUrl()); sha = data.sha; } catch (e) { sha = null; }
  const body = {
    message: 'Update saved ideas',
    content: Buffer.from(JSON.stringify(items, null, 2)).toString('base64'),
    sha: sha || undefined
  };
  await gh('PUT', apiUrl(), body);
}

async function listSaved() { return readStore(); }

async function addSaved(idea) {
  const items = await readStore();
  const entry = { id: Date.now() + '-' + Math.random().toString(36).slice(2, 7), savedAt: new Date().toISOString() };
  for (const k in (idea || {})) entry[k] = idea[k];
  items.unshift(entry);
  await writeStore(items);
  return entry;
}

async function removeSaved(id) {
  let items = await readStore();
  items = items.filter(function (i) { return i.id !== id; });
  await writeStore(items);
  return { ok: true };
}

module.exports = { listSaved, addSaved, removeSaved, useGitHub };
