import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const db = require('./app.js');

/* ---------- fixtures ---------- */

const champions = {
  Kalista: { name: 'Kalista', tags: ['Marksman'] },
  Varus: { name: 'Varus', tags: ['Marksman'] },
  XinZhao: { name: 'Xin Zhao', tags: ['Fighter'] }
};

const team = {
  games: 10,
  wins: 6,
  picks: {
    Kalista: { g: 8, w: 6 }, // 80% pick rate, 75% WR, banned 4x against
    XinZhao: { g: 5, w: 2 }, // 50% pick rate, 40% WR, banned 0x
    Varus: { g: 2, w: 2 } // below the 3-game threshold
  },
  bansAgainst: { Kalista: 4, XinZhao: 0 },
  bansBy: { Varus: 5 }
};

const opponent = {
  games: 20,
  picks: {},
  bansBy: { Kalista: 6, XinZhao: 1, Varus: 0 }
};

const games = [
  {
    id: 'g1',
    date: '2025-03-01',
    league: 'LCK',
    blue: 'T1',
    red: 'Gen.G',
    winner: 'blue',
    bluePicks: ['Kalista', 'XinZhao'],
    redPicks: ['Varus', 'Ahri'],
    blueBans: [],
    redBans: []
  },
  {
    id: 'g2',
    date: '2025-05-10',
    league: 'MSI',
    blue: 'Gen.G',
    red: 'T1',
    winner: 'red',
    bluePicks: ['Varus', 'Kalista'],
    redPicks: ['XinZhao', 'Ahri'],
    blueBans: [],
    redBans: []
  },
  {
    id: 'g3',
    date: '2025-02-01',
    league: 'LCK',
    blue: 'T1',
    red: 'Hanwha Life Esports',
    winner: 'blue',
    bluePicks: ['Kalista'],
    redPicks: ['Varus'],
    blueBans: [],
    redBans: []
  }
];

/* ---------- display helpers ---------- */

test('pct formats percentages and falls back for non-finite values', () => {
  assert.equal(db.pct(0.5), '50.0%');
  assert.equal(db.pct(1 / 3), '33.3%');
  assert.equal(db.pct(NaN), '—');
  assert.equal(db.pct(undefined), '—');
});

test('championDisplayName handles string and object champion dictionaries', () => {
  assert.equal(db.championDisplayName('Kalista', champions), 'Kalista');
  assert.equal(db.championDisplayName('XinZhao', champions), 'Xin Zhao');
  assert.equal(db.championDisplayName('Ahri', { Ahri: 'Ahri' }), 'Ahri');
  // unknown ids fall back to a readable id, never throw
  assert.equal(db.championDisplayName('MonkeyKing', champions), 'Monkey King');
  assert.equal(db.championDisplayName('KSante', null), 'KSante');
  assert.equal(db.championDisplayName('', champions), '—');
});

test('championIconUrl points at Data Dragon 16.23.1', () => {
  assert.equal(
    db.championIconUrl('XinZhao'),
    'https://ddragon.leagueoflegends.com/cdn/16.23.1/img/champion/XinZhao.png'
  );
});

/* ---------- ban suggestions ---------- */

test('ban suggestions follow the documented formula', () => {
  const rows = db.computeBanSuggestions(team, 5);
  assert.ok(rows.length >= 1);
  const kalista = rows.find((row) => row.champ === 'Kalista');
  assert.ok(kalista, 'Kalista should be scored');
  // 100 * (0.5*0.8 + 0.3*0.75 + 0.2*0.4) = 70.5
  assert.equal(kalista.score, 70.5);
  assert.equal(kalista.bannedAgainst, 4);
  assert.equal(kalista.g, 8);
  assert.match(kalista.evidence, /8 picks · 75\.0% WR · 4 bans against/);
});

test('ban suggestions exclude sub-3-game champions when enough data exists', () => {
  const rows = db.computeBanSuggestions(team, 10);
  assert.equal(rows.some((row) => row.champ === 'Varus'), false);
});

test('ban suggestions are sorted by score descending and deterministic', () => {
  const first = db.computeBanSuggestions(team, 5);
  const second = db.computeBanSuggestions(team, 5);
  assert.deepEqual(second, first);
  for (let i = 1; i < first.length; i += 1) {
    assert.ok(first[i - 1].score >= first[i].score);
  }
});

test('ban suggestions fall back to all picks when nothing meets the threshold', () => {
  const small = { games: 4, picks: { Varus: { g: 1, w: 1 } }, bansAgainst: {} };
  const rows = db.computeBanSuggestions(small, 5);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].champ, 'Varus');
});

test('ban suggestions are safe on empty or malformed input', () => {
  assert.deepEqual(db.computeBanSuggestions(null, 5), []);
  assert.deepEqual(db.computeBanSuggestions({ games: 0, picks: {} }, 5), []);
});

/* ---------- pick suggestions ---------- */

test('pick suggestions subtract the opponent ban rate', () => {
  const rows = db.computePickSuggestions(team, opponent, 5);
  const kalista = rows.find((row) => row.champ === 'Kalista');
  assert.ok(kalista);
  // 100 * (0.55*0.8 + 0.35*0.75 - 0.1*0.3) = 67.25
  assert.equal(kalista.score, 67.25);
  assert.equal(kalista.opponentBans, 6);
  assert.match(kalista.evidence, /opponent bans 6×/);

  const xin = rows.find((row) => row.champ === 'XinZhao');
  assert.equal(xin.score, 41);
});

test('pick suggestions handle a missing opponent without throwing', () => {
  const rows = db.computePickSuggestions(team, null, 5);
  const kalista = rows.find((row) => row.champ === 'Kalista');
  assert.equal(kalista.opponentBans, 0);
  assert.equal(kalista.score, 70.25);
});

test('pick suggestions return an empty list without picks or games', () => {
  assert.deepEqual(db.computePickSuggestions({}, team, 5), []);
  assert.deepEqual(db.computePickSuggestions(team, null, 0), []);
});

/* ---------- head to head ---------- */

test('headToHead counts wins from both sides and sorts newest first', () => {
  const h2h = db.headToHead(games, 'T1', 'Gen.G');
  assert.equal(h2h.games.length, 2);
  assert.equal(h2h.winsA, 2);
  assert.equal(h2h.winsB, 0);
  assert.equal(h2h.games[0].date, '2025-05-10');
  assert.equal(h2h.games[1].date, '2025-03-01');
  assert.equal(h2h.games[0].winnerTeam, 'T1');
});

test('headToHead is symmetric and ignores unrelated games', () => {
  const a = db.headToHead(games, 'T1', 'Gen.G');
  const b = db.headToHead(games, 'Gen.G', 'T1');
  assert.equal(a.winsA, b.winsB);
  assert.equal(a.winsB, b.winsA);
  assert.equal(db.headToHead(games, 'T1', 'Hanwha Life Esports').games.length, 1);
});

test('headToHead is safe with missing games', () => {
  assert.deepEqual(db.headToHead(undefined, 'T1', 'Gen.G'), { games: [], winsA: 0, winsB: 0 });
});

/* ---------- champion vs champion ---------- */

test('championVsChampion counts games where the champions opposed each other', () => {
  const res = db.championVsChampion(games, 'Kalista', 'Varus');
  assert.equal(res.games, 2);
  assert.equal(res.winsA, 2);
  assert.equal(res.winsB, 0);
  assert.equal(res.list[0].date, '2025-03-01');
  assert.equal(res.list[0].aTeam, 'T1');
});

test('championVsChampion detects the champion on either side', () => {
  const res = db.championVsChampion(games, 'Varus', 'Kalista');
  assert.equal(res.games, 2);
  assert.equal(res.winsA, 0);
  assert.equal(res.winsB, 2);
});

test('championVsChampion rejects identical or missing champions', () => {
  assert.equal(db.championVsChampion(games, 'Kalista', 'Kalista').games, 0);
  assert.equal(db.championVsChampion(games, 'Kalista', '').games, 0);
  assert.equal(db.championVsChampion(null, 'Kalista', 'Varus').games, 0);
});

/* ---------- module surface ---------- */

test('exports the helpers the browser depends on', () => {
  const expected = [
    'pct',
    'championDisplayName',
    'championIconUrl',
    'computeBanSuggestions',
    'computePickSuggestions',
    'headToHead',
    'championVsChampion'
  ];
  for (const name of expected) assert.equal(typeof db[name], 'function', name + ' should be exported');
});
