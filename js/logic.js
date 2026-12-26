// 遊戲規則（不碰畫面，方便測試）。rnd 一律由外面傳入。
import { ROWS, KEYS, YOKAI, RELICS } from './data.js';

export const CATCH_AT = 3, SKILL_COST = 4, TEAM_MAX = 3, NEW_PER_NIGHT = 5;
export const pick = (a, rnd) => a[Math.floor(rnd() * a.length)];
export const shuffle = (a, rnd) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export function newSave() {
  return { v: 1, k: Object.fromEntries(KEYS.map(k => [k, { seen: 0, ok: 0, miss: 0, streak: 0, caught: 0 }])), team: [], nights: 0, wins: 0, intro: 0, voice: 1, sfx: 1, run: null };
}
export const seenKeys = s => KEYS.filter(k => s.k[k].seen);

// 今晚會遇到的新假名：前一行全部見過，才會開下一行
export function newTonight(s) {
  for (const r of ROWS) { const n = r.keys.filter(k => !s.k[k].seen); if (n.length) return n.slice(0, NEW_PER_NIGHT); }
  return [];
}

export function makeMap(rnd) {
  const cols = [
    ['battle', 'battle'],
    ['battle', 'battle', 'battle'],
    shuffle(['shrine', 'rest', 'battle'], rnd),
    shuffle(['battle', 'elite'], rnd),
    shuffle(['rest', 'shrine'], rnd),
    ['boss'],
  ];
  return cols.map((c, i) => c.map((type, r) => {
    const next = cols[i + 1]; if (!next) return { type, to: [] };
    const at = c.length === 1 ? 0 : r / (c.length - 1) * (next.length - 1);
    const to = new Set([Math.floor(at), Math.ceil(at)]);
    if (to.size === 1 && next.length > 1) to.add(Math.max(0, Math.min(next.length - 1, at + (r === 0 ? 1 : -1))));
    return { type, to: [...to].sort() };
  }));
}

export function startRun(s, rnd) {
  const row = rowBonus(s.team);
  s.nights++;
  s.run = { hp: 6 + row.hp, max: 6 + row.hp, atk: 0, relics: [], map: makeMap(rnd), col: -1, row: 0, fresh: newTonight(s), charge: {}, ok: 0, miss: 0, learned: [], caught: [], pending: null };
  return s.run;
}
export const reachable = run => run.col < 0 ? run.map[0].map((_, i) => i) : run.map[run.col][run.row].to;

// 同一行的夥伴湊在一起有加成
export function rowBonus(team) {
  const n = id => team.filter(k => YOKAI[k].row === id).length, tier = c => Math.max(0, c - 1);
  return { hp: tier(n('a')), atk: tier(n('k')) };
}

const weakness = (s, k) => { const r = s.k[k]; return 1 + r.miss * .6 + (r.caught ? 0 : 2) + Math.max(0, 4 - r.streak) * .7; };
export function weighted(keys, w, rnd) { let t = keys.reduce((a, k) => a + w(k), 0) * rnd(); for (const k of keys) if ((t -= w(k)) <= 0) return k; return keys[keys.length - 1]; }

// 一場戰鬥會依序出現哪些妖怪；新的假名優先登場
export function makeWaves(s, type, rnd) {
  const run = s.run;
  if (type === 'boss') return [{ boss: true, hp: 28, max: 28, cd: 3, cdMax: 3 }];
  const n = type === 'elite' ? 1 : 2, keys = run.fresh.slice(0, n);
  while (keys.length < n) {
    const left = seenKeys(s).filter(k => !keys.includes(k)); if (!left.length) break;
    keys.push(weighted(left, k => weakness(s, k) ** 1.5, rnd));
  }
  return keys.map(k => type === 'elite' ? { key: k, elite: true, hp: 15, max: 15, cd: 3, cdMax: 3 } : { key: k, hp: 7, max: 7 });
}

export function startBattle(s, type, rnd) {
  const run = s.run, waves = makeWaves(s, type, rnd);
  if (run.relics.includes('magatama')) for (const k of s.team) run.charge[k] = Math.min(SKILL_COST, (run.charge[k] || 0) + 1);
  return { type, waves, i: 0, combo: 0, shield: 0, triple: false, burn: 0, bell: run.relics.includes('furin'), retry: [], last: null, q: null };
}
export const enemy = b => b.waves[b.i];

// 見到新的假名：標記為學過
export function learn(s, k) { if (s.k[k].seen) return; s.k[k].seen = 1; s.run.fresh = s.run.fresh.filter(x => x !== k); s.run.learned.push(k); }

const LOOKALIKE = { a: ['o'], o: ['a'], i: ['ko'], ko: ['i'], u: ['e'], e: ['u'], ka: ['ke'], ke: ['ka'], ki: ['ke'], ku: ['ko'] };
export function makeOptions(s, k, rnd) {
  const rowOf = ROWS.find(r => r.id === YOKAI[k].row).keys, others = KEYS.filter(x => x !== k);
  const score = x => (s.k[x].seen ? 4 : 0) + (LOOKALIKE[k].includes(x) ? 2 : 0) + (rowOf.includes(x) ? 1.5 : 0) + rnd() * 3;
  const top = others.map(x => [score(x), x]).sort((a, b) => b[0] - a[0]).slice(0, 3).map(x => x[1]);
  return shuffle([k, ...top], rnd);
}

export function nextQuestion(s, b, rnd) {
  const pool = seenKeys(s), e = enemy(b);
  let k; for (const r of b.retry) r.wait--;
  const due = b.retry.findIndex(r => r.wait <= 0);
  if (due >= 0 && (b.retry[due].k !== b.last || pool.length === 1)) k = b.retry.splice(due, 1)[0].k;
  else {
    const c = pool.filter(x => x !== b.last), from = c.length ? c : pool;
    if (e.key && e.key !== b.last && rnd() < .7) k = e.key;
    else k = weighted(from, x => weakness(s, x), rnd);
  }
  const st = s.k[k].streak, r = rnd(); let type = 'read';
  if (st >= 5) type = r < .4 ? 'spell' : r < .75 ? 'listen' : 'read';
  else if (st >= 1) type = r < .42 ? 'listen' : 'read';
  if (b.type === 'boss' && e.hp <= e.max / 2 && st >= 1 && type === 'read' && rnd() < .6) type = 'listen';
  if (!s.voice && type === 'listen') type = 'read';
  b.last = k; b.q = { k, type, options: type === 'spell' ? null : makeOptions(s, k, rnd), cut: [] };
  return b.q;
}

const heal = (run, n) => { const h = Math.min(run.max, run.hp + n) - run.hp; run.hp += h; return h; };
function strike(s, b, dmg, ev, kind) { const e = enemy(b); e.hp = Math.max(0, e.hp - dmg); ev.push({ t: 'hit', dmg, kind }); }
function hurt(s, b, ev, why) {
  const run = s.run;
  if (b.shield) { b.shield--; ev.push({ t: 'block' }); return; }
  run.hp = Math.max(0, run.hp - 1); ev.push({ t: 'hurt', why });
  if (run.relics.includes('kagami')) strike(s, b, 3, ev, 'mirror');
}

// 回答一題，回傳要播放的事件
export function answer(s, b, val) {
  const run = s.run, { k } = b.q, r = s.k[k], ev = [], ok = val === k;
  if (ok) {
    r.ok++; r.streak++; run.ok++; b.combo++;
    let dmg = 2 + run.atk + rowBonus(s.team).atk + (run.relics.includes('hannya') ? 1 : 0) + Math.min(3, Math.floor(b.combo / 3));
    if (b.triple) { dmg *= 3; b.triple = false; }
    if (run.relics.includes('taiko') && b.combo % 3 === 0) dmg += 3;
    for (const t of s.team) run.charge[t] = Math.min(SKILL_COST, (run.charge[t] || 0) + 1);
    ev.push({ t: 'ok', k }); strike(s, b, dmg, ev, 'attack');
  } else {
    r.miss++; r.streak = 0; run.miss++; b.retry.push({ k, wait: 2 });
    if (b.bell) { b.bell = false; ev.push({ t: 'bell' }); } else b.combo = 0;
    ev.push({ t: 'miss', k }); hurt(s, b, ev, 'miss');
  }
  const e = enemy(b);
  if (b.burn && e.hp > 0) { b.burn--; strike(s, b, 3, ev, 'burn'); }
  if (e.cdMax && e.hp > 0 && run.hp > 0 && --e.cd <= 0) { e.cd = e.cdMax; hurt(s, b, ev, 'cd'); }
  return { ok, ev, ...outcome(s, b) };
}

export function outcome(s, b) {
  if (enemy(b).hp <= 0) return { down: true, won: b.i === b.waves.length - 1, lost: false };
  return { down: false, won: false, lost: s.run.hp <= 0 };
}

export const canSkill = (s, b, k) => (s.run.charge[k] || 0) >= SKILL_COST && enemy(b).hp > 0 && !(k === 'e' && (!b.q?.options || b.q.cut.length));
export function useSkill(s, b, k, rnd) {
  if (!canSkill(s, b, k)) return null;
  const run = s.run, ev = [{ t: 'skill', k }], e = enemy(b); run.charge[k] = 0;
  switch (k) {
    case 'a': strike(s, b, 6, ev, 'skill'); break;
    case 'i': strike(s, b, 3, ev, 'skill'); if (e.cdMax) e.cd += 2; break;
    case 'u': strike(s, b, 3, ev, 'skill'); heal(run, 1); break;
    case 'e': b.q.cut = shuffle(b.q.options.filter(x => x !== b.q.k), rnd).slice(0, 2); break;
    case 'o': b.triple = true; break;
    case 'ka': heal(run, 2); break;
    case 'ki': b.burn += 3; break;
    case 'ku': b.combo += 3; break;
    case 'ke': b.shield++; break;
    case 'ko': for (const t of s.team) if (t !== 'ko') run.charge[t] = Math.min(SKILL_COST, (run.charge[t] || 0) + 2); break;
  }
  return { ev, ...outcome(s, b) };
}

// 戰鬥勝利：累積答對夠多的妖怪會被收服
export function winBattle(s, b) {
  const run = s.run, got = [];
  for (const k of KEYS) { const r = s.k[k]; if (r.seen && !r.caught && r.ok >= CATCH_AT) { r.caught = 1; got.push(k); run.caught.push(k); if (s.team.length < TEAM_MAX) s.team.push(k); } }
  const healed = run.relics.includes('sake') ? heal(run, 1) : 0;
  return { got, healed, relic: b.type === 'elite' };
}

export const relicChoices = (run, rnd) => shuffle(Object.keys(RELICS).filter(r => !run.relics.includes(r)), rnd).slice(0, 3);
export function takeRelic(run, id) { run.relics.push(id); if (id === 'omamori') { run.max++; heal(run, 2); } }
export function rest(run, how) { if (how === 'tea') heal(run, 3); else run.atk++; }

// ── 存檔碼：短字串＋檢查碼，手機電腦之間複製貼上 ──
const sum = t => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h.toString(36).slice(-4).padStart(4, '0'); };
export function encode(s) {
  const body = [s.nights, s.wins, s.intro, s.team.map(k => KEYS.indexOf(k)).join('') || '-', ...KEYS.map(k => { const r = s.k[k]; return [r.seen + r.caught * 2, Math.min(r.ok, 999), Math.min(r.miss, 999), Math.min(r.streak, 99)].map(n => n.toString(36)).join('.'); })].join('_');
  return `YORU1-${body}-${sum(body)}`;
}
export function decode(text) {
  const m = /YORU1-([0-9a-z._-]+)-([0-9a-z]{4})/.exec(String(text).replace(/\s+/g, ''));
  if (!m || sum(m[1]) !== m[2]) return null;
  const [n, w, intro, team, ...ks] = m[1].split('_'), s = newSave();
  s.nights = +n || 0; s.wins = +w || 0; s.intro = +intro || 0;
  ks.forEach((t, i) => { if (!KEYS[i]) return; const [f, ok, miss, streak] = t.split('.').map(x => parseInt(x, 36) || 0); s.k[KEYS[i]] = { seen: f & 1, caught: f >> 1, ok, miss, streak }; });
  s.team = team === '-' ? [] : [...team].map(i => KEYS[+i]).filter(k => k && s.k[k].caught).slice(0, TEAM_MAX);
  return s;
}
