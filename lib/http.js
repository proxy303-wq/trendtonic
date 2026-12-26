// Shared fetch helpers with timeout + short in-memory cache (zero deps)
const cache = new Map();
const TTL = 4 * 60 * 1000; // 4 minutes

async function fetchWithTimeout(url, timeoutMs = 8000) {
  const controller = new AbortController();
  const t = setTimeout(function () { controller.abort(); }, timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'TrendTonic/1.0 (trend research app)', 'Accept': '*/*' }
    });
    if (!res.ok) throw new Error('HTTP ' + res.status + ' for ' + url.slice(0, 60));
    return res;
  } finally { clearTimeout(t); }
}

async function fetchJson(url, timeoutMs) {
  const res = await fetchWithTimeout(url, timeoutMs);
  return res.json();
}

async function fetchText(url, timeoutMs) {
  const res = await fetchWithTimeout(url, timeoutMs);
  return res.text();
}

function cached(key, fn) {
  const hit = cache.get(key);
  if (hit && (Date.now() - hit.at) < TTL) return Promise.resolve(hit.value);
  return fn().then(function (value) {
    cache.set(key, { at: Date.now(), value: value });
    return value;
  });
}

module.exports = { fetchJson, fetchText, cached };
