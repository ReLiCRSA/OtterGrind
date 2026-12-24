/**
 * Otter Grind — game server.
 * Serves the static game and the global top-3 leaderboard API.
 */
const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3003;
const DATA_DIR = path.join(__dirname, 'data');
const SCORES_FILE = path.join(DATA_DIR, 'scores.json');

const KEEP = 3;            // leaderboard size
const MAX_SCORE = 5000000; // sanity cap to block obvious cheating
const MAX_DISTANCE = 500000;
const RATE_WINDOW_MS = 60000;
const RATE_MAX = 10;       // submissions per minute per IP

app.use(express.json({ limit: '10kb' }));
app.use(express.static(path.join(__dirname, 'public')));

function validEntry(e) {
  return (
    e &&
    typeof e.initials === 'string' &&
    // '---' is the official skip name; everything else must be 3 letters
    (e.initials === '---' || /^[A-Z]{3}$/.test(e.initials)) &&
    Number.isFinite(e.score) && e.score >= 0 && e.score <= MAX_SCORE &&
    Number.isFinite(e.distance) && e.distance >= 0 && e.distance <= MAX_DISTANCE
  );
}

function loadScores() {
  try {
    const raw = JSON.parse(fs.readFileSync(SCORES_FILE, 'utf8'));
    if (!Array.isArray(raw)) return [];
    return raw.filter(validEntry).sort((a, b) => b.score - a.score).slice(0, KEEP);
  } catch {
    return [];
  }
}

function saveScores(list) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = SCORES_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(list, null, 2) + '\n');
  fs.renameSync(tmp, SCORES_FILE);
}

// simple per-IP submission throttle
const submissions = new Map();
function throttled(ip) {
  const now = Date.now();
  const hits = (submissions.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (hits.length >= RATE_MAX) return true;
  hits.push(now);
  submissions.set(ip, hits);
  return false;
}

app.get('/api/scores', (req, res) => {
  res.json(loadScores());
});

app.post('/api/scores', (req, res) => {
  const ip = req.ip || 'unknown';
  if (throttled(ip)) return res.status(429).json({ error: 'Too many submissions. Slow down.' });

  const { initials, score, distance } = req.body || {};
  const ini = typeof initials === 'string' ? initials.trim() : '';
  // '---' is the official skip name; everything else must be 3 letters
  if (ini !== '---' && !/^[A-Za-z]{3}$/.test(ini)) {
    return res.status(400).json({ error: 'Initials must be exactly 3 letters.' });
  }
  const s = Number(score);
  const d = Number(distance);
  if (!Number.isFinite(s) || s < 0 || s > MAX_SCORE || !Number.isFinite(d) || d < 0 || d > MAX_DISTANCE) {
    return res.status(400).json({ error: 'Score out of range.' });
  }

  const entry = {
    initials: ini.toUpperCase(),
    score: Math.round(s),
    distance: Math.round(d),
    date: new Date().toISOString().slice(0, 10),
  };
  const list = [...loadScores(), entry].sort((a, b) => b.score - a.score).slice(0, KEEP);
  saveScores(list);
  res.status(201).json(list);
});

app.get('/api/health', (req, res) => {
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`Otter Grind running at http://localhost:${PORT}`);
});