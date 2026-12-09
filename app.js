/* DraftBoard — vanilla coach board.
 * Pure scoring helpers are exported for node tests (tests.mjs).
 * In the browser, boot() runs only when a document exists.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.DraftBoard = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const ICON_BASE = 'https://ddragon.leagueoflegends.com/cdn/16.23.1/img/champion/';
  const MIN_GAMES = 3;

  /* ---------- generic helpers ---------- */

  function pct(value) {
    if (!Number.isFinite(value)) return '—';
    return (value * 100).toFixed(1) + '%';
  }

  function championDisplayName(id, champions) {
    if (!id) return '—';
    const entry = champions ? champions[id] : null;
    if (typeof entry === 'string' && entry.trim()) return entry;
    if (entry && typeof entry === 'object' && typeof entry.name === 'string' && entry.name.trim()) {
      return entry.name;
    }
    return String(id).replace(/([a-z])([A-Z])/g, '$1 $2');
  }

  function championIconUrl(id) {
    return ICON_BASE + encodeURIComponent(String(id)) + '.png';
  }

  function pickRate(games, teamGames) {
    return teamGames > 0 ? games / teamGames : 0;
  }

  /* ---------- scoring helpers ---------- */

  /**
   * Ban suggestions against `team` (the scouted opponent).
   * score = 100 * (0.50*pickRate + 0.30*winRate + 0.20*banRate)
   * banRate is how often opposing teams already ban the champion against `team`.
   */
  function computeBanSuggestions(team, limit, minGames) {
    if (limit === 0) return [];
    limit = limit || 5;
    minGames = minGames == null ? MIN_GAMES : minGames;
    if (!team || !team.picks || !team.games) return [];
    const teamGames = team.games;
    const bansAgainst = team.bansAgainst || {};

    const all = Object.keys(team.picks).map(function (champ) {
      const rec = team.picks[champ] || {};
      const g = Number(rec.g) || 0;
      const w = Number(rec.w) || 0;
      if (g <= 0) return null;
      const wr = w / g;
      const pr = pickRate(g, teamGames);
      const banned = Number(bansAgainst[champ]) || 0;
      const br = pickRate(banned, teamGames);
      const score = 100 * (0.5 * pr + 0.3 * wr + 0.2 * br);
      return {
        champ: champ,
        g: g,
        w: w,
        wr: wr,
        bannedAgainst: banned,
        pickRate: pr,
        banRate: br,
        score: score,
        evidence: g + ' picks · ' + pct(wr) + ' WR · ' + banned + ' bans against'
      };
    }).filter(Boolean);

    const eligible = all.filter(function (row) { return row.g >= minGames; });
    const pool = eligible.length ? eligible : all;
    return pool.sort(byScore).slice(0, limit);
  }

  /**
   * Pick suggestions for `team`, discounting champions the `opponent` bans often.
   * score = 100 * (0.55*pickRate + 0.35*winRate - 0.10*opponentBanRate)
   */
  function computePickSuggestions(team, opponent, limit, minGames) {
    if (limit === 0) return [];
    limit = limit || 5;
    minGames = minGames == null ? MIN_GAMES : minGames;
    if (!team || !team.picks || !team.games) return [];
    const teamGames = team.games;
    const oppGames = opponent && opponent.games ? opponent.games : 0;
    const oppBans = (opponent && opponent.bansBy) || {};

    const all = Object.keys(team.picks).map(function (champ) {
      const rec = team.picks[champ] || {};
      const g = Number(rec.g) || 0;
      const w = Number(rec.w) || 0;
      if (g <= 0) return null;
      const wr = w / g;
      const pr = pickRate(g, teamGames);
      const oppBanned = Number(oppBans[champ]) || 0;
      const oppBanRate = pickRate(oppBanned, oppGames);
      const score = 100 * (0.55 * pr + 0.35 * wr - 0.1 * oppBanRate);
      return {
        champ: champ,
        g: g,
        w: w,
        wr: wr,
        opponentBans: oppBanned,
        pickRate: pr,
        opponentBanRate: oppBanRate,
        score: score,
        evidence: g + ' picks · ' + pct(wr) + ' WR · opponent bans ' + oppBanned + '×'
      };
    }).filter(Boolean);

    const eligible = all.filter(function (row) { return row.g >= minGames; });
    const pool = eligible.length ? eligible : all;
    return pool.sort(byScore).slice(0, limit);
  }

  function byScore(a, b) {
    return (b.score - a.score) || (b.g - a.g) || a.champ.localeCompare(b.champ);
  }

  /* ---------- matchup helpers ---------- */

  /** All games between two teams, wins counted for `teamA`, newest first. */
  function headToHead(games, teamA, teamB) {
    const list = (games || []).filter(function (game) {
      return (game.blue === teamA && game.red === teamB) ||
             (game.blue === teamB && game.red === teamA);
    }).map(function (game) {
      const winnerTeam = game.winner === 'blue' ? game.blue : game.red;
      return {
        id: game.id,
        date: game.date || '',
        league: game.league || '',
        patch: game.patch || '',
        blue: game.blue,
        red: game.red,
        winner: game.winner,
        winnerTeam: winnerTeam
      };
    }).sort(function (a, b) {
      return String(b.date).localeCompare(String(a.date));
    });

    let winsA = 0;
    let winsB = 0;
    list.forEach(function (game) {
      if (game.winnerTeam === teamA) winsA += 1;
      else if (game.winnerTeam === teamB) winsB += 1;
    });
    return { games: list, winsA: winsA, winsB: winsB };
  }

  /** Record for champion A in games where A and B were on opposite teams. */
  function championVsChampion(games, champA, champB) {
    const result = { games: 0, winsA: 0, winsB: 0, list: [] };
    if (!champA || !champB || champA === champB) return result;

    (games || []).forEach(function (game) {
      const blue = Array.isArray(game.bluePicks) ? game.bluePicks : [];
      const red = Array.isArray(game.redPicks) ? game.redPicks : [];
      const aBlue = blue.indexOf(champA) !== -1 && red.indexOf(champB) !== -1;
      const aRed = red.indexOf(champA) !== -1 && blue.indexOf(champB) !== -1;
      if (!aBlue && !aRed) return;

      result.games += 1;
      const winner = game.winner === 'blue' ? game.blue : game.red;
      const aTeam = aBlue ? game.blue : game.red;
      if (winner === aTeam) result.winsA += 1;
      result.list.push({
        id: game.id,
        date: game.date || '',
        league: game.league || '',
        blue: game.blue,
        red: game.red,
        winner: game.winner,
        winnerTeam: winner,
        aTeam: aTeam
      });
    });

    result.winsB = result.games - result.winsA;
    result.list.sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
    return result;
  }

  /* ---------- browser UI (guard so node can require this file) ---------- */

  if (typeof document === 'undefined') {
    return {
      ICON_BASE: ICON_BASE,
      pct: pct,
      championDisplayName: championDisplayName,
      championIconUrl: championIconUrl,
      computeBanSuggestions: computeBanSuggestions,
      computePickSuggestions: computePickSuggestions,
      headToHead: headToHead,
      championVsChampion: championVsChampion
    };
  }

  const state = {
    data: null,
    teamA: null,
    teamB: null,
    champs: []
  };
  const $ = function (id) { return document.getElementById(id); };

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function iconHTML(champ, champions, extraClass) {
    const name = championDisplayName(champ, champions);
    return '<img class="champ-icon ' + (extraClass || '') + '" src="' + esc(championIconUrl(champ)) +
      '" alt="' + esc(name) + '" loading="lazy" onerror="this.style.display=\'none\'" />';
  }

  function champLabel(champ) {
    return championDisplayName(champ, state.data.champions);
  }

  function teamLeagues(team) {
    return Array.isArray(team.leagues) ? team.leagues : [];
  }

  function primaryRole(rosterEntry) {
    const roles = (rosterEntry && rosterEntry.roles) || {};
    let best = '';
    let bestGames = -1;
    Object.keys(roles).forEach(function (role) {
      const games = Number(roles[role]) || 0;
      if (games > bestGames) { best = role; bestGames = games; }
    });
    return best;
  }

  function boot() {
    const teamSelect = $('teamSelect');
    const oppSelect = $('oppSelect');
    const champA = $('champA');
    const champB = $('champB');

    fetch('./dataset.json', { cache: 'no-cache' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status + ' for dataset.json');
        return res.json();
      })
      .then(function (data) {
        state.data = data;
        const teams = Object.keys(data.teams || {}).sort(function (a, b) { return a.localeCompare(b); });
        state.champs = Object.keys(data.champions || {}).sort(function (a, b) {
          return championDisplayName(a, data.champions).localeCompare(championDisplayName(b, data.champions));
        });

        teamSelect.innerHTML = teams.map(function (name) {
          return '<option value="' + esc(name) + '">' + esc(name) + '</option>';
        }).join('');
        oppSelect.innerHTML = teamSelect.innerHTML;
        champA.innerHTML = championOptions();
        champB.innerHTML = championOptions();

        state.teamA = data.teams['T1'] ? 'T1' : teams[0];
        state.teamB = defaultOpponent(teams, state.teamA);
        teamSelect.value = state.teamA;
        oppSelect.value = state.teamB;
        champA.value = data.champions['Kalista'] ? 'Kalista' : state.champs[0];
        champB.value = data.champions['Varus'] ? 'Varus' : (state.champs[1] || state.champs[0]);

        teamSelect.addEventListener('change', function () {
          state.teamA = teamSelect.value;
          if (state.teamA === state.teamB) {
            state.teamB = defaultOpponent(teams, state.teamA);
            oppSelect.value = state.teamB;
          }
          render();
        });
        oppSelect.addEventListener('change', function () {
          state.teamB = oppSelect.value;
          if (state.teamB === state.teamA) {
            state.teamA = defaultOpponent(teams, state.teamB);
            teamSelect.value = state.teamA;
          }
          render();
        });

        $('printBtn').addEventListener('click', function () { window.print(); });
        champA.addEventListener('change', renderCvc);
        champB.addEventListener('change', renderCvc);

        $('loading').hidden = true;
        $('content').hidden = false;
        render();
      })
      .catch(function (err) {
        $('loading').hidden = true;
        $('error').hidden = false;
        $('errorDetail').textContent = err && err.message ? err.message : String(err);
      });
  }

  function championOptions() {
    return state.champs.map(function (id) {
      return '<option value="' + esc(id) + '">' + esc(champLabel(id)) + '</option>';
    }).join('');
  }

  function defaultOpponent(teams, exclude) {
    const preferred = ['Gen.G', 'Bilibili Gaming', 'G2 Esports', 'Hanwha Life Esports', 'KT Rolster'];
    for (let i = 0; i < preferred.length; i += 1) {
      if (preferred[i] !== exclude && teams.indexOf(preferred[i]) !== -1) return preferred[i];
    }
    return teams.filter(function (t) { return t !== exclude; })[0] || exclude;
  }

  function render() {
    renderScout();
    renderDraft();
    renderMatchup();
    renderCvc();
  }

  function renderScout() {
    const data = state.data;
    const opp = data.teams[state.teamB];
    if (!opp) return;
    const total = Number(opp.games) || 0;
    const wins = Number(opp.wins) || 0;
    const losses = Math.max(0, total - wins);
    const wr = total ? wins / total : 0;

    $('oppName').textContent = state.teamB;
    $('oppLeagues').innerHTML = teamLeagues(opp).map(function (l) {
      return '<span class="league-tag">' + esc(l) + '</span>';
    }).join('');
    $('oppMeta').textContent = total + ' games in the snapshot';

    $('oppRecord').innerHTML =
      '<div class="record-main">' + wins + '<span>–</span>' + losses + '</div>' +
      '<div class="record-label">' + pct(wr) + ' win rate</div>';

    $('statRecord').textContent = wins + '–' + losses;
    $('statRecordNote').textContent = total + ' games played';
    $('statWinrate').textContent = pct(wr);
    $('statWinrateNote').textContent = total ? wins + ' wins · ' + losses + ' losses' : 'no games';
    const blue = opp.blue || { g: 0, w: 0 };
    const red = opp.red || { g: 0, w: 0 };
    $('statBlue').textContent = pct(blue.g ? blue.w / blue.g : NaN);
    $('statBlueNote').textContent = (blue.w || 0) + '–' + Math.max(0, (blue.g || 0) - (blue.w || 0)) + ' on blue';
    $('statRed').textContent = pct(red.g ? red.w / red.g : NaN);
    $('statRedNote').textContent = (red.w || 0) + '–' + Math.max(0, (red.g || 0) - (red.w || 0)) + ' on red';

    const form = Array.isArray(opp.form) ? opp.form : [];
    $('oppForm').innerHTML = form.length
      ? form.map(function (r) {
          return '<span class="chip ' + (r === 'W' ? 'chip-win' : 'chip-loss') + '">' + esc(r) + '</span>';
        }).join('')
      : '<span class="muted">No form data.</span>';

    const roles = ['Top', 'Jungle', 'Mid', 'Bot', 'Support'];
    const roster = opp.roster || {};
    const rosterRows = Object.keys(roster).map(function (playerKey) {
      const entry = roster[playerKey] || {};
      const role = primaryRole(entry) || 'Sub';
      const clean = String(playerKey).replace(/\s*\(([^)]*)\)\s*$/, '');
      const real = (String(playerKey).match(/\(([^)]*)\)\s*$/) || [])[1] || '';
      const playerData = data.players && data.players[playerKey];
      let topChamp = '';
      if (playerData && playerData.champions) {
        const champs = Object.keys(playerData.champions).sort(function (a, b) {
          return (playerData.champions[b].g || 0) - (playerData.champions[a].g || 0);
        });
        if (champs[0]) topChamp = champs[0];
      }
      return { role: role, clean: clean, real: real, games: Number(entry.games) || 0, topChamp: topChamp, order: roles.indexOf(role) };
    }).sort(function (a, b) {
      const oa = a.order === -1 ? 99 : a.order;
      const ob = b.order === -1 ? 99 : b.order;
      return (oa - ob) || (b.games - a.games) || a.clean.localeCompare(b.clean);
    });
    $('rosterList').innerHTML = rosterRows.length ? rosterRows.map(function (row) {
      return '<li class="roster-row">' +
        '<span class="role-badge role-' + esc(String(row.role).toLowerCase()) + '">' + esc(row.role) + '</span>' +
        '<span class="roster-player"><strong>' + esc(row.clean) + '</strong>' +
        (row.real ? '<small>' + esc(row.real) + '</small>' : '') + '</span>' +
        (row.topChamp ? iconHTML(row.topChamp, data.champions, 'champ-icon-sm') : '') +
        '<span class="roster-games">' + row.games + 'g</span>' +
        '</li>';
    }).join('') : '<li class="empty">No roster data.</li>';

    const picks = opp.picks || {};
    const pool = Object.keys(picks).map(function (champ) {
      const rec = picks[champ] || {};
      return { champ: champ, g: Number(rec.g) || 0, w: Number(rec.w) || 0 };
    }).filter(function (row) { return row.g > 0; })
      .sort(function (a, b) { return (b.g - a.g) || (b.w - a.w) || a.champ.localeCompare(b.champ); })
      .slice(0, 8);
    const maxG = pool.reduce(function (m, row) { return Math.max(m, row.g); }, 0);
    $('poolList').innerHTML = pool.length ? pool.map(function (row) {
      const wr = row.w / row.g;
      return '<li class="pool-row">' +
        iconHTML(row.champ, data.champions, 'champ-icon-sm') +
        '<span class="pool-name">' + esc(champLabel(row.champ)) + '</span>' +
        '<span class="bar-track"><span class="bar-fill" style="width:' + (maxG ? Math.round(row.g / maxG * 100) : 0) + '%"></span></span>' +
        '<span class="pool-games">' + row.g + 'g</span>' +
        '<span class="pool-wr' + (wr >= 0.5 ? ' is-good' : '') + '">' + pct(wr) + '</span>' +
        '</li>';
    }).join('') : '<li class="empty">No champion pool data.</li>';

    const bansAgainst = opp.bansAgainst || {};
    const bans = Object.keys(bansAgainst).sort(function (a, b) { return bansAgainst[b] - bansAgainst[a]; }).slice(0, 5);
    const maxBan = bans.reduce(function (m, ch) { return Math.max(m, Number(bansAgainst[ch]) || 0); }, 0);
    $('bansAgainstList').innerHTML = bans.length ? bans.map(function (ch) {
      const count = Number(bansAgainst[ch]) || 0;
      return '<li class="mini-row">' +
        iconHTML(ch, data.champions, 'champ-icon-sm') +
        '<span class="mini-name">' + esc(champLabel(ch)) + '</span>' +
        '<span class="bar-track bar-track-sm"><span class="bar-fill bar-fill-red" style="width:' + (maxBan ? Math.round(count / maxBan * 100) : 0) + '%"></span></span>' +
        '<span class="mini-count">' + count + '×</span>' +
        '</li>';
    }).join('') : '<li class="empty">No ban data.</li>';

    const firstPick = opp.firstPick || {};
    const fp = Object.keys(firstPick).sort(function (a, b) { return firstPick[b] - firstPick[a]; }).slice(0, 4);
    $('firstPickList').innerHTML = fp.length
      ? '<li class="fp-chips">' + fp.map(function (ch) {
          return '<span class="fp-chip">' + iconHTML(ch, data.champions, 'champ-icon-sm') +
            '<span>' + esc(champLabel(ch)) + '</span><b>' + (Number(firstPick[ch]) || 0) + '×</b></span>';
        }).join('') + '</li>'
      : '<li class="empty">No first-pick data.</li>';
  }

  function renderDraft() {
    const data = state.data;
    const opp = data.teams[state.teamB];
    const us = data.teams[state.teamA];
    $('banOppName').textContent = state.teamB;
    $('pickTeamName').textContent = state.teamA;

    const bans = computeBanSuggestions(opp, 5);
    $('banSuggestions').innerHTML = suggestionRows(bans, 'ban');

    const picks = computePickSuggestions(us, opp, 5);
    $('pickSuggestions').innerHTML = suggestionRows(picks, 'pick');
  }

  function suggestionRows(rows, kind) {
    if (!rows.length) return '<li class="empty">Not enough games to score suggestions.</li>';
    const maxScore = rows.reduce(function (m, row) { return Math.max(m, row.score); }, 0) || 1;
    return rows.map(function (row, index) {
      return '<li class="suggest-row">' +
        '<span class="suggest-rank">' + (index + 1) + '</span>' +
        iconHTML(row.champ, state.data.champions, 'champ-icon-md') +
        '<div class="suggest-body">' +
          '<div class="suggest-top">' +
            '<span class="suggest-name">' + esc(champLabel(row.champ)) + '</span>' +
            '<span class="suggest-score ' + (kind === 'ban' ? 'is-ban' : 'is-pick') + '">' + row.score.toFixed(1) + '</span>' +
          '</div>' +
          '<div class="suggest-evidence">' + esc(row.evidence) + '</div>' +
          '<span class="bar-track bar-track-sm"><span class="bar-fill ' + (kind === 'ban' ? 'bar-fill-red' : '') + '" style="width:' + Math.round(row.score / maxScore * 100) + '%"></span></span>' +
        '</div>' +
      '</li>';
    }).join('');
  }

  function renderMatchup() {
    const data = state.data;
    const h2h = headToHead(data.games, state.teamA, state.teamB);
    $('h2hTeamA').textContent = state.teamA;
    $('h2hTeamB').textContent = state.teamB;
    $('h2hWinsA').textContent = h2h.winsA;
    $('h2hWinsB').textContent = h2h.winsB;
    $('h2hSummary').textContent = h2h.games.length
      ? h2h.games.length + ' game' + (h2h.games.length === 1 ? '' : 's') + ' in 2025'
      : 'no meetings in snapshot';

    const latest = h2h.games.slice(0, 10);
    $('h2hGames').innerHTML = latest.length ? latest.map(function (game) {
      const aWon = game.winnerTeam === state.teamA;
      const winnerName = game.winnerTeam;
      return '<li class="game-row">' +
        '<div class="game-meta"><span>' + esc(game.date || '—') + '</span><span class="league-tag">' + esc(game.league) + '</span></div>' +
        '<div class="game-teams">' +
          '<span class="' + (game.blue === state.teamA ? 'is-ours' : '') + '">' + esc(game.blue) + '</span>' +
          '<span class="game-vs">vs</span>' +
          '<span class="' + (game.red === state.teamA ? 'is-ours' : '') + '">' + esc(game.red) + '</span>' +
        '</div>' +
        '<span class="game-result ' + (aWon ? 'result-win' : 'result-loss') + '">' + esc(winnerName) + ' won</span>' +
        '</li>';
    }).join('') : '<li class="empty">These teams have not met in the 2025 snapshot.</li>';
  }

  function renderCvc() {
    const a = $('champA').value;
    const b = $('champB').value;
    const res = championVsChampion(state.data.games, a, b);
    const nameA = champLabel(a);
    const nameB = champLabel(b);
    const wrA = res.games ? res.winsA / res.games : NaN;

    $('cvcResult').innerHTML =
      '<div class="cvc-names">' +
        '<span class="cvc-champ">' + iconHTML(a, state.data.champions, 'champ-icon-sm') + esc(nameA) + '</span>' +
        '<span class="cvc-vs">vs</span>' +
        '<span class="cvc-champ">' + iconHTML(b, state.data.champions, 'champ-icon-sm') + esc(nameB) + '</span>' +
      '</div>' +
      (res.games
        ? '<div class="cvc-record"><strong>' + res.winsA + '–' + res.winsB + '</strong>' +
          '<span>' + esc(nameA) + ' record when facing ' + esc(nameB) + '</span></div>' +
          '<div class="cvc-meta">' + res.games + ' game' + (res.games === 1 ? '' : 's') + ' · ' + pct(wrA) + ' win rate for ' + esc(nameA) + '</div>' +
          '<ul class="cvc-games">' + res.list.slice(0, 4).map(function (game) {
            return '<li><span>' + esc(game.date || '—') + '</span><span>' + esc(game.aTeam) + ' side</span><span>' + esc(game.league) + '</span></li>';
          }).join('') + '</ul>'
        : '<p class="muted">These champions never faced each other on opposite teams in the snapshot.</p>');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  return {
    ICON_BASE: ICON_BASE,
    pct: pct,
    championDisplayName: championDisplayName,
    championIconUrl: championIconUrl,
    computeBanSuggestions: computeBanSuggestions,
    computePickSuggestions: computePickSuggestions,
    headToHead: headToHead,
    championVsChampion: championVsChampion
  };
});
