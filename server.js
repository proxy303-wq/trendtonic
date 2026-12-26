/* TrendTonic — zero-dependency Node server
   Serves the SPA and a JSON API that aggregates LIVE trend signals from
   Reddit, Google News RSS, and Wikipedia (no API keys needed). */
const http = require('http');
const fs = require('fs');
const path = require('path');

// Load .env (optional, gitignored) — must run BEFORE lib modules read process.env
(function loadEnv() {
  try {
    var envPath = path.join(__dirname, '.env');
    if (!fs.existsSync(envPath)) return;
    fs.readFileSync(envPath, 'utf8').split(/\r?\n/).forEach(function (line) {
      line = line.trim();
      if (!line || line.charAt(0) === '#') return;
      var i = line.indexOf('=');
      if (i > 0) {
        var k = line.slice(0, i).trim();
        var v = line.slice(i + 1).trim().replace(/^["']|["']$/g, '');
        if (!process.env[k]) process.env[k] = v;
      }
    });
  } catch (e) { /* ignore */ }
})();

const algorithm = require('./data/algorithm');
const tips = require('./data/tips');
const bestTimes = require('./data/best-times');
const nutrition = require('./data/nutrition');
const lifestyle = require('./data/lifestyle');
const hashtags = require('./data/hashtags');
const { getTrends } = require('./lib/trends');
const { getIdeas } = require('./lib/ideas');
const { getPulse } = require('./lib/pulse');
const { getRadar } = require('./lib/radar');
const { getBank } = require('./lib/bank');
const engagement = require('./data/engagement');
const calendar = require('./data/calendar');
const vocab = require('./lib/vocab');
const { listSaved, addSaved, removeSaved, useGitHub } = require('./lib/store');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
};

function json(res, obj, status = 200) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(body);
}

function sendFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const type = MIME[ext] || 'application/octet-stream';
  fs.readFile(filePath, (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('Not found'); return; }
    res.writeHead(200, { 'Content-Type': type });
    res.end(data);
  });
}

function serveStatic(res, pathname) {
  let p = pathname === '/' ? '/index.html' : pathname;
  // block path traversal
  const resolved = path.normalize(path.join(PUBLIC_DIR, p));
  if (!resolved.startsWith(PUBLIC_DIR)) { res.writeHead(403); res.end('Forbidden'); return; }
  sendFile(res, resolved);
}

function parseQuery(req) {
  const u = new URL(req.url, 'http://localhost');
  const q = {};
  for (const [k, v] of u.searchParams) q[k] = v;
  return { pathname: u.pathname, q };
}

function readJsonBody(req) {
  return new Promise(function (resolve, reject) {
    let data = '';
    req.on('data', function (c) { data += c; if (data.length > 1e6) { reject(new Error('body too large')); req.destroy(); } });
    req.on('end', function () {
      if (!data) return resolve({});
      try { resolve(JSON.parse(data)); } catch (e) { reject(new Error('invalid JSON body')); }
    });
    req.on('error', reject);
  });
}

async function handleApi(req, res, pathname, q) {
  if (pathname === '/api/health') return json(res, { ok: true, service: 'TrendTonic', time: new Date().toISOString() });
  if (pathname === '/api/meta') return json(res, {
    name: 'TrendTonic',
    tagline: 'Instagram growth & trend intelligence for nutrition & lifestyle creators',
    niches: ['nutrition', 'lifestyle'],
    formats: ['reel', 'carousel', 'story', 'single', 'live'],
    version: '1.0.0'
  });
  if (pathname === '/api/knowledge/algorithm') return json(res, algorithm);
  if (pathname === '/api/knowledge/tips') return json(res, tips);
  if (pathname === '/api/knowledge/best-times') return json(res, bestTimes);
  if (pathname === '/api/knowledge/nutrition') return json(res, nutrition);
  if (pathname === '/api/knowledge/lifestyle') return json(res, lifestyle);
  if (pathname === '/api/knowledge/hashtags') return json(res, hashtags);

  if (pathname === '/api/trends') {
    const topic = (q.q || '').trim();
    if (!topic) return json(res, { error: 'Missing ?q=topic' }, 400);
    const data = await getTrends(topic);
    return json(res, data);
  }

  if (pathname === '/api/ideas') {
    const data = await getIdeas({ topic: q.topic || q.q || '', niche: q.niche || 'nutrition', format: q.format || '' });
    return json(res, data);
  }

  if (pathname === '/api/pulse') {
    const data = await getPulse();
    return json(res, data);
  }

  if (pathname === '/api/radar') {
    const data = await getRadar();
    return json(res, data);
  }

  if (pathname === '/api/engagement') return json(res, engagement);
  if (pathname === '/api/calendar') return json(res, calendar);
  if (pathname === '/api/vocab') return json(res, { count: vocab.length, items: vocab });

  if (pathname === '/api/bank') {
    const data = await getBank({ topic: q.topic || q.q || '', niche: q.niche || 'nutrition', audience: q.audience || '', format: q.format || '', limit: q.limit || '60' });
    return json(res, data);
  }

  if (pathname === '/api/saved') {
    if (req.method === 'GET') {
      const data = await listSaved();
      return json(res, { storage: useGitHub() ? 'github' : 'local', count: data.length, saved: data });
    }
    if (req.method === 'POST') {
      const body = await readJsonBody(req);
      const entry = await addSaved(body);
      return json(res, { ok: true, entry: entry });
    }
    if (req.method === 'DELETE') {
      await removeSaved(q.id || '');
      return json(res, { ok: true });
    }
  }

  return json(res, { error: 'Unknown endpoint', path: pathname }, 404);
}

const server = http.createServer(async (req, res) => {
  try {
    const { pathname, q } = parseQuery(req);
    if (pathname.startsWith('/api/')) return await handleApi(req, res, pathname, q);
    return serveStatic(res, pathname);
  } catch (e) {
    json(res, { error: String(e && e.message ? e.message : e) }, 500);
  }
});

server.listen(PORT, () => {
  console.log('TrendTonic running at http://localhost:' + PORT);
  console.log('Open it in your browser. Press Ctrl+C to stop.');
});
