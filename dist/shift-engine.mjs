// The Next Shift — deterministic game engine. Pure functions, no randomness:
// the same rulebook and the same decisions always produce the same warehouse.
import { METERS, METER_IDS, START, WIN_LINE, WEEKS_TOTAL, GROWTH, DIALS, WEEKS, EVENTS, RIPPLES, ENDINGS, PEOPLE, ALIGNED } from './shift-content.mjs';

export const VERSION = 5;
const clamp = (n) => Math.max(0, Math.min(100, n));
const clone = (x) => (typeof structuredClone === 'function' ? structuredClone(x) : JSON.parse(JSON.stringify(x)));
export const dial = (id) => DIALS.find((d) => d.id === id);
export const option = (dialId, optId) => dial(dialId)?.options.find((o) => o.id === optId);

export function normalizePolicy(p) {
  const out = {};
  for (const d of DIALS) out[d.id] = d.options.some((o) => o.id === p?.[d.id]) ? p[d.id] : d.options[1].id;
  if (out.targets === 'ranking' && out.tracking !== 'individual') out.targets = 'team';
  return out;
}
export function optionLocked(policy, dialId, optId) {
  const o = option(dialId, optId);
  if (!o?.needs) return null;
  return Object.entries(o.needs).every(([k, v]) => policy[k] === v) ? null : o.lock;
}

// Per-week effects of a rulebook, itemised so every change can be explained.
export function weeklyItems(policy, flags = {}) {
  const items = DIALS.map((d) => {
    const o = option(d.id, policy[d.id]);
    return { kind: 'rule', source: `Your policy: ${d.name}`, label: o.name, fx: { ...o.fx } };
  });
  items.push({ kind: 'growth', source: 'Every week', label: GROWTH.label, fx: { ...GROWTH.fx }, why: GROWTH.why });
  for (const r of RIPPLES) if (flags[r.flag]) items.push({ kind: 'ripple', source: 'From earlier', label: r.label, fx: { ...r.fx } });
  return items;
}
export function sumFx(items) {
  const t = Object.fromEntries(METER_IDS.map((m) => [m, 0]));
  for (const i of items) for (const [k, v] of Object.entries(i.fx)) t[k] += v;
  return t;
}
export const forecast = (policy) => sumFx(weeklyItems(normalizePolicy(policy)));

export function newRun(policy) {
  const p = normalizePolicy(policy);
  const s = {
    v: VERSION,
    week: 1,
    slot: 0,
    phase: 'event',
    policy: p,
    startPolicy: { ...p },
    meters: Object.fromEntries(METER_IDS.map((m) => [m, START])),
    weekStart: null,
    flags: { everIndividual: p.tracking === 'individual' },
    log: [],
    history: [],
    collapse: null,
    ending: null,
    policyChanges: [],
  };
  s.weekStart = { ...s.meters };
  s.history.push({ week: 0, meters: { ...s.meters } });
  enterEvent(s);
  return s;
}

export function eventIdFor(s) {
  const w = WEEKS[s.week - 1];
  if (!w) return null;
  return w.slots[s.slot].find((id) => !EVENTS[id].when || EVENTS[id].when(s)) ?? null;
}
export function currentEvent(s) {
  if (s.phase !== 'event' && s.phase !== 'outcome') return null;
  const id = s.phase === 'outcome' ? s.lastOutcome.eventId : eventIdFor(s);
  const e = EVENTS[id];
  return { id, who: e.who, with: e.with ?? null, dials: e.dials ?? [], title: e.title, text: e.text(s), choices: e.choices(s), impact: s.currentImpact ?? null, week: s.week, slot: s.slot };
}

function applyFx(s, fx) {
  for (const [k, v] of Object.entries(fx)) if (k in s.meters) s.meters[k] = clamp(s.meters[k] + v);
}
function checkCollapse(s) {
  if (s.collapse) return;
  for (const id of ['trust', 'health', 'safety', 'privacy', 'output']) if (s.meters[id] <= 0) {
    s.collapse = Object.keys(ENDINGS).find((k) => ENDINGS[k].meter === id);
    return;
  }
}
function setPolicyInPlace(s, patch, reason) {
  const before = { ...s.policy };
  s.policy = normalizePolicy({ ...s.policy, ...patch });
  const changed = DIALS.filter((d) => before[d.id] !== s.policy[d.id]).map((d) => ({ dial: d.id, from: before[d.id], to: s.policy[d.id] }));
  if (changed.length) s.policyChanges.push({ week: s.week, reason, changed });
  if (s.policy.tracking === 'individual') s.flags.everIndividual = true;
  return changed;
}
function enterEvent(s) {
  s.currentImpact = null;
  const id = eventIdFor(s);
  const e = EVENTS[id];
  if (e?.impact) {
    const imp = e.impact(s);
    applyFx(s, imp.fx);
    s.currentImpact = imp;
    s.log.push({ kind: 'impact', week: s.week, eventId: id, source: e.title, label: imp.why, fx: imp.fx });
    checkCollapse(s);
  }
}

export function choose(state, choiceId) {
  if (state.phase !== 'event') throw new Error('There is no open decision.');
  const s = clone(state);
  const ev = currentEvent(s);
  const ch = ev.choices.find((x) => x.id === choiceId);
  if (!ch) throw new Error('That choice isn’t available.');
  const before = { ...s.meters };
  applyFx(s, ch.fx);
  for (const f of [].concat(ch.flag ?? [])) s.flags[f] = true;
  if (ch.unflag) delete s.flags[ch.unflag];
  const changed = ch.set ? setPolicyInPlace(s, ch.set, ev.title) : [];
  const entry = { kind: 'choice', week: s.week, slot: s.slot, eventId: ev.id, who: ev.who, source: ev.title, choiceId: ch.id, label: ch.label, fx: { ...ch.fx }, out: ch.out, why: ch.why, tone: ch.tone, rule: ch.rule, policyChanged: changed };
  s.log.push(entry);
  checkCollapse(s);
  s.phase = 'outcome';
  s.lastOutcome = { eventId: ev.id, choiceId: ch.id, before, after: { ...s.meters }, entry };
  return s;
}

// Move past an outcome: to the next event, or to the end of the week.
export function advance(state) {
  if (state.phase !== 'outcome') throw new Error('Nothing to continue.');
  const s = clone(state);
  if (s.collapse) return finishRun(s);
  if (s.slot < WEEKS[s.week - 1].slots.length - 1) {
    s.slot += 1;
    s.phase = 'event';
    enterEvent(s);
    if (s.collapse) return finishRun(s);
    return s;
  }
  return endWeek(s);
}

function endWeek(s) {
  const items = weeklyItems(s.policy, s.flags);
  for (const i of items) s.log.push({ ...i, week: s.week });
  applyFx(s, sumFx(items));
  checkCollapse(s);
  s.history.push({ week: s.week, meters: { ...s.meters } });
  s.report = { week: s.week, start: { ...s.weekStart }, end: { ...s.meters }, final: s.week >= WEEKS_TOTAL || Boolean(s.collapse) };
  s.phase = 'report';
  return s;
}

// From the week report: optionally change the rulebook, then start the next week (or finish).
export function changePolicy(state, policy) {
  if (state.phase !== 'report') throw new Error('The rulebook can only change between weeks.');
  const s = clone(state);
  setPolicyInPlace(s, policy, s.report.final ? 'Final policies' : `Changed before week ${s.week + 1}`);
  return s;
}
export function nextWeek(state) {
  if (state.phase !== 'report') throw new Error('Finish the week first.');
  const s = clone(state);
  if (s.report.final) return finishRun(s);
  s.week += 1;
  s.slot = 0;
  s.weekStart = { ...s.meters };
  s.report = null;
  s.phase = 'event';
  enterEvent(s);
  if (s.collapse) return finishRun(s);
  return s;
}

export function checkRules(policy, flags = {}) {
  const p = normalizePolicy(policy);
  const r1 =
    p.tracking === 'individual' ? ['fail', 'Tracking is “Everything, by name,” so each person is scored.']
    : p.targets === 'ranking' ? ['fail', 'The leaderboard still ranks people.']
    : flags.autoWarnings ? ['fail', 'Automatic warnings are still on.']
    : ['pass', 'Nobody is scored or ranked as a person.'];
  const r2 =
    p.tracking === 'individual' ? ['fail', 'You use names, not team totals.']
    : flags.linkable ? ['fail', 'The “anonymous” Robot 07 numbers still point to Tim.']
    : p.tracking === 'off' ? ['partial', 'Tracking is “Nothing,” so there are no team totals to find jams or plan staff.']
    : ['pass', 'You run the warehouse on team totals.'];
  const r3 =
    p.incident === 'staged' ? ['pass', 'Robot data first, names only with approval.']
    : p.incident === 'robotOnly' ? ['partial', '“Robot data only” is private, but some accidents can’t be explained.']
    : ['fail', 'Investigators can see a worker’s whole shift.'];
  const r4 =
    flags.hidLeak ? ['fail', 'You’re still hiding the data leak.']
    : p.notice === 'rights' && p.retention === 'shift' ? ['pass', 'Workers are told, can check, and data is deleted nightly.']
    : p.notice === 'none' ? ['fail', 'Workers aren’t told anything.']
    : p.retention === 'forever' ? ['fail', 'Data is kept forever.']
    : ['partial', [p.notice !== 'rights' && 'workers can’t check their data', p.retention !== 'shift' && 'data is kept 90 days'].filter(Boolean).join(' and ').replace(/^./, (x) => x.toUpperCase()) + '.'];
  return [r1, r2, r3, r4].map(([status, note], i) => ({ id: i + 1, status, note }));
}
export const rulesPass = (policy, flags) => checkRules(policy, flags).every((r) => r.status === 'pass');
export const isAligned = (policy) => DIALS.every((d) => normalizePolicy(policy)[d.id] === ALIGNED[d.id]);

export function endingFor(s) {
  if (s.collapse) return s.collapse;
  const m = s.meters;
  const allAbove = METER_IDS.every((k) => m[k] >= WIN_LINE);
  if (allAbove) return rulesPass(s.policy, s.flags) ? 'fair' : 'fragile';
  if (m.privacy >= 55 && (m.output < WIN_LINE || m.safety < WIN_LINE)) return 'blind';
  if (m.output >= 55 && (m.privacy < WIN_LINE || m.trust < WIN_LINE || m.health < WIN_LINE)) return 'paper';
  return 'scraping';
}
function finishRun(s) {
  s.phase = 'ending';
  s.ending = endingFor(s);
  return s;
}

// What each person thinks, and what the system logs about them right now.
export function personView(id, s) {
  const p = s.policy, f = s.flags, m = s.meters;
  const logged =
    p.tracking === 'individual' ? ['Every pick, pause and step, with my name']
    : p.tracking === 'aggregate' ? ['Only my team’s totals. No name']
    : ['Nothing. Robots just avoid me'];
  if (p.tracking !== 'off') logged.push({ forever: 'Kept forever', ninety: 'Kept 90 days', shift: 'Deleted every night' }[p.retention]);
  const knows = p.notice === 'none' && !f.told ? 'Nobody told me any of this' : p.notice === 'rights' ? 'I can check my data and appeal' : 'There’s a sign on the wall';
  let mood = m.trust < 25 || m.health < 25 ? 'upset' : m.trust < 45 || m.health < 45 ? 'worried' : m.trust > 70 && m.health > 65 ? 'happy' : 'ok';
  let thought = { happy: 'Good shift. People help each other.', ok: 'Busy, but fine.', worried: 'Better keep my head down.', upset: 'I don’t know how long I can keep doing this.' }[mood];
  if (id === 'tim') {
    if (p.targets === 'ranking') { mood = m.health > 60 ? 'worried' : 'upset'; thought = 'If I stop for water, I drop on the board.'; }
    else if (f.blamedTim) { mood = mood === 'happy' ? 'ok' : mood; thought = 'I got written up for a blocked aisle.'; }
    else if (f.linkable) thought = 'Everyone knows Robot 07’s numbers are mine.';
    else if (f.boardDown) thought = 'The board’s gone. Now I have time to help Ana.';
  } else if (id === 'priya') {
    if (f.sentHistory) { mood = 'upset'; thought = 'I reported a robot. I got a meeting about my speed.'; }
    else if (f.patched) { mood = mood === 'upset' ? 'worried' : 'happy'; thought = 'They fixed the robot I reported.'; }
    else if (f.halfPatched) thought = 'They patched it, I think. I still step back.';
    else if (s.log.some((e) => e.eventId === 'nearmiss')) thought = 'Nobody told me why that robot moved.';
    else if (p.tracking === 'individual') thought = 'I feel the clock on every box.';
    else if (m.trust >= 45 && m.health >= 45) thought = 'The robots are fast. I just watch my hands.';
  } else if (id === 'tom') {
    if (f.firedTom) { mood = 'upset'; thought = '(Tom doesn’t work here anymore.)'; }
    else if (f.tomRights) { mood = 'ok'; thought = 'I finally saw my numbers, and I got to explain.'; }
    else if (f.tomScared) { mood = 'worried'; thought = 'They say the robots rate us. I skip breaks to be safe.'; }
    else if (f.tomTold) thought = 'I asked what the robots record. Now I know.';
    else if (p.notice === 'none' && !f.told && p.tracking === 'individual') thought = 'The robots just help us pick. Right?';
    else if (p.tracking === 'individual') thought = 'I know they’re counting. I don’t know what for.';
    else if (s.week <= 2) thought = 'Still learning where the robots turn.';
  } else if (id === 'kofi') {
    if (f.hrFishing) { mood = 'upset'; thought = 'HR checked my bathroom trips.'; }
    else if (f.deniedKofi) { mood = 'upset'; thought = 'I hurt my back and the data says I wasn’t there.'; }
    else if (f.committee) thought = 'Our committee checks who looks at what. That helps.';
  } else if (id === 'ana') {
    if (p.targets === 'ranking' && !f.boardDown) { mood = 'worried'; thought = 'Nobody has time to show me anything.'; }
    else if (f.boardDown || s.week >= 3) thought = 'Tim showed me the ropes. I’m getting faster.';
  }
  return { id, ...PEOPLE[id], mood, thought, logged, knows };
}

export function whereNow(s) {
  const p = s.policy, f = s.flags;
  const tim = p.targets === 'ranking' ? 'Tim needed physio for his shoulder. He still checks the leaderboard before drinking water.'
    : f.boardDown ? 'The leaderboard is gone. Tim takes his breaks and has trained three new workers.'
    : f.blamedTim ? 'Tim was blamed for a blocked aisle. He stopped helping out after that.'
    : f.linkable ? 'Tim’s “anonymous” numbers still come up in meetings.'
    : 'Tim takes his breaks and helps new workers.';
  const priya = f.sentHistory ? 'Priya reported a robot and got a meeting about her speed. She stopped reporting.'
    : f.patched ? 'Priya’s report got every robot fixed. She got a thank-you.'
    : f.halfPatched ? 'The robots got a guessed fix. Priya still steps back when one stops near her.'
    : s.log.some((e) => e.eventId === 'nearmiss') ? 'Priya’s report was closed with no fix. She’s nervous around the robots.'
    : 'Priya’s report never came up.';
  const tom = f.firedTom ? 'Tom was fired. He still doesn’t know what the report measured.'
    : f.tomRights ? 'Tom saw his numbers, explained them, and kept his job.'
    : f.tomContext ? 'Tom kept his job after someone checked the reasons. He never saw the report.'
    : f.tomScared ? 'Tom still thinks the robots rate him. He skips breaks just in case.'
    : f.tomTold ? 'Tom asked what the robots record and got a clear answer.'
    : 'Tom is still learning the job.';
  return { tim, priya, tom };
}

export function meterInfo(id) {
  return METERS.find((m) => m.id === id);
}

// Why did a meter change this week? Returns contributions with nonzero effect.
export function explain(s, meter, week = s.week) {
  return s.log.filter((e) => e.week === week && e.fx[meter]).map((e) => ({ amount: e.fx[meter], kind: e.kind, source: e.source, label: e.label }));
}

export function policySummary(policy) {
  const p = normalizePolicy(policy);
  const a = { individual: 'Robots record everything each worker does, by name', aggregate: 'Robots record team totals only, no names', off: 'Robots record nothing about workers' }[p.tracking];
  const b = { ranking: 'a leaderboard ranks everyone', team: 'the team shares a bonus', fixed: 'goals are fair and fixed' }[p.targets];
  const c = { everything: 'After an accident, investigators can see a worker’s whole shift', staged: 'After an accident, robot data comes first; names need approval', robotOnly: 'After an accident, only robot data is used' }[p.incident];
  const d = { none: 'Workers aren’t told', notice: 'A sign tells workers', rights: 'Workers are told and can check their data' }[p.notice];
  const e = { forever: 'data is kept forever', ninety: 'data is kept 90 days', shift: 'data is deleted every night' }[p.retention];
  return `${a}, and ${b}. ${c}. ${d}; ${e}.`;
}

// Persistence helpers --------------------------------------------------------
export function validRun(s) {
  return Boolean(s && s.v === VERSION && s.meters && s.policy && WEEKS[s.week - 1] && ['event', 'outcome', 'report', 'ending'].includes(s.phase));
}
export function summarizeRun(s) {
  return {
    at: Date.now(),
    ending: s.ending,
    meters: { ...s.meters },
    policy: { ...s.policy },
    startPolicy: { ...s.startPolicy },
    weeks: s.history.length - 1,
    good: s.log.filter((e) => e.kind === 'choice' && e.tone === 'good').length,
    bad: s.log.filter((e) => e.kind === 'choice' && e.tone === 'bad').length,
  };
}
export { WEEKS, EVENTS, ENDINGS, METERS, DIALS, PEOPLE };
