// The Next Shift — interface controller.
import { newRun, choose, advance, nextWeek, changePolicy, currentEvent, normalizePolicy, optionLocked, weeklyItems, checkRules, rulesPass, personView, whereNow, summarizeRun, validRun, option, dial } from './shift-engine.mjs';
import { METERS, DIALS, RULES, CRITIQUES, SOURCES, PEOPLE, WEEKS, ENDINGS, ENDING_ORDER, ENDING_HINTS, WIN_LINE, WEEKS_TOTAL, START, GROWTH, ALIGNED } from './shift-content.mjs';
import { portrait, icon } from './shift-art.mjs';
import { createFloor } from './shift-floor.mjs';

const KEY = 'team12-next-shift-v5';
const app = document.getElementById('app');
const sheet = document.getElementById('sheet');
const sheetBody = document.getElementById('sheet-body');
const announcer = document.getElementById('announcer');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const sign = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '0');
const FLOOR_PEOPLE = ['tim', 'priya', 'tom', 'ana', 'kofi', 'dana', 'lin'];
const GENERIC = { sam: { name: 'Sam', role: 'Order picker' }, lee: { name: 'Lee', role: 'Order picker' }, jo: { name: 'Jo', role: 'Packer' } };
const CREW_IDS = ['tim', 'priya', 'tom', 'kofi', 'ana'];

// ------------------------------------------------------------- storage
let storageOk = true;
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (d && d.v === 5) return { v: 5, run: validRun(d.run) ? d.run : null, endings: Array.isArray(d.endings) ? d.endings.filter((e) => ENDINGS[e]) : [], history: Array.isArray(d.history) ? d.history.slice(-12) : [], tutorial: Boolean(d.tutorial), lastPolicy: d.lastPolicy ?? null };
  } catch { storageOk = false; }
  return { v: 5, run: null, endings: [], history: [], tutorial: false, lastPolicy: null };
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { storageOk = false; }
}
let store = load();

// ------------------------------------------------------------- ui state
let screen = 'title';
let floor = null;
let timers = [];
const ui = { view: 'floor', draft: null, rbMode: 'start', cardHidden: false, stage: 'idle', bannerWeek: 0, shown: null, openRows: new Set(), prevScreen: 'title' };
const later = (fn, ms) => { const id = setTimeout(fn, reduced ? Math.min(ms, 60) : ms); timers.push(id); return id; };
const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
const say = (msg) => { announcer.textContent = ''; requestAnimationFrame(() => (announcer.textContent = msg)); };

function go(next) {
  clearTimers();
  floor?.destroy(); floor = null;
  ui.prevScreen = screen;
  screen = next;
  ({ title: renderTitle, rulebook: renderRulebook, play: renderPlay, ending: renderEnding, collection: renderCollection })[next]();
  window.scrollTo(0, 0);
}

// ------------------------------------------------------------- floor model
function dataLevel(s) {
  const base = { individual: 1, aggregate: 0.45, off: 0.06 }[s.policy.tracking];
  const keep = { forever: 1, ninety: 0.7, shift: 0.22 }[s.policy.retention];
  let lv = base * keep * (0.45 + 0.13 * s.week);
  for (const f of ['sentHistory', 'hrFishing', 'paperProfile']) if (s.flags[f]) lv += 0.08;
  return Math.max(0.04, Math.min(1, lv));
}
function bubbleFor(id, v, s) {
  const f = s.flags;
  if (id === 'tim' && s.policy.targets === 'ranking') return 'drop';
  if (id === 'priya' && f.sentHistory) return 'cloud';
  if (id === 'priya' && f.patched) return 'heart';
  if (id === 'tom' && f.tomScared) return 'eye';
  if (id === 'tom' && !f.tomTold && !f.told && s.policy.notice === 'none') return 'question';
  if (id === 'kofi' && (f.hrFishing || f.deniedKofi)) return 'cloud';
  if (s.policy.tracking === 'individual' && v.mood !== 'happy') return 'eye';
  return { happy: 'heart', ok: 'ok', worried: 'drop', upset: 'alarm' }[v.mood];
}
function floorModel(s, extra = {}) {
  const people = {};
  for (const id of CREW_IDS) { const v = personView(id, s); people[id] = { mood: v.mood, bubble: bubbleFor(id, v, s) }; }
  return { policy: s.policy, meters: s.meters, flags: s.flags, week: s.week, view: ui.view, spotlight: [], people, scene: null, tv: null, dataLevel: dataLevel(s), fill: 0.3 + s.week * 0.12, ...extra };
}
function eventSpot(ev) {
  if (!ev) return { spotlight: [], tv: null };
  return { spotlight: [ev.who, ev.with].filter((x) => x && FLOOR_PEOPLE.includes(x)), tv: ev.who === 'hale' ? 'hale' : null };
}
function refreshFloor(extra) {
  if (!floor || !store.run) return;
  const s = store.run;
  const ev = s.phase === 'event' || s.phase === 'outcome' ? currentEvent(s) : null;
  floor.setModel(floorModel(s, { ...eventSpot(['incoming', 'event', 'outcome'].includes(ui.stage) ? ev : null), ...extra }));
  const crew = app.querySelector('#crew'); if (crew) crew.innerHTML = crewHTML(s);
}

// ------------------------------------------------------------- title
function renderTitle() {
  const run = store.run && store.run.phase !== 'ending' ? store.run : null;
  app.innerHTML = `<main id="main" class="title-screen">
    <div class="title-floor"><canvas aria-hidden="true"></canvas></div>
    <div class="title-shade"></div>
    <div class="title-card"><div class="title-inner">
      <div class="title-plate"><h1>The Next Shift</h1><div class="hazard" aria-hidden="true"></div></div>
      <p class="title-lede">You run a robot warehouse for 5 weeks. The robots can record everything workers do. You decide what they record and how it’s used.</p>
      <p class="title-goal">${icon('trophy', { size: 20 })}<span>Goal: keep all 5 meters at 50 or more.</span></p>
      <div class="title-actions">
        ${run ? `<button class="btn btn-primary" data-act="resume">${icon('play')} Continue week ${run.week}</button><button class="btn btn-dark" data-act="new">New game</button>` : `<button class="btn btn-primary" data-act="new">${icon('play')} Play</button>`}
      </div>
      <div class="title-links">
        <button data-act="how">How to play</button>
        <button data-act="collection">Endings found: ${store.endings.length} of ${ENDING_ORDER.length}</button>
        <button data-act="rules">Team 12’s 4 rules</button>
        <a href="${new URL('./story.html', import.meta.url).href}">Read the story version</a>
      </div>
    </div></div>
    <p class="title-foot">Team 12 · Ethics &amp; Policy Issues in Computing · A made-up warehouse, based on real concerns about warehouse robots</p>
  </main>`;
  const canvas = app.querySelector('canvas');
  document.fonts.ready.then(() => {
    if (screen !== 'title') return;
    floor = createFloor(canvas, { interactive: false });
    floor.setModel({ policy: { tracking: 'individual', targets: 'ranking', incident: 'everything', notice: 'none', retention: 'forever' }, meters: { output: 70, safety: 55, health: 45, privacy: 40, trust: 50 }, flags: {}, week: 3, view: 'floor', spotlight: [], people: {}, scene: null, tv: null, dataLevel: 0.6, fill: 0.7 });
  });
}

// ------------------------------------------------------------- rulebook (the player's policies)
const emptyDraft = () => Object.fromEntries(DIALS.map((d) => [d.id, null]));
const pickedCount = (p) => DIALS.filter((d) => p?.[d.id]).length;
const complete = (p) => pickedCount(p) === DIALS.length;
function fxPills(fx) {
  return Object.entries(fx).filter(([, v]) => v).map(([k, v]) => `<span class="${v > 0 ? 'up' : 'down'}" title="${esc(METERS.find((m) => m.id === k).name)} ${sign(v)} every week">${icon(k, { size: 13 })}${esc(METERS.find((m) => m.id === k).name)} ${sign(v)}</span>`).join('');
}
// Weekly change from the options picked so far, plus demand growth.
function partialWeekly(p) {
  const t = Object.fromEntries(METERS.map((m) => [m.id, GROWTH.fx[m.id] ?? 0]));
  for (const d of DIALS) { const o = p?.[d.id] && option(d.id, p[d.id]); if (o) for (const [k, v] of Object.entries(o.fx)) t[k] += v; }
  return t;
}
function projectionHTML(p, from, weeks) {
  const w = partialWeekly(p);
  return `<div class="proj">${METERS.map((m) => {
    const end = Math.max(0, Math.min(100, from[m.id] + w[m.id] * weeks));
    const cls = end <= 0 ? 'dead' : end < WIN_LINE ? 'low' : 'ok';
    return `<div class="proj-row ${cls}">${icon(m.id, { size: 18 })}<span class="proj-name">${m.name}</span><span class="proj-bar"><i style="width:${end}%"></i><b></b></span><span class="proj-val">${end <= 0 ? '0' : end}</span><span class="proj-wk ${w[m.id] > 0 ? 'up' : w[m.id] < 0 ? 'down' : 'flat'}">${sign(w[m.id])}/wk</span></div>`;
  }).join('')}</div>`;
}
function checksHTML(p, flags = {}) {
  const res = checkRules(p, flags);
  return `<div class="checks">${res.map((r) => `<div class="check"><span class="status ${r.status}" aria-label="${r.status === 'partial' ? 'half' : r.status}">${icon(r.status === 'pass' ? 'check' : r.status === 'fail' ? 'cross' : 'partial', { size: 14 })}</span><div><strong>Rule ${r.id}: ${esc(RULES[r.id - 1].short)}</strong>${esc(r.note)}</div></div>`).join('')}</div>`;
}
function rbContext() {
  const s = store.run, mode = ui.rbMode;
  const final = mode === 'edit' && Boolean(s?.report?.final);
  const weeksLeft = mode === 'start' ? WEEKS_TOTAL : final ? 0 : WEEKS_TOTAL - s.week;
  const from = mode === 'start' ? Object.fromEntries(METERS.map((m) => [m.id, START])) : s.meters;
  return { s, mode, final, weeksLeft, from };
}
function goLabel(c) {
  const left = DIALS.length - pickedCount(ui.draft);
  if (left) return `Pick ${left} more`;
  return c.mode === 'start' ? 'Start week 1' : c.final ? 'Done. See the ending' : 'Use these policies';
}
function sideHTML(c) {
  const unlocked = store.history.length > 0;
  const proj = c.final
    ? `<section class="side-card"><h2>Meters are final</h2><p class="side-note">The weeks are over, so policies can’t move the meters now. They only decide whether your policies pass Team 12’s 4 rules.</p></section>`
    : `<section class="side-card"><h2>${c.mode === 'start' ? 'After 5 weeks' : 'By the end of week 5'}</h2><p class="side-note">From your policies alone. Your decisions will move these too. Keep every bar past the line (50).</p><div id="rb-proj">${projectionHTML(ui.draft, c.from, c.weeksLeft)}</div><p class="side-fine">Orders drop 5 every week because demand keeps growing.</p></section>`;
  const check = `<section class="side-card"><h2>Team 12’s 4 rules</h2><div id="rb-checks">${!unlocked ? `<div class="locked-teaser">${icon('privacy', { size: 22 })}<span>Finish one game to see how your policies score here.</span></div>` : complete(ui.draft) ? checksHTML(ui.draft, c.s?.flags) : '<p class="side-note">Pick all 5 to see the check.</p>'}</div></section>`;
  return proj + check;
}
function renderRulebook() {
  const c = rbContext();
  if (!ui.draft) ui.draft = c.mode === 'start' ? emptyDraft() : { ...c.s.policy };
  const title = c.mode === 'start' ? 'Set your policies' : c.final ? 'Last chance to change your policies' : `Change policies for week ${c.s.week + 1}`;
  const lede = c.mode === 'start'
    ? 'Pick one option in each of the 5 rows. Every option pushes some meters up (green) and others down (red), every week. No option is free. Find a balance.'
    : c.final ? 'Your policies are judged when the game ends. Change anything, or keep them as they are.' : 'Changes start next week.';
  const ready = complete(ui.draft);
  app.innerHTML = `${topbar(c.mode === 'start' ? null : c.s)}<main id="main" class="rulebook">
    <div class="rb-head"><div><h1>${title}</h1><p>${lede}</p></div><span class="rb-count ${ready ? 'done' : ''}" id="rb-count">${pickedCount(ui.draft)} of 5 picked</span></div>
    <div class="dials">${DIALS.map((d) => `<fieldset class="dial ${ui.draft[d.id] ? 'picked' : ''}" id="dial-${d.id}"><legend class="sr-only">${d.name}: ${esc(d.q)}</legend><div class="dial-head" aria-hidden="true"><span class="dial-top"><span class="badge">${icon(d.icon, { size: 18 })}</span><span class="dial-label">${d.name}</span><span class="dial-done">${icon('check', { size: 14 })}</span></span><span class="dial-q">${esc(d.q)}</span><span class="dial-why">${esc(d.why)}</span></div>
      <div class="opts">${d.options.map((o) => { const lock = optionLocked(ui.draft, d.id, o.id); const on = ui.draft[d.id] === o.id; return `<label class="opt ${on ? 'on' : ''} ${lock ? 'locked' : ''}"><input type="radio" name="${d.id}" value="${o.id}" ${on ? 'checked' : ''} ${lock ? 'disabled' : ''}><span class="opt-name">${o.name}</span><span class="opt-desc">${esc(o.desc)}</span>${o.ex ? `<span class="opt-ex"><small>${esc(o.exLabel ?? 'Your screen shows')}</small>${esc(o.ex)}</span>` : ''}${lock ? `<span class="opt-lock">${icon('privacy', { size: 14 })}${lock}</span>` : ''}<span class="fx">${fxPills(o.fx)}</span></label>`; }).join('')}</div></fieldset>`).join('')}</div>
    <aside class="rb-side"><div id="rb-sidecards">${sideHTML(c)}</div>
      <div class="rb-go"><button class="btn btn-primary" data-act="${c.mode === 'start' ? 'clockin' : 'apply-rules'}" ${ready ? '' : 'disabled'}>${icon(c.mode === 'start' ? 'play' : 'check')} <span class="go-label">${goLabel(c)}</span></button>${c.mode === 'start' ? `<button class="btn btn-ghost btn-small" data-act="home">Back</button>` : `<button class="btn btn-ghost btn-small" data-act="cancel-rules">Keep my current policies</button>`}</div>
    </aside>
    <div class="rb-mobilebar"><button class="btn btn-primary" data-act="${c.mode === 'start' ? 'clockin' : 'apply-rules'}" ${ready ? '' : 'disabled'}>${icon(c.mode === 'start' ? 'play' : 'check')} <span class="go-label">${goLabel(c)}</span></button></div>
  </main>`;
}
function updateRulebook() {
  const c = rbContext();
  app.querySelectorAll('.opt').forEach((lab) => {
    const inp = lab.querySelector('input');
    const lock = optionLocked(ui.draft, inp.name, inp.value);
    inp.checked = ui.draft[inp.name] === inp.value; inp.disabled = Boolean(lock);
    lab.classList.toggle('on', inp.checked); lab.classList.toggle('locked', Boolean(lock));
    lab.querySelector('.opt-lock')?.remove();
    if (lock) lab.querySelector('.opt-desc').insertAdjacentHTML('afterend', `<span class="opt-lock">${icon('privacy', { size: 14 })}${lock}</span>`);
  });
  for (const d of DIALS) app.querySelector(`#dial-${d.id}`)?.classList.toggle('picked', Boolean(ui.draft[d.id]));
  const ready = complete(ui.draft);
  const count = app.querySelector('#rb-count'); count.textContent = `${pickedCount(ui.draft)} of 5 picked`; count.classList.toggle('done', ready);
  app.querySelector('#rb-sidecards').innerHTML = sideHTML(c);
  app.querySelectorAll('[data-act="clockin"], [data-act="apply-rules"]').forEach((b) => { b.disabled = !ready; b.querySelector('.go-label').textContent = goLabel(c); });
}

// ------------------------------------------------------------- play
function topbar(s) {
  const weekName = s ? WEEKS[s.week - 1]?.name : '';
  return `<header class="topbar"><button class="brand" data-act="home" aria-label="Back to the title screen"><span class="brand-mark" aria-hidden="true">N</span><span>The Next Shift</span></button>
    <div class="weekbar">${s ? `<span class="week-label">Week ${s.week} of ${WEEKS_TOTAL} <span>· ${esc(weekName)}</span></span><div class="week-track" aria-hidden="true">${WEEKS.map((w, i) => `<span class="week-seg ${i < s.week - 1 ? 'done' : ''}"><i style="width:${i === s.week - 1 ? weekProgress(s) : i < s.week - 1 ? 100 : 0}%"></i></span>`).join('')}</div>` : ''}</div>
    <nav class="top-actions">${s ? `<button class="top-btn" data-act="journal">${icon('journal', { size: 18 })}<span>My decisions</span></button>` : ''}<button class="top-btn" data-act="rules">${icon('rules', { size: 18 })}<span>Team 12 rules</span></button><button class="top-btn" data-act="how">${icon('info', { size: 18 })}<span>How to play</span></button></nav></header>`;
}
function weekProgress(s) {
  if (s.phase === 'report' || s.phase === 'ending') return 100;
  return Math.round(((s.slot + (s.phase === 'outcome' ? 1 : 0.5)) / 2) * 92);
}
function meterClass(v) { return v <= 20 ? 'danger' : v < WIN_LINE ? 'warn' : ''; }
function railHTML(s) {
  return `<aside class="rail" aria-label="Status">
    <section class="rail-block meters-block"><div class="rail-head"><h2>Meters</h2><small>Tap one to see why</small></div>
      <div class="meters">${METERS.map((m) => `<button class="meter ${meterClass(s.meters[m.id])}" data-act="meter" data-id="${m.id}" id="meter-${m.id}" aria-label="${m.long}: ${s.meters[m.id]} of 100. Show why it changed."><span class="meter-icon">${icon(m.id, { size: 18 })}</span><span class="meter-name">${m.name}</span><span class="meter-val">${s.meters[m.id]}</span><span class="meter-bar"><i style="width:${s.meters[m.id]}%"></i><b></b></span><span class="dot"></span></button>`).join('')}</div>
      <p class="win-note"><i></i><span><b>Win:</b> all 5 at 50+ after week 5. <b>Lose:</b> any one hits 0.</span></p></section>
    <section class="rail-block crew-block"><div class="rail-head"><h2>The crew</h2><small>Tap to see how they feel</small></div><div class="crew" id="crew">${crewHTML(s)}</div></section>
    <section class="rail-block rules-block"><div class="rail-head"><h2>Your policies</h2></div><div class="mini-rules" id="mini-rules">${miniRules(s.policy)}</div><button class="btn btn-ghost btn-small" data-act="view-rules">${icon('book', { size: 18 })} Details</button></section>
  </aside>`;
}
function viewCaption(s) {
  if (ui.view === 'manager') return { individual: 'Your screen shows every worker, by name', aggregate: 'Your screen shows team totals, no names', off: 'Your screen shows robots only' }[s.policy.tracking];
  if (ui.view === 'workers') return 'How workers feel right now';
  return '';
}
function crewHTML(s) {
  const ev = ['incoming', 'event', 'outcome'].includes(ui.stage) && (s.phase === 'event' || s.phase === 'outcome') ? currentEvent(s) : null;
  return CREW_IDS.map((id) => { const v = personView(id, s); const spot = ev && [ev.who, ev.with].includes(id); return `<button class="crew-btn ${spot ? 'spot' : ''}" data-act="person" data-id="${id}" aria-label="${PEOPLE[id].name}, feeling ${v.mood}">${portrait(id, v.mood, { size: 42, label: false })}${PEOPLE[id].name}</button>`; }).join('');
}
function miniRules(p) {
  return DIALS.map((d) => `<div class="mini-rule">${icon(d.icon, { size: 18 })}<span><b>${d.name}:</b> ${option(d.id, p[d.id]).name}</span></div>`).join('');
}
function renderPlay() {
  const s = store.run;
  ui.shown = { ...s.meters };
  app.innerHTML = `<div class="shell">${topbar(s)}<main id="main" class="play">${railHTML(s)}
    <section class="stage" id="stage" aria-label="The warehouse floor">
      <div class="progress" aria-hidden="true"><i id="progress" style="width:${weekProgress(s)}%"></i></div>
      <canvas id="floor" role="img" aria-label="The warehouse floor. Robots carry boxes between workers. Use the crew buttons to check on people."></canvas>
      <div class="stage-tools"><div class="seg" role="group" aria-label="Floor view">${[['floor', 'Floor', 'robot'], ['manager', 'Your screen', 'chart'], ['workers', 'Workers', 'person']].map(([v, l, ic]) => `<button data-act="view" data-v="${v}" aria-pressed="${ui.view === v}">${icon(ic, { size: 16 })}${l}</button>`).join('')}</div><p class="view-cap" id="view-cap">${viewCaption(s)}</p></div>
      <div class="stage-right" id="stage-right"></div>
      <div id="overlay"></div>
    </section></main></div>`;
  document.fonts.ready.then(() => {
    if (screen !== 'play') return;
    floor = createFloor(app.querySelector('#floor'), { onPick: inspect });
    refreshFloor();
    if (!store.tutorial) startTutorial(); else step();
  });
}
function updateRail() {
  const s = store.run;
  const prev = ui.shown ?? s.meters;
  for (const m of METERS) {
    const el = app.querySelector(`#meter-${m.id}`); if (!el) continue;
    const v = s.meters[m.id], d = v - prev[m.id];
    el.className = `meter ${meterClass(v)}`;
    el.querySelector('.meter-bar i').style.width = `${v}%`;
    el.setAttribute('aria-label', `${m.long}: ${v} of 100. Show why it changed.`);
    tweenNumber(el.querySelector('.meter-val'), prev[m.id], v);
    if (d) { el.querySelectorAll('.delta').forEach((x) => x.remove()); el.insertAdjacentHTML('beforeend', `<span class="delta ${d > 0 ? 'up' : 'down'}">${sign(d)}</span>`); const dl = el.querySelector('.delta:last-of-type'); setTimeout(() => dl?.remove(), 1700); if (d < 0) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); } }
  }
  ui.shown = { ...s.meters };
  const crew = app.querySelector('#crew'); if (crew) crew.innerHTML = crewHTML(s);
  const mr = app.querySelector('#mini-rules'); if (mr) mr.innerHTML = miniRules(s.policy);
  const top = app.querySelector('.topbar'); if (top) top.outerHTML = topbar(s);
  const pr = app.querySelector('#progress'); if (pr) pr.style.width = `${weekProgress(s)}%`;
}
function tweenNumber(el, from, to) {
  if (from === to || reduced) { el.textContent = to; return; }
  const t0 = performance.now(), dur = 650;
  const tick = (now) => { const k = Math.min(1, (now - t0) / dur); el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}
const overlay = (html) => { const o = app.querySelector('#overlay'); if (o) o.innerHTML = html; };
const stageRight = (html) => { const o = app.querySelector('#stage-right'); if (o) o.innerHTML = html; };

// The flow of a week: banner → floor runs → incoming call → decision card → outcome → … → report.
function step() {
  const s = store.run;
  clearTimers();
  if (!s) return go('title');
  if (s.phase === 'ending') return later(() => go('ending'), 900);
  if (s.phase === 'report') { ui.stage = 'report'; refreshFloor(); stageRight(''); return later(showReport, 700); }
  if (s.phase === 'outcome') { ui.stage = 'outcome'; refreshFloor(); return showOutcome(); }
  // event
  if (s.slot === 0 && ui.bannerWeek !== s.week) return showWeekBanner();
  ui.stage = 'running';
  refreshFloor({ spotlight: [], tv: null });
  overlay(`<div class="hint-bar">${icon('info', { size: 16 })} Tip: click a person or robot to see what’s recorded</div>`);
  stageRight(`<button class="chip-btn" data-act="skip">${icon('skip', { size: 16 })}<span>Skip</span></button>`);
  animateProgress(s);
  later(showIncoming, 2600);
}
function animateProgress(s) {
  const pr = app.querySelector('#progress'); if (!pr) return;
  pr.style.transition = 'width 2.4s linear'; pr.style.width = `${Math.round(((s.slot + 0.5) / 2) * 92)}%`;
  const seg = app.querySelectorAll('.week-seg')[s.week - 1]?.querySelector('i'); if (seg) { seg.style.transition = 'width 2.4s linear'; seg.style.width = pr.style.width; }
}
function showWeekBanner() {
  const s = store.run, w = WEEKS[s.week - 1];
  ui.bannerWeek = s.week; ui.stage = 'banner';
  overlay(`<div class="week-banner" data-act="banner-go" role="status"><div class="week-plate"><small>Week ${s.week} of ${WEEKS_TOTAL}</small><strong>${esc(w.name)}</strong><p>${esc(w.line)}</p></div></div>`);
  say(`Week ${s.week}: ${w.name}. ${w.line}`);
  later(step, 2100);
}
function showIncoming() {
  const s = store.run, ev = currentEvent(s);
  ui.stage = 'incoming';
  refreshFloor();
  const p = PEOPLE[ev.who];
  overlay(`<button class="incoming" data-act="open-card">${portrait(ev.who, 'ok', { size: 44, label: false })}<span><strong>${esc(p.name)}</strong><span>${ev.who === 'hale' ? 'is calling from head office' : 'needs a decision'}</span></span><span class="ring" aria-hidden="true"></span></button>`);
  stageRight(`<button class="chip-btn" data-act="open-card">${icon('next', { size: 16 })}<span>Answer</span></button>`);
  say(`${p.name} needs a decision.`);
  later(showEvent, 1300);
}
function showEvent() {
  const s = store.run, ev = currentEvent(s);
  ui.stage = 'event'; ui.cardHidden = false;
  refreshFloor(); stageRight('');
  const p = PEOPLE[ev.who];
  const mood = ev.who === 'priya' || ev.who === 'tim' ? 'worried' : ev.who === 'hale' || ev.who === 'dana' ? 'ok' : personView(ev.who, s)?.mood ?? 'ok';
  overlay(`<div class="veil"><article class="card" id="ev-card" tabindex="-1" role="dialog" aria-modal="false" aria-labelledby="ev-title"><div class="card-stripe" aria-hidden="true"></div><div class="card-body">
    ${miniMeters(s)}<div class="speaker">${portrait(ev.who, mood, { size: 72 })}<div><strong>${esc(p.name)}</strong><span>${esc(p.role)} · Decision ${s.slot + 1} of 2 this week</span></div></div>
    <h2 id="ev-title">${esc(ev.title)}</h2><p class="story">${esc(ev.text)}</p>${policyChips(ev, s)}
    ${ev.impact ? `<p class="impact">${icon('alert', { size: 18 })}${esc(ev.impact.why)} ${chipsInline(ev.impact.fx)}</p>` : ''}
    <p class="pick-one">What do you do?</p><div class="choices" role="group" aria-label="Your options">${ev.choices.map((c, i) => `<button class="choice" data-act="choose" data-id="${c.id}" data-fx='${JSON.stringify(c.fx)}'><kbd>${i + 1}</kbd><span>${esc(c.label)}</span></button>`).join('')}</div>
    <div class="card-foot"><span><span class="hint-hover">Hover to see which meters an option affects. Or press <kbd>1</kbd>–<kbd>${ev.choices.length}</kbd>.</span><span class="hint-touch">Tap an option to pick it.</span></span><button class="peek" data-act="peek">${icon('eye', { size: 16 })} See the floor</button></div>
  </div></article></div>`);
  app.querySelector('#ev-card')?.focus({ preventScroll: true });
}
function policyChips(ev, s) {
  if (!ev.dials?.length) return '';
  return `<div class="ev-pol"><span>Your policy</span>${ev.dials.map((id) => { const d = dial(id); return `<span class="ev-chip">${icon(d.icon, { size: 15 })}${esc(d.name)}: <b>${esc(option(id, s.policy[id]).name)}</b></span>`; }).join('')}</div>`;
}
function miniMeters(s) {
  return `<div class="card-meters" aria-hidden="true">${METERS.map((m) => `<span class="mm ${meterClass(s.meters[m.id])}" id="mm-${m.id}">${icon(m.id, { size: 14 })}${s.meters[m.id]}<i></i></span>`).join('')}</div>`;
}
function chipsInline(fx) { return Object.entries(fx).map(([k, v]) => `<b>${METERS.find((m) => m.id === k).name} ${sign(v)}</b>`).join(' '); }
function previewMeters(fx) {
  for (const m of METERS) for (const el of [app.querySelector(`#meter-${m.id}`), app.querySelector(`#mm-${m.id}`)]) { if (!el) continue; el.classList.remove('preview-sm', 'preview-lg'); const v = fx?.[m.id]; if (v) el.classList.add(Math.abs(v) >= 6 ? 'preview-lg' : 'preview-sm'); }
}
function doChoose(id) {
  const before = { ...store.run.meters };
  store.run = choose(store.run, id); save();
  previewMeters(null);
  updateRail();
  const e = store.run.lastOutcome.entry;
  say(`You chose: ${e.label}. ${e.out} ${Object.entries(e.fx).map(([k, v]) => `${METERS.find((m) => m.id === k).name} ${sign(v)}`).join(', ')}.`);
  void before;
  showOutcome();
}
function showOutcome() {
  const s = store.run, o = s.lastOutcome, e = o.entry;
  ui.stage = 'outcome';
  refreshFloor();
  const rule = e.rule ? RULES[e.rule - 1] : null;
  const changed = e.policyChanged?.length ? `<p class="policy-note">${icon('book', { size: 18 })} Policy changed: ${e.policyChanged.map((c) => `${dial(c.dial).name} → ${option(c.dial, c.to).name}`).join('; ')}</p>` : '';
  const collapse = s.collapse ? `<p class="alert">${icon('alert', { size: 20 })} ${esc(ENDINGS[s.collapse].line)} Game over.</p>` : '';
  overlay(`<div class="veil"><article class="card" role="dialog" aria-modal="false" aria-labelledby="out-title"><div class="card-body">
    ${miniMeters(s)}<div class="speaker">${portrait(e.who, outcomeMood(e), { size: 72 })}<div><strong>${esc(PEOPLE[e.who].name)}</strong><span>${esc(e.source)}</span></div></div>
    <p class="chosen"><small>You chose</small><span>${esc(e.label)}</span></p>
    <p class="outcome-text" id="out-title">${esc(e.out)}</p>
    <div class="chips">${Object.entries(e.fx).filter(([, v]) => v).map(([k, v]) => `<span class="chip ${v > 0 ? 'up' : 'down'}">${icon(k, { size: 16 })}${METERS.find((m) => m.id === k).name} ${sign(v)}</span>`).join('')}</div>
    ${changed}
    <div class="lesson">${icon('lightbulb', { size: 20 })}<div><p>${esc(e.why)}</p>${rule ? `<span class="rule-tag">Team 12 rule ${rule.id}: ${esc(rule.short)}</span>` : ''}</div></div>
    ${collapse}
    <div class="card-foot"><span><kbd>Enter</kbd> to continue</span><button class="btn btn-primary" data-act="continue">${s.collapse ? 'See what happened' : s.slot === 1 ? 'See this week’s results' : 'Next'} ${icon('next')}</button></div>
  </div></article></div>`);
  app.querySelector('[data-act="continue"]')?.focus({ preventScroll: true });
}
function outcomeMood(e) { return e.tone === 'good' ? 'happy' : e.tone === 'bad' ? 'upset' : 'worried'; }
function doContinue() {
  store.run = advance(store.run); save();
  ui.stage = 'idle'; overlay('');
  updateRail();
  if (store.run.phase === 'report') say(`Week ${store.run.week} is over.`);
  step();
}
function showReport() {
  const s = store.run, r = s.report;
  ui.stage = 'report';
  const rows = METERS.map((m) => {
    const a = r.start[m.id], b = r.end[m.id], d = b - a;
    const items = s.log.filter((e) => e.week === r.week && e.fx[m.id]);
    const open = ui.openRows.has(m.id);
    const lo = Math.min(a, b), hi = Math.max(a, b);
    return `<div class="rrow ${open ? 'open' : ''}"><button class="rrow-head" data-act="why" data-id="${m.id}" aria-expanded="${open}">${icon(m.id, { size: 20 })}<strong>${m.name}</strong><span class="rbar"><i class="base" style="width:${lo}%"></i><i class="${d >= 0 ? 'gain' : 'loss'}" style="left:${lo}%;width:${hi - lo}%"></i><b></b></span><span class="rnum">${a} → ${b} <span class="${d > 0 ? 'up' : d < 0 ? 'down' : 'flat'}">(${sign(d)})</span></span>${icon('next', { size: 16, cls: 'chev' })}</button>
      ${open ? `<ul class="why-list">${items.length ? items.map((e) => `<li><span class="amt ${e.fx[m.id] > 0 ? 'up' : 'down'}">${sign(e.fx[m.id])}</span><span>${esc(e.label)}<small>${esc(e.source)}</small></span></li>`).join('') : '<li><span></span><span>No change this week.</span></li>'}</ul>` : ''}</div>`;
  }).join('');
  const voices = ['tim', 'priya', 'tom'].map((id) => { const v = personView(id, s); return `<div class="voice">${portrait(id, v.mood, { size: 44, label: false })}<p><b>${PEOPLE[id].name}</b>“${esc(v.thought.replace(/^\(|\)$/g, ''))}”</p></div>`; }).join('');
  const nextW = WEEKS[s.week];
  const collapse = s.collapse ? `<p class="alert">${icon('alert', { size: 20 })} ${esc(ENDINGS[s.collapse].line)}</p>` : '';
  overlay(`<div class="veil full"><article class="card report" role="dialog" aria-modal="false" aria-labelledby="rep-title"><div class="card-stripe" aria-hidden="true"></div><div class="card-body">
    <h2 id="rep-title">Week ${r.week} results</h2><p class="story">Tap a meter to see why it changed.</p>
    <div class="report-rows">${rows}</div>
    ${collapse}
    <div class="voices">${voices}</div>
    ${s.collapse ? '' : !r.final ? `<div class="next-up"><strong>Week ${r.week + 1}: ${esc(nextW.name)}</strong><span>${esc(nextW.line)}</span></div>` : `<div class="next-up"><strong>That was the last week</strong><span>Your policies are judged at the end. You can still change them.</span></div>`}
    <div class="report-actions">${s.collapse ? `<button class="btn btn-primary" data-act="next-week">See what happened ${icon('next')}</button>` : `<button class="btn btn-ghost" data-act="edit-rules">${icon('book', { size: 18 })} Change policies</button><button class="btn btn-primary" data-act="next-week">${r.final ? 'See the ending' : `Start week ${s.week + 1}`} ${icon('next')}</button>`}</div>
  </div></article></div>`);
  app.querySelector('[data-act="next-week"]')?.focus({ preventScroll: true });
}

// ------------------------------------------------------------- ending
const FIX = {
  output: 'Orders: use team totals so you can find jams and plan staff. Recording nothing leaves you guessing.',
  safety: 'Safety: fix the robot problems people report, and check robot data first after an accident.',
  health: 'Health: drop the leaderboard and protect breaks, even in busy weeks.',
  privacy: 'Privacy: record less about each worker and delete it sooner.',
  trust: 'Trust: tell workers what you record, let them check it, and never use it to punish people.',
};
function verdictHTML(s, E) {
  const checks = checkRules(s.policy, s.flags);
  const low = METERS.filter((m) => s.meters[m.id] < WIN_LINE);
  const metersOk = !s.collapse && !low.length;
  const rulesOk = checks.every((c) => c.status === 'pass');
  const failing = checks.filter((c) => c.status !== 'pass');
  const meterLine = s.collapse ? `${METERS.find((m) => m.id === ENDINGS[s.collapse].meter).name} hit 0 in week ${s.week}. The game ended early.`
    : metersOk ? 'Yes. Every meter ended at 50 or more.' : `No. Below 50: ${low.map((m) => `${m.name} (${s.meters[m.id]})`).join(', ')}.`;
  const ruleLine = rulesOk ? 'Yes. Your policies pass all 4.' : failing.length === 4 ? 'No. Your policies miss all 4 rules.' : `No. Missed: ${failing.map((c) => `Rule ${c.id} (${RULES[c.id - 1].short})`).join(', ')}.`;
  const fixes = [...(s.collapse ? [ENDINGS[s.collapse].meter] : low.map((m) => m.id))].map((k) => `<li>${esc(FIX[k])}</li>`).join('');
  return `<section class="panel verdict ${E.kind}"><h2>${E.kind === 'win' ? 'You won. Here’s why' : 'Why you didn’t win'}</h2>
    <p class="verdict-intro">To win you need both:</p>
    <div class="vchecks">
      <div class="vcheck ${metersOk ? 'ok' : 'no'}"><span class="status ${metersOk ? 'pass' : 'fail'}">${icon(metersOk ? 'check' : 'cross', { size: 16 })}</span><div><strong>1. All 5 meters at 50 or more after week 5</strong><p>${esc(meterLine)}</p></div></div>
      <div class="vcheck ${rulesOk ? 'ok' : 'no'}"><span class="status ${rulesOk ? 'pass' : 'fail'}">${icon(rulesOk ? 'check' : 'cross', { size: 16 })}</span><div><strong>2. Your policies pass Team 12’s 4 rules</strong><p>${esc(ruleLine)}</p></div></div>
    </div>
    ${E.kind === 'win' ? '' : `<div class="tip">${icon('lightbulb', { size: 20 })}<div><p><b>Try this next time</b></p>${fixes ? `<ul class="fix-list">${fixes}</ul>` : ''}${!rulesOk ? `<p>${metersOk ? 'Your decisions worked. Now switch to the winning policies below so they protect workers after you leave.' : 'And switch to the winning policies below.'}</p>` : ''}</div></div>`}
  </section>`;
}
function winningHTML(s, E) {
  const rows = DIALS.map((d) => {
    const want = ALIGNED[d.id], got = s.policy[d.id], same = want === got;
    return `<div class="win-row ${same ? 'same' : 'diff'}"><span class="badge">${icon(d.icon, { size: 18 })}</span><div><small>${esc(d.name)}</small><strong>${esc(option(d.id, want).name)}</strong></div><span class="win-you">${same ? `${icon('check', { size: 14 })} You picked this` : `You picked: ${esc(option(d.id, got).name)}`}</span></div>`;
  }).join('');
  return `<section class="panel winning"><h2>${E.kind === 'win' ? 'Your winning policies' : 'The winning policies'}</h2>
    <p class="win-lede">${E.kind === 'win' ? 'These 5 pass all of Team 12’s rules, and your decisions kept every meter at 50 or more.' : 'These 5 pass all of Team 12’s rules. Use them, then make decisions that keep every meter at 50 or more. Green dots in your decision list are good calls.'}</p>
    <div class="win-rows">${rows}</div>
    <h3>Team 12’s 4 rules, checked against your final policies</h3>${checksHTML(s.policy, s.flags)}
    <p class="win-more"><button class="link" data-act="rules">Why these rules?</button></p>
  </section>`;
}
function renderEnding() {
  const s = store.run;
  const id = s.ending, E = ENDINGS[id];
  if (!s.recorded) {
    s.recorded = true;
    if (!store.endings.includes(id)) store.endings.push(id);
    store.history.push(summarizeRun(s)); store.history = store.history.slice(-12);
    save();
  }
  const prev = store.history.length > 1 ? store.history[store.history.length - 2] : null;
  const now = whereNow(s);
  const kindLabel = { win: `${icon('trophy', { size: 18 })} You won`, near: `${icon('ribbon', { size: 18 })} So close`, loss: 'You didn’t win', collapse: `${icon('alert', { size: 18 })} Game over` }[E.kind];
  const choices = s.log.filter((e) => e.kind === 'choice');
  app.innerHTML = `<div class="shell">${topbar(null)}<main id="main" class="ending">
    <section class="ending-hero scene-${id}"><div class="floorwrap"><canvas aria-hidden="true"></canvas></div><div class="ending-title"><span class="stamp ${E.kind}">${kindLabel}</span><h1>${esc(E.title)}</h1><p>${esc(E.line)}</p></div></section>
    <div class="ending-grid">${verdictHTML(s, E)}${winningHTML(s, E)}</div>
    <div class="ending-grid">
      <section class="panel"><h2>What happened</h2><p class="ending-story">${esc(E.story)}</p>
        <div class="people">${['tim', 'priya', 'tom'].map((pid) => `<div class="who">${portrait(pid, personView(pid, s).mood, { size: 56 })}<div><b>${PEOPLE[pid].name}</b><p>${esc(now[pid])}</p></div></div>`).join('')}</div>
      </section>
      <section class="panel"><h2>Final meters</h2><div class="final-meters">${METERS.map((m) => `<div class="fm">${icon(m.id, { size: 18 })}<span>${m.name}</span><span class="rbar"><i class="${s.meters[m.id] >= WIN_LINE ? 'gain' : 'loss'}" style="left:0;width:${s.meters[m.id]}%"></i><b></b></span><span>${s.meters[m.id]}</span></div>`).join('')}</div>
        <p class="fine" style="margin-top:8px">The line in the middle is 50.</p>
        ${prev ? `<h3>Compared with your last game</h3><div class="compare">${METERS.map((m) => `<div class="cmp">${icon(m.id, { size: 16 })}<span>${m.name}</span><span class="rbar"><i class="base" style="width:${prev.meters[m.id]}%"></i></span><span class="rbar"><i class="${s.meters[m.id] >= prev.meters[m.id] ? 'gain' : 'loss'}" style="left:0;width:${s.meters[m.id]}%"></i></span></div>`).join('')}<p class="fine">Left: last game (${esc(ENDINGS[prev.ending]?.title ?? '')}). Right: this game.</p></div>` : ''}
      </section>
    </div>
    <section class="panel"><h2>Your ${choices.length} decisions</h2><div class="legend"><span><i class="tone good" style="display:inline-block;width:10px;height:10px;border-radius:50%"></i>Good call</span><span><i class="tone mixed" style="display:inline-block;width:10px;height:10px;border-radius:50%"></i>Half-way</span><span><i class="tone bad" style="display:inline-block;width:10px;height:10px;border-radius:50%"></i>Bad call</span></div>
      <div class="timeline">${choices.map((e) => `<div class="tl"><small>Week ${e.week}</small><span class="tone ${e.tone}" aria-label="${e.tone === 'good' ? 'good call' : e.tone === 'bad' ? 'bad call' : 'half-way'}"></span><span><b>${esc(e.label)}</b><em>${esc(e.source)}: ${esc(e.why)}</em></span><span class="tl-amt chips" style="margin:0">${Object.entries(e.fx).filter(([, v]) => v).slice(0, 3).map(([k, v]) => `<span class="chip ${v > 0 ? 'up' : 'down'}" style="font-size:13px;padding:2px 8px 2px 5px">${icon(k, { size: 13 })}${sign(v)}</span>`).join('')}</span></div>`).join('')}</div>
    </section>
    <div class="ending-actions"><button class="btn btn-primary" data-act="replay-edit">${icon('replay')} Play again</button><button class="btn btn-dark" data-act="replay-same">Play again with the same policies</button><button class="btn btn-ghost" data-act="collection">Endings found: ${store.endings.length} of ${ENDING_ORDER.length}</button><button class="btn btn-ghost" data-act="home">Title screen</button></div>
  </main></div>`;
  const canvas = app.querySelector('canvas');
  document.fonts.ready.then(() => {
    if (screen !== 'ending') return;
    floor = createFloor(canvas, { interactive: false });
    floor.setModel(floorModel(s, { scene: id, view: id === 'glass' || id === 'paper' ? 'manager' : 'floor', week: 5 }));
  });
  say(`${E.title}. ${E.line}`);
  if (E.kind === 'win') confetti();
}
function confetti() {
  if (reduced) return;
  const box = document.createElement('div'); box.className = 'confetti'; box.setAttribute('aria-hidden', 'true');
  const cols = ['#F2C230', '#EA6A2A', '#2F5F8F', '#2F8A50', '#F5F3EE'];
  for (let i = 0; i < 90; i++) { const c = document.createElement('i'); c.style.left = `${Math.random() * 100}%`; c.style.background = cols[i % cols.length]; c.style.animationDelay = `${Math.random() * 0.8}s`; c.style.animationDuration = `${2.2 + Math.random() * 1.6}s`; box.appendChild(c); }
  document.body.appendChild(box); setTimeout(() => box.remove(), 4800);
}

// ------------------------------------------------------------- collection
function renderCollection() {
  app.innerHTML = `<div class="shell">${topbar(null)}<main id="main" class="collection"><h1>Endings</h1><p>${store.endings.length} of ${ENDING_ORDER.length} found. Locked ones show how to get them.</p>
    <div class="end-grid">${ENDING_ORDER.map((id) => { const E = ENDINGS[id], got = store.endings.includes(id); return `<article class="end-tile ${E.kind} ${got ? '' : 'locked'}"><span class="ico">${icon(got ? E.icon : 'privacy', { size: 24 })}</span><h2>${got ? esc(E.title) : 'Not found yet'}</h2><p>${got ? esc(E.line) : esc(ENDING_HINTS[id])}</p></article>`; }).join('')}</div>
    <p style="margin-top:20px;display:flex;gap:10px;flex-wrap:wrap"><button class="btn btn-primary" data-act="new">${icon('play')} Play</button><button class="btn btn-ghost" data-act="home">Title screen</button></p></main></div>`;
}

// ------------------------------------------------------------- sheets
function openSheet(title, body, { wide = false } = {}) {
  sheet.classList.toggle('wide', wide);
  sheetBody.innerHTML = `<div class="sheet-head"><h2 id="sheet-title">${title}</h2><button class="sheet-close" data-act="close-sheet" aria-label="Close">${icon('cross', { size: 20 })}</button></div><div class="sheet-body">${body}</div>`;
  if (!sheet.open) sheet.showModal();
  sheetBody.querySelector('.sheet-close')?.focus();
}
function howToPlay(first = false) {
  openSheet('How to play', `<p class="goal-big">Run the warehouse for 5 weeks. Keep all 5 meters at <b>50 or more</b>.</p>
    <div class="meter-key">${METERS.map((m) => `<div>${icon(m.id, { size: 20 })}<b>${m.name}</b><span>${esc(m.short)}</span></div>`).join('')}</div>
    <p class="fine">Every meter starts at 60. If any meter hits 0, you lose right away.</p>
    <ol class="steps">
      <li><span class="num">1</span><div><strong>Set 5 policies</strong><p>Each one pushes some meters up and others down, every week. Find the balance.</p></div></li>
      <li><span class="num">2</span><div><strong>Make 2 decisions a week</strong><p>Problems come up. You pick what to do. Your picks move the meters too.</p></div></li>
      <li><span class="num">3</span><div><strong>Adjust after each week</strong><p>See what changed and why, then change your policies if you want.</p></div></li>
    </ol>
    <div class="win-box">${icon('trophy', { size: 22 })}<p><b>To win:</b> after week 5, all meters are 50 or more, <b>and</b> your policies pass Team 12’s 4 rules for treating workers fairly. The ending shows exactly what passed and what didn’t.</p></div>
    ${first ? `<div class="confirm-actions"><button class="btn btn-primary" data-act="close-sheet">Got it. Set my policies ${icon('next')}</button></div>` : ''}`);
}
function rulesSheet() {
  openSheet('Team 12’s 4 rules', `<p>Our answer to one question: <b>what should warehouse robots be allowed to record about workers?</b> Robots get the data they need to work safely. Managers don’t get a tool for watching people.</p>
    <div class="rules-list" style="margin-top:14px">${RULES.map((r) => `<article class="rule-card"><span class="n">${r.id}</span><div><h3>${esc(r.short)}</h3><p>${esc(r.text)}</p><p class="rule-why"><b>Why:</b> ${esc(r.why)}</p></div></article>`).join('')}</div>
    <section class="sheet-section"><h3>Tough questions</h3><div class="qa">${CRITIQUES.map((c) => `<details><summary>${esc(c.q)}</summary><p>${esc(c.a)}</p></details>`).join('')}</div></section>
    <section class="sheet-section"><h3>Real-world examples</h3><ul class="sources">${SOURCES.map((x) => `<li><a href="${x.url}" target="_blank" rel="noopener">${esc(x.title)}</a><small>${esc(x.note)}</small></li>`).join('')}</ul></section>
    <section class="sheet-section"><h3>About this game</h3><p class="fine">Bamazon and everyone in it are made up. The meters are a simple game model, not a prediction. The same choices always give the same result, so you can compare games. Progress is saved only in this browser.</p></section>`, { wide: true });
}
function journalSheet() {
  const s = store.run;
  const entries = s.log.filter((e) => e.kind === 'choice' || e.kind === 'impact');
  openSheet('My decisions', `<div class="journal">${entries.length ? entries.map((e) => `<article class="jentry"><span class="tone ${e.tone ?? 'bad'}"></span><div><small>Week ${e.week} · ${esc(e.source)}</small><p><b>${esc(e.label)}</b></p>${e.out ? `<p>${esc(e.out)}</p>` : ''}<div class="chips" style="margin-top:8px">${Object.entries(e.fx).filter(([, v]) => v).map(([k, v]) => `<span class="chip ${v > 0 ? 'up' : 'down'}">${icon(k, { size: 14 })}${METERS.find((m) => m.id === k).name} ${sign(v)}</span>`).join('')}</div></div></article>`).join('') : '<p class="empty">No decisions yet.</p>'}</div>`);
}
function meterSheet(id) {
  const s = store.run, m = METERS.find((x) => x.id === id);
  const items = s.log.filter((e) => e.fx[id] && (e.week === s.week || (s.phase === 'report' && e.week === s.week)));
  const last = s.log.filter((e) => e.fx[id] && e.week === s.week - 1);
  const weekly = weeklyItems(s.policy, s.flags).filter((i) => i.fx[id]);
  const list = (arr) => arr.length ? `<ul class="why-list" style="padding:0">${arr.map((e) => `<li><span class="amt ${e.fx[id] > 0 ? 'up' : 'down'}">${sign(e.fx[id])}</span><span>${esc(e.label)}<small>${esc(e.source)}</small></span></li>`).join('')}</ul>` : '<p class="empty">Nothing yet.</p>';
  openSheet(`${m.long}: ${s.meters[id]}`, `<p>${esc(m.hint)}</p>
    <section class="sheet-section"><h3>This week</h3>${list(items)}</section>
    ${last.length ? `<section class="sheet-section"><h3>Last week</h3>${list(last)}</section>` : ''}
    <section class="sheet-section"><h3>Every week, from your policies</h3>${list(weekly)}</section>`);
}
function inspect(hit) {
  const s = store.run; if (!s) return;
  if (hit.type === 'person') return personSheet(hit.id);
  const p = s.policy;
  const recorded = {
    individual: ['Who picked each item, when, and how fast', 'Where each worker is, all shift', 'Every pause over a minute'],
    aggregate: ['Totals for each team', 'Its own route, speed and battery'],
    off: ['Its own route, speed and battery', 'Nothing about people. It only senses them to avoid them'],
  }[p.tracking];
  const sees = { individual: 'Supervisors, HR and head office', aggregate: 'Managers see team totals (groups of 5 or more)', off: 'Engineers see robot status' }[p.tracking];
  const kept = { forever: 'Forever', ninety: '90 days', shift: 'Deleted every night' }[p.retention];
  const inv = { everything: 'Investigators can see a worker’s whole shift', staged: 'Robot data first. Names only with approval', robotOnly: 'Robot data only. Never names' }[p.incident];
  if (hit.type === 'robot') {
    return openSheet(`Robot ${String(hit.id + 1).padStart(2, '0')}`, `<div class="inspect"><span class="robot-badge">${icon('robot', { size: 48 })}</span><div><p class="quote">A warehouse robot. It brings boxes to each picker, then to Priya to unload.</p>
      <div class="facts"><div class="fact"><b>What it records</b><ul>${recorded.map((r) => `<li>${esc(r)}</li>`).join('')}</ul></div><div class="fact"><b>Who can see it</b>${esc(sees)}</div><div class="fact"><b>How long it’s kept</b>${esc(kept)}</div><div class="fact"><b>After an accident</b>${esc(inv)}</div></div></div></div>`);
  }
  if (hit.type === 'cabinet') {
    const f = s.flags, files = [];
    files.push({ individual: 'Speed and location history for every worker, by name', aggregate: 'Team totals', off: 'Robot repair logs only' }[p.tracking]);
    if (f.paperProfile) files.push('A spreadsheet of Tim’s speed');
    if (f.sentHistory) files.push('Priya’s whole shift history, sent to Dana');
    if (f.hrFishing) files.push('A map of Kofi’s bathroom trips');
    if (f.linkable) files.push('Robot 07’s numbers (everyone knows they’re Tim’s)');
    if (f.autoWarnings) files.push('Automatic warnings');
    if (f.firedTom) files.push('The report used to fire Tom');
    if (f.hidLeak) files.push('A copy of all this, still in the leaked folder');
    if (f.patched) files.push('Priya’s accident report (robot data only)');
    return openSheet('Records', `<p class="quote">Everything the system keeps ends up here. The more there is, the more can be misused or leaked.</p><div class="facts"><div class="fact"><b>On file now</b><ul>${files.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div><div class="fact"><b>How long it’s kept</b>${esc(kept)}</div></div>`);
  }
  if (hit.type === 'tv') {
    const t = { ranking: 'A live leaderboard: names, ranks, a bonus line and a warning line. Everyone can see it.', team: 'One shared progress bar. No names, but everyone’s bonus depends on everyone else.', fixed: 'Today’s notes. No rankings.' }[p.targets];
    return openSheet('The big screen', `<p class="quote">${esc(t)}</p><p class="fine" style="margin-top:10px">People chase whatever the screen rewards, even if it means skipping water.</p>`);
  }
  if (hit.type === 'office') {
    return openSheet('Your office', `<p class="quote">Your screen shows ${esc({ individual: 'every worker by name, with speeds and a live map.', aggregate: 'team totals and a map of slow spots. No names.', off: 'robot status only. Nothing about people.' }[p.tracking])}</p><p class="fine" style="margin-top:10px">Click “Your screen” above the floor to see it.</p>`);
  }
  if (hit.type === 'break') {
    const t = p.targets === 'ranking' && !s.flags.boardDown ? 'Tim and Ana barely come in. Every minute here costs them a rank.' : p.targets === 'team' ? 'People come for water, but some check the team goal first.' : 'People take their breaks. Breaks never count against anyone.';
    const board = { none: 'Nothing on the wall about the robots.', notice: 'A sign explains what the robots record.', rights: 'A sign explains what’s recorded and how to check your own data.' }[p.notice];
    return openSheet('Break room', `<p class="quote">${esc(t)}</p><p style="margin-top:10px">${esc(board)}</p>`);
  }
}
function personSheet(id) {
  const s = store.run;
  if (id === 'dana' || id === 'lin') {
    const p = s.policy;
    const t = id === 'dana' ? `Shift supervisor. With your policies she can see ${({ individual: 'every worker’s speed, location and breaks', aggregate: 'team totals, no names', off: 'robot status only' })[p.tracking]}.` : `She runs the robot data. With your policies, worker data is ${({ forever: 'kept forever', ninety: 'kept 90 days', shift: 'deleted every night' })[p.retention]}.`;
    return openSheet(`${PEOPLE[id].name} · ${PEOPLE[id].role}`, `<div class="inspect">${portrait(id, 'ok', { size: 96 })}<div><p class="quote">${esc(t)}</p></div></div>`);
  }
  const g = GENERIC[id];
  const v = personView(id, s);
  const name = g ? g.name : PEOPLE[id].name, role = g ? g.role : PEOPLE[id].role;
  const art = g ? `<span class="robot-badge">${icon('person', { size: 48 })}</span>` : portrait(id, v.mood, { size: 96 });
  openSheet(`${esc(name)} · ${esc(role)}`, `<div class="inspect">${art}<div><p class="quote">“${esc(v.thought.replace(/^\(|\)$/g, ''))}”</p>
    <div class="facts"><div class="fact"><b>What’s recorded about ${esc(name)}</b><ul>${v.logged.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div><div class="fact"><b>Does ${esc(name)} know?</b>${esc(v.knows)}</div></div></div></div>`);
}
function confirmSheet(title, text, act, label) {
  openSheet(title, `<p>${esc(text)}</p><div class="confirm-actions"><button class="btn btn-ghost" data-act="close-sheet">Cancel</button><button class="btn btn-primary" data-act="${act}">${label}</button></div>`);
}

// ------------------------------------------------------------- tutorial
const COACH = [
  { sel: '.meters-block', title: 'Your 5 meters', text: 'Keep all 5 at 50 or more until week 5 ends. If any hits 0, you lose.' },
  { sel: '.stage-tools', title: 'Two views', text: '“Your screen” shows what you see as manager. “Workers” shows how people feel. Click anyone on the floor to see what’s recorded about them.' },
  { sel: '.crew-block', title: 'The crew', text: 'Tim, Priya and Tom are the three stories in this game. Watch how your choices change their weeks.' },
];
function startTutorial(i = 0) {
  document.querySelector('.coach')?.remove();
  if (i >= COACH.length) { store.tutorial = true; save(); return step(); }
  const c = COACH[i], el = app.querySelector(c.sel);
  if (!el) return startTutorial(i + 1);
  el.scrollIntoView({ block: 'nearest' });
  const r = el.getBoundingClientRect();
  const box = document.createElement('div'); box.className = 'coach'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', c.title);
  const right = r.right + 360 < innerWidth;
  const tipX = right ? r.right + 16 : Math.max(12, Math.min(innerWidth - 352, r.left));
  const tipY = right ? Math.max(12, Math.min(innerHeight - 220, r.top)) : Math.min(innerHeight - 220, r.bottom + 14);
  box.innerHTML = `<div class="coach-hole" style="left:${r.left - 6}px;top:${r.top - 6}px;width:${r.width + 12}px;height:${r.height + 12}px"></div><div class="coach-tip" style="left:${tipX}px;top:${tipY}px"><strong>${c.title}</strong><p>${c.text}</p><div class="row"><small>${i + 1} of ${COACH.length}</small><button class="btn btn-primary btn-small" data-coach="${i + 1}">${i + 1 === COACH.length ? 'Start' : 'Next'}</button></div></div>`;
  document.body.appendChild(box);
  box.querySelector('button').focus();
  box.addEventListener('click', (e) => { const b = e.target.closest('[data-coach]'); if (b) startTutorial(Number(b.dataset.coach)); });
}

// ------------------------------------------------------------- actions
function startRun(policy) {
  if (!complete(policy)) return;
  store.lastPolicy = normalizePolicy(policy);
  store.run = { ...newRun(policy), id: Date.now() };
  ui.bannerWeek = 0; ui.view = 'floor'; ui.openRows.clear(); ui.draft = null;
  save();
  go('play');
}
function applyPolicies() {
  if (!complete(ui.draft)) return;
  store.run = changePolicy(store.run, ui.draft); ui.draft = null;
  if (store.run.report?.final) { store.run = nextWeek(store.run); save(); return go('ending'); }
  save(); ui.bannerWeek = store.run.week; go('play');
}
function act(a, d, el) {
  switch (a) {
    case 'new':
      if (store.run && store.run.phase !== 'ending') return confirmSheet('Start a new game?', 'Your current game will be lost. Endings you’ve found stay saved.', 'new-confirm', 'New game');
      ui.rbMode = 'start'; ui.draft = null;
      if (!store.history.length && !store.tutorial) { go('rulebook'); return howToPlay(true); }
      return go('rulebook');
    case 'new-confirm': sheet.close(); store.run = null; save(); ui.rbMode = 'start'; ui.draft = null; return go('rulebook');
    case 'resume': ui.bannerWeek = store.run.week; return go('play');
    case 'home': if (sheet.open) sheet.close(); ui.draft = null; return go('title');
    case 'how': return howToPlay();
    case 'rules': return rulesSheet();
    case 'journal': return journalSheet();
    case 'collection': if (sheet.open) sheet.close(); return go('collection');
    case 'close-sheet': return sheet.close();
    case 'clockin': return startRun(ui.draft);
    case 'apply-rules': return applyPolicies();
    case 'cancel-rules': ui.draft = null; ui.bannerWeek = store.run.week; return go('play');
    case 'view-rules': if (store.run.phase === 'report') { ui.rbMode = 'edit'; ui.draft = null; return go('rulebook'); } return rulebookReadOnly();
    case 'edit-rules': ui.rbMode = 'edit'; ui.draft = null; return go('rulebook');
    case 'view': ui.view = d.v; app.querySelectorAll('.seg button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === ui.view))); refreshFloor(); { const cap = app.querySelector('#view-cap'); if (cap) cap.innerHTML = viewCaption(store.run); } say(`${el.textContent.trim()}. ${app.querySelector('#view-cap')?.textContent ?? ''}`); return;
    case 'skip': clearTimers(); return showIncoming();
    case 'banner-go': clearTimers(); return step();
    case 'open-card': clearTimers(); return showEvent();
    case 'choose': return doChoose(d.id);
    case 'continue': return doContinue();
    case 'peek': ui.cardHidden = true; overlay(`<button class="btn btn-dark peek-pill" data-act="unpeek">${icon('back', { size: 18 })} Back to the decision</button>`); return;
    case 'unpeek': return store.run.phase === 'event' ? showEvent() : showOutcome();
    case 'why': ui.openRows.has(d.id) ? ui.openRows.delete(d.id) : ui.openRows.add(d.id); return showReport();
    case 'next-week': store.run = nextWeek(store.run); save(); ui.openRows.clear(); overlay(''); updateRail(); return step();
    case 'meter': return meterSheet(d.id);
    case 'person': return personSheet(d.id);
    case 'replay-edit': ui.rbMode = 'start'; ui.draft = null; store.run = null; save(); return go('rulebook');
    case 'replay-same': return startRun(store.run.startPolicy);
  }
}
function rulebookReadOnly() {
  const s = store.run;
  openSheet('Your policies', `<p class="fine">You can change them after each week.</p><div class="facts">${DIALS.map((d) => { const o = option(d.id, s.policy[d.id]); return `<div class="fact"><b>${d.name}: ${esc(d.q)}</b><strong>${o.name}</strong>. ${esc(o.desc)}<div class="fx">${fxPills(o.fx)}</div></div>`; }).join('')}</div>`);
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]');
  if (b && !b.disabled) act(b.dataset.act, b.dataset, b);
});
document.addEventListener('change', (e) => {
  if (screen === 'rulebook' && e.target.matches('.opt input')) {
    ui.draft = { ...ui.draft, [e.target.name]: e.target.value };
    if (ui.draft.targets && optionLocked(ui.draft, 'targets', ui.draft.targets)) ui.draft.targets = null;
    updateRulebook();
  }
});
document.addEventListener('pointerover', (e) => { const c = e.target.closest('.choice'); if (c) previewMeters(JSON.parse(c.dataset.fx)); });
document.addEventListener('pointerout', (e) => { if (e.target.closest('.choice')) previewMeters(null); });
document.addEventListener('focusin', (e) => { const c = e.target.closest('.choice'); previewMeters(c ? JSON.parse(c.dataset.fx) : null); });
document.addEventListener('keydown', (e) => {
  if (sheet.open || document.querySelector('.coach') || e.metaKey || e.ctrlKey || e.altKey) return;
  if (screen !== 'play' || !store.run) return;
  if (ui.stage === 'event' && !ui.cardHidden && /^[1-3]$/.test(e.key)) { const btn = app.querySelectorAll('.choice')[Number(e.key) - 1]; if (btn) { e.preventDefault(); btn.click(); } }
  else if (e.key === 'Enter' && ['running', 'incoming', 'banner'].includes(ui.stage) && !e.target.closest('button')) { e.preventDefault(); clearTimers(); showEvent(); }
});
sheet.addEventListener('close', () => { if (screen === 'rulebook' && !store.tutorial && !store.history.length) app.querySelector('.opt input:not(:disabled)')?.focus(); });

if (!storageOk) console.info('Progress can’t be saved in this browser. The game still works for this visit.');
go('title');
