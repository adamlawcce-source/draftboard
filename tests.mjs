import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';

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

/* ---------- leaderboard ---------- */

const entry = (score, extra = {}) => ({
  player: 'Ada',
  team: 'T1',
  opponent: 'Gen.G',
  score,
  bans: [{ champ: 'Kalista' }, { champ: 'Varus' }],
  picks: [{ champ: 'XinZhao' }],
  date: '2026-12-13T10:00:00.000Z',
  ...extra
});

test('draftPlanScore averages ban and pick scores, rounded to 1 decimal', () => {
  const bans = [{ score: 70.5 }, { score: 41 }];
  const picks = [{ score: 67.25 }];
  // (70.5 + 41 + 67.25) / 3 = 59.583… -> 59.6
  assert.equal(db.draftPlanScore(bans, picks), 59.6);
  assert.equal(db.draftPlanScore([], []), 0);
  assert.equal(db.draftPlanScore(null, undefined), 0);
  assert.equal(db.draftPlanScore([{ score: 'x' }], [{ score: 50 }]), 50);
});

test('createLeaderboardEntry normalizes rows, trims and rounds', () => {
  const made = db.createLeaderboardEntry(entry(42.26, { player: '  Ada Lovelace  ' }));
  assert.equal(made.player, 'Ada Lovelace');
  assert.equal(made.score, 42.3);
  assert.deepEqual(made.bans, ['Kalista', 'Varus']);
  assert.deepEqual(made.picks, ['XinZhao']);
  assert.equal(made.date, '2026-12-13T10:00:00.000Z');
  assert.equal(db.createLeaderboardEntry({ team: '', opponent: 'Gen.G', score: 1 }), null);
  assert.equal(db.createLeaderboardEntry({ team: 'T1', opponent: 'Gen.G', score: 'x' }), null);
  assert.equal(db.createLeaderboardEntry(null), null);
});

test('leaderboardEntryKey is stable, distinguishes entries and handles invalid input', () => {
  const base = entry(42.26);
  const key = db.leaderboardEntryKey(base);
  assert.equal(key, db.leaderboardEntryKey(entry(42.29, { player: ' Ada ' })));
  assert.notEqual(key, db.leaderboardEntryKey(entry(42.4)));
  assert.notEqual(key, db.leaderboardEntryKey(entry(42.26, { team: 'Gen.G' })));
  assert.notEqual(key, db.leaderboardEntryKey(entry(42.26, { opponent: 'T1' })));
  assert.notEqual(key, db.leaderboardEntryKey(entry(42.26, { player: 'Grace' })));
  assert.notEqual(key, db.leaderboardEntryKey(entry(42.26, { date: '2026-12-14T10:00:00.000Z' })));
  assert.equal(db.leaderboardEntryKey(null), null);
  assert.equal(db.leaderboardEntryKey({ team: 'T1', opponent: 'Gen.G', score: 'x' }), null);
});

test('addLeaderboardEntry sorts by score, caps at top 5 and reports rank', () => {
  let board = [];
  for (const score of [10, 50, 30, 20, 40]) {
    board = db.addLeaderboardEntry(board, entry(score)).entries;
  }
  assert.deepEqual(board.map((row) => row.score), [50, 40, 30, 20, 10]);

  const inserted = db.addLeaderboardEntry(board, entry(45));
  assert.equal(inserted.rank, 2);
  assert.deepEqual(inserted.entries.map((row) => row.score), [50, 45, 40, 30, 20]);

  const tooLow = db.addLeaderboardEntry(inserted.entries, entry(5));
  assert.equal(tooLow.rank, null);
  assert.deepEqual(tooLow.entries.map((row) => row.score), [50, 45, 40, 30, 20]);
});

test('leaderboard ties go to whoever reached the score first', () => {
  const later = entry(40, { player: 'Later', date: '2026-12-13T12:00:00.000Z' });
  const earlier = entry(40, { player: 'Earlier', date: '2026-12-13T09:00:00.000Z' });
  const board = db.addLeaderboardEntry([later], earlier).entries;
  assert.deepEqual(board.map((row) => row.player), ['Earlier', 'Later']);
});

test('parseLeaderboard survives corrupt or malformed stored data', () => {
  assert.deepEqual(db.parseLeaderboard(null), []);
  assert.deepEqual(db.parseLeaderboard('not json{'), []);
  assert.deepEqual(db.parseLeaderboard('{"score":1}'), []);
  const mixed = JSON.stringify([entry(30), { team: 'T1' }, null, entry(60)]);
  assert.deepEqual(db.parseLeaderboard(mixed).map((row) => row.score), [60, 30]);
});

test('leaderboard storage round-trips through an injected storage', () => {
  const backing = new Map();
  const storage = {
    getItem: (key) => (backing.has(key) ? backing.get(key) : null),
    setItem: (key, value) => backing.set(key, value),
    removeItem: (key) => backing.delete(key)
  };
  assert.deepEqual(db.loadLeaderboard(storage), []);
  assert.equal(db.saveLeaderboard(storage, [entry(30), entry(60)]), true);
  assert.ok(backing.has(db.LEADERBOARD_KEY));
  assert.deepEqual(db.loadLeaderboard(storage).map((row) => row.score), [60, 30]);
  assert.equal(db.clearLeaderboard(storage), true);
  assert.deepEqual(db.loadLeaderboard(storage), []);
});

test('leaderboard storage failures never throw (blocked localStorage)', () => {
  const blocked = {
    getItem: () => { throw new Error('blocked'); },
    setItem: () => { throw new Error('blocked'); },
    removeItem: () => { throw new Error('blocked'); }
  };
  assert.deepEqual(db.loadLeaderboard(blocked), []);
  assert.equal(db.saveLeaderboard(blocked, [entry(10)]), false);
  assert.equal(db.clearLeaderboard(blocked), false);
  assert.deepEqual(db.loadLeaderboard(null), []);
  assert.equal(db.saveLeaderboard(null, []), false);
});

test('formatLeaderboardDate renders a local date and time', () => {
  assert.match(db.formatLeaderboardDate('2026-12-13T10:05:00.000Z'), /^2026-12-1[23] \d{2}:\d{2}$/);
  assert.equal(db.formatLeaderboardDate('not a date'), '—');
});

test('leaderboard panel exposes save, next-player and reset controls', () => {
  const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
  for (const id of ['playerName', 'currentPlanScore', 'savePlanBtn', 'nextPlayerBtn',
    'resetLeaderboardBtn', 'leaderboardList', 'leaderboardStatus']) {
    assert.match(html, new RegExp('id="' + id + '"'), id + ' should exist');
  }
});

/* ---------- Draft Duel game ---------- */

const duelData = {
  teams: {
    Alpha: {
      games: 100, wins: 60,
      picks: { Kalista: { g: 40, w: 30 }, Varus: { g: 20, w: 10 }, XinZhao: { g: 10, w: 4 }, Ahri: { g: 5, w: 2 } },
      bansAgainst: { Kalista: 30, Varus: 5 },
      bansBy: { Kalista: 10, Varus: 2 }
    },
    Beta: {
      games: 100, wins: 55,
      picks: { Kalista: { g: 10, w: 4 }, Varus: { g: 35, w: 24 }, XinZhao: { g: 25, w: 15 }, Ahri: { g: 8, w: 3 } },
      bansAgainst: { Varus: 40, XinZhao: 10 },
      bansBy: { Varus: 20, Kalista: 15 }
    },
    Tiny: { games: 5, wins: 1, picks: { Kalista: { g: 5, w: 1 } }, bansAgainst: {}, bansBy: {} }
  }
};

test('game rounds deal 4 distinct choices with a real best answer', () => {
  const [round] = db.createGameRound(duelData, db.hashSeed('seed-1'), 1);
  assert.ok(round);
  assert.equal(round.kind, 'ban'); // odd rounds are bans
  assert.equal(round.choices.length, 4);
  assert.equal(new Set(round.choices.map((c) => c.champ)).size, 4);
  assert.ok(round.choices.some((c) => c.champ === round.bestChamp));
  assert.equal(Math.max(...round.choices.map((c) => c.score)), round.bestScore);
  assert.notEqual(round.team, round.opponent);
  assert.ok(![round.team, round.opponent].includes('Tiny')); // 40+ games only
  for (const choice of round.choices) assert.match(choice.evidence, /picks ·/);

  const [pickRound] = db.createGameRound(duelData, db.hashSeed('seed-1'), 2);
  assert.equal(pickRound.kind, 'pick'); // even rounds are picks
});

test('game rounds are deterministic for a seed and safe on thin data', () => {
  const a = db.createGameRound(duelData, db.hashSeed('booth'), 1)[0];
  const b = db.createGameRound(duelData, db.hashSeed('booth'), 1)[0];
  assert.deepEqual(a, b);
  assert.equal(db.createGameRound({ teams: {} }, 1, 1)[0], null);
  assert.equal(db.createGameRound(null, 1, 1)[0], null);
});

test('pointsForChoice rewards the best call, streaks, and close calls', () => {
  const round = {
    bestChamp: 'Kalista', bestScore: 40,
    choices: [
      { champ: 'Kalista', score: 40 },
      { champ: 'Varus', score: 38 },
      { champ: 'Ahri', score: 20 }
    ]
  };
  const perfect = db.pointsForChoice(round, 'Kalista', 0);
  assert.equal(perfect.points, 125); // 100 base + 25 perfect, no streak yet
  assert.equal(perfect.grade, 'perfect');
  assert.equal(db.pointsForChoice(round, 'Kalista', 3).points, 155); // +30 streak
  assert.equal(db.pointsForChoice(round, 'Kalista', 99).streakBonus, 50); // capped

  const close = db.pointsForChoice(round, 'Varus', 3);
  assert.equal(close.points, 95); // round(100 * 38/40), no bonuses
  assert.equal(close.grade, 'great');
  assert.equal(close.streakAfter, 0);

  const miss = db.pointsForChoice(round, 'Ahri', 0);
  assert.equal(miss.points, 50);
  assert.equal(miss.grade, 'miss');
  assert.equal(db.pointsForChoice(round, 'Nope', 0), null);
  assert.equal(db.pointsForChoice(null, 'Kalista', 0), null);
});

test('a full session flows ready -> playing -> feedback -> next round', () => {
  let session = db.createDraftDuel(duelData, { seed: 'flow', durationSec: 90 });
  assert.equal(session.status, 'ready');
  assert.equal(session.timeLeft, 90);
  assert.equal(session.score, 0);

  // Cannot answer before starting.
  assert.equal(db.answerDraftDuel(session, session.currentRound.bestChamp), session);

  session = db.startDraftDuel(session);
  assert.equal(session.status, 'playing');
  const best = session.currentRound.bestChamp;
  session = db.answerDraftDuel(session, best);
  assert.equal(session.status, 'feedback');
  assert.equal(session.score, 125);
  assert.equal(session.correct, 1);
  assert.equal(session.answered, 1);
  assert.equal(session.streak, 1);
  assert.equal(session.history.length, 1);

  // Double-answering in feedback is a no-op.
  assert.equal(db.answerDraftDuel(session, best), session);

  session = db.nextDraftDuelRound(session, duelData);
  assert.equal(session.status, 'playing');
  assert.equal(session.roundIndex, 2);
  assert.equal(session.currentRound.kind, 'pick');
  assert.equal(session.lastResult, null);
});

test('wrong answers reset the streak but still score evidence points', () => {
  let session = db.startDraftDuel(db.createDraftDuel(duelData, { seed: 'streak' }));
  session = db.answerDraftDuel(session, session.currentRound.bestChamp);
  session = db.nextDraftDuelRound(session, duelData);
  const wrong = session.currentRound.choices.find((c) => c.champ !== session.currentRound.bestChamp);
  const scoreBefore = session.score;
  session = db.answerDraftDuel(session, wrong.champ);
  assert.equal(session.streak, 0);
  assert.equal(session.bestStreak, 1);
  assert.ok(session.score > scoreBefore); // partial evidence points
  assert.equal(session.correct, 1);
  assert.equal(session.answered, 2);
});

test('the clock finishes the session at zero and only ticks in play', () => {
  let session = db.createDraftDuel(duelData, { seed: 'clock', durationSec: 90 });
  assert.equal(db.tickDraftDuel(session, 10), session); // ready: no tick
  session = db.startDraftDuel(session);
  session = db.tickDraftDuel(session, 30);
  assert.equal(session.timeLeft, 60);
  assert.equal(session.status, 'playing');
  session = db.tickDraftDuel(session, 999);
  assert.equal(session.timeLeft, 0);
  assert.equal(session.status, 'finished');
  // Next round after time-out stays finished.
  assert.equal(db.nextDraftDuelRound(session, duelData).status, 'finished');
  assert.equal(db.formatGameClock(90), '1:30');
  assert.equal(db.formatGameClock(9.2), '0:10');
  assert.equal(db.formatGameClock(0), '0:00');
});

test('draftDuelGrade bands the final score', () => {
  assert.equal(db.draftDuelGrade(950), 'S');
  assert.equal(db.draftDuelGrade(700), 'A');
  assert.equal(db.draftDuelGrade(500), 'B');
  assert.equal(db.draftDuelGrade(300), 'C');
  assert.equal(db.draftDuelGrade(120), 'D');
  assert.equal(db.draftDuelGrade('x'), 'D');
});

test('game leaderboard keeps top 5, separate from the plan board', () => {
  const gameEntry = (score, extra = {}) => ({
    player: 'Ada', score, correct: 5, answered: 8, bestStreak: 3,
    date: '2026-12-14T10:00:00.000Z', ...extra
  });
  let board = [];
  for (const score of [100, 900, 400, 700, 200, 50]) {
    board = db.addGameLeaderboardEntry(board, gameEntry(score)).entries;
  }
  assert.deepEqual(board.map((row) => row.score), [900, 700, 400, 200, 100]);
  const inserted = db.addGameLeaderboardEntry(board, gameEntry(800));
  assert.equal(inserted.rank, 2);
  assert.equal(db.addGameLeaderboardEntry(inserted.entries, gameEntry(10)).rank, null);
  assert.equal(db.createGameLeaderboardEntry({ score: -5 }), null);
  assert.deepEqual(db.parseGameLeaderboard('broken{'), []);

  const backing = new Map();
  const storage = {
    getItem: (key) => (backing.has(key) ? backing.get(key) : null),
    setItem: (key, value) => backing.set(key, value),
    removeItem: (key) => backing.delete(key)
  };
  assert.equal(db.saveGameLeaderboard(storage, [gameEntry(500)]), true);
  assert.ok(backing.has(db.GAME_LEADERBOARD_KEY));
  assert.notEqual(db.GAME_LEADERBOARD_KEY, db.LEADERBOARD_KEY);
  assert.equal(db.loadGameLeaderboard(storage)[0].score, 500);
  assert.equal(db.clearGameLeaderboard(storage), true);
  assert.deepEqual(db.loadGameLeaderboard(storage), []);
  const blocked = {
    getItem: () => { throw new Error('blocked'); },
    setItem: () => { throw new Error('blocked'); },
    removeItem: () => { throw new Error('blocked'); }
  };
  assert.deepEqual(db.loadGameLeaderboard(blocked), []);
  assert.equal(db.saveGameLeaderboard(blocked, []), false);
});

test('game panel is the front view and the coach board stays reachable', () => {
  const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
  for (const id of ['gameView', 'boardView', 'showGameBtn', 'showBoardBtn',
    'duelClock', 'duelScore', 'duelStreak', 'duelChoices', 'duelStartBtn',
    'duelNextBtn', 'duelSaveBtn', 'duelAgainBtn', 'duelNextPlayerBtn',
    'duelLeaderboardList', 'duelPlayerName']) {
    assert.match(html, new RegExp('id="' + id + '"'), id + ' should exist');
  }
  // Game markup comes before the board, and the board starts hidden.
  assert.ok(html.indexOf('id="gameView"') < html.indexOf('id="boardView"'));
  assert.match(html, /id="boardView" hidden/);
  assert.match(html, /90 seconds/);
});

/* ---------- Fearless best-of-5 ---------- */

// 80 champions in both pools, so a full 5-game series (50 locked picks)
// never runs dry. Earlier champions are stronger for Alpha, later ones
// for Beta, so ban/pick suggestions differ by side.
const fearlessData = (() => {
  const champs = {};
  const alphaPicks = {};
  const betaPicks = {};
  const alphaBansAgainst = {};
  const betaBansAgainst = {};
  for (let i = 1; i <= 80; i += 1) {
    const id = 'Champ' + String(i).padStart(2, '0');
    champs[id] = { name: 'Champion ' + i, tags: [] };
    alphaPicks[id] = { g: 10 + (i % 7), w: Math.max(1, 12 - Math.floor(i / 8)) };
    betaPicks[id] = { g: 10 + (i % 5), w: Math.max(1, 4 + Math.floor(i / 8)) };
    alphaBansAgainst[id] = i % 9;
    betaBansAgainst[id] = (80 - i) % 9;
  }
  return {
    champions: champs,
    teams: {
      Alpha: {
        games: 100, wins: 58, picks: alphaPicks,
        bansAgainst: alphaBansAgainst, bansBy: betaBansAgainst
      },
      Beta: {
        games: 100, wins: 52, picks: betaPicks,
        bansAgainst: betaBansAgainst, bansBy: alphaBansAgainst
      }
    }
  };
})();

function draftTopSuggestion(series) {
  let next = series;
  let guard = 0;
  while (next.status === 'drafting' && guard < 30) {
    const top = db.fearlessSuggestions(next, fearlessData, 1)[0];
    assert.ok(top, 'a suggestion exists on every user turn');
    assert.ok(!next.lockedOut.includes(top.champ), 'locked-out champion never suggested');
    next = db.playFearlessChoice(next, fearlessData, top.champ);
    guard += 1;
  }
  return next;
}

test('fearless turn sequence is 3 bans each, then 1-2-2-2-2-1 picks', () => {
  const turns = db.fearlessTurnSequence();
  assert.equal(turns.length, 16);
  assert.deepEqual(turns.slice(0, 6).map((t) => t.kind + ':' + t.side),
    ['ban:blue', 'ban:red', 'ban:blue', 'ban:red', 'ban:blue', 'ban:red']);
  assert.deepEqual(turns.slice(6).map((t) => t.side),
    ['blue', 'red', 'red', 'blue', 'blue', 'red', 'red', 'blue', 'blue', 'red']);
  assert.ok(turns.slice(6).every((t) => t.kind === 'pick'));
  for (const side of ['blue', 'red']) {
    assert.equal(turns.filter((t) => t.kind === 'ban' && t.side === side).length, 3);
    assert.equal(turns.filter((t) => t.kind === 'pick' && t.side === side).length, 5);
  }
});

test('fearless series starts with the user banning and evidence suggestions', () => {
  assert.equal(db.createFearlessSeries(fearlessData, 'Alpha', 'Alpha'), null);
  assert.equal(db.createFearlessSeries(fearlessData, 'Alpha', 'Nope'), null);
  assert.equal(db.createFearlessSeries(null, 'Alpha', 'Beta'), null);

  const series = db.createFearlessSeries(fearlessData, 'Alpha', 'Beta', { seed: 'bo5' });
  assert.equal(series.status, 'drafting');
  assert.equal(series.gameNumber, 1);
  assert.equal(series.scoreA + series.scoreB, 0);
  assert.deepEqual(series.lockedOut, []);
  assert.equal(db.fearlessBlueTeam(series), 'Alpha'); // user blue in game 1
  assert.deepEqual(db.fearlessCurrentTurn(series),
    { kind: 'ban', side: 'blue', team: 'Alpha', isUser: true });

  const suggestions = db.fearlessSuggestions(series, fearlessData);
  assert.equal(suggestions.length, 8);
  // Ban suggestions are the coach board's ban scores against Beta.
  const boardTop = db.computeBanSuggestions(fearlessData.teams.Beta, 1)[0];
  assert.equal(suggestions[0].champ, boardTop.champ);
  for (const row of suggestions) assert.match(row.evidence, /picks ·/);
  for (let i = 1; i < suggestions.length; i += 1) {
    assert.ok(suggestions[i - 1].score >= suggestions[i].score);
  }
});

test('opponent coach auto-answers and invalid fearless moves are rejected', () => {
  let series = db.createFearlessSeries(fearlessData, 'Alpha', 'Beta', { seed: 'auto' });
  const top = db.fearlessSuggestions(series, fearlessData, 1)[0].champ;
  series = db.playFearlessChoice(series, fearlessData, top);
  assert.deepEqual(series.current.bansA, [top]);
  assert.equal(series.current.bansB.length, 1); // opponent banned back
  assert.notEqual(series.current.bansB[0], top);
  assert.equal(db.fearlessCurrentTurn(series).isUser, true);

  // Already-used and unknown champions change nothing.
  assert.equal(db.playFearlessChoice(series, fearlessData, top), series);
  assert.equal(db.playFearlessChoice(series, fearlessData, 'NotAChampion'), series);
  assert.equal(db.applyFearlessChoice(series, fearlessData, series.current.bansB[0]), series);
  // Simulating / advancing before the draft ends changes nothing.
  assert.equal(db.simulateFearlessGame(series, fearlessData), series);
  assert.equal(db.nextFearlessGame(series, fearlessData), series);
});

test('a drafted game simulates, locks its ten picks, and swaps sides', () => {
  let series = db.createFearlessSeries(fearlessData, 'Alpha', 'Beta', { seed: 'game1' });
  series = draftTopSuggestion(series);
  assert.equal(series.status, 'draftComplete');
  assert.equal(series.current.bansA.length, 3);
  assert.equal(series.current.bansB.length, 3);
  assert.equal(series.current.picksA.length, 5);
  assert.equal(series.current.picksB.length, 5);
  const used = db.fearlessUnavailable(series);
  assert.equal(new Set(used).size, 16); // no champion used twice in a game

  const strength = db.fearlessDraftStrength(series, fearlessData);
  assert.ok(strength.winProbabilityA >= 0.15 && strength.winProbabilityA <= 0.85);
  assert.equal(strength.teamA.picks.length, 5);
  assert.ok(strength.teamA.average > 0 && strength.teamB.average > 0);

  const gameOnePicks = series.current.picksA.concat(series.current.picksB);
  series = db.simulateFearlessGame(series, fearlessData);
  assert.equal(series.status, 'gameComplete');
  assert.equal(series.scoreA + series.scoreB, 1);
  assert.ok(['Alpha', 'Beta'].includes(series.lastGameWinner));
  assert.deepEqual(series.lockedOut.slice().sort(), gameOnePicks.slice().sort());
  assert.equal(series.history.length, 1);
  assert.equal(series.history[0].winner, series.lastGameWinner);

  series = db.nextFearlessGame(series, fearlessData);
  assert.equal(series.gameNumber, 2);
  assert.equal(series.status, 'drafting');
  assert.equal(db.fearlessBlueTeam(series), 'Beta'); // sides swap
  assert.equal(series.current.bansB.length, 1); // opponent (blue) banned first
  assert.equal(db.fearlessCurrentTurn(series).isUser, true);
  // Locked-out picks are neither suggested nor playable in game 2.
  for (const row of db.fearlessSuggestions(series, fearlessData)) {
    assert.ok(!gameOnePicks.includes(row.champ));
  }
  assert.equal(db.playFearlessChoice(series, fearlessData, gameOnePicks[0]), series);
});

test('a full fearless series ends at 3 wins with no champion picked twice', () => {
  let series = db.createFearlessSeries(fearlessData, 'Alpha', 'Beta', { seed: 'series' });
  let guard = 0;
  while (series.status !== 'seriesComplete' && guard < 200) {
    if (series.status === 'drafting') series = draftTopSuggestion(series);
    else if (series.status === 'draftComplete') series = db.simulateFearlessGame(series, fearlessData);
    else if (series.status === 'gameComplete') series = db.nextFearlessGame(series, fearlessData);
    guard += 1;
  }
  assert.equal(series.status, 'seriesComplete');
  assert.ok(series.history.length >= 3 && series.history.length <= 5);
  assert.equal(Math.max(series.scoreA, series.scoreB), 3);
  assert.equal(series.seriesWinner, series.scoreA === 3 ? 'Alpha' : 'Beta');
  const allPicks = series.history.flatMap((g) => g.picksA.concat(g.picksB));
  assert.equal(allPicks.length, series.history.length * 10);
  assert.equal(new Set(allPicks).size, allPicks.length); // Fearless lockout held
  assert.equal(series.lockedOut.length, allPicks.length);

  // Reset clears score, lockout and history for the same matchup.
  const reset = db.resetFearlessSeries(series, fearlessData, { seed: 'again' });
  assert.equal(reset.status, 'drafting');
  assert.equal(reset.gameNumber, 1);
  assert.equal(reset.scoreA + reset.scoreB, 0);
  assert.deepEqual(reset.lockedOut, []);
  assert.deepEqual(reset.history, []);
  assert.equal(reset.teamA, 'Alpha');
  assert.equal(reset.teamB, 'Beta');
});

test('fearless simulation is deterministic for a seed', () => {
  const playSeries = () => {
    let series = db.createFearlessSeries(fearlessData, 'Alpha', 'Beta', { seed: 'replay' });
    let guard = 0;
    while (series.status !== 'seriesComplete' && guard < 200) {
      if (series.status === 'drafting') series = draftTopSuggestion(series);
      else if (series.status === 'draftComplete') series = db.simulateFearlessGame(series, fearlessData);
      else if (series.status === 'gameComplete') series = db.nextFearlessGame(series, fearlessData);
      guard += 1;
    }
    return series;
  };
  const a = playSeries();
  const b = playSeries();
  assert.equal(a.scoreA, b.scoreA);
  assert.equal(a.scoreB, b.scoreB);
  assert.deepEqual(a.history.map((g) => g.winner), b.history.map((g) => g.winner));
  assert.deepEqual(a.lockedOut, b.lockedOut);
});

test('fearless panel exists, starts hidden, and keeps duel and board reachable', () => {
  const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
  for (const id of ['fearlessView', 'showFearlessBtn', 'fearlessTeamA', 'fearlessTeamB',
    'fearlessStartBtn', 'fearlessResetBtn', 'fearlessScoreA', 'fearlessScoreB',
    'fearlessTurn', 'fearlessBansA', 'fearlessPicksA', 'fearlessBansB', 'fearlessPicksB',
    'fearlessLockedOut', 'fearlessSuggestions', 'fearlessSimulateBtn',
    'fearlessNextBtn', 'fearlessAgainBtn', 'fearlessHistory',
    'fearlessExportBtn', 'seriesPlanPrint']) {
    assert.match(html, new RegExp('id="' + id + '"'), id + ' should exist');
  }
  assert.match(html, /id="fearlessView"[^>]*hidden/);
  assert.match(html, /Fearless Bo5/);
  assert.match(html, /locked out for the rest of the series/);
  // Duel stays the front view, board still present.
  assert.ok(html.indexOf('id="gameView"') < html.indexOf('id="fearlessView"'));
  assert.ok(html.indexOf('id="fearlessView"') < html.indexOf('id="boardView"'));
});

test('series plan exports the actual played series with evidence', () => {
  let series = db.createFearlessSeries(fearlessData, 'Alpha', 'Beta', { seed: 'plan' });
  series = draftTopSuggestion(series);
  series = db.simulateFearlessGame(series, fearlessData);

  const plan = db.buildSeriesPlan(series, fearlessData);
  assert.equal(plan.teamA, 'Alpha');
  assert.equal(plan.teamB, 'Beta');
  assert.equal(plan.scoreA + plan.scoreB, 1);
  assert.equal(plan.seriesWinner, null);
  assert.equal(plan.games.length, 1); // simulated game not duplicated
  const game = plan.games[0];
  assert.equal(game.number, 1);
  assert.equal(game.blueTeam, 'Alpha');
  assert.equal(game.redTeam, 'Beta');
  assert.equal(game.winner, series.history[0].winner);
  assert.ok(game.winProbabilityA >= 0.15 && game.winProbabilityA <= 0.85);
  assert.equal(game.inProgress, false);
  assert.deepEqual(game.bansA, series.history[0].bansA);
  assert.deepEqual(game.picksA.map((row) => row.champ), series.history[0].picksA);
  assert.deepEqual(game.picksB.map((row) => row.champ), series.history[0].picksB);
  // Per-pick evidence score + text from the coach-board formula.
  for (const row of game.picksA.concat(game.picksB)) {
    assert.ok(Number.isFinite(row.score) && row.score > 0);
    assert.match(row.evidence, /picks ·/);
    assert.ok(row.name.length > 0);
  }
  assert.deepEqual(plan.lockedOut.slice().sort(),
    series.history[0].picksA.concat(series.history[0].picksB).sort());

  const html = db.renderSeriesPlan(plan);
  assert.match(html, /series-plan/);
  assert.match(html, /Alpha \d – \d Beta/);
  assert.match(html, /Game 1/);
  assert.match(html, /Locked out/);
  assert.ok(html.includes(game.picksA[0].name));
});

test('series plan includes the in-progress draft, and only once drafted', () => {
  let series = db.createFearlessSeries(fearlessData, 'Alpha', 'Beta', { seed: 'live' });
  // Nothing drafted yet: no games in the plan.
  assert.deepEqual(db.buildSeriesPlan(series, fearlessData).games, []);

  const top = db.fearlessSuggestions(series, fearlessData, 1)[0].champ;
  series = db.playFearlessChoice(series, fearlessData, top);
  let plan = db.buildSeriesPlan(series, fearlessData);
  assert.equal(plan.games.length, 1);
  assert.equal(plan.games[0].inProgress, true);
  assert.equal(plan.games[0].winner, null);
  assert.equal(plan.games[0].winProbabilityA, null);
  assert.deepEqual(plan.games[0].bansA, [top]);
  assert.equal(plan.games[0].bansB.length, 1);

  // Draft complete but not simulated: still one in-progress game,
  // now with the model probability attached.
  series = draftTopSuggestion(series);
  assert.equal(series.status, 'draftComplete');
  plan = db.buildSeriesPlan(series, fearlessData);
  assert.equal(plan.games.length, 1);
  assert.equal(plan.games[0].picksA.length, 5);
  assert.ok(plan.games[0].winProbabilityA >= 0.15);
  assert.match(db.renderSeriesPlan(plan), /In progress/);
});

test('series plan is null-safe and works without data', () => {
  assert.equal(db.buildSeriesPlan(null, fearlessData), null);
  assert.equal(db.buildSeriesPlan(undefined, null), null);
  assert.equal(db.buildSeriesPlan({}, fearlessData), null);
  assert.equal(db.renderSeriesPlan(null), '');
  assert.equal(db.renderSeriesPlan(undefined), '');
  assert.equal(db.renderSeriesPlan({}), '');

  let series = db.createFearlessSeries(fearlessData, 'Alpha', 'Beta', { seed: 'nodata' });
  series = draftTopSuggestion(series);
  const plan = db.buildSeriesPlan(series, null);
  assert.equal(plan.games.length, 1);
  assert.equal(plan.games[0].picksA[0].score, null);
  assert.match(plan.games[0].picksA[0].evidence, /no games for Alpha/);
  assert.match(db.renderSeriesPlan(plan), /Game 1/);
});

test('series plan HTML escapes team and champion names', () => {
  const plan = {
    teamA: '<script>alert(1)</script>',
    teamB: 'Beta & "Co"',
    scoreA: 1,
    scoreB: 0,
    seriesWinner: null,
    lockedOut: ['<img src=x>'],
    games: [{
      number: 1,
      blueTeam: '<script>alert(1)</script>',
      redTeam: 'Beta & "Co"',
      bansA: ['<b>Ban</b>'],
      bansB: [],
      picksA: [{ champ: 'X', name: '<i>Pick</i>', score: 12.34, evidence: 'a < b' }],
      picksB: [],
      winner: '<script>alert(1)</script>',
      winProbabilityA: 0.5,
      inProgress: false
    }]
  };
  const html = db.renderSeriesPlan(plan);
  assert.ok(!html.includes('<script>'));
  assert.ok(!html.includes('<img'));
  assert.ok(!html.includes('<b>Ban</b>'));
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /Beta &amp; &quot;Co&quot;/);
  assert.match(html, /12\.3/);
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
    'championVsChampion',
    'draftPlanScore',
    'createLeaderboardEntry',
    'leaderboardEntryKey',
    'sortLeaderboard',
    'addLeaderboardEntry',
    'parseLeaderboard',
    'serializeLeaderboard',
    'loadLeaderboard',
    'saveLeaderboard',
    'clearLeaderboard',
    'formatLeaderboardDate',
    'createGameRound',
    'pointsForChoice',
    'createDraftDuel',
    'startDraftDuel',
    'answerDraftDuel',
    'nextDraftDuelRound',
    'tickDraftDuel',
    'finishDraftDuel',
    'draftDuelGrade',
    'formatGameClock',
    'createGameLeaderboardEntry',
    'addGameLeaderboardEntry',
    'loadGameLeaderboard',
    'saveGameLeaderboard',
    'clearGameLeaderboard',
    'fearlessTurnSequence',
    'fearlessBlueTeam',
    'fearlessRedTeam',
    'fearlessCurrentTurn',
    'fearlessUnavailable',
    'fearlessSuggestions',
    'applyFearlessChoice',
    'advanceFearlessOpponent',
    'playFearlessChoice',
    'createFearlessSeries',
    'resetFearlessSeries',
    'fearlessDraftStrength',
    'simulateFearlessGame',
    'nextFearlessGame',
    'buildSeriesPlan',
    'renderSeriesPlan',
    'predictOpponentBans',
    'decisionLine',
    'championPhaseStats',
    'compPhaseComparison'
  ];
  for (const name of expected) assert.equal(typeof db[name], 'function', name + ' should be exported');
  assert.equal(db.LEADERBOARD_LIMIT, 5);
  assert.equal(db.GAME_DURATION_SEC, 90);
  assert.equal(db.GAME_CHOICES, 4);
  assert.equal(db.FEARLESS_MAX_GAMES, 5);
  assert.equal(db.FEARLESS_WINS_NEEDED, 3);
  assert.equal(db.FEARLESS_BANS_PER_TEAM, 3);
  assert.equal(db.FEARLESS_PICKS_PER_TEAM, 5);
});

test('ban section explains the score weights and near-ties in place', () => {
  const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
  assert.match(html, /Score = 50% pick presence \+ 30% win rate \+ 20% bans against/);
  assert.match(html, /Scores within about 1 point are effectively tied/);
});

test('opponent ban forecast ranks threatened pool champions with alternatives', () => {
  const series = db.createFearlessSeries(fearlessData, 'Alpha', 'Beta', { seed: 'fc' });
  const forecast = db.predictOpponentBans(series, fearlessData, 3);
  assert.equal(forecast.length, 3);
  for (const row of forecast) {
    assert.ok(row.opponentBans > 0);
    assert.equal(row.opponentBans, fearlessData.teams.Beta.bansBy[row.champ]);
    assert.match(row.evidence, /Beta banned it \d+× in 100 games/);
    assert.ok(row.alternative, 'alternative suggested');
    assert.notEqual(row.alternative.champ, row.champ);
    assert.ok(!forecast.some((r) => r.champ === row.alternative.champ),
      'alternative is not itself threatened');
  }
  for (let i = 1; i < forecast.length; i += 1) {
    assert.ok(forecast[i - 1].threatScore >= forecast[i].threatScore);
  }
  // Locked-out champions are never forecast.
  const locked = { ...series, lockedOut: forecast.map((r) => r.champ) };
  const after = db.predictOpponentBans(locked, fearlessData, 3);
  for (const row of after) assert.ok(!locked.lockedOut.includes(row.champ));
  assert.deepEqual(db.predictOpponentBans(null, fearlessData), []);
  assert.deepEqual(db.predictOpponentBans(series, null), []);
});

test('decision line names the top suggestion, the runner-up, and the gap', () => {
  const series = db.createFearlessSeries(fearlessData, 'Alpha', 'Beta', { seed: 'dl' });
  const banRows = db.fearlessSuggestions(series, fearlessData, 8);
  const banLine = db.decisionLine(banRows, 'ban',
    { teamA: 'Alpha', teamB: 'Beta', champions: fearlessData.champions });
  assert.match(banLine, /^Ban Champion \d+ over Champion \d+: score [\d.]+ vs [\d.]+ \(\+[\d.]+\)/);
  assert.match(banLine, /WR over \d+ picks vs/);

  const pickLine = db.decisionLine(
    [{ champ: 'Champ01', score: 33.6, wr: 0.714, g: 14, opponentBans: 16 },
     { champ: 'Champ02', score: 31.2, wr: 0.6, g: 10, opponentBans: 2 }],
    'pick', { teamA: 'Alpha', teamB: 'Beta', champions: fearlessData.champions });
  assert.match(pickLine, /^Pick Champion 1 over Champion 2: score 33\.6 vs 31\.2 \(\+2\.4\)/);
  assert.match(pickLine, /Beta bans it 16×, so take it before it is gone/);

  assert.equal(db.decisionLine([], 'pick', {}), '');
  assert.match(db.decisionLine([banRows[0]], 'ban', { teamB: 'Beta' }), /^Ban /);
});

test('comp phase comparison uses game-length buckets and labels the proxy', () => {
  const mkGame = (lengthSec, winner, bluePicks, redPicks) => ({
    lengthSec, winner, blue: 'Alpha', red: 'Beta', bluePicks, redPicks,
    blueBans: [], redBans: []
  });
  const data = {
    champions: fearlessData.champions,
    teams: fearlessData.teams,
    games: [
      mkGame(1500, 'blue', ['Champ01'], ['Champ02']), // short, Alpha champ wins
      mkGame(1600, 'blue', ['Champ01'], ['Champ02']),
      mkGame(2400, 'red', ['Champ01'], ['Champ02']),  // long, Beta champ wins
      mkGame(2500, 'red', ['Champ01'], ['Champ02']),
      mkGame(1950, 'blue', ['Champ01'], ['Champ02'])  // mid
    ]
  };
  const stats = db.championPhaseStats(data);
  assert.deepEqual(stats.Champ01, [{ g: 2, w: 2 }, { g: 1, w: 1 }, { g: 2, w: 0 }]);
  assert.deepEqual(stats.Champ02, [{ g: 2, w: 0 }, { g: 1, w: 0 }, { g: 2, w: 2 }]);

  const series = {
    teamA: 'Alpha', teamB: 'Beta',
    current: { bansA: [], bansB: [], picksA: ['Champ01'], picksB: ['Champ02'] }
  };
  const comparison = db.compPhaseComparison(series, data);
  assert.equal(comparison.proxy, true);
  assert.match(comparison.method, /Proxy:/);
  assert.equal(comparison.phases.length, 3);
  assert.equal(comparison.phases[0].leader, 'Alpha'); // early
  assert.equal(comparison.phases[2].leader, 'Beta');  // late
  assert.ok(comparison.phases[0].teamA.score > comparison.phases[0].teamB.score);
  assert.equal(db.compPhaseComparison(
    { teamA: 'Alpha', teamB: 'Beta', current: { picksA: [], picksB: ['Champ02'] } },
    data), null);
  assert.equal(db.compPhaseComparison(null, data), null);
});

test('model check block carries the holdout result and baselines', () => {
  const check = db.MODEL_CHECK;
  assert.ok(check, 'MODEL_CHECK generated by etl/model_check.mjs');
  assert.equal(check.trainGames + check.holdoutGames, 2108);
  assert.ok(check.holdout.accuracy > 0.5 && check.holdout.accuracy < 0.75);
  assert.ok(check.holdout.brier < check.baselines.coinFlip.brier);
  assert.ok(check.baselines.higherTeamWinRate.accuracy > 0.5);
  assert.ok(Number.isFinite(check.coefficients.draftScoreDiffPer10));
});
