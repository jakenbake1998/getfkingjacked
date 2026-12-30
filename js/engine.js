// Spotter engine: state, workout generation, progression, stats. No DOM here.
(function () {
  const KEY = 'spotter.v1';
  const EX = {};
  EXERCISES.forEach((e) => (EX[e.id] = e));

  // ---------- state ----------
  // opts: { name, place: 'gym'|'home', split, goal, minutes, dumbbells: [5,12], joints: {knee:'sore'}, stepGoal }
  function newState(o) {
    const eq = {};
    EQUIPMENT.forEach((e) => (eq[e.id] = o.equipment ? !!o.equipment[e.id] : o.place === 'gym' ? true : e.id === 'dumbbell')); // v4.3: setup now asks
    const joints = {};
    JOINTS.forEach((j) => (joints[j.id] = (o.joints && o.joints[j.id]) || 'ok'));
    const today = new Date();
    const iso = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0');
    return {
      version: 1,
      profile: { name: o.name || '', sex: o.sex || undefined, place: o.place, split: o.split, goal: o.goal, stepGoal: o.stepGoal || 0 },
      settings: { minutes: o.minutes || 45, equipment: eq, dumbbells: o.place === 'home' && o.dumbbells && o.dumbbells.length ? o.dumbbells.slice().sort((a, b) => a - b) : null },
      programStart: iso,
      joints, bans: {}, swaps: {}, painLog: [], custom: {}, notes: {}, rest: {}, steps: {}, weights: [], rotIdx: 0,
      history: [], current: null, timer: null, addons: {}, climbs: [],
    };
  }

  function migrate(s) {
    // Saved before profiles existed
    if (!s.profile) s.profile = { name: '', place: 'gym', split: 'ppl', goal: 'strength', stepGoal: 0 };
    s.settings.dumbbells = s.settings.dumbbells || null;
    s.notes = s.notes || {};
    s.rest = s.rest || {};
    s.steps = s.steps || {};
    s.custom = s.custom || {};
    s.machines = s.machines || {};
    s.weights = s.weights || [];
    s.climbs = s.climbs || []; // v4.16: finished climbs: { date, mins, fingers }
    s.addons = s.addons || {}; // v4.2: plan add-ons, e.g. { bench: true } = Jeremy Chest
    // v4.3: new equipment starts off for existing phones. Dips used to need only the pull-up bar.
    EQUIPMENT.forEach((e) => { if (s.settings.equipment[e.id] === undefined) s.settings.equipment[e.id] = e.id === 'dip' ? !!s.settings.equipment.pullup : false; });
    if (s.rotIdx === undefined) s.rotIdx = null;
    // v4.1: rests used to grow when you rested long. One time only, bring those back to the normal rest.
    if (!s.restCapped) {
      const scale = ((window.GOALS || {})[s.profile.goal] || { restScale: 1 }).restScale;
      for (const id in s.rest) { const e = EX[id]; if (e) s.rest[id] = Math.min(s.rest[id], Math.max(20, Math.round((REST[e.kind] * scale) / 5) * 5)); }
      s.restCapped = true;
    }
    delete s.settings.order;
    return s;
  }
  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const s = JSON.parse(raw);
        if (s && s.version === 1) return migrate(s);
      }
    } catch (e) {}
    return null; // first run: the app shows setup
  }
  let S = load();
  function save() {
    if (!S) return;
    const t = JSON.stringify(S);
    try { localStorage.setItem(KEY, t); } catch (e) { localStorage.removeItem('gfj.figthumbs.v11'); localStorage.setItem(KEY, t); } // storage full: the little exercise pictures can be redrawn, your workouts can't
  }
  function setup(o) {
    S = newState(o);
    save();
  }
  function goal() {
    return GOALS[(S.profile && S.profile.goal) || 'strength'];
  }

  // ---------- helpers ----------
  const DAY = 86400000;
  function dayStart(d) {
    const x = new Date(d);
    x.setHours(0, 0, 0, 0);
    return x;
  }
  function exInfo(id) {
    return EX[id] || S.custom[id] || { id, name: id, group: 'Other', eq: [], kind: 'mid', unit: 'lb', stress: {} };
  }
  function e1rm(w, r) {
    if (!w || !r) return 0;
    return w * (1 + r / 30);
  }
  function primaryEq(ex) {
    for (const k of ['barbell', 'trapbar', 'smith', 'ezbar', 'kettlebell', 'cable', 'legpress', 'legmachine', 'chestmachine', 'dumbbell']) if (ex.eq.includes(k)) return k;
    return 'dumbbell';
  }
  // A gym dumbbell rack: 2.5 lb steps up to 25, then 5 lb steps up to the heaviest pair.
  function rackList() {
    const max = S.settings.rackMax || 100, out = [];
    for (let w = 2.5; w <= Math.min(25, max) + 0.01; w += 2.5) out.push(+w.toFixed(1));
    for (let w = 30; w <= max; w += 5) out.push(w);
    return out;
  }
  function ownedDumbbells(ex) {
    return primaryEq(ex) === "dumbbell" && S.settings.dumbbells && S.settings.dumbbells.length ? S.settings.dumbbells : null;
  }
  // Cable stacks and machines: the weights this one really has, set by you. Null = not set, so 5 lb steps with no limit.
  function canMachine(ex) {
    return ex.unit === 'lb' && (['cable', 'legpress', 'legmachine', 'chestmachine'].some((k) => ex.eq.includes(k)) || !ex.eq.length);
  }
  function machineList(ex) {
    const L = canMachine(ex) && S.machines && S.machines[ex.id];
    return L && L.length ? L : null;
  }
  function setMachine(ids, list) {
    S.machines = S.machines || {};
    for (const id of ids) { if (list && list.length) S.machines[id] = list.slice(); else delete S.machines[id]; }
    save();
  }
  function roundW(w, ex) {
    const mc = machineList(ex);
    if (mc) return mc.reduce((b, k) => (Math.abs(k - w) < Math.abs(b - w) ? k : b), mc[0]);
    const t = primaryEq(ex);
    const own = ownedDumbbells(ex);
    if (own) {
      // heaviest pair you own that isn't over the target, else the lightest
      let best = own[0];
      for (const k of own) if (k <= w + 0.01) best = k;
      return best;
    }
    if (t === 'kettlebell' || t === 'dumbbell') {
      const L = t === 'kettlebell' ? KETTLEBELLS : rackList();
      let best = L[0];
      for (const k of L) if (Math.abs(k - w) < Math.abs(best - w)) best = k;
      return best;
    }
    const step = 5;
    let r = Math.round(w / step) * step;
    const BAR = { barbell: 45, trapbar: 45, smith: 20, ezbar: 20 }; // empty bar is the lightest it goes
    if (BAR[t]) r = Math.max(BAR[t], r);
    return Math.max(step, r);
  }
  function stepFor(w, ex) {
    const t = primaryEq(ex);
    if (t === 'kettlebell') return null;
    return t === 'dumbbell' && w < 25 ? 2.5 : 5;
  }
  function nudgeW(w, ex, dir) {
    const mc = machineList(ex);
    if (mc) {
      const next = dir > 0 ? mc.find((k) => k > w + 0.01) : mc.filter((k) => k < w - 0.01).pop();
      return next != null ? next : dir > 0 ? mc[mc.length - 1] : mc[0];
    }
    const t = primaryEq(ex);
    const own = ownedDumbbells(ex);
    if (own) {
      const i = own.indexOf(roundW(w, ex));
      return own[Math.min(own.length - 1, Math.max(0, i + dir))];
    }
    if (t === 'kettlebell' || t === 'dumbbell') {
      const L = t === 'kettlebell' ? KETTLEBELLS : rackList();
      const i = L.indexOf(roundW(w, ex));
      return L[Math.min(L.length - 1, Math.max(0, i + dir))];
    }
    const step = dir > 0 ? stepFor(w, ex) : stepFor(Math.max(0, w - 0.01), ex);
    return Math.max({ barbell: 45, trapbar: 45, smith: 20, ezbar: 20 }[primaryEq(ex)] || 0, +(w + dir * step).toFixed(1)); // never below the empty bar
  }

  // ---------- program position ----------
  function blockInfo(date) {
    const weeks = Math.max(0, calWeeks(date) + (S.weekShift || 0));
    return { block: Math.floor(weeks / 4), week: weeks % 4, scheme: schemeFor(weeks % 4) };
  }
  // Whole calendar weeks since the program started. Days are rounded so a clock change can't move the week.
  function calWeeks(date) {
    const start = dayStart(S.programStart + 'T00:00:00');
    return Math.max(0, Math.floor(Math.round((dayStart(date) - start) / DAY) / 7));
  }
  // Switch to another week of this block (0-3). Only the offset is stored: logged workouts aren't touched,
  // the block (and its exercises) stays the same, and the weeks after carry on from the picked one.
  function setWeek(week) {
    S.weekShift = (S.weekShift || 0) + (week - blockInfo(new Date()).week);
    markBack(); // you picked your own week, so don't offer another one
    save();
  }
  // ---------- coming back after time off ----------
  // The weeks run on the calendar, so time off would silently skip some. After more than a week without a
  // workout this says where to pick up. Strength holds for about 3-4 weeks off (Bosquet 2013, Ogasawara 2011),
  // so a short break resumes where you left off; 4+ weeks restarts the block a bit lighter.
  function markBack() { const l = S.history[S.history.length - 1]; if (l) S.backSeen = l.date; }
  function comeback(now) {
    now = now || new Date();
    const last = S.history[S.history.length - 1];
    // answered already for this break (or for a later one: deleting or importing old workouts doesn't ask again)
    if (!last || S.current || (S.backSeen && new Date(last.date) <= new Date(S.backSeen))) return null;
    const days = Math.round((dayStart(now) - dayStart(last.date)) / DAY);
    if (!(days > 7)) return null;
    const wk = calWeeks(last.date), at = Math.max(0, wk + (S.weekShift || 0));
    const did = S.history.filter((h) => calWeeks(h.date) === wk).length;
    const long = days >= 28;
    let pos = long ? at - (at % 4) : Math.min(Math.max(at, calWeeks(now) + (S.weekShift || 0)), did < 2 ? at : at + 1);
    let rested = false;
    if (long ? at % 4 === 3 : pos % 4 === 3) { pos = (Math.floor(at / 4) + 1) * 4; rested = true; } // the time off was the easy week
    const workouts = Math.min(4, Math.max(2, new Set(order()).size));
    return { days, long, rested, pos, week: pos % 4, name: WEEKS[pos % 4].name, was: WEEKS[at % 4].name, workouts, scale: days >= 56 ? 0.8 : long ? 0.9 : 1 };
  }
  function takeComeback() {
    const c = comeback();
    if (!c) return null;
    const d = dayStart(new Date()); // today becomes day 1 of that week, so it's a full week
    d.setDate(d.getDate() - c.pos * 7);
    S.programStart = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    S.weekShift = 0;
    S.ease = { left: c.workouts, of: c.workouts, scale: c.scale };
    if (c.long) S.longOff = S.history[S.history.length - 1].date; // weights build up again from the lighter ones
    markBack();
    save();
    return c;
  }
  function skipComeback() { markBack(); S.ease = null; save(); }
  const easing = () => (S.ease && S.ease.left > 0 ? S.ease : null);
  function nextWeekStart() {
    const d = dayStart(S.programStart + 'T00:00:00');
    const x = new Date(d);
    x.setDate(x.getDate() + (calWeeks(new Date()) + 1) * 7);
    return x;
  }
  function schemeFor(week) {
    const base = WEEKS[week];
    const g = goal();
    if (!g.reps) return base;
    const reps = {};
    for (const k in g.reps) reps[k] = base.name === 'Deload' ? Math.round(g.reps[k] * 0.8) : g.reps[k];
    return Object.assign({}, base, { reps });
  }
  function order() {
    return (SPLITS[S.profile.split] || SPLITS.ppl).order;
  }
  function rotIndex() {
    const o = order();
    if (S.rotIdx != null) return S.rotIdx % o.length;
    // older saves: continue from the last workout's day
    const last = S.history.length ? S.history[S.history.length - 1].day : null;
    return (o.indexOf(last) + 1) % o.length;
  }
  function nextDayType() {
    return order()[rotIndex()];
  }
  function advanceRotation(dayDone) {
    const o = order();
    const i = rotIndex();
    // if you picked a different day than planned, continue after the one you did
    const at = o[i] === dayDone ? i : Math.max(0, o.indexOf(dayDone));
    S.rotIdx = (at + 1) % o.length;
  }

  // ---------- rules ----------
  function banActive(id) {
    const b = S.bans[id];
    if (!b) return false;
    if (b.until && new Date(b.until) < new Date()) return false;
    return true;
  }
  function blockedBy(ex) {
    // returns reason string or null
    for (const k of ex.eq) if (!S.settings.equipment[k]) return 'equipment';
    if (banActive(ex.id)) return 'ban';
    for (const j in ex.stress || {}) {
      const st = S.joints[j] || 'ok';
      const lvl = ex.stress[j];
      if (st === 'sore' && lvl >= 2) return 'joint:' + j;
      if (st === 'injured' && lvl >= 1) return 'joint:' + j;
    }
    return null;
  }
  function allowed(ex) {
    return !blockedBy(ex);
  }

  // ---------- history lookups ----------
  function sessionsFor(id) {
    const out = [];
    for (const h of S.history) {
      for (const en of h.entries) if (en.ex === id && !en.speed) out.push({ date: h.date, sets: en.sets.filter((s) => s.done && !s.warm && s.r > 0) }); // a 0-rep set (a miss, a mis-tap) says nothing about what you can lift
    }
    return out.filter((s) => s.sets.length);
  }
  function bestE1rm(sets) {
    let b = 0;
    for (const s of sets) b = Math.max(b, e1rm(s.w, s.r));
    return b;
  }

  // Suggest weight and reps for an exercise this session.
  // What happened last time beyond the reps: how many sets were planned vs done, and the
  // "how many more sets could you do" answer (0 = nothing left ... 3 = 3 or more).
  function lastEntry(id) {
    for (let k = S.history.length - 1; k >= 0; k--) {
      const en = S.history[k].entries.find((e) => e.ex === id && !e.speed); // a light speed day says nothing about the heavy weight
      if (en) return en;
    }
    return null;
  }
  // The hardest recent session (the last two), so an easy Deload week doesn't count as what you can do.
  function bestRecent(id) {
    const all = sessionsFor(id), since = S.longOff ? all.filter((h) => new Date(h.date) > new Date(S.longOff)) : [], two = (since.length ? since : all).slice(-2);
    if (!two.length) return null;
    const s = two.reduce((a, h) => (bestE1rm(h.sets) >= bestE1rm(a.sets) ? h : a)), top = Math.max(...s.sets.map((x) => x.w)), at = s.sets.filter((x) => x.w === top);
    return { e: bestE1rm(s.sets), top, reps: Math.max(...at.map((x) => x.r)), low: Math.min(...at.map((x) => x.r)), hit: at.every((x) => x.r >= (x.tr || 0)) };
  }
  function target(ex, scheme) {
    const t = baseTarget(ex, scheme);
    const en = lastEntry(ex.id);
    if (!en || t.first) return t;
    const done = en.sets.filter((s) => s.done && !s.warm).length;
    // Couldn't finish all the sets: plan what was done (at least 2) and hold the weight.
    if (en.planned && done < en.planned) { t.sets = Math.max(2, done); t.short = true; }
    if (ex.unit !== 'lb') return t;
    if (t.base && (t.short || en.left === 0)) t.r = Math.max(t.base, t.r - 1); // nothing left last time: same reps again
    const lastTop = Math.max(...en.sets.map((s) => s.w || 0));
    if ((t.short || en.left === 0) && t.w > lastTop) { t.w = machineList(ex) ? roundW(lastTop, ex) : lastTop; t.maxed = false; }
    if (t.base && !t.short && en.left >= 2) t.r = Math.min(t.most, t.r + en.left - 1); // plenty left: climb faster
    if (en.left == null || t.short || en.left === 0 || t.held) return t;
    if (en.left >= 3 && t.w >= lastTop && !ownedDumbbells(ex)) t.w = nudgeW(Math.max(t.w, nudgeW(lastTop, ex, 1)), ex, 1);
    else if (en.left === 2 && t.w <= lastTop && !ownedDumbbells(ex)) {
      const hit = en.sets.every((s) => !s.tr || s.r >= s.tr);
      if (hit) t.w = nudgeW(lastTop, ex, 1);
    }
    return t;
  }
  function baseTarget(ex, scheme) {
    const reps = ex.unit === 'sec' ? null : ex.reps || scheme.reps[ex.kind];
    const hist = sessionsFor(ex.id);
    const last = hist[hist.length - 1];
    if (ex.unit === 'bw' || ex.unit === 'sec') {
      let r = ex.start || reps;
      if (last) {
        const vals = last.sets.map((s) => s.r);
        const avg = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
        const hitAll = last.sets.every((s) => !s.tr || s.r >= s.tr);
        r = hitAll && !ex.steady ? avg + (ex.unit === 'sec' ? 5 : 1) : avg;
      }
      if (scheme.name === 'Deload') r = Math.max(3, Math.round(r * 0.7));
      return { w: 0, r };
    }
    if (!hist.length) {
      const own = ownedDumbbells(ex);
      const w0 = own && ex.kind === 'iso' ? own[0] : roundW(ex.start || 20, ex);
      return { w: w0, r: reps, first: true };
    }
    // after a long break, once a lift has been done again, its old weights no longer count: no jump straight back to 100%
    const since = S.longOff ? hist.filter((h) => new Date(h.date) > new Date(S.longOff)) : [];
    const recent = (since.length ? since : hist).slice(-2);
    const best = Math.max(...recent.map((h) => bestE1rm(h.sets)));
    const want = (best / (1 + (reps + scheme.rir) / 30)) * scheme.scale;
    let w = roundW(want, ex);
    // double progression: hit every planned rep last time at that weight → go up one step
    const lastTop = Math.max(...last.sets.map((s) => s.w));
    // a cable stack with odd steps (22, 66): keep the weight you really used instead of the nearest 5
    if (!machineList(ex) && canMachine(ex) && lastTop % 5 && Math.abs(w - lastTop) < 5) w = lastTop;
    const topSets = last.sets.filter((s) => s.w === lastTop);
    const hitAll = topSets.every((s) => s.r >= (s.tr || reps));
    let r = reps;
    let maxed = false;
    const own = ownedDumbbells(ex);
    const cap = goal().repCap || 20;
    const lastR = Math.max(...topSets.map((s) => s.r));
    const mc = machineList(ex), top = mc && mc[mc.length - 1];
    if (mc && scheme.scale >= 1 && (want > top || (lastTop >= top && lastR >= reps))) {
      // the machine has no more weight: stay at the top and add reps instead
      const fit = Math.round(((best * scheme.scale) / top - 1) * 30 - scheme.rir);
      const doneR = lastTop >= top ? (hitAll ? lastR + 1 : Math.min(...topSets.map((s) => s.r))) : 0;
      r = Math.min(Math.max(cap, reps), Math.max(reps, doneR, lastTop === top ? 0 : fit));
      return { w: top, r, held: true, maxed: hitAll && lastTop >= top && lastR >= cap };
    }
    // big steps on a small weight (22 to 33 lb is 50% more): add reps first, and only go up once you're strong enough for it
    const b = mc && scheme.scale >= 1 ? bestRecent(ex.id) : null, next = b && b.top > 0 ? nudgeW(b.top, ex, 1) : 0;
    if (next > b?.top * 1.15 && next * (1 + reps / 30) > b.e * 1.12 && (w >= b.top || (b.hit && reps <= b.reps))) {
      const most = next > b.top * 1.3 ? 25 : 20;
      if (b.hit && b.reps >= most) return { w: next, r: Math.min(reps, Math.max(6, Math.round((b.e / next - 1) * 30 - scheme.rir))), held: true };
      return { w: b.top, r: Math.min(most, Math.max(reps, b.hit ? b.reps + 1 : b.low)), held: true, base: reps, most };
    }
    if (scheme.scale >= 1 && hitAll && reps >= (topSets[0].tr || reps) && w <= lastTop) {
      const up = nudgeW(lastTop, ex, 1);
      if (own && (up === lastTop || up > lastTop * 1.5) && lastR < cap) {
        // only a couple of dumbbells: stay at this weight and add reps until the cap
        w = lastTop;
        r = Math.min(cap, Math.max(reps, lastR + 2));
      } else if (own && up === lastTop) {
        w = lastTop;
        r = cap;
        maxed = true;
      } else w = up;
    }
    return { w, r, maxed };
  }

  function restFor(ex, scheme, dayType) {
    if (S.rest[ex.id]) return S.rest[ex.id];
    if (dayType && DAYS[dayType] && DAYS[dayType].circuit) return 20;
    const base = REST[ex.kind] + (ex.kind === 'big' ? scheme.restAdd : 0);
    return Math.max(20, Math.round((base * goal().restScale) / 5) * 5);
  }
  // v4.1: time per set = ~40 s of lifting and getting set + the full rest, plus ~60 s per exercise to move
  // and set up. The old guess (30 s + 85% of the rest, 45 s per exercise) came out ~30% short, so 60-minute
  // plans ran 75-85. One-side-at-a-time moves get 30 s more. Running slow never shrinks the plan: the workout
  // screen says so and offers to trim (timeCheck below).
  const WORK = 40, SETUP = 60;
  function setSeconds(item) { return WORK + (exInfo(item.ex).side ? 30 : 0) + item.rest; }
  function estSeconds(item) {
    return item.sets.length * setSeconds(item) + SETUP;
  }

  // Where the open workout is heading: minutes so far + what's left at normal rests.
  function timeCheck() {
    const c = S.current;
    if (!c) return null;
    const gone = workoutMs() / 1000;
    let left = 0;
    for (const it of c.items) {
      const n = it.sets.filter((x) => !x.done).length;
      if (n) left += n * setSeconds(it) + (n === it.sets.length ? SETUP : 0);
    }
    if (left && S.timer) left += Math.max(0, (S.timer.endsAt - Date.now()) / 1000);
    const total = Math.round((gone + left) / 60);
    return { total, over: total - S.settings.minutes, left: Math.round(left / 60), gone: gone / 60 };
  }
  // Ways to finish sooner. Only sets not done yet; 2 working sets are always kept.
  function trimOptions() {
    const c = S.current, out = { sets: [], save: 0, last: null };
    if (!c) return out;
    c.items.forEach((it, i) => {
      const work = it.sets.filter((x) => !x.warm).length;
      if (work >= 3 && it.sets.some((x) => !x.done && !x.warm)) { out.sets.push(i); out.save += setSeconds(it); }
      if (i > 0 && it.sets.length && !it.sets.some((x) => x.done)) out.last = { i, ex: it.ex, save: Math.round(estSeconds(it) / 60) };
    });
    out.save = Math.round(out.save / 60);
    return out;
  }
  function trimSets() {
    trimOptions().sets.forEach((i) => {
      const a = S.current.items[i].sets;
      for (let k = a.length - 1; k >= 0; k--) if (!a[k].done && !a[k].warm) { a.splice(k, 1); break; }
    });
    save();
  }

  function makeItem(ex, scheme, slotIdx, dayType) {
    const t = target(ex, scheme);
    const circuit = dayType && DAYS[dayType] && DAYS[dayType].circuit;
    let n = circuit ? (S.settings.minutes >= 40 ? 4 : 3) : ex.kind === 'core' ? Math.min(3, scheme.sets) : scheme.sets;
    if (t.sets && !circuit) n = Math.min(n, t.sets);
    const ez = scheme.name === 'Deload' ? null : easing();
    if (ez) { // first workouts back: one less set, and no jump in weight
      n = Math.max(2, n - 1);
      const en = t.first ? null : lastEntry(ex.id), ses = sessionsFor(ex.id), done1 = ses.length && S.longOff && new Date(ses[ses.length - 1].date) > new Date(S.longOff);
      const cut = done1 ? 1 : ez.scale; // the lighter weight is for a lift's first time back only, it doesn't stack
      if (en && ex.unit === 'lb') {
        const top = Math.max(...en.sets.filter((x) => !x.warm).map((x) => x.w || 0));
        // fewer reps than last time: the weight that is just as hard, not last time's weight (135×10 is 145×5, not 135×5)
        const did = en.sets.filter((x) => x.done && !x.warm && x.w === top && x.r > 0), lastR = did.length ? Math.min(...did.map((x) => x.r)) : 0;
        const even = t.r < lastR ? roundW((top * (1 + lastR / 30)) / (1 + (t.r + scheme.rir) / 30), ex) : 0;
        const w = Math.min(t.w, top > 0 ? Math.max(top, even) : t.w);
        t.w = cut < 1 ? roundW(w * cut, ex) : w;
        if (t.held && lastR && t.w >= top) t.r = Math.max(t.base || 0, Math.min(t.r, lastR)); // no extra reps yet either
        if (cut < 1) t.maxed = false;
      } else if (en && cut < 1) t.r = Math.max(3, Math.round(t.r * cut));
    }
    const sets = [];
    for (let i = 0; i < n; i++) sets.push({ w: t.w, r: t.r, tr: t.r, done: false });
    return { slot: slotIdx, ex: ex.id, rir: scheme.rir, rest: restFor(ex, scheme, dayType), first: !!t.first, maxed: !!t.maxed, sets };
  }

  function candidates(dayType, slotIdx, exclude) {
    const slot = DAYS[dayType].slots[slotIdx];
    return slot.ex.map((id) => EX[id]).filter((e) => e && allowed(e) && !(exclude || []).includes(e.id));
  }

  function pickFor(dayType, slotIdx, block, used) {
    const key = block + ':' + dayType + ':' + slotIdx;
    const sw = S.swaps[key];
    if (sw && EX[sw] && allowed(EX[sw]) && !used.includes(sw)) return EX[sw];
    const c = candidates(dayType, slotIdx, used);
    if (!c.length) return null;
    return c[block % c.length];
  }

  // ---------- v4.2 add-on: Jeremy Chest (Ryan's 400-lb bench method, from Jeremy Ethier's video) ----------
  // On chest day: 1) heavy bench (low reps, by block week) or, if you went heavy in the last 5 days, a light
  // explosive speed day; 2) a weak-point lift for where your bench slows down; 3) size work at high reps.
  // Follows the 4-week block (Base, Build, Strength, Deload) and your joint rules. Off = the normal plan.
  const BENCH_WEEK = { Base: [4, 6, 2], Build: [4, 5, 2], Strength: [3, 3, 1], Deload: [2, 5, 4] };
  const WEAK = { bottom: ['db_bench', 'cable_press', 'machine_chest_press', 'pushup'], mid: ['bb_ohp', 'landmine_press', 'db_shoulder_press', 'kb_press'], top: ['close_grip_bench', 'bar_pushdown', 'rope_pushdown', 'band_pushdown'] };
  function lastBenchDay() {
    for (let k = S.history.length - 1; k >= 0; k--) { const en = S.history[k].entries.find((e) => e.addon === 'bench' && (e.heavy || e.speed)); if (en) return { date: S.history[k].date, speed: !!en.speed }; }
    return null;
  }
  // Why an add-on can't run right now ('' = it can). Shown on its card so it never sits there doing nothing.
  // ---- v4.16 Climb Time: every other gym day, on top of the workout ----
  const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
  const climbedToday = () => S.climbs.find((c) => sameDay(c.date, Date.now())) || null;
  // off = add-on not on; open = a session is running or paused; done / skip = today is settled; due = today is a climbing day; rest = the next gym day is
  function climbState() {
    if (S.climb) return 'open';
    if (!S.addons.climb) return 'off';
    if (climbedToday()) return 'done';
    if (S.climbSkip && sameDay(S.climbSkip, Date.now())) return 'skip';
    const w = S.current ? null : S.history.filter((h) => sameDay(h.date, Date.now()) && h.climbDay != null).pop(); // workout already saved today: its turn still counts
    return (w ? w.climbDay : S.climbNext !== false) ? 'due' : 'rest';
  }
  const climbMs = (t) => (S.climb ? (S.climb.pausedAt || t || Date.now()) - S.climb.start : 0);
  const climbLen = () => (S.climb.phase === 'finger' ? window.FINGERS.reduce((a, x) => a + x.secs, 0) : S.climb.mins * 60) * 1000;
  function climbStart(phase) { S.climb = { phase: phase || 'finger', start: Date.now(), pausedAt: null, mins: 25, fingers: !!(S.climb && S.climb.fingers), date: (S.climb && S.climb.date) || new Date().toISOString(), seen: (S.climb && S.climb.seen) || Date.now() }; S.timer = null; save(); }
  function climbPause(on) { const c = S.climb; if (!c || !!c.pausedAt === on) return; if (on) c.pausedAt = Date.now(); else { c.start += Date.now() - c.pausedAt; c.pausedAt = null; } save(); }
  // time on the climbing screen isn't lifting time: keep it out of the workout clock and the calories
  function climbLook(on) { const c = S.climb; if (!c) return; if (on) c.seen = c.seen || Date.now(); else if (c.seen) { if (S.current) S.current.away = (S.current.away || 0) + Math.max(0, Date.now() - Math.max(c.seen, +new Date(S.current.startedAt))); c.seen = null; } save(); }
  function climbEnd() { // saves what was climbed; under a minute isn't logged
    const c = S.climb; if (!c) return 0;
    const mins = c.phase === 'climb' ? Math.round(Math.min(climbMs(), climbLen()) / 60000) : 0;
    climbLook(false);
    if (mins >= 1) { S.climbs.push({ date: c.date, mins, fingers: c.fingers }); S.climbNext = false; }
    S.climb = null; save(); return mins;
  }
  const workoutMs = () => (S.current ? Math.max(0, Date.now() - new Date(S.current.startedAt) - (S.current.away || 0) - (S.climb && S.climb.seen ? Date.now() - Math.max(S.climb.seen, +new Date(S.current.startedAt)) : 0)) : 0);
  function addonBlocked(k) {
    if (k === 'climb') { const j = ['elbow', 'wrist', 'shoulder'].filter((x) => S.joints[x] === 'injured'); return j.length ? 'You marked your ' + j.map((x) => ({ elbow: 'elbows', wrist: 'wrists', shoulder: 'shoulders' }[x])).join(' and ') + ' as injured. Climbing loads those hard, so hold off until they’re better.' : ''; }
    if (k !== 'bench') return '';
    if (!['bb_bench', 'smith_bench', 'db_bench'].some((id) => EX[id] && allowed(EX[id]))) return 'Not running: it needs a bench plus a barbell, Smith machine or dumbbells (Equipment below), and a shoulder and elbow that are OK to press.';
    return '';
  }
  function benchAddon(dayType, date, scheme) {
    if (!S.addons || !S.addons.bench || !['push', 'upper', 'upper_core', 'full'].includes(dayType)) return null;
    const slots = DAYS[dayType].slots;
    const mainSlot = slots.findIndex((x) => x.label === 'Main press' || x.label === 'Press');
    const bench = ['bb_bench', 'smith_bench', 'db_bench'].map((id) => EX[id]).find((e) => e && allowed(e));
    if (mainSlot < 0 || !bench) return null;
    const deload = scheme.name === 'Deload';
    // heavy at most once every 5 days: a full-body week (Mon/Wed/Fri) is heavy, speed, speed
    let lastHeavy = null;
    for (let k = S.history.length - 1; k >= 0 && !lastHeavy; k--) if (S.history[k].entries.some((e) => e.addon === 'bench' && e.heavy)) lastHeavy = S.history[k].date;
    const speed = !deload && !!lastHeavy && (new Date(date) - new Date(lastHeavy)) < 5 * 864e5;
    const H = BENCH_WEEK[scheme.name] || BENCH_WEEK.Base;
    const hs = Object.assign({}, scheme, { sets: H[0], reps: Object.assign({}, scheme.reps, { big: H[1] }), rir: H[2], restAdd: (scheme.restAdd || 0) + 60 });
    const main = makeItem(bench, hs, mainSlot, dayType);
    Object.assign(main, { addon: 'bench', role: speed ? 'speed' : 'heavy' });
    if (speed) {
      const w = roundW(main.sets[0].w * 0.6, bench);
      main.sets = Array.from({ length: easing() ? 5 : 6 }, () => ({ w, r: 3, tr: 3, done: false }));
      main.rest = 60; main.speed = true;
    } else { main.heavy = true; if (deload) main.deload = true; } // a deload bench is easy: it doesn't count as the week's heavy day
    const ov = { [mainSlot]: main };
    const size = (ids, reps, label) => {
      const i = slots.findIndex((x) => x.label === label);
      const e = ids.map((id) => EX[id]).find((x) => x && allowed(x) && x.id !== bench.id);
      if (i < 0 || !e) return;
      const sc = Object.assign({}, scheme, { sets: deload ? 2 : 3, reps: { big: reps, mid: reps, iso: reps, core: scheme.reps.core }, rir: deload ? 4 : 1 });
      ov[i] = Object.assign(makeItem(e, sc, i, dayType), { addon: 'bench', role: 'size' });
    };
    size(['db_incline', 'smith_incline', 'machine_chest_press', 'cable_press'], 12, 'Incline');
    size(['cable_fly', 'low_high_fly', 'db_fly', 'pec_deck'], 15, 'Chest fly');
    let weak = null, weakSlot = -1;
    const sp = S.sticking && S.sticking.where;
    if (sp && WEAK[sp]) {
      const e = WEAK[sp].map((id) => EX[id]).find((x) => x && allowed(x) && !Object.values(ov).some((it) => it.ex === x.id));
      if (e) {
        const sc = Object.assign({}, scheme, { sets: deload ? 2 : 3, reps: { big: 8, mid: 8, iso: 12, core: scheme.reps.core }, rir: deload ? 4 : 2 });
        weak = Object.assign(makeItem(e, sc, -1, dayType), { addon: 'bench', role: 'weak', weak: sp });
        if (sp === 'mid') weakSlot = slots.findIndex((x) => x.label === 'Shoulder press' || x.label === 'Shoulders'); // overhead press stands in for the usual shoulder lift
        if (sp === 'top') weakSlot = slots.findIndex((x) => x.label === 'Triceps'); // close-grip / pushdown stands in for triceps
      }
    }
    return { ov, weak, weakSlot, mainSlot, speed };
  }
  function setSticking(where) { S.sticking = { where: where === 'smooth' ? null : where, date: new Date().toISOString() }; save(); }

  function generate(dayType, date) {
    date = date || new Date();
    const { block, week, scheme } = blockInfo(date);
    const day = DAYS[dayType];
    const budget = S.settings.minutes * 60;
    const items = [];
    const used = [];
    let total = 0, saved = 0;
    const coreIdx = day.slots.findIndex((s) => s.core);
    const M = benchAddon(dayType, date, scheme);
    if (M) Object.values(M.ov).forEach((it) => used.push(it.ex));
    if (M && M.weak) used.push(M.weak.ex);
    let coreItem = null;
    if (coreIdx >= 0) {
      const ce = pickFor(dayType, coreIdx, block, used);
      if (ce) {
        coreItem = makeItem(ce, scheme, coreIdx, dayType);
        used.push(ce.id);
      }
    }
    const coreTime = coreItem ? estSeconds(coreItem) : 0;
    total += WORK + 60; // the warm-up set added when the workout starts
    day.slots.forEach((slot, i) => {
      if (slot.core) return;
      if (M && M.weak && M.weakSlot === i) return; // the weak-point lift takes this slot
      let it = M && M.ov[i];
      if (!it) {
        const ex = pickFor(dayType, i, block, used);
        if (!ex) return;
        it = makeItem(ex, scheme, i, dayType);
        used.push(ex.id);
      }
      const skip = easing() && scheme.name !== 'Deload' && it.sets.length ? setSeconds(it) : 0, t = estSeconds(it) + skip; // easing in: the set you skip isn't filled with more exercises
      if (!it.addon && items.length >= 3 && total + t + coreTime > budget + 120) return;
      items.push(it);
      total += t;
      saved += skip;
      if (M && M.weak && it === M.ov[M.mainSlot]) { items.push(M.weak); total += estSeconds(M.weak); }
    });
    if (coreItem && total + coreTime <= budget + 240) { items.push(coreItem); total += coreTime; }
    // Time left over (light weeks, few slots): add a set to the main lifts, first ones first.
    if (scheme.name !== 'Deload' && !day.circuit && !easing()) {
      let added = true;
      while (added && total < budget - 240) {
        added = false;
        for (const it of items) {
          if (EX[it.ex].kind === 'core' || it.sets.length >= 5 || it.addon) continue;
          const one = it.sets.length ? setSeconds(it) : 0;
          if (total + one > budget) continue;
          it.sets.push(Object.assign({}, it.sets[it.sets.length - 1]));
          total += one;
          added = true;
          if (total >= budget - 240) break;
        }
      }
    }
    return { day: dayType, block, week, schemeName: scheme.name, items, estMin: Math.round((total - saved) / 60), addon: M ? { id: 'bench', speed: M.speed } : null };
  }

  // What the joint rules are keeping out of this day (for the "avoiding" note).
  function avoidedFor(dayType) {
    const out = [];
    const seen = {};
    DAYS[dayType].slots.forEach((slot) =>
      slot.ex.forEach((id) => {
        const ex = EX[id];
        if (!ex || seen[id]) return;
        seen[id] = 1;
        const b = blockedBy(ex);
        if (b && b !== 'equipment') out.push({ ex, why: b });
      })
    );
    return out;
  }

  // Swap the exercise in a plan item for the next allowed one in its slot.
  function swapItem(plan, idx, block) {
    const it = plan.items[idx];
    const used = plan.items.map((x) => x.ex);
    const c = candidates(plan.day, it.slot, used);
    if (!c.length) return false;
    const ex = c[0];
    const scheme = schemeFor(plan.week);
    const done = it.sets.filter((s) => s.done).length;
    const fresh = makeItem(ex, scheme, it.slot, plan.day);
    plan.items[idx] = fresh;
    fresh.orig = originalOf(plan, idx, it) || it.ex;
    if (!it.orig) fresh.origItem = it.origItem || Object.assign(JSON.parse(JSON.stringify(it)), { sets: it.sets.map((x) => Object.assign({}, x, { done: false })) });
    else if (it.origItem) fresh.origItem = it.origItem;
    if (done) plan.items.splice(idx, 0, it); // keep finished sets, add new one after
    S.swaps[block + ':' + plan.day + ':' + it.slot] = ex.id;
    return true;
  }
  function swapOptions(plan, idx) {
    const it = plan.items[idx];
    const used = plan.items.map((x) => x.ex);
    const first = it.slot >= 0 && DAYS[plan.day].slots[it.slot] ? candidates(plan.day, it.slot, used) : [];
    const g = exInfo(it.ex).group;
    const more = EXERCISES.filter((e) => e.group === g && allowed(e) && !used.includes(e.id) && !first.includes(e));
    return first.concat(more);
  }
  function itemFor(exId, plan) {
    return makeItem(EX[exId], schemeFor(plan.week), -1, plan.day);
  }
  // v4.7.2: the exercise the plan picked before any swap, so you can go back to it
  function originalOf(plan, idx, it) {
    it = it || plan.items[idx]; if (!it) return null;
    if (it.orig && it.orig !== it.ex) return EX[it.orig] && allowed(EX[it.orig]) ? it.orig : null; // not if a sore joint or missing equipment now rules it out
    const key = plan.block + ':' + plan.day + ':' + it.slot;
    if (it.slot < 0 || !DAYS[plan.day] || !DAYS[plan.day].slots[it.slot] || S.swaps[key] !== it.ex) return null;
    const used = plan.items.filter((x) => x !== it).map((x) => x.ex);
    const c = candidates(plan.day, it.slot, used);
    const pick = c.length ? c[plan.block % c.length] : null;
    return pick && pick.id !== it.ex ? pick.id : null; // swapped in an earlier session: work out the plan's own pick again
  }
  function revertSwap(plan, idx) {
    const it = plan.items[idx], orig = originalOf(plan, idx); if (!orig || !EX[orig]) return null;
    const exact = it.origItem && it.origItem.ex === orig ? it.origItem : null;
    swapTo(plan, idx, orig);
    if (exact) { const j = plan.items.findIndex((x, n) => n >= idx && x.ex === orig && !x.sets.some((s) => s.done)); if (j >= 0) { delete exact.origItem; delete exact.orig; plan.items[j] = exact; } }
    delete S.swaps[plan.block + ':' + plan.day + ':' + it.slot];
    plan.items.forEach((x) => { if (x.ex === orig) delete x.orig; });
    return orig;
  }
  function swapTo(plan, idx, exId) {
    const it = plan.items[idx];
    const scheme = schemeFor(plan.week);
    const fresh = makeItem(EX[exId], scheme, it.slot, plan.day);
    const was = originalOf(plan, idx, it) || it.ex; if (was !== exId) fresh.orig = was;
    // keep an exact copy of the plan's own item (add-on sets like a 6×3 speed bench), so going back restores it as it was
    const keep = it.origItem || (!it.orig ? Object.assign(JSON.parse(JSON.stringify(it)), { sets: it.sets.map((x) => Object.assign({}, x, { done: false })) }) : null);
    if (keep && keep.ex === was && was !== exId) fresh.origItem = keep;
    const done = it.sets.some((s) => s.done);
    if (done) {
      it.sets = it.sets.filter((s) => s.done);
      plan.items.splice(idx + 1, 0, fresh);
    } else plan.items[idx] = fresh;
    S.swaps[plan.block + ':' + plan.day + ':' + it.slot] = exId;
  }

  // ---------- session ----------
  function startWorkout(plan) {
    S.current = Object.assign({}, plan, { startedAt: new Date().toISOString() });
    // v3.9: a lighter warm-up set before the first big weighted lift (or the first weighted lift if there's no big one)
    S.current.items = (plan.items || []).map((it) => Object.assign({}, it, { sets: it.sets.map((x) => Object.assign({}, x)) }));
    const its = S.current.items;
    const wIt = its.find((it) => EX[it.ex] && EX[it.ex].unit === 'lb' && EX[it.ex].kind === 'big') || its.find((it) => EX[it.ex] && EX[it.ex].unit === 'lb');
    const bIt = its.find((it) => it.addon === 'bench' && (it.heavy || it.speed));
    if (bIt && !bIt.sets.some((x) => x.warm) && bIt.sets[0] && bIt.sets[0].w > 0) {
      // Ryan's ramp: empty bar for 10, then fewer reps as you near today's top weight. Warm-ups are technique practice.
      const ex = EX[bIt.ex], top = bIt.sets[0].w, bar = ex.eq.includes('barbell') ? 45 : ex.eq.includes('smith') ? 20 : 0;
      const steps = bIt.speed ? [[0.6, 5]] : S.current.schemeName === 'Deload' ? [[0.6, 5]] : [[0.5, 8], [0.7, 5], [0.85, 2]];
      const ramp = bar && top > bar + 5 ? [{ w: bar, r: 10 }] : [];
      steps.forEach(([f, r]) => { const w = roundW(top * f, ex); if (w > (ramp.length ? ramp[ramp.length - 1].w : 0) + 4 && w < top - 4) ramp.push({ w, r }); });
      bIt.sets.unshift(...ramp.map((x) => ({ w: x.w, r: x.r, tr: x.r, warm: true, done: false })));
    }
    if (wIt && wIt !== bIt && !wIt.sets.some((x) => x.warm)) { // v4.5: the bench ramp no longer takes the warm-up away from the day's other big lift
      const ex = EX[wIt.ex], w0 = wIt.sets[0] || { w: 0 };
      if (w0.w > 0) wIt.sets.unshift({ w: roundW(w0.w * 0.5, ex), r: 10, tr: 10, warm: true, done: false });
    }
    save();
  }
  function finishWorkout() {
    const c = S.current;
    if (!c) return null;
    const entries = c.items
      .map((it) => {
        const en = { ex: it.ex, planned: it.sets.filter((s) => !s.warm).length, sets: it.sets.filter((s) => s.done).map((s) => ({ w: s.w, r: s.r, tr: s.tr, done: true, warm: s.warm || undefined })) };
        if (it.left != null) en.left = it.left;
        if (it.addon) { en.addon = it.addon; if (it.heavy && !it.deload) en.heavy = true; if (it.speed) en.speed = true; }
        return en;
      })
      .filter((e) => e.sets.some((s) => !s.warm)); // only a warm-up done isn't a session: it would halve next time's weight
    // Learn rest: if you rest less than planned, the timer gets shorter. Resting long never makes it longer,
    // and a rest you picked yourself is left alone.
    c.items.forEach((it) => {
      const r = (it.rests || []).filter((x) => x >= 10 && x <= 420);
      if (!r.length || (S.restSet && S.restSet[it.ex])) return;
      const avg = r.reduce((a, b) => a + b, 0) / r.length;
      const prev = S.rest[it.ex] || it.rest;
      S.rest[it.ex] = Math.max(15, Math.min(prev, Math.round((prev * 0.4 + avg * 0.6) / 5) * 5));
    });
    const minutes = Math.round(workoutMs() / 60000);
    let rec = null;
    if (entries.length) {
      rec = { id: 'w' + Date.now(), date: c.startedAt, day: c.day, minutes, entries };
      rec.records = recordsIn(rec);
      const k = kcalFor(rec); if (k) { rec.kcal = k.kcal; rec.kcalMeta = { mins: k.mins, met: k.met, bw: k.bw, how: k.how }; }
      if (S.addons.climb) { rec.climbDay = !!climbedToday() || S.climbNext !== false; S.climbNext = !rec.climbDay; }
      S.history.push(rec);
      advanceRotation(c.day);
      if (S.ease && --S.ease.left <= 0) S.ease = null;
    }
    S.current = null;
    S.timer = null;
    save();
    return rec;
  }
  function recordsIn(rec) {
    const out = [];
    for (const en of rec.entries) {
      const ex = exInfo(en.ex);
      const prev = sessionsFor(en.ex);
      if (!prev.length) continue;
      if (ex.unit === 'lb') {
        const before = Math.max(...prev.map((p) => bestE1rm(p.sets)));
        const now = bestE1rm(en.sets);
        if (now > before + 0.1) out.push({ ex: en.ex, what: 'Est. 1-rep max', val: Math.round(now) + ' lb' });
        const wb = Math.max(...prev.flatMap((p) => p.sets.map((s) => s.w || 0)));
        const wn = Math.max(...en.sets.map((s) => s.w || 0));
        if (wn > wb) out.push({ ex: en.ex, what: 'Heaviest weight', val: wn + ' lb' });
      } else {
        const before = Math.max(...prev.flatMap((p) => p.sets.map((s) => s.r)));
        const now = Math.max(...en.sets.map((s) => s.r));
        if (now > before) out.push({ ex: en.ex, what: ex.unit === 'sec' ? 'Longest hold' : 'Most reps', val: now + (ex.unit === 'sec' ? ' sec' : ' reps') });
      }
    }
    return out;
  }

  // ---------- pain / dislikes ----------
  function reportPain(exId, joint, severity, note) {
    S.painLog.push({ at: new Date().toISOString(), joint, ex: exId, severity, note: note || '' });
    if (exId) {
      const until = severity === 'twinge' ? new Date(Date.now() + 28 * DAY).toISOString() : null;
      S.bans[exId] = { reason: 'pain', joint, until, note: severity === 'twinge' ? 'Twinge. Paused for 4 weeks.' : 'Hurt during a set.' };
    }
    if (joint && joint !== 'other') {
      const cur = S.joints[joint] || 'ok';
      if (severity === 'sharp') S.joints[joint] = 'injured';
      else if (severity === 'hurts' && cur === 'ok') S.joints[joint] = 'sore';
    }
    save();
  }
  function dislike(exId) {
    S.bans[exId] = { reason: 'dislike', until: null, note: 'You said you don’t like it.' };
    save();
  }
  function unban(exId) {
    delete S.bans[exId];
    save();
  }

  // ---------- stats ----------
  function volume(rec) {
    let v = 0;
    for (const en of rec.entries) for (const s of en.sets) v += (s.w || 0) * (s.r || 0);
    return Math.round(v);
  }
  function rangeStart(range) {
    const now = Date.now();
    if (range === 'all') return new Date(0);
    return new Date(now - ({ week: 7, month: 30, '6m': 182, year: 365 }[range] || 30) * DAY);
  }
  // Strength index: average across your lifts of (est. 1RM now ÷ est. 1RM the first time) × 100.
  // A lift counts once you have done it twice. 100 = where you started.
  function strengthSeries(groupFilter) {
    const firsts = {};
    const latest = {};
    const counts = {};
    const pts = [];
    const sorted = S.history.slice().sort((a, b) => new Date(a.date) - new Date(b.date));
    for (const h of sorted) {
      let touched = false;
      for (const en of h.entries) {
        const ex = exInfo(en.ex);
        if (ex.unit !== 'lb') continue;
        if (groupFilter && !groupFilter.includes(ex.group)) continue;
        const v = bestE1rm(en.sets);
        if (!v) continue;
        if (!firsts[en.ex]) firsts[en.ex] = v;
        latest[en.ex] = v;
        counts[en.ex] = (counts[en.ex] || 0) + 1;
        touched = true;
      }
      if (!touched) continue;
      const ids = Object.keys(counts).filter((k) => counts[k] >= 2);
      if (!ids.length) continue;
      const idx = (ids.reduce((a, k) => a + latest[k] / firsts[k], 0) / ids.length) * 100;
      pts.push({ date: new Date(h.date), v: idx });
    }
    return pts;
  }
  function liftSeries(id) {
    const ex = exInfo(id);
    return sessionsFor(id).map((s) => ({
      date: new Date(s.date),
      v: ex.unit === 'lb' ? bestE1rm(s.sets) : Math.max(...s.sets.map((x) => x.r)),
      top: s.sets.reduce((b, x) => (x.w > b.w || (x.w === b.w && x.r > b.r) ? x : b), { w: 0, r: 0 }),
    }));
  }
  const GROUPS = ['Chest', 'Shoulders', 'Triceps', 'Back', 'Biceps', 'Quads', 'Hamstrings', 'Glutes', 'Calves', 'Core'];
  const WEEKLY_TARGET = { Chest: 10, Shoulders: 10, Triceps: 8, Back: 12, Biceps: 8, Quads: 8, Hamstrings: 8, Glutes: 8, Calves: 6, Core: 8 };
  function setsByGroup(since) {
    const out = {};
    GROUPS.forEach((g) => (out[g] = 0));
    for (const h of S.history) {
      if (new Date(h.date) < since) continue;
      for (const en of h.entries) {
        const g = exInfo(en.ex).group;
        if (out[g] != null) out[g] += en.sets.length;
      }
    }
    return out;
  }
  function weekStart(d) {
    const x = dayStart(d || new Date());
    x.setDate(x.getDate() - x.getDay());
    return x;
  }
  function liftsTrained() {
    const ids = {};
    for (const h of S.history) for (const en of h.entries) ids[en.ex] = (ids[en.ex] || 0) + 1;
    return Object.keys(ids);
  }

  // ---------- import / export ----------
  function exportJSON() {
    // v4.7: saved characters ride along (body, hair, colours; face photos stay on the phone)
    const o = Object.assign({}, S); try { const c = JSON.parse(localStorage.getItem('gfj.chars') || 'null'); const k = Array.isArray(c) ? c.map((x) => (x && x.kind !== 'file' ? x : null)) : []; if (k.some(Boolean)) o.characters = k; /* uploaded 3D files are too big for a backup */ } catch (e) {}
    try { const c = localStorage.getItem('gfj.theme'), m = localStorage.getItem('gfj.mode'); if (c || m) o.look = { c, m }; } catch (e) {} // v4.15: the colour theme too
    return JSON.stringify(o, null, 1);
  }
  function importJSON(txt) {
    let s = null;
    try { s = JSON.parse(txt); } catch (e) { s = null; } // a stray file shouldn't show a raw parser error
    if (!s || s.version !== 1 || !Array.isArray(s.history)) throw new Error('That isn’t a Get F*ing Jacked backup file.');
    if (Array.isArray(s.characters)) {
      try {
        const cur = JSON.parse(localStorage.getItem('gfj.chars') || 'null');
        if (Array.isArray(cur) ? !cur.some(Boolean) : !localStorage.getItem('gfj.char')) { // never overwrite characters already on this phone
          const c = s.characters.slice(0, 3).map((x, i) => (x ? Object.assign(x, { slot: i, face: false }) : null));
          localStorage.setItem('gfj.chars', JSON.stringify(c)); const a = c.find(Boolean); if (a) localStorage.setItem('gfj.char', JSON.stringify(a));
          localStorage.setItem('gfj.charSeq', Math.max(+localStorage.getItem('gfj.charSeq') || 0, ...c.map((x) => (x && +x.n) || 0))); // new characters must not reuse a number
        }
      } catch (e) {}
    }
    delete s.characters;
    if (s.look) try { if (typeof s.look.c === 'string') localStorage.setItem('gfj.theme', s.look.c); if (typeof s.look.m === 'string') localStorage.setItem('gfj.mode', s.look.m); if (window.applyTheme) applyTheme(); } catch (e) {}
    delete s.look;
    S = migrate(s);
    save();
  }
  function norm(n) {
    return String(n || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  }
  const FITBOD_MAP = {};
  EXERCISES.forEach((e) => {
    FITBOD_MAP[norm(e.name)] = e.id;
    (e.fitbod || []).forEach((n) => (FITBOD_MAP[norm(n)] = e.id));
  });
  // Fitbod names that differ from ours. Anything not here and not in the library becomes a custom lift.
  const FITBOD_ALIAS = {
    'Dumbbell Lunge': 'walking_lunge', 'Cable Rope Tricep Extension': 'oh_cable_ext', 'Chest Dip': 'dip', 'Shotgun Row': 'sa_cable_row',
    'Dumbbell Kickbacks': 'db_kickback', 'Lat Pulldown': 'kneel_pulldown', 'Dumbbell Rear Delt Raise': 'rear_delt_fly',
    'Dumbbell Bent Over Reverse Fly': 'rear_delt_fly', 'Dumbbell Back Fly': 'rear_delt_fly', 'Cross Body Hammer Curls': 'hammer_curl',
    'Incline Hammer Curl': 'hammer_curl', 'Superman with Scaption': 'superman', 'Superman Hold': 'superman', 'Ab Rollout': 'ab_wheel',
    'Gorilla Rows': 'kb_gorilla_row', 'EZ-Bar Curl': 'bb_curl', 'Seated Dumbbell Curl': 'db_curl', 'Reverse Barbell Curl': 'reverse_curl',
    'Standing Dumbbell Shoulder Press': 'standing_db_press', 'Reverse Grip Barbell Bent Over Row': 'bb_row', 'Smith Machine Bent Over Row': 'bb_row',
    'Push Up on Knees': 'knee_pushup', 'Straight-Arm Pulldown': 'straight_arm_pd', 'Dumbbell Tricep Extension': 'db_oh_ext',
    'Cable Hip Extension': 'cable_kickback_glute',
  };
  const FITBOD_GROUP = {
    'Deadlift': 'Hamstrings', 'Sumo Deadlift': 'Glutes', 'Front Squat': 'Quads', 'Barbell Lunge': 'Quads', 'Box Jump': 'Quads', '1-Step Box Jump': 'Quads',
    'Standing Barbell Calf Raise': 'Calves', 'Barbell Incline Bench Press': 'Chest', 'Decline Push Up': 'Chest', 'Loop Band Standing Chest Press': 'Chest',
    'Arnold Dumbbell Press': 'Shoulders', 'Upright Row': 'Shoulders', 'Barbell Shrug': 'Back', 'TRX Row': 'Back', 'Australian Chin Up': 'Back', 'Renegade Row': 'Back',
    'Good Morning': 'Hamstrings', 'Dumbbell Good Morning': 'Hamstrings', 'Stiff-Legged Barbell Good Morning': 'Hamstrings',
    'Diamond Push Up': 'Triceps', 'Tricep Push Up': 'Triceps', 'Leg Pull-In': 'Core', 'Burpee': 'Core', 'Sit Up': 'Core',
  };
  const FITBOD_SKIP = { walking: 1, hiking: 1, running: 1, cycling: 1, elliptical: 1, rowing: 1 };
  Object.keys(FITBOD_ALIAS).forEach((n) => (FITBOD_MAP[norm(n)] = FITBOD_ALIAS[n]));
  // Fitbod writes "2026-11-14 23:49:53 +0000", which iPhone Safari can't parse. Read it by hand.
  function parseDate(v) {
    v = String(v || '').trim();
    const m = v.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?\s*(?:(Z)|([+-])(\d{2}):?(\d{2})?)?/);
    if (!m) { const d = new Date(v); return isNaN(d) ? null : d; }
    const [, y, mo, da, h, mi, se, z, sg, oh, om] = m;
    if (!z && !sg) return new Date(+y, +mo - 1, +da, +(h || 12), +(mi || 0), +(se || 0));
    let t = Date.UTC(+y, +mo - 1, +da, +(h || 0), +(mi || 0), +(se || 0));
    if (sg) t -= (sg === '-' ? -1 : 1) * ((+oh) * 60 + (+(om || 0))) * 60000;
    return new Date(t);
  }
  const localKey = (d) => { d = new Date(d); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  function parseCSV(txt, delim) {
    const D = delim || ',';
    const rows = [];
    let row = [], cell = '', q = false;
    for (let i = 0; i < txt.length; i++) {
      const c = txt[i];
      if (q) {
        if (c === '"' && txt[i + 1] === '"') { cell += '"'; i++; }
        else if (c === '"') q = false;
        else cell += c;
      } else if (c === '"') q = true;
      else if (c === D) { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && txt[i + 1] === '\n') i++;
        row.push(cell); rows.push(row); row = []; cell = '';
      } else cell += c;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows.filter((r) => r.some((x) => x.trim()));
  }
  // Fitbod CSV export: Date, Exercise, Reps, Weight(kg), Duration(s), ..., isWarmup, Note
  // Strong / Hevy write "Bench Press (Barbell)": also try "Barbell Bench Press".
  function lookupName(name) {
    let id = FITBOD_MAP[norm(name)];
    if (id) return id;
    const m = name.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
    if (m) {
      const eq = m[2].replace(/machine|smith machine/i, 'Machine');
      id = FITBOD_MAP[norm(eq + ' ' + m[1])] || FITBOD_MAP[norm(m[1] + ' ' + eq)] || FITBOD_MAP[norm(m[1])];
    }
    return id || null;
  }
  // Hevy writes "15 Nov 2026, 18:30"
  const MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };
  function parseAnyDate(v) {
    const m = String(v || '').trim().match(/^(\d{1,2})\s+([A-Za-z]{3})[a-z]*\s+(\d{4}),?\s*(\d{1,2})?:?(\d{2})?/);
    if (m && MONTHS[m[2].toLowerCase()] != null) return new Date(+m[3], MONTHS[m[2].toLowerCase()], +m[1], +(m[4] || 12), +(m[5] || 0));
    return parseDate(v);
  }
  function detectApp(head) {
    const h = head.join('|');
    if (/exercise_title/.test(h)) return 'Hevy';
    if (/set order/.test(h) && /workout name/.test(h)) return 'Strong';
    if (/iswarmup|multiplier/.test(h)) return 'Fitbod';
    if (/category/.test(h) && /distance unit/.test(h)) return 'FitNotes';
    if (/logs?|jefit/i.test(h)) return 'JEFIT';
    return 'CSV';
  }
  // Workout history from Fitbod, Strong, Hevy, JEFIT, FitNotes or any CSV with date, exercise, weight and reps columns.
  function importHistory(txt, unitHint) {
    const first = txt.split(/\r?\n/, 1)[0] || '';
    const semi = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length;
    const rows = parseCSV(txt.replace(/^\uFEFF/, ''), semi ? ';' : ',');
    const num = (v) => parseFloat(String(v || '').replace(',', '.'));
    if (rows.length < 2) throw new Error('That file has no rows.');
    const head = rows[0].map((h) => h.trim().toLowerCase().replace(/^"|"$/g, ''));
    const app = detectApp(head);
    const col = (re) => head.findIndex((h) => re.test(h));
    const cDate = col(/^date$|^date\b|start_time|^start|workout date/), cEx = col(/exercise(_| )?(name|title)?$|^exercise/), cReps = col(/^reps$|^reps\b|repetitions/), cW = col(/^weight|weight_(lbs|kg)|^load/), cWarm = col(/warm|set_type/), cDur = col(/duration_seconds|^seconds$|duration\(s\)|^time$/);
    if (cDate < 0 || cEx < 0) throw new Error('Couldn’t find date and exercise columns in that file. It should be a workout export from Fitbod, Strong, Hevy, JEFIT or FitNotes.');
    const cSetOrder = col(/^set order$/);
    const kg = cW >= 0 && (/kg/.test(head[cW]) || (!/lb/.test(head[cW]) && unitHint === 'kg'));
    const byDay = {};
    let unknown = {};
    for (const r of rows.slice(1)) {
      if (cWarm >= 0 && /true|^1$|yes|warm/i.test(r[cWarm] || '')) continue;
      if (cSetOrder >= 0 && /^w/i.test((r[cSetOrder] || '').trim())) continue; // Strong marks warm-ups "W"
      const d = parseAnyDate(r[cDate]);
      if (!d || isNaN(d) || d > Date.now() + 86400000) continue; // a bad date (2026-13-45 rolls into 2027) would land in the future
      const name = (r[cEx] || '').trim();
      if (!name || FITBOD_SKIP[norm(name)]) continue;
      let id = lookupName(name);
      if (!id) {
        id = 'fb_' + norm(name);
        if (!S.custom[id]) S.custom[id] = { id, name, group: FITBOD_GROUP[name] || 'Other', eq: [], kind: 'mid', unit: 'lb', stress: {} };
        unknown[name] = 1;
      }
      let w = cW >= 0 ? num(r[cW]) || 0 : 0;
      if (kg) w = Math.round(w * 2.20462 * 2) / 2;
      let reps = cReps >= 0 ? Math.round(num(r[cReps])) || 0 : 0;
      const ex = exInfo(id);
      if (ex.unit === 'sec' && cDur >= 0) reps = parseInt(r[cDur]) || reps;
      if (!(reps > 0) || !(w >= 0) || w > 1500) continue; // negative reps or a typo'd weight would skew every target
      if (S.custom[id]) { const c = S.custom[id]; c._w = (c._w || 0) + (w > 0 ? 1 : 0); c._n = (c._n || 0) + 1; }
      const key = localKey(d);
      byDay[key] = byDay[key] || { date: d.toISOString(), entries: {} };
      if (d < new Date(byDay[key].date)) byDay[key].date = d.toISOString();
      (byDay[key].entries[id] = byDay[key].entries[id] || []).push({ w, r: reps, done: true });
    }
    Object.values(S.custom).forEach((c) => { if (c._n) { if (!c._w) c.unit = 'bw'; else if (c.unit === 'bw') c.unit = 'lb'; } delete c._w; delete c._n; });
    const existing = new Set(S.history.map((h) => localKey(h.date)));
    let added = 0;
    for (const k of Object.keys(byDay)) {
      if (existing.has(k)) continue;
      const v = byDay[k];
      const entries = Object.keys(v.entries).map((ex) => ({ ex, sets: v.entries[ex] }));
      const groups = entries.map((e) => exInfo(e.ex).group);
      if (!entries.length) continue;
      const score = { push: 0, pull: 0, legs: 0 };
      groups.forEach((g) => {
        if (['Chest', 'Shoulders', 'Triceps'].includes(g)) score.push++;
        else if (['Back', 'Biceps'].includes(g)) score.pull++;
        else if (['Quads', 'Hamstrings', 'Glutes', 'Calves'].includes(g)) score.legs++;
      });
      const day = Object.keys(score).sort((a, b) => score[b] - score[a])[0];
      S.history.push({ id: 'fb' + k, date: v.date, day, minutes: null, source: app === 'Fitbod' ? 'fitbod' : app.toLowerCase(), entries });
      existing.add(k);
      added++;
    }
    S.history.sort((a, b) => new Date(a.date) - new Date(b.date));
    save();
    return { added, unknown: Object.keys(unknown), app };
  }

  // ---------- muscle recovery (estimate) ----------
  // Each hard set leaves some fatigue on the muscles it trains (main group fully, helpers half).
  // Fatigue clears over about 48 h for a normal session, longer when there was a lot of work or you
  // said you had nothing left (0 more sets). Recovery % = 100 − remaining fatigue.
  const HELPERS = { Chest: ['Triceps', 'Shoulders'], Back: ['Biceps'], Shoulders: ['Triceps'], Quads: ['Glutes'], Hamstrings: ['Glutes'], Glutes: ['Hamstrings'] };
  function recovery() {
    const now = Date.now(), load = {};
    for (const h of S.history) {
      const ago = (now - new Date(h.date)) / 3600000, hrs = ago < 0 && ago > -14 ? 0 : ago; // a date with no time counts as noon, which can still be ahead of now
      if (!(hrs >= 0 && hrs <= 24 * 6)) continue; // also skips an unreadable date
      for (const en of h.entries) {
        const g = exInfo(en.ex).group;
        const sets = en.sets.filter((x) => !x.warm).length;
        if (!sets || g === 'Other') continue;
        const hard = en.left === 0 ? 1.35 : en.left === 1 ? 1.15 : en.left >= 3 ? 0.8 : 1;
        const add = (grp, k) => { (load[grp] = load[grp] || []).push({ hrs, sets: sets * k * hard }); };
        add(g, 1);
        (HELPERS[g] || []).forEach((x) => add(x, 0.5));
      }
    }
    const out = [];
    for (const g of Object.keys(load)) {
      let fatigue = 0;
      for (const x of load[g]) {
        const full = 36 + Math.min(48, x.sets * 5); // hours to clear: 3 sets ≈ 51 h, 8 sets ≈ 76 h
        fatigue += Math.min(1, x.sets / 8) * Math.max(0, 1 - x.hrs / full);
      }
      const pct = Math.round(100 * Math.max(0, 1 - Math.min(1, fatigue)));
      const last = Math.min(...load[g].map((x) => x.hrs));
      out.push({ group: g, pct, hoursAgo: Math.round(last) });
    }
    return out.sort((a, b) => a.pct - b.pct);
  }

  function exportCSV() {
    const q = (v) => (/[",\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v));
    const L = ['Date,Workout,Exercise,Set,Weight (lb),Reps,Warm-up,Est. 1-rep max (lb)'];
    for (const h of S.history) {
      const d = new Date(h.date);
      const ds = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
      for (const en of h.entries) {
        const ex = exInfo(en.ex);
        en.sets.forEach((st, i) => L.push([ds, (DAYS[h.day] && DAYS[h.day].name) || h.day, ex.name, i + 1, ex.unit === 'lb' ? st.w : '', st.r, st.warm ? 'yes' : '', ex.unit === 'lb' ? Math.round(e1rm(st.w, st.r)) : ''].map(q).join(',')));
      }
    }
    return L.join('\n');
  }

  // ---------- body weight ----------
  function logWeight(lb) {
    const k = localKey(new Date());
    S.weights = S.weights.filter((x) => localKey(x.date) !== k);
    S.weights.push({ date: new Date().toISOString(), lb });
    S.weights.sort((a, b) => new Date(a.date) - new Date(b.date));
    save();
  }
  function bodyweight() { return S.weights.length ? S.weights[S.weights.length - 1].lb : null; }

  // ---------- strength standards (estimate) ----------
  // Rough public strength-standard ratios: est. 1-rep max ÷ bodyweight at each level, by sex.
  // Dumbbell lifts are converted to a barbell-equivalent (two dumbbells ≈ 80% of the barbell lift).
  const LEVELS = ['Beginner', 'Novice', 'Intermediate', 'Advanced', 'Elite'];
  const STANDARDS = {
    bench: { name: 'Bench press', m: [0.5, 0.75, 1.0, 1.5, 2.0], f: [0.25, 0.5, 0.75, 1.0, 1.5], lifts: { bb_bench: 1, smith_bench: 1.05, db_bench: 2 / 0.8, close_grip_bench: 1.1, bb_floor_press: 1.1, db_floor_press: 2 / 0.75, db_incline: 2 / 0.7, db_squeeze_press: 2 / 0.7, fb_barbellinclinebenchpress: 1.2 } },
    press: { name: 'Overhead press', m: [0.35, 0.55, 0.75, 1.0, 1.4], f: [0.2, 0.35, 0.5, 0.75, 1.0], lifts: { bb_ohp: 1, db_shoulder_press: 2 / 0.8, standing_db_press: 2 / 0.8, fb_arnolddumbbellpress: 2 / 0.75, standing_arnold: 2 / 0.75, sa_db_press: 2 / 0.8, landmine_press: 1.6 } },
    squat: { name: 'Squat', m: [0.75, 1.25, 1.5, 2.25, 2.75], f: [0.5, 0.75, 1.25, 1.5, 2.0], lifts: { back_squat: 1, smith_squat: 1.1, fb_frontsquat: 1.2, goblet_squat: 1.9, box_goblet_squat: 1.9, db_goblet_squat: 1.9, db_squat: 2 / 0.75, split_squat: 2 / 0.6 } },
    deadlift: { name: 'Deadlift', m: [1.0, 1.5, 2.0, 2.5, 3.0], f: [0.5, 1.0, 1.25, 1.75, 2.5], lifts: { fb_deadlift: 1, trap_dl: 1, fb_sumodeadlift: 1, bb_rdl: 1.25, stiff_leg_dl: 1.3, db_rdl: 2 / 0.8 * 1.25, kb_deadlift: 1.6, db_sldl: 2 / 0.8 * 1.3, hip_thrust: 0.75 } },
    row: { name: 'Row', m: [0.5, 0.75, 1.0, 1.25, 1.75], f: [0.25, 0.4, 0.65, 0.9, 1.2], lifts: { bb_row: 1, db_row: 2 / 0.85, cs_db_row: 2 / 0.85, db_bo_row: 2 / 0.85, kb_bo_row: 2 / 0.85, kb_row: 2 / 0.85, rev_bb_row: 1, pendlay_row: 1, tbar_row: 1.1, seated_cable_row: 0.9 } },
    curl: { name: 'Curl', m: [0.2, 0.4, 0.6, 0.85, 1.15], f: [0.1, 0.2, 0.4, 0.6, 0.85], lifts: { bb_curl: 1, ez_curl: 1, db_curl: 2 / 0.9, hammer_curl: 2 / 0.95, cable_curl: 1.05, incline_curl: 2 / 0.8, conc_curl: 2 / 0.85, cross_hammer: 2 / 0.95, zottman_curl: 2 / 0.85 } },
  };
  // Older lifters: standards ease off a little each year past 35
  const ageFactor = (age) => (!age || age <= 35 ? 1 : Math.max(0.6, 1 - (age - 35) * 0.01));
  function standings(asOf) {
    const bw = bodyweight(), P = S.profile;
    if (!bw || !P.sex) return null;
    const out = [];
    for (const key of Object.keys(STANDARDS)) {
      const st = STANDARDS[key];
      let best = 0, from = null;
      for (const id of Object.keys(st.lifts)) {
        const ses = (asOf ? sessionsFor(id).filter((x) => new Date(x.date) <= asOf) : sessionsFor(id)).slice(-6);
        if (!ses.length) continue;
        const v = Math.max(...ses.map((x) => bestE1rm(x.sets))) * st.lifts[id];
        if (v > best) { best = v; from = id; }
      }
      if (!best) continue;
      const ratio = best / bw / ageFactor(P.age);
      const lv = P.sex === 'f' ? st.f : P.sex === 'm' ? st.m : st.m.map((v, n) => (v + st.f[n]) / 2); // nonbinary / prefer not to say: the middle
      let i = 0;
      while (i < lv.length - 1 && ratio >= lv[i + 1]) i++;
      const lo = lv[i], hi = lv[i + 1];
      const pos = ratio < lv[0] ? (ratio / lv[0]) * 0.2 : hi ? (i + (ratio - lo) / (hi - lo)) / (lv.length - 1) : 1;
      out.push({ key, name: st.name, from, e1rm: Math.round(best), ratio, level: ratio < lv[0] ? 'Beginner' : LEVELS[i], pos: Math.max(0, Math.min(1, pos)), next: hi ? Math.round(hi * bw * ageFactor(P.age)) : null, nextLevel: hi ? LEVELS[i + 1] : null });
    }
    return out;
  }

  // ---------- v4.0 strength scores (Body > Results) ----------
  // Each muscle's score (0-100) is where its lifts sit on the strength standards above: 0 = just starting, 100 = elite.
  // A lift counts fully for the muscle it mainly works and partly for its helpers.
  const MUSCLE_LIFTS = {
    Chest: { bench: 1 }, Shoulders: { press: 1, bench: 0.35 }, Triceps: { bench: 0.6, press: 0.6 },
    Back: { row: 1, deadlift: 0.3 }, Biceps: { curl: 1, row: 0.4 },
    Quads: { squat: 1 }, Hamstrings: { deadlift: 1 }, Glutes: { deadlift: 0.7, squat: 0.6 },
  };
  const SCORE_GROUPS = { Push: ['Chest', 'Shoulders', 'Triceps'], Pull: ['Back', 'Biceps'], Legs: ['Quads', 'Hamstrings', 'Glutes'] };
  function scoresAt(asOf) {
    const st = standings(asOf);
    if (!st) return null;
    const pos = {}; st.forEach((x) => (pos[x.key] = x));
    const muscles = {};
    for (const m of Object.keys(MUSCLE_LIFTS)) {
      let w = 0, v = 0;
      for (const [k, f] of Object.entries(MUSCLE_LIFTS[m])) if (pos[k]) { w += f; v += pos[k].pos * f; }
      if (w) muscles[m] = Math.round((v / w) * 100);
    }
    const avg = (a) => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length) : null);
    const groups = {};
    for (const g of Object.keys(SCORE_GROUPS)) groups[g] = avg(SCORE_GROUPS[g].map((m) => muscles[m]).filter((x) => x != null));
    return { muscles, groups, overall: avg(Object.values(muscles)), lifts: pos };
  }
  // Now, plus one point per week for the last 8 weeks (for the little trend lines)
  function strengthScores() {
    const now = scoresAt();
    if (!now) return null;
    const weeks = [];
    for (let i = 7; i >= 0; i--) weeks.push(scoresAt(new Date(Date.now() - i * 7 * DAY)));
    const ago = scoresAt(new Date(Date.now() - 28 * DAY));
    const trend = (a, b) => (a == null || b == null ? 0 : a - b);
    return {
      now, weeks, ago,
      trend: { overall: trend(now.overall, ago && ago.overall), groups: Object.fromEntries(Object.keys(now.groups).map((g) => [g, trend(now.groups[g], ago && ago.groups[g])])), muscles: Object.fromEntries(Object.keys(now.muscles).map((m) => [m, trend(now.muscles[m], ago && ago.muscles[m])])) },
      groupsOf: SCORE_GROUPS, liftsOf: MUSCLE_LIFTS, standards: STANDARDS,
    };
  }

  // ---------- plain-text workout export (to paste into Claude) ----------
  // v4.7.1: estimated calories for one workout (gross, like a fitness watch), per the 2024 Adult Compendium of
  // Physical Activities (pacompendium.com). Effort (MET) comes from its weight-training entries:
  //   02054 multiple exercises, 8-15 reps, normal rests = 3.5 · 02052 squats/deadlifts, hard effort = 5.0
  //   02050 free weights/machines, vigorous = 6.0 · 02055 circuit / supersets = 5.8
  // More sets packed into the time moves it from 3.5 toward 6.0; circuit days start at 5.8.
  // 1 MET = your own resting burn when sex, age, height and weight are known (Harris-Benedict, as the
  // Compendium's "corrected METs" page gives it); otherwise the standard 3.5 ml/kg/min (kcal/min = MET × 3.5 × kg ÷ 200).
  function restKcalMin(kg) {
    const P = S.profile, cm = P.heightIn ? P.heightIn * 2.54 : 0;
    if (P.sex && P.age && cm) {
      const f = 655.0955 + 1.8496 * cm + 9.5634 * kg - 4.6756 * P.age, m = 66.473 + 5.0033 * cm + 13.7516 * kg - 6.755 * P.age;
      const day = P.sex === 'f' ? f : P.sex === 'm' ? m : (f + m) / 2;
      return { v: day / 1440, how: 'yours' };
    }
    return { v: (3.5 * kg) / 200, how: 'standard' };
  }
  function kcalFor(h) {
    const bw = bodyweight(); if (!bw || !h) return null;
    const sets = h.entries.reduce((a, e) => a + e.sets.filter((x) => !x.warm).length, 0);
    const warm = h.entries.reduce((a, e) => a + e.sets.filter((x) => x.warm).length, 0);
    if (!sets) return null;
    let mins = h.minutes && h.minutes >= sets ? h.minutes : Math.round(sets * 2.5); // under a minute a set = logged afterwards, so guess from the sets
    mins = Math.max(5, Math.min(mins, 120, (sets + warm) * 5 + 10)); // the app left open after the last set doesn't count
    const density = (sets + warm * 0.5) / mins; // sets per minute: ~0.3 is normal rests, 0.6+ is circuit pace
    let met = Math.max(3.5, Math.min(6.0, 3.5 + ((density - 0.3) / 0.3) * 2.5));
    if (/circuit/.test(h.day || '')) met = Math.max(met, 5.8);
    const rest = restKcalMin(bw * 0.4536);
    return { kcal: Math.round((met * rest.v * mins) / 5) * 5, met: Math.round(met * 10) / 10, mins, bw, how: rest.how };
  }
  function exportForClaude(days) {
    const since = Date.now() - (days || 30) * DAY;
    const H = S.history.filter((h) => new Date(h.date) >= since);
    const bw = bodyweight();
    const L = ['Workouts from Get F*ing Jacked!' + (S.profile.name ? ' (' + S.profile.name + ')' : '') + ', last ' + (days || 30) + ' days', ''];
    if (bw) L.push('Body weight: ' + bw + ' lb' + (S.weights.length > 1 ? ' (was ' + S.weights[0].lb + ' lb on ' + new Date(S.weights[0].date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ')' : ''), '');
    const CL = S.climbs.filter((c) => new Date(c.date) >= since); if (CL.length) L.push('Bouldering: ' + CL.map((c) => new Date(c.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ' ' + c.mins + ' min').join(', ') + ' (not in the calories below)', '');
    for (const h of H) {
      const mins = h.minutes || Math.round(h.entries.reduce((a, e) => a + e.sets.length, 0) * 2.5);
      const k = h.kcal ? null : kcalFor(h), kcal = h.kcal || (k ? k.kcal : Math.round(mins * 5 * ((bw || 150) / 150)));
      L.push(new Date(h.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) + ', ' + ((DAYS[h.day] && DAYS[h.day].name) || h.day) + ', ' + mins + ' min, about ' + kcal + ' kcal burned');
      for (const en of h.entries) {
        const ex = exInfo(en.ex);
        const sets = en.sets.filter((x) => !x.warm).map((x) => (ex.unit === 'lb' ? x.w + ' lb × ' + x.r : x.r + (ex.unit === 'sec' ? ' sec' : ' reps'))).join(', ');
        L.push('  ' + ex.name + ': ' + sets);
      }
      L.push('');
    }
    if (!H.length) L.push('No workouts in this period.');
    return L.join('\n');
  }

  function summaryForClaude() {
    const fmtD = (d) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const lines = ['Get F*ing Jacked summary, ' + new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }), ''];
    lines.push('Joints: ' + JOINTS.map((j) => j.name + ' ' + (S.joints[j.id] || 'ok')).join(', '));
    const bans = Object.keys(S.bans).filter(banActive);
    lines.push('Avoiding: ' + (bans.length ? bans.map((id) => exInfo(id).name + ' (' + (S.bans[id].joint || S.bans[id].reason) + ')').join(', ') : 'nothing'));
    lines.push('', 'Pain log:');
    S.painLog.slice(-15).forEach((p) => lines.push('- ' + fmtD(p.at) + ': ' + p.joint + ', ' + p.severity + (p.ex ? ', during ' + exInfo(p.ex).name : '') + (p.note ? '. ' + p.note : '')));
    lines.push('', 'Last workouts:');
    S.history.slice(-6).forEach((h) => {
      lines.push('- ' + fmtD(h.date) + ' ' + (DAYS[h.day] ? DAYS[h.day].name : h.day) + ':');
      h.entries.forEach((en) => {
        const ex = exInfo(en.ex);
        lines.push('    ' + ex.name + ': ' + en.sets.map((s) => (ex.unit === 'lb' ? s.w + 'x' + s.r : s.r + (ex.unit === 'sec' ? 's' : ''))).join(', '));
      });
    });
    return lines.join('\n');
  }

  window.Engine = {
    get S() { return S; },
    setup, goal, schemeFor, order, itemFor, restFor, ownedDumbbells, canMachine, machineList, setMachine,
    save, EX, exInfo, e1rm, roundW, nudgeW, blockInfo, comeback, takeComeback, skipComeback, easing, timeCheck, trimOptions, trimSets, setWeek, nextWeekStart, nextDayType, blockedBy, allowed, generate, avoidedFor,
    climbState, climbedToday, climbStart, climbPause, climbLook, climbEnd, climbMs, climbLen, workoutMs, kcalFor, setSticking, lastBenchDay, addonBlocked, swapItem, swapOptions, swapTo, originalOf, revertSwap, startWorkout, finishWorkout, reportPain, dislike, unban, volume, rangeStart,
    strengthSeries, liftSeries, setsByGroup, weekStart, liftsTrained, GROUPS, WEEKLY_TARGET, sessionsFor, bestE1rm,
    exportJSON, importJSON, importFitbod: importHistory, importHistory, exportCSV, rackList, recovery, logWeight, bodyweight, standings, strengthScores, exportForClaude, LEVELS, localKey, summaryForClaude, banActive, reset() { localStorage.removeItem(KEY); S = null; },
  };
})();
