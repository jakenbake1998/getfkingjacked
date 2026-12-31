// Get F*ing Jacked! UI
(function () {
  const E = Engine;
  const $ = (s, r) => (r || document).querySelector(s);
  const app = $('#app'), tabsEl = $('#tabs'), timerEl = $('#timer'), overlay = $('#overlay'), detailEl = $('#detail');
  const ui = { tab: 'today', plan: null, planDay: null, range: 'month', openLog: null, detail: null, setup: null, summary: null };

  // Patch the DOM in place instead of replacing it. Unchanged nodes (images, the button you're
  // tapping, a focused field) stay put, so nothing flashes and taps aren't lost mid-render.
  // Children with data-key are matched by key, so reordered cards move instead of being rebuilt.
  const keyOf = (n) => (n.nodeType === 1 ? n.getAttribute('data-key') : null);
  const sameNode = (a, b) => a.nodeType === b.nodeType && (a.nodeType !== 1 || (a.tagName === b.tagName && a.id === b.id));
  function patchNode(o, n) {
    if (o.nodeType !== 1) { if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue; return; }
    const live = o.hasAttribute('data-keep') && n.hasAttribute('data-keep'), own = (a) => live && (a === 'class' || a === 'style'); // a live-drawn box sets its own class (ready, failed)
    for (const at of [...o.attributes]) if (!n.hasAttribute(at.name) && !own(at.name)) o.removeAttribute(at.name);
    for (const at of [...n.attributes]) if (!own(at.name) && o.getAttribute(at.name) !== at.value) o.setAttribute(at.name, at.value);
    const active = document.activeElement === o;
    if (o.tagName === 'INPUT') { if (!active && o.value !== (n.getAttribute('value') || '')) o.value = n.getAttribute('value') || ''; o.disabled = n.hasAttribute('disabled'); return; }
    if (o.tagName === 'TEXTAREA') { if (!active && o.value !== n.textContent) o.value = n.textContent; return; }
    if (o.tagName === 'BUTTON') o.disabled = n.hasAttribute('disabled');
    if (o.hasAttribute('data-keep')) return; // live-drawn content (the animated figure)
    patchKids(o, n);
  }
  function patchKids(oldP, newP) {
    const keyed = {};
    for (const c of oldP.childNodes) { const k = keyOf(c); if (k) keyed[k] = c; }
    let cur = oldP.firstChild;
    for (const n of [...newP.childNodes]) {
      const k = keyOf(n);
      let m = null;
      if (k) { m = keyed[k]; if (m && m.tagName !== n.tagName) m = null; if (m) delete keyed[k]; }
      else if (cur && !keyOf(cur) && sameNode(cur, n)) m = cur;
      if (m) { if (m === cur) cur = cur.nextSibling; else oldP.insertBefore(m, cur); patchNode(m, n); }
      else oldP.insertBefore(n, cur);
    }
    while (cur) { const nx = cur.nextSibling; oldP.removeChild(cur); cur = nx; }
  }
  function morph(el, html) {
    const t = document.createElement('template');
    t.innerHTML = html;
    patchKids(el, t.content);
  }
  // The screens below write app.innerHTML / detailEl.innerHTML; route those writes through morph.
  const realHTML = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
  [app, detailEl].forEach((el) => Object.defineProperty(el, 'innerHTML', { get() { return realHTML.get.call(el); }, set(h) { morph(el, h); } }));

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmtW = (w) => (Math.round(w * 10) / 10).toString();
  const fmtDate = (d, o) => new Date(d).toLocaleDateString('en-US', o || { weekday: 'short', month: 'short', day: 'numeric' });
  const fmtTime = (d) => new Date(d).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  const mmss = (s) => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const todayKey = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  const GRIP = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg>';
  const XICON = '<svg class="xic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>';
  const BACKICON = '<svg class="xic" viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5L8 12l6.5 6.5"/></svg>';
  const CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const info = (id) => (window.EXINFO && EXINFO[id]) || { m: [], s: [], steps: [], img: 0 };
  const imgSrc = (id, k) => 'img/ex/' + id + '-' + (k || 0) + '.jpg';

  function toast(msg, ms) {
    document.querySelectorAll('.toast').forEach((x) => x.remove());
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), ms || 2600);
  }
  // v4.14: hands a file to the share menu (or downloads it) and says what happened. what: 'Backup' or 'Workout list'; act: the button to press again
  function saveFile(what, act, name, type, title, make) {
    const failed = (e) => { console.warn('save', e); sheet(`<h3>${what} not saved</h3><p>Something went wrong, so no file was saved. Your workouts are still safe on this phone.</p><button class="btn-main" data-act="${act}">Try again</button><button class="btn-quiet" data-act="close">Close</button>`); };
    const saved = (where) => sheet(`<h3>✓ ${what} saved</h3><p><b>${esc(name)}</b></p><p>${where}</p><button class="btn-main" data-act="close">Done</button>`);
    let blob, file;
    try { blob = new Blob([make()], { type }); file = new File([blob], name, { type }); } catch (e) { failed(e); return; }
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], title }).then(() => saved('It’s wherever you just sent it. If you picked Save to Files, open the Files app to see it.'),
        (e) => { if (e && e.name === 'AbortError') toast(what + ' canceled. Nothing was saved.', 4000); else if (!e || e.name !== 'InvalidStateError') failed(e); }); // InvalidState: the share menu is already open
      return;
    }
    try { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); saved('Look in your Downloads folder.'); } catch (e) { failed(e); }
  }
  const eachSide = (ex) => (ex && ex.side ? ' each ' + ex.side : ''); // one side at a time: reps are per side
  function setLine(ex, it) {
    const s = it.sets.find((x) => !x.warm) || it.sets[0];
    const n = it.sets.filter((x) => !x.warm).length;
    if (ex.unit === 'lb') return n + ' sets of <b class="rp">' + s.r + '</b>' + eachSide(ex) + ' at ' + fmtW(s.w) + ' lb';
    if (ex.unit === 'sec') return n + ' rounds of ' + s.r + ' sec' + eachSide(ex);
    return n + ' sets of <b class="rp">' + s.r + ' reps</b>' + eachSide(ex);
  }
  function thumb(id, cls) {
    const inf = info(id);
    const ex = E.exInfo(id);
    const f3 = window.Figure3D && Figure3D.has(id) && Figure3D.thumbURL(id);
    if (f3) return `<img data-th="${id}" class="${cls || 'thumb'} thumb-fig figbg" src="${f3}" alt="">`;
    return inf.img
      ? `<img data-th="${id}" class="${cls || 'thumb'}" src="${imgSrc(id, inf.img > 1 ? 1 : 0)}" alt="" loading="lazy">`
      : `<span data-th="${id}" class="${cls || 'thumb'} thumb-none">${esc(ex.group.slice(0, 2))}</span>`;
  }
  const muscleLine = (id) => { const m = info(id).m; return m.length ? m.map(cap).join(', ') : E.exInfo(id).group; };
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  // ---------------- tabs ----------------
  const ICONS = {
    today: '<svg viewBox="0 0 24 24"><path d="M6.5 6.5v11M17.5 6.5v11M3 9.5v5M21 9.5v5M6.5 12h11"/></svg>',
    log: '<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/></svg>',
    progress: '<svg viewBox="0 0 24 24"><path d="M4 19l5-6 4 3 7-9"/><path d="M15 7h5v5"/></svg>',
    body: '<svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="2"/><path d="M12 8v6M8 10l4-1 4 1M10 21l2-7 2 7"/></svg>',
  };
  const TAB_NAMES = { today: 'Workout', log: 'Log', progress: 'Progress', body: 'Body' };
  function renderTabs() {
    tabsEl.style.display = E.S ? '' : 'none';
    tabsEl.innerHTML = Object.keys(TAB_NAMES)
      .map((k) => `<button class="tab ${ui.tab === k ? 'on' : ''}" data-act="tab" data-k="${k}">${ICONS[k]}${TAB_NAMES[k]}</button>`)
      .join('');
  }
  function render() {
    renderTabs();
    if (!E.S) { renderSetup(); timerEl.innerHTML = ''; return; }
    app.classList.toggle('has-timer', !!E.S.timer);
    document.body.classList.toggle('has-timer-on', !!E.S.timer);
    app.classList.toggle('has-cta', ui.tab === 'today' && !E.S.current && !ui.summary);
    if (ui.summary) { tabsEl.style.display = 'none'; renderSummary(); renderTimer(); renderDetail(); return; }
    if (ui.tab === 'today') E.S.current ? renderSession() : renderPreview();
    else if (ui.tab === 'log') renderLog();
    else if (ui.tab === 'progress') renderProgress();
    else { renderBody(); startFigPrev(); const m = $('#app .rec-body .m3d-stage'); if (m && !ui.detail) Muscle3D.mount(m, [], [], '', Object.fromEntries(E.recovery().map((r) => [r.group, r.pct]))); }
    renderTimer();
    renderDetail();
  }

  // ---------------- first-run setup ----------------
  // Dumbbell sizes in the same steps as a gym rack (2.5s to 25, then 5s to 100), plus odd home sizes
  const DB_CHOICES = (() => { const o = []; for (let w = 2.5; w <= 25.01; w += 2.5) o.push(+w.toFixed(1)); for (let w = 30; w <= 100; w += 5) o.push(w); return o; })();
  const DB_ODD = [3, 8, 12];
  const dbGrid = (sel, act) => `<div class="db-grid">${DB_CHOICES.concat(DB_ODD.filter((x) => !DB_CHOICES.includes(x))).sort((a, b) => a - b).map((w) => `<button class="dbc ${sel.includes(w) ? 'on' : ''} ${DB_ODD.includes(w) && !DB_CHOICES.includes(w) ? 'odd' : ''}" data-act="${act}" data-v="${w}">${w}</button>`).join('')}</div>`;
  // v4.2: icons + the animated "your plan" card (flame for strength plans, speed lines for tone plans)
  const SU_IC = {
    home: '<svg viewBox="0 0 24 24"><path d="M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6"/></svg>',
    gym: '<svg viewBox="0 0 24 24"><path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12"/></svg>',
    flame: '<svg class="fill" viewBox="0 0 24 24"><path d="M12 2c.6 3.6 4.9 5.6 4.9 11.1A4.9 4.9 0 0 1 12 18a4.9 4.9 0 0 1-4.9-4.9c0-2.7 1.6-4 1.9-6.4 1.4 1 2.1 2.6 2.1 4.1 1.2-2 1.6-5.6.9-8.8zM12 22a3 3 0 0 1-3-3c0-1.8 1.6-2.6 2-4.2 1.9 1.2 4 2.4 4 4.2a3 3 0 0 1-3 3z"/></svg>',
    bolt: '<svg class="fill" viewBox="0 0 24 24"><path d="M13.5 2L4 14h7l-1.5 8L19 10h-7l1.5-8z"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
    climb: '<svg viewBox="0 0 24 24"><path d="M20 2v20M20 7h-3.5M20 14h-3.5M20 19h-3M16 7l-4.5 3.5L10 16l3.5 1.5L15 21M11.5 10.5L7 9M10 16l-3.5 4"/><circle cx="10.5" cy="6" r="2"/></svg>',
    bench: '<svg viewBox="0 0 24 24"><path d="M2 9h20M5 6v6M19 6v6M3.5 7.5v3M20.5 7.5v3M7 15h10M9 15v4M15 15v4"/></svg>',
  };
  // Add-on cards: pick any on top of your plan. New add-ons only need an entry in ADDONS (data.js).
  function addonCards(on, act) {
    return `<div class="addons">${Object.keys(ADDONS).map((k) => { const a = ADDONS[k]; const sel = !!(on && on[k]); return `<button class="addon ${sel ? 'on' : ''}" data-act="${act}" data-k="${k}" aria-pressed="${sel}" style="--a1:${a.c1};--a2:${a.c2}">
      <span class="ad-top"><span class="ad-ic">${SU_IC[k] || SU_IC.plus}</span><span class="ad-t"><b>${esc(a.name)}</b><small>${esc(a.by)}</small></span><span class="ad-sw"><i></i></span></span>
      <span class="ad-day">${esc(a.day)}</span>
      <span class="ad-does">${a.does.map((x) => `<span>${esc(x)}</span>`).join('')}</span>${sel && act === 'addon' && E.addonBlocked(k) ? `<span class="ad-warn">${esc(E.addonBlocked(k))}</span>` : ''}</button>`; }).join('')}</div>`;
  }
  function planCard(p, o = {}) {
    const fx = p.fx === 'flame'
      ? Array.from({ length: 9 }, (_, i) => `<i class="fl" style="--x:${6 + i * 11}%;--s:${(0.75 + ((i * 37) % 5) / 10).toFixed(2)};--d:-${(i * 0.23).toFixed(2)}s"></i>`).join('')
        + Array.from({ length: 12 }, (_, i) => `<b class="em" style="--x:${(i * 41) % 94 + 3}%;--d:-${(i * 0.37).toFixed(2)}s;--t:${(1.7 + (i % 3) * 0.5).toFixed(1)}s"></b>`).join('')
      : Array.from({ length: 14 }, (_, i) => `<i class="sl" style="--y:${4 + i * 7}%;--w:${30 + ((i * 23) % 50)}%;--d:-${(i * 0.19).toFixed(2)}s;--t:${(0.55 + (i % 4) * 0.17).toFixed(2)}s"></i>`).join('');
    const tags = (o.tags || []).filter(Boolean).map((t) => `<span>${esc(t)}</span>`).join('');
    const ons = Object.keys(o.addons || {}).filter((k) => o.addons[k] && ADDONS[k]);
    const stamps = ons.length ? `<div class="pc-addons">${ons.map((k) => `<span class="pc-addon" style="--a1:${ADDONS[k].c1};--a2:${ADDONS[k].c2}">${SU_IC.plus}${esc(ADDONS[k].name)}</span>`).join('')}</div>` : '';
    return `<div class="plan-card ${p.fx}${o.reveal ? ' reveal' : ''}" style="--c1:${p.c1};--c2:${p.c2}"><div class="pc-fx" aria-hidden="true">${fx}</div>
      <div class="pc-body"><div class="pc-kick">${p.fx === 'flame' ? SU_IC.flame : SU_IC.bolt}<span>Your plan</span><em>${p.n} of 16</em></div>
      <div class="pc-name">${esc(p.name)}</div><div class="pc-line">${esc(p.line)}</div>${tags ? `<div class="pc-tags">${tags}</div>` : ''}${stamps}</div></div>`;
  }
  const planPill = (p) => `<div class="pill-row"><div class="plan-pill ${p.fx}" style="--c1:${p.c1};--c2:${p.c2}">${p.fx === 'flame' ? SU_IC.flame : SU_IC.bolt}${esc(p.name)}</div>${Object.keys(E.S.addons || {}).filter((k) => E.S.addons[k] && ADDONS[k]).map((k) => `<div class="addon-pill" style="--a1:${ADDONS[k].c1};--a2:${ADDONS[k].c2}">${SU_IC.plus}${esc(ADDONS[k].name)}</div>`).join('')}</div>`;
  const myPlan = () => { const P = E.S.profile; return planFor(P.place || (E.S.settings.equipment.barbell ? 'gym' : 'home'), P.goal, P.split); };

  const WHO = [['m', 'Male'], ['f', 'Female'], ['x', 'Nonbinary'], ['n', 'Prefer not to say']];
  // no character made: the basic male or female, or the plain grey figure when neither was picked
  const basicFig = (sex) => (sex === 'm' ? 'male' : sex === 'f' ? 'female' : 'classic');
  const BASIC_NAME = { male: 'basic male figure', female: 'basic female figure', classic: 'classic grey figure' };
  const SU_PERSON = '<span class="su-char-ph"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="4.5" r="2.5"/><path d="M7 9.5h10l-1.5 6h-1.3L13.8 22h-3.6l-.4-6.5H8.5z"/></svg></span>';
  function renderSetup() {
    const s = ui.setup || (ui.setup = { name: '', place: 'home', goal: 'tone', split: 'glute', minutes: 40, dumbbells: [5, 12], joints: {}, stepGoal: 8000, addons: {}, eq: eqDefault('home') });
    const tile = (key, val, ic, label, sub, cls) => `<button class="tile ${cls || ''} ${s[key] === val ? 'on' : ''}" data-act="su" data-k="${key}" data-v="${val}" aria-pressed="${s[key] === val}"><span class="tile-ic">${ic}</span><b>${label}</b><small>${sub}</small><span class="tile-check"></span></button>`;
    const seg = (key, vals, fmt) => `<div class="seg-row">${vals.map((v) => `<button class="${s[key] === v ? 'on' : ''}" data-act="su" data-k="${key}" data-v="${v}">${fmt(v)}</button>`).join('')}</div>`;
    const p = planFor(s.place, s.goal, s.split);
    const cs = charSlots(), me = cs[activeCharSlot(cs)], mine = me && !s.skipChar;
    const reveal = ui.suPlanKey !== p.key; ui.suPlanKey = p.key;
    const sore = JOINTS.filter((j) => s.joints[j.id]).map((j) => j.name.toLowerCase());
    app.innerHTML = `
      <div class="setup su2">
        <div class="su-hero"><img class="setup-icon" src="icons/icon-192.png" alt=""><div><h1>Build your plan</h1><p class="sub">A few quick picks. You can change any of it later in Settings, and sore joints and gender on the Body page. Everything stays on this phone.</p></div></div>

        <section class="su-step ${s.name ? 'done' : ''}"><div class="su-h"><span class="su-n">1</span>What should we call you?</div>
          <input id="su-name" class="text-in" value="${esc(s.name)}" placeholder="First name" autocomplete="given-name"></section>

        <section class="su-step ${s.sex ? 'done' : ''}"><div class="su-h"><span class="su-n">2</span>Which fits you best?</div>
          <div class="su-sub" style="margin-top:-4px">For your calorie and strength estimates, and your starting figure.</div>
          <div class="who" role="radiogroup" aria-label="Which fits you best?">${WHO.map(([k, n]) => `<button class="${s.sex === k ? 'on' : ''}" data-act="su" data-k="sex" data-v="${k}" role="radio" aria-checked="${s.sex === k}">${n}</button>`).join('')}</div></section>

        <section class="su-step done"><div class="su-h"><span class="su-n">3</span>Where do you train?</div>
          <div class="tiles two">${tile('place', 'home', SU_IC.home, 'At home', 'Dumbbells and bodyweight')}${tile('place', 'gym', SU_IC.gym, 'At a gym', 'Racks, cables, machines')}</div>
          <div class="su-sub">${s.place === 'gym' ? 'Here’s what most gyms have. Tap off anything yours doesn’t, or tap on what it does.' : 'What do you have at home? Tap everything you own.'}</div>
          ${eqGrid(s.eq, 'sueq')}
          ${s.place === 'home' && s.eq.dumbbell ? `<div class="su-sub">Which dumbbells do you have? Tap each pair (lb)</div>${dbGrid(s.dumbbells, 'sudb')}` : ''}</section>

        <section class="su-step done"><div class="su-h"><span class="su-n">4</span>What’s the goal?</div>
          <div class="tiles two">${tile('goal', 'strength', SU_IC.flame, 'Get stronger', 'Heavier weights, longer rests', 'g-strength')}${tile('goal', 'tone', SU_IC.bolt, 'Tone and lean out', 'More reps, short rests', 'g-tone')}</div></section>

        <section class="su-step done"><div class="su-h"><span class="su-n">5</span>How should the week rotate?</div>
          ${Object.keys(SPLITS).map((k) => `<button class="split-row ${s.split === k ? 'on' : ''}" data-act="su" data-k="split" data-v="${k}"><span class="tile-check"></span><b>${SPLITS[k].name}</b>${SPLITS[k].why ? `<small class="split-why">${esc(SPLITS[k].why)}</small>` : ''}
            <span class="day-pills">${SPLITS[k].order.map((d, i) => `<span>${i + 1}. ${esc(DAYS[d].name)}</span>`).join('')}</span></button>`).join('')}</section>

        <section class="su-step done"><div class="su-h"><span class="su-n">6</span>How long per workout?</div>
          ${seg('minutes', [30, 40, 45, 60, 75], (m) => m + '<small> min</small>')}</section>

        <section class="su-step done"><div class="su-h"><span class="su-n">7</span>Anything sore?</div>
          <div class="su-sub" style="margin-top:-4px">Tap a joint to protect it. Lifts that strain it are left out.</div>
          <div class="chips">${JOINTS.map((j) => `<button class="chip ${s.joints[j.id] ? 'warn on-warn' : ''}" data-act="sujoint" data-k="${j.id}">${j.name}</button>`).join('')}</div></section>

        <section class="su-step done"><div class="su-h"><span class="su-n">8</span>Daily step goal</div>
          ${seg('stepGoal', [6000, 8000, 10000, 12000], (n) => (n / 1000) + 'k')}<div class="sub" style="margin-top:8px">You can turn the step counter off later in Settings.</div></section>

        <section class="su-step ${Object.values(s.addons).some(Boolean) ? 'done' : ''}"><div class="su-h"><span class="su-n">9</span>Add-ons <span class="lbl-sub">Optional</span></div>
          <div class="su-sub" style="margin-top:-4px">Stack a method on top of your plan. Turn it off any time.</div>
          ${addonCards(s.addons, 'suaddon')}</section>

        <section class="su-step ${mine || s.skipChar ? 'done' : ''}"><div class="su-h"><span class="su-n">10</span>Make your character <span class="lbl-sub">Optional</span></div>
          <div class="su-char">${mine ? (me.thumb ? `<img src="${me.thumb}" alt="Your character">` : SU_PERSON) : s.skipChar ? `<span class="fig-prev" data-prev="${basicFig(s.sex)}"></span>` : SU_PERSON}<div><p>${mine ? 'Looking good. This is who shows you every exercise.' : s.skipChar ? `${me ? 'Your character is saved for later.' : 'Skipped.'} You’ll start with the ${BASIC_NAME[basicFig(s.sex)]}. ${me ? 'Switch' : 'Make your own'} any time in Settings.` : 'Build, hair, skin, eyes, even your own face. They’ll show you how to do every exercise.'}</p>
          <button class="${mine || s.skipChar ? 'btn-quiet' : 'btn-char'}" data-act="${me && s.skipChar ? 'suunskip' : 'suchar'}">${mine ? 'Change it' : s.skipChar ? (me ? 'Use my character' : 'Make one instead') : 'Make my character'}</button></div></div>
          ${s.skipChar ? '' : `<button class="su-skip" data-act="suskip">${mine ? 'Use the ' + BASIC_NAME[basicFig(s.sex)] + ' instead' : 'Skip for now'}</button>`}</section>

        ${planCard(p, { reveal, addons: s.addons, tags: [s.minutes + ' min', s.place === 'home' ? 'Home' : 'Gym', sore.length ? 'Protecting ' + sore.join(', ') : '', s.stepGoal ? (s.stepGoal / 1000) + 'k steps' : ''] })}
        <button class="btn-plan" style="--c1:${p.c1};--c2:${p.c2}" data-act="sustart">Start ${esc(p.name)}</button>
        ${localStorage.getItem('gfj.lastErased') ? '<button class="btn-link" data-act="unerase">Undo: bring back what you erased</button>' : ''}
      </div>`;
    startFigPrev();
  }

  // ---------------- today: preview ----------------
  function ensurePlan() {
    const day = ui.planDay || E.nextDayType();
    if (!ui.plan || ui.plan.day !== day) ui.plan = E.generate(day);
    return ui.plan;
  }
  function curPlan() { return E.S.current || ensurePlan(); }
  function blockBar(week) {
    return `<div class="blockbar">${WEEKS.map((w, i) => `<i data-w="${i}" class="${i < week ? 'past' : i === week ? 'now' : ''}"></i>`).join('')}</div>
      <div class="blocklabels">${WEEKS.map((w, i) => `<span data-w="${i}" class="${i === week ? 'now' : ''}">${w.name}</span>`).join('')}</div>`;
  }
  // Tap the week bar: pick any week of the block, then Change.
  const WEEK_FEEL = { Base: 'Smooth reps, 2 left in you.', Build: 'More work, 2 left in you.', Strength: 'Heaviest week, 1 left in you.', Deload: 'Easy week to recover.' };
  function weekSheet() {
    const now = E.blockInfo(new Date());
    const pick = ui.weekPick;
    const same = pick === now.week;
    const from = fmtDate(E.nextWeekStart(), { weekday: 'short', month: 'short', day: 'numeric' });
    const then = pick === 3 ? `A new block starts ${from}.` : `${WEEKS[pick + 1].name} starts ${from}.`;
    const html = `<h3>Which week are you on?</h3><p>Block ${now.block + 1}. Pick any week and the plan carries on from there.</p>
      <div class="wk-list" role="radiogroup" aria-label="Week of the block">${WEEKS.map((w, i) => { const s = E.schemeFor(i); return `<button class="wk ${i === pick ? 'on' : ''}" data-act="weekpick" data-k="${i}" role="radio" aria-checked="${i === pick}">
        <span class="wk-n">${i + 1}</span><span class="wk-m"><b>${w.name}${i === now.week ? '<em>Now</em>' : ''}</b><small>${i === 3 ? s.sets + ' sets' : 'Sets'} of ${s.reps.big} on big lifts<br>${WEEK_FEEL[w.name]}</small></span><span class="wk-dot"></span></button>`; }).join('')}</div>
      <div class="wk-then">${then}${E.S.current ? ' The workout you have open stays as it is.' : ''}</div>
      <button class="btn-main" data-act="weekset" ${same ? 'disabled' : ''}>${same ? 'You’re on ' + WEEKS[pick].name : 'Change to ' + WEEKS[pick].name}</button>`;
    const open = overlay.querySelector('.sheet.wk-sheet');
    if (open) { open.innerHTML = '<div class="grab"></div>' + html; return; } // no slide-in again on each tap
    sheet(html);
    overlay.querySelector('.sheet').classList.add('wk-sheet');
  }
  function addonBanner(plan) {
    if (!plan.addon || plan.addon.id !== 'bench') return '';
    const a = ADDONS.bench, sp = E.S.sticking && E.S.sticking.where;
    const bm = plan.items.find((it) => it.addon === 'bench' && (it.heavy || it.speed)), bn = bm ? bm.sets.filter((x) => !x.warm) : [];
    const bs = bn.length ? bn.length + '×' + (bn[0].tr || bn[0].r) : '';
    const kind = plan.schemeName === 'Deload' ? 'Deload: easy bench, recover' : plan.addon.speed ? 'Speed day: light and explosive' + (bs && ', ' + bs) : 'Heavy day' + (bs && ': ' + bs + ' bench');
    const wk = sp ? 'Weak point: ' + { bottom: 'off the chest', mid: 'mid-range', top: 'lockout' }[sp] : 'Log a heavy set, then tell it where the bar slowed down';
    return `<div class="addon-banner" style="--a1:${a.c1};--a2:${a.c2}"><span class="ad-ic">${SU_IC.bench}</span><span><b>${esc(a.name)} · ${esc(kind)}</b><small>${esc(wk)}</small></span></div>`;
  }
  // After more than a week off: one suggestion, one tap (engine: comeback).
  function backCard(plan) {
    const c = E.comeback();
    if (!c) {
      const z = E.easing();
      return z && plan.schemeName !== 'Deload' ? `<div class="ease-note"><b>Easing back in.</b> Workout ${z.of - z.left + 1} of ${z.of}: one less set per lift${z.scale < 1 ? ', a bit lighter' : ', nothing harder than last time'}.</div>` : '';
    }
    const off = c.days < 14 ? c.days + ' days' : c.days < 60 ? Math.floor(c.days / 7) + ' weeks' : Math.floor(c.days / 30) + ' months';
    const where = c.long ? `Start ${c.rested ? 'a new' : 'this'} block at Base, with weights about ${Math.round((1 - c.scale) * 100)}% lighter.` : c.rested ? 'Your time off counts as the easy Deload week, so a new block starts at Base.' : `Pick up at ${c.name}${c.name === c.was ? ', right where you left off' : ', the next week in your plan'}.`;
    return `<div class="back-card"><h2>Welcome back</h2><p><b>${off} off.</b> ${c.long ? 'It comes back much faster than it took to build.' : 'You’ve kept nearly all your strength.'} ${where}</p>
      <p>Your first ${c.workouts} workouts have one less set per lift, so you’re not too sore.${Object.keys(ADDONS).filter((k) => k !== 'climb' && E.S.addons && E.S.addons[k] && !E.addonBlocked(k)).map((k) => ` ${esc(ADDONS[k].name)} eases back in the same way.`).join('')}</p>
      <button class="btn-main" data-act="backgo">${c.long || c.rested ? 'Start at Base' : 'Pick up at ' + c.name}</button>
      <div class="back-row"><button class="btn-link" data-act="backskip">Keep my plan as is</button><button class="btn-link" data-act="backwhy">Why?</button></div></div>`;
  }
  function avoidNote(day) {
    const av = E.avoidedFor(day);
    if (!av.length) return '';
    const names = av.slice(0, 6).map((a) => a.ex.name.toLowerCase());
    const joints = [...new Set(av.map((a) => (a.why.startsWith('joint:') ? a.why.slice(6) : null)).filter(Boolean))];
    const jn = joints.map((j) => JOINTS.find((x) => x.id === j).name.toLowerCase());
    return `<div class="avoid"><b>Protecting your ${jn.length ? jn.join(' and ') : 'joints'}.</b> Skipping ${esc(names.join(', '))}${av.length > 6 ? ' and more' : ''}.</div>`;
  }
  function stepCard() {
    const goal = E.S.profile.stepGoal;
    if (!goal) return '';
    const n = E.S.steps[todayKey()] || 0;
    return `<div class="card steps"><div class="steps-top"><span>Steps today</span><span class="sub">${Math.round(Math.min(100, (n / goal) * 100))}% of ${goal.toLocaleString()}</span></div>
      <div class="track"><div class="fill ${n >= goal ? 'met' : ''}" style="width:${Math.min(100, (n / goal) * 100)}%"></div></div>
      <div class="steps-in"><input inputmode="numeric" id="steps-in" value="${n || ''}" placeholder="Type today’s steps" aria-label="Steps today"></div></div>`;
  }
  function renderPreview() {
    const plan = ensurePlan();
    const day = DAYS[plan.day];
    const order = [...new Set(E.order())];
    const nm = E.S.profile.name;
    app.innerHTML = `
      <div class="top top-home"><div>
        <div class="kicker">${nm ? esc(nm) + ', ' : ''}${fmtDate(new Date(), { weekday: 'long', month: 'long', day: 'numeric' })}</div>
        <h1 class="day-title">${esc(day.name)}</h1>
      </div><div class="top-side">${planPill(myPlan())}<button class="lib-btn" data-act="openlib" aria-label="All exercises"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10"/></svg><span>Exercises</span></button></div></div>
      <div class="block-box" data-act="weeksheet" role="button" tabindex="0" aria-label="Week ${plan.week + 1} of 4, ${plan.schemeName}. Change week"><div class="block-top"><span class="wk-now">Block ${plan.block + 1} · Week ${plan.week + 1} of 4<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5"/></svg></span><span>~${plan.estMin} min · ${plan.items.length} exercises${day.circuit ? ' · circuit' : ''}${E.climbState() === 'due' ? '<br>+ 30 min climbing' : ''}</span></div>
      ${blockBar(plan.week)}</div>
      ${backCard(plan)}
      ${addonBanner(plan)}
      ${avoidNote(plan.day)}
      ${stepCard()}
      ${order.length > 1 ? dayPicker(order, plan.day) : ''}
      ${plan.items.map((it, i) => previewCard(it, i)).join('')}
      ${climbCard()}
      ${E.comeback() ? '' /* answer the welcome-back card first */ : '<div class="cta-dock"><button class="btn-main" data-act="start">Start workout</button></div>'}`;
  }
  const ROLE = { heavy: 'Heavy', speed: 'Speed', weak: 'Weak point', size: 'Size' };
  const roleTag = (it) => (it.addon && ROLE[it.role] ? `<span class="role-tag">${it.deload ? 'Easy' : ROLE[it.role]}</span> ` : '');
  // v4.4: the day picker. Equal cards, each with when you last did that day, so you know which one is next.
  function lastDoneOf(day) {
    for (let k = E.S.history.length - 1; k >= 0; k--) if (E.S.history[k].day === day) return new Date(E.S.history[k].date);
    return null;
  }
  function agoText(d) {
    if (!d) return 'Not done yet';
    const t0 = new Date(); t0.setHours(0, 0, 0, 0); const d0 = new Date(d); d0.setHours(0, 0, 0, 0);
    const n = Math.round((t0 - d0) / 864e5);
    return n <= 0 ? 'Done today' : n === 1 ? 'Last: yesterday' : 'Last: ' + fmtDate(d, { month: 'short', day: 'numeric' });
  }
  function dayPicker(order, cur) {
    const next = E.nextDayType ? E.nextDayType() : null;
    return `<div class="day-pick" style="--n:${order.length}" role="group" aria-label="Pick today’s workout">${order.map((k) => { const d = lastDoneOf(k); return `<button class="dp ${cur === k ? 'on' : ''}" data-act="pickday" data-k="${k}" aria-pressed="${cur === k}">
      ${k === next ? '<span class="dp-next">Up next</span>' : ''}<b>${esc(DAYS[k].name)}</b><small>${esc(agoText(d))}</small></button>`; }).join('')}</div>`;
  }
  function previewCard(it, i) {
    const ex = E.exInfo(it.ex);
    const note = E.S.notes[it.ex];
    return `<div class="ex" data-i="${i}" data-key="ex-${it.ex}"><div class="ex-swipe"><button class="sw-rep" data-act="detailv" data-i="${i}" data-v="replace">⇄<span>Replace</span></button><button class="sw-skip" data-act="rmex" data-i="${i}">−<span>Skip</span></button></div><div class="ex-head">
      <button class="ex-open" data-act="detail" data-i="${i}">${thumb(it.ex)}
        <span class="ex-main"><span class="ex-name">${esc(ex.name)}</span>
        <span class="ex-meta">${roleTag(it)}${setLine(ex, it)}${it.first ? ' <span class="first">New lift: start light</span>' : ''}${it.maxed ? ' <span class="first">' + (E.machineList(ex) ? 'Machine maxed out' : 'Ready for heavier weights') + '</span>' : ''}</span></span></button>
      <button class="ex-more" data-act="exmenu" data-i="${i}" aria-label="Options for ${esc(ex.name)}">⋯</button>
    </div>${note ? `<div class="ex-note"><span>📝</span><span>${esc(note)}</span></div>` : ''}</div>`;
  }


  // ---------------- v4.16 Climb Time: the card, and the full-screen finger board and climbing timer ----------------
  const climbLogged = (date) => E.S.climbs.filter((c) => dkey(new Date(c.date)) === dkey(new Date(date)));
  function climbCard() {
    const st = E.climbState(), a = ADDONS.climb;
    if (st === 'off') return '';
    const head = (t, s) => `<div class="cl-top"><span class="ad-ic">${SU_IC.climb}</span><span><b>${t}</b><small>${s}</small></span></div>`;
    const wrap = (h, cls) => `<div class="cl-card ${cls || ''}" data-key="climb" style="--a1:${a.c1};--a2:${a.c2}">${h}</div>`;
    if (st === 'open') return wrap(head(E.S.climb.phase === 'finger' ? 'Finger warm-up paused' : 'Climbing paused', E.S.climb.phase === 'finger' ? 'Pick up where you stopped.' : mmss((E.climbLen() - E.climbMs()) / 1000) + ' left') + `<button class="btn-main" data-act="climbopen">Keep going</button><button class="btn-link" data-act="climbstop">End it here</button>`);
    if (st === 'done') return wrap(head(`Climbed ${E.climbedToday().mins} min`, 'Nice. Your next gym day is lifting only.'), 'quiet');
    if (st === 'skip') return wrap(head('Climbing skipped today', 'It’s back in two gym days.') + '<button class="btn-link" data-act="climbskip" data-v="0">Undo</button>', 'quiet');
    if (st === 'rest') return wrap(head('No climbing today', 'It’s on your next gym day.') + '<button class="btn-link" data-act="climbgo">Climb today anyway</button>', 'quiet');
    const sore = ['elbow', 'wrist', 'shoulder'].filter((j) => E.S.joints[j] === 'sore').map((j) => JOINTS.find((x) => x.id === j).name.toLowerCase()), no = E.addonBlocked('climb');
    return wrap(head('Climb after your last lift', '5 min finger warm-up, then 25 min climbing') + (no ? `<p class="cl-warn">${esc(no)}</p>` : sore.length ? `<p class="cl-warn">Your ${esc(sore.join(' and '))} are marked sore. Go lighter on the board, keep a slight bend in your arms, and stop if it hurts.</p>` : '')
      + `<button class="btn-main" data-act="climbgo">Start finger warm-up</button><div class="back-row"><button class="btn-link" data-act="climbskip" data-v="1">Skip today</button><button class="btn-link" data-act="climbinfo">Why this way?</button></div>`);
  }
  let clEl = null, clStep = -1, clFig = '';
  function openClimb() {
    if (!E.S.climb) return;
    if (ui.detail) closeDetail();
    E.climbLook(true); unlockAudio(); keepAwake(); timerEl.innerHTML = ''; app.classList.remove('has-timer');
    if (!clEl) { clEl = document.createElement('div'); clEl.id = 'climb'; clEl.setAttribute('role', 'dialog'); clEl.setAttribute('aria-modal', 'true'); clEl.setAttribute('aria-label', 'Climb Time'); document.body.append(clEl); document.documentElement.style.overflow = 'hidden'; }
    clFig = ''; clStep = -1; drawClimb();
  }
  function hideClimb() { if (clEl) { clEl.remove(); clEl = null; document.documentElement.style.overflow = ''; } render(); }
  function drawClimb() { // the frame; climbTick fills in the numbers
    const c = E.S.climb, finger = c.phase === 'finger', want = finger ? 'finger_hang' : 'boulder_climb';
    if (clFig !== want) {
      clEl.innerHTML = '<div class="cl-stage"></div><button class="dv-x cl-x" data-act="climbhide" aria-label="Pause and go back"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button><div class="cl-panel"></div>';
      clFig = want; if (window.Figure3D) Figure3D.mount(clEl.querySelector('.cl-stage'), want);
    }
    const over = E.climbMs() >= E.climbLen();
    clEl.querySelector('.cl-panel').innerHTML = `<div class="cl-step" aria-live="polite"></div><div class="cl-time"></div><div class="cl-how"></div>${finger ? `<div class="cl-dots">${'<i></i>'.repeat(8)}</div>` : '<div class="cl-bar"><i></i></div>'}
      ${over ? (finger ? '<button class="btn-main" data-act="climbphase">Start climbing, 25 min</button>' : '<button class="btn-main" data-act="climbstop">Done</button><button class="btn-link" data-act="climbmore">5 more minutes</button>')
        : `<div class="cl-btns"><button class="btn-quiet" data-act="climbpause">${c.pausedAt ? 'Resume' : 'Pause'}</button><button class="btn-quiet" data-act="${finger ? 'climbphase' : 'climbstop'}">${finger ? 'Skip to climbing' : 'End early'}</button></div>`}`;
    clEl.dataset.over = over ? 1 : ''; clStep = -1; climbTick();
  }
  function climbTone(f, n) { // short cues: high = pull, low = let go
    if (!audioCtx || audioCtx.state !== 'running') return;
    for (let i = 0; i < (n || 1); i++) { const o = audioCtx.createOscillator(), g = audioCtx.createGain(), at = audioCtx.currentTime + i * 0.2; o.frequency.value = f; o.connect(g); g.connect(audioCtx.destination); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.4, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.16); o.start(at); o.stop(at + 0.18); }
  }
  const setT = (el, t) => { if (el && el.textContent !== t) el.textContent = t; };
  function climbTick() {
    const c = E.S && E.S.climb; if (!c || !clEl) return;
    Figure.defs.boulder_climb.still = !!c.pausedAt;
    const ms = E.climbMs(), len = E.climbLen(), over = ms >= len, q = (s) => clEl.querySelector(s), hang = Figure.defs.finger_hang;
    if (over && !clEl.dataset.over) { if (c.phase === 'finger') { c.fingers = true; E.save(); } drawClimb(); if (ms - len < 30000) beep(); return; }
    if (c.phase === 'finger') {
      let t = ms / 1000, i = 0; while (i < FINGERS.length - 1 && t >= FINGERS[i].secs) t -= FINGERS[i++].secs;
      const s = FINGERS[i];
      if (over) { hang.on = 0; setT(q('.cl-step'), 'Fingers are warm'); setT(q('.cl-time'), 'Go climb'); setT(q('.cl-how'), 'Walk to the wall, then start the timer.'); clEl.classList.remove('pull'); clEl.querySelectorAll('.cl-dots i').forEach((d) => (d.className = 'on')); return; }
      setT(q('.cl-time'), String(Math.max(1, Math.ceil(s.secs - t))));
      if (i !== clStep) {
        const first = clStep < 0; clStep = i; hang.on = s.pull && !c.pausedAt ? 1 : 0;
        setT(q('.cl-step'), s.pull ? 'Pull ' + s.pull + ' of 8: ' + s.name.toLowerCase() : s.name); setT(q('.cl-how'), s.pull ? s.how + ' About 4 out of 10 effort.' : s.how);
        clEl.classList.toggle('pull', !!s.pull); clEl.querySelectorAll('.cl-dots i').forEach((d, k) => (d.className = k + 1 < (s.pull || s.rest + 1 || 0) ? 'on' : k + 1 === s.pull ? 'now' : ''));
        if (!first && !c.pausedAt) { climbTone(s.pull ? 1180 : 620, s.pull ? 2 : 1); if (navigator.vibrate) navigator.vibrate(s.pull ? [120, 60, 120] : 160); }
      }
    } else {
      clEl.classList.remove('pull');
      const left = (len - ms) / 1000, m = ms / 60000;
      setT(q('.cl-time'), over ? 'Time' : mmss(Math.ceil(left))); q('.cl-bar i').style.transform = `scaleX(${Math.min(1, ms / len).toFixed(4)})`;
      setT(q('.cl-step'), c.pausedAt ? 'Paused' : over ? c.mins + ' minutes done' : m < 5 ? 'Easy climbs first' : left < 180 ? 'Last few minutes' : 'Climb');
      setT(q('.cl-how'), over ? 'Shake out your hands and forearms.' : m < 5 ? 'Big holds, well below your limit.' : left < 180 ? 'Finish on something easy.' : 'Rest a minute or two between climbs. Stop if a finger or elbow hurts.');
    }
  }

  // ---------------- today: session ----------------
  function renderSession() {
    const c = E.S.current;
    const day = DAYS[c.day];
    const allDone = c.items.every((it) => it.sets.every((s) => s.done || s.warm));
    app.innerHTML = `
      <div class="top"><div>
        <button class="kicker wk-now" data-act="weeksheet" aria-label="${E.schemeFor(c.week).name} week. Change week">${E.schemeFor(c.week).name} week<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5"/></svg></button>
        <h1 class="day-title">${esc(day.name)}</h1>
      </div><div class="top-r top-run"><button class="lib-btn" data-act="openlib" aria-label="All exercises"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10"/></svg><span>Exercises</span></button><div class="elapsed" id="elapsed">${mmss(E.workoutMs() / 1000)}</div></div></div>
      <div id="pace">${paceBar()}</div>
      ${c.items.map((it, i) => sessionCard(it, i)).join('')}
      <button class="btn-quiet" data-act="addex">Add an exercise</button>
      ${climbCard()}
      <button class="${allDone ? 'btn-main' : 'btn-quiet'}" data-act="finish">Finish workout</button>
      <button class="btn-quiet btn-danger" data-act="discard">Discard workout</button>`;
  }
  // v4.1: running behind? Say so and offer to trim. Nothing is cut unless you tap it.
  function paceInfo() {
    const t = E.timeCheck(), c = E.S.current;
    if (!t || !t.left || t.over <= 5 || t.gone > 240 || (c.paceOk != null && t.over < c.paceOk + 10)) return null;
    return t;
  }
  function paceBar() {
    const t = paceInfo();
    return t ? `<button class="pace" data-act="pacesheet"><span><b>On pace for ${t.total} min</b><small>${t.over} over your ${E.S.settings.minutes}</small></span><em>Options</em></button>` : '';
  }
  function paceSheet() {
    const t = E.timeCheck(), o = E.trimOptions();
    sheet(`<h3>On pace for ${t.total} min</h3><p>That’s ${t.over} over your ${E.S.settings.minutes}. Starting each set when the rest timer ends keeps it from growing.</p>
      <div class="wk-list">${o.sets.length ? `<button class="wk" data-act="pacetrim"><span class="wk-m"><b>Do one less set of each</b><small>${o.sets.length} exercise${o.sets.length > 1 ? 's' : ''} left to trim</small></span><span class="pace-save">−${o.save} min</span></button>` : ''}
      ${o.last ? `<button class="wk" data-act="paceskip" data-i="${o.last.i}" data-id="${o.last.ex}"><span class="wk-m"><b>Skip ${esc(E.exInfo(o.last.ex).name.toLowerCase())}</b><small>Last one you haven’t started</small></span><span class="pace-save">−${o.last.save} min</span></button>` : ''}</div>
      <button class="btn-main" data-act="paceok">Keep the full workout</button>`);
  }
  // ---- v4.7: saved characters (up to 3). Read straight from localStorage so Settings draws without loading the builder.
  function charSlots() {
    let a = null; try { a = JSON.parse(localStorage.getItem('gfj.chars') || 'null'); } catch (e) {}
    if (!Array.isArray(a)) { let c = null; try { c = JSON.parse(localStorage.getItem('gfj.char') || 'null'); } catch (e) {} a = [c ? Object.assign(c, { slot: 0 }) : null, null, null]; }
    while (a.length < 3) a.push(null); return a.slice(0, 3);
  }
  function activeCharSlot(a) { let c = null; try { c = JSON.parse(localStorage.getItem('gfj.char') || 'null'); } catch (e) {} return c ? (c.slot != null ? c.slot : 0) : -1; }
  const charChanged = (msg) => { if (ui.setup) ui.setup.skipChar = false; if (window.Figure3D) { Figure3D.reloadCustom && Figure3D.reloadCustom(); Figure3D.setStyle(localStorage.getItem('gfj.char') ? 'custom' : 'jake3d'); } render(); msg && toast(msg); };
  // all 3 slots full: pick which one goes, by picture and name
  function replaceSheet(act, text) {
    const a = charSlots(), used = activeCharSlot(a), on = window.Figure3D && Figure3D.style && Figure3D.style() === 'custom';
    sheet(`<h3>Replace which character?</h3><p>${text}</p><div class="rep-pick">${a.map((c, i) => `<button class="rep-opt" data-act="${act}" data-i="${i}">${c.thumb ? `<img src="${c.thumb}" alt="">` : '<span class="rep-ph"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.6"/><path d="M5 20c.8-4 3.6-6 7-6s6.2 2 7 6"/></svg></span>'}<b>${c.name ? esc(c.name) : 'Character ' + (i + 1)}</b><small>${on && used === i ? 'In use now' : c.kind === 'file' ? '3D file' : c.sex === 'female' ? 'Female' : 'Male'}</small></button>`).join('')}</div><button class="btn-quiet" data-act="close">Keep them all</button>`);
  }
  function openBuilder(el, opts) {
    if (el._opening) return; el._opening = true;
    import('./custom/builder.js?v=15').then((B) => B.open(Object.assign({
      onSave: (c) => charChanged(E.S ? 'Saved as character ' + ((c && c.slot) + 1) : 'Your character is ready'),
      onClose: () => { el._opening = false; },
    }, opts))).catch(() => { el._opening = false; toast('Could not open the builder. Check your connection.'); });
  }

  // ---- your machine's weights ----
  const isPulldown = (e) => /pull-?down/i.test(e.name) && !/straight.?arm/i.test(e.name);
  const machineText = (L) => fmtW(L[0]) + ' to ' + fmtW(L[L.length - 1]) + ' lb';
  const parseWeights = (txt) => [...new Set((txt.match(/\d+(\.\d+)?/g) || []).map(Number).filter((x) => x > 0 && x <= 1000))].sort((a, b) => a - b).slice(0, 200);
  function stackList(lo, step, hi) {
    const out = [];
    if (!(lo > 0 && step > 0 && hi >= lo && hi <= 1000)) return out;
    for (let w = lo; w < hi - 0.01 && out.length < 199; w += step) out.push(+w.toFixed(1));
    return out.concat(hi);
  }
  function machineScopes(ex) {
    const all = Object.values(E.EX).filter(E.canMachine), out = [{ k: 'one', n: 'This exercise', ids: [ex.id] }];
    if (isPulldown(ex)) out.push({ k: 'pd', n: 'All pulldowns', ids: [...new Set(all.filter(isPulldown).map((e) => e.id).concat(ex.id))] });
    if (ex.eq.includes('cable')) out.push({ k: 'all', n: 'All cables', ids: all.filter((e) => e.eq.includes('cable')).map((e) => e.id) });
    return out;
  }
  // Every cable lift at once: Settings > Equipment > Cable machine, or one tap when your logged weights give the steps away.
  const CABLE_TOP = { 10: 200, 11: 198, 12.5: 200, 15: 300 };
  const cableLifts = () => Object.values(E.EX).filter((e) => e.eq.includes('cable') && E.canMachine(e));
  function cableNow() { // the list every cable lift shares, null = 5 lb steps, 'mixed' = some have their own
    const a = cableLifts().map((e) => JSON.stringify(E.machineList(e)));
    return a.every((x) => x === a[0]) ? JSON.parse(a[0] || 'null') : 'mixed';
  }
  const evenStep = (L) => (Array.isArray(L) && L.length > 1 && L.every((w, k) => Math.abs(w - L[0] * (k + 1)) < 0.06) ? L[0] : null);
  function cableCard() {
    const L = cableNow(), st = L ? evenStep(L) : 5, own = L && !CABLE_TOP[st];
    return `<div class="lbl" style="margin:16px 4px 8px">Cable machine</div><div class="card"><div class="sub" style="margin-bottom:10px">How much does each plate add? Every cable lift will only use weights your machine has.</div>
      <div class="chips">${[5, 10, 11, 12.5, 15].map((k) => `<button class="chip ${st === k ? 'on' : ''}" data-act="cablestep" data-k="${k}">${k} lb</button>`).join('')}<button class="chip ${own ? 'on' : ''}" data-act="cableown">Other</button></div>
      ${L === 'mixed' ? '<div class="sub" style="margin-top:10px">Some lifts have their own weights. Picking one here changes them all.</div>' : L ? `<div class="rack-line" style="margin-top:12px"><b>${machineText(L)}</b><button class="btn-link" style="margin:0" data-act="cableown">Change</button></div><div class="sub">Using both sides? Log the weight on one side.</div>` : ''}</div>`;
  }
  function oddSteps() { // 22, 66 and 198 logged on cables: that stack goes up by 11
    const W = new Set(), add = (it) => { const x = E.exInfo(it.ex); if (x && x.eq && x.eq.includes('cable')) it.sets.forEach((s) => { if (s.w && s.done && !s.warm) W.add(s.w); }); };
    E.S.history.slice(-15).forEach((h) => h.entries.forEach(add)); if (E.S.current) E.S.current.items.forEach(add);
    for (const step of [11, 12.5]) { const hit = [...W].filter((w) => w % step === 0 && w % 5).sort((a, b) => a - b); if (hit.length > 1) return { step, hit }; }
    return null;
  }
  function machineLine(ex) {
    if (!E.canMachine(ex)) return '';
    const L = E.machineList(ex), odd = !L && ex.eq.includes('cable') ? oddSteps() : null;
    return `${odd ? `<div class="mach-tip"><span><b>Does your cable machine go up by ${odd.step} lb?</b> You’ve logged ${odd.hit.slice(0, 3).join(', ')} lb.</span><button class="chip on" data-act="cablestep" data-k="${odd.step}">Yes, use ${odd.step}s</button></div>` : ''}<button class="mach" data-act="machine" data-ex="${ex.id}"><span>${L ? 'Machine: ' + machineText(L) : 'Machine weights don’t match?'}</span><em>${L ? 'Change' : 'Set them'}</em></button>`;
  }
  function machineSheet(id, scope) {
    const ex = E.exInfo(id), L = E.machineList(ex), sc = machineScopes(ex);
    const list = L || (ex.eq.includes('legpress') ? stackList(50, 10, 600) : stackList(10, 10, 200)); // leg presses are plate-loaded and go much heavier
    const gaps = {}; list.slice(1).forEach((w, k) => { const g = +(w - list[k]).toFixed(1); gaps[g] = (gaps[g] || 0) + 1; });
    const step = Object.keys(gaps).sort((a, b) => gaps[b] - gaps[a])[0] || 10;
    ui.mach = { id, scope: scope || (sc.some((x) => x.k === 'pd') ? 'pd' : 'one') };
    const f = (i, n, v) => `<label>${n}<input id="mc-${i}" inputmode="decimal" value="${v}"></label>`;
    sheet(`<h3>Your machine’s weights</h3><p>The app will only use these. At the heaviest, it adds reps instead.</p>
      <div class="mc-f">${f('lo', 'Lightest', fmtW(list[0]))}${f('st', 'Goes up by', step)}${f('hi', 'Heaviest', fmtW(list[list.length - 1]))}</div>
      <div class="lbl">Weights (lb)</div><textarea id="mc-list" inputmode="text" rows="4">${list.map(fmtW).join(', ')}</textarea>
      <div class="sub" style="margin-top:6px">Uneven steps? Edit the list to match the stack.</div>
      ${sc.length > 1 ? `<div class="lbl">Use for</div><div class="seg seg${sc.length}">${sc.map((x) => `<button class="${x.k === ui.mach.scope ? 'on' : ''}" data-act="machscope" data-k="${x.k}">${x.n}</button>`).join('')}</div>` : ''}
      <button class="btn-main" data-act="machsave">Save weights</button>
      ${L ? '<button class="btn-quiet" data-act="machclear">Go back to 5 lb steps</button>' : ''}`);
  }
  function machineSave(list) {
    const ids = machineScopes(E.exInfo(ui.mach.id)).find((x) => x.k === ui.mach.scope).ids;
    E.setMachine(ids, list);
    if (!list && !E.S.current) ui.plan = null; // back to 5s: work today’s weights out again
    // today's unfinished sets move to the nearest weight the machine has
    if (list) for (const it of curPlan().items) if (ids.includes(it.ex)) for (const s of it.sets) if (!s.done) s.w = E.roundW(s.w, E.exInfo(it.ex));
    E.save(); closeSheet(); render();
    toast(list ? 'Saved: ' + machineText(list) : 'Back to 5 lb steps');
  }
  // A warm-up can be added until you finish a working set, one per exercise.
  // Jeremy Chest: Ryan's checklist before every bench set, and "where did it slow down?" after a heavy set
  function benchSetup(it) {
    return `<div class="bench-check"><div class="bc-h">${it.speed ? 'Speed day: same setup, move the bar fast' : 'Before every set'}</div>
      <div class="bc-steps">${['Leg drive: feet back, push yourself up the bench', 'Shoulder blades down and back', 'Lats on: pull the bar apart', 'Unrack: straighten your elbows, pull it over your chest'].map((t, k) => `<button class="bc-step" onclick="this.classList.toggle('on')"><i>${k + 1}</i>${esc(t)}</button>`).join('')}</div></div>`;
  }
  function stickAsk() {
    const cur = E.S.sticking && E.S.sticking.where;
    return `<div class="stick"><div class="bc-h">Where did the bar slow down?</div><div class="seg-row">${[['bottom', 'Off chest'], ['mid', 'Middle'], ['top', 'Lockout'], ['smooth', 'Smooth']].map(([k, l]) => `<button class="${(cur || 'smooth') === k && E.S.sticking ? 'on' : ''}" data-act="stick" data-k="${k}">${l}</button>`).join('')}</div></div>`;
  }
  // Asked on its own right after the last heavy set. It used to sit under the sets only, and answering "how many more" closed that page.
  const stickDue = (it) => it.addon === 'bench' && it.heavy && !it.deload && !(E.S.sticking && new Date(E.S.sticking.date) >= new Date(E.S.current.startedAt));
  function stickSheet(i) {
    sheet(`<h3>Where did the bar slow down?</h3><p>On your hardest rep. Your next chest day adds a lift for that spot.</p>
      ${[['bottom', 'Off the chest', 'The first few inches up'], ['mid', 'Middle', 'About halfway up'], ['top', 'Lockout', 'The last few inches'], ['smooth', 'Smooth', 'It never slowed down']].map(([k, l, d]) => `<button class="row-btn" data-act="stickpick" data-i="${i}" data-k="${k}"><span>${l}<small>${d}</small></span></button>`).join('')}
      <button class="btn-link" data-act="stickpick" data-i="${i}" data-k="">Skip</button>`);
  }
  function nextUp(i) { // done with this lift: back to the list, with the next one in view
    if (ui.detail) closeDetail(); else render();
    const next = document.querySelector(`.ex[data-i="${i + 1}"]`);
    if (next) setTimeout(() => next.scrollIntoView({ behavior: 'smooth', block: 'start' }), 280);
  }
  const canWarm = (it) => !it.sets.some((s) => s.warm || s.done);
  function addWarm(it) {
    if (!canWarm(it)) return;
    const ex = E.exInfo(it.ex), s0 = it.sets[0], lb = ex.unit === 'lb';
    const r = lb ? 10 : Math.max(1, Math.round(s0.r / 2));
    it.sets.unshift({ w: lb ? E.roundW(s0.w * 0.5, ex) : 0, r, tr: r, warm: true, done: false });
    it.open = true;
    E.save();
  }
  function setRows(it, i, live) {
    const ex = E.exInfo(it.ex);
    const unitLabel = (ex.unit === 'sec' ? 'sec' : ex.repWord || 'reps') + eachSide(ex);
    return `<div class="sets">
      <div class="set set-head ${live ? '' : 'nocheck'}"><span></span><span>${ex.unit === 'lb' ? (ex.side !== 'arm' && (E.ownedDumbbells(ex) || ex.eq.includes('dumbbell')) ? 'lb each' : 'lb') : ''}</span><span>${unitLabel}</span>${live ? '<span></span>' : ''}</div>
      ${it.sets.map((s, j) => `<div class="set-wrap">${it.sets.length > 1 ? `<button class="set-del" data-act="delset" data-i="${i}" data-j="${j}">Delete</button>` : ''}<div class="set ${s.done ? 'done' : ''} ${s.warm ? 'warm' : ''} ${live ? '' : 'nocheck'}">
        <div class="set-n">${s.warm ? 'W' : j + 1 - it.sets.slice(0, j).filter((x) => x.warm).length}</div>
        ${ex.unit === 'lb' ? `<div class="field"><button data-act="w" data-i="${i}" data-j="${j}" data-d="-1" aria-label="Less weight">−</button><input inputmode="decimal" data-f="w" data-i="${i}" data-j="${j}" value="${fmtW(s.w)}" aria-label="Weight"><button data-act="w" data-i="${i}" data-j="${j}" data-d="1" aria-label="More weight">+</button></div>` : `<div class="field bw">Bodyweight</div>`}
        <div class="field"><button data-act="r" data-i="${i}" data-j="${j}" data-d="-1" aria-label="Fewer ${unitLabel}">−</button><input inputmode="numeric" data-f="r" data-i="${i}" data-j="${j}" value="${s.r}" aria-label="${unitLabel}"><button data-act="r" data-i="${i}" data-j="${j}" data-d="1" aria-label="More ${unitLabel}">+</button></div>
        ${live ? `<button class="check" data-act="check" data-i="${i}" data-j="${j}" aria-label="${s.done ? 'Undo set' : 'Finish set'}">${CHECK}</button>` : ''}
      </div></div>`).join('')}
      <div class="set-actions">${canWarm(it) ? `<button class="ghost" data-act="addwarm" data-i="${i}">Add warm-up</button>` : ''}<button class="ghost" data-act="addset" data-i="${i}">Add set</button>${it.sets.length > 1 ? `<button class="ghost" data-act="rmset" data-i="${i}">Remove set</button>` : ''}</div>
    </div>`;
  }
  function sessionCard(it, i) {
    const ex = E.exInfo(it.ex);
    const done = it.sets.every((s) => s.done || s.warm);
    const work = it.sets.filter((s) => !s.warm), nDone = work.filter((s) => s.done).length; // warm-up sets don't count toward "x / y sets"
    return `<div class="ex ${done ? 'done' : ''}" data-i="${i}" data-key="ex-${it.ex}">
      <div class="ex-swipe"><button class="sw-rep" data-act="detailv" data-i="${i}" data-v="replace">⇄<span>Replace</span></button><button class="sw-skip" data-act="rmex" data-i="${i}">−<span>Skip</span></button></div><div class="ex-head">
        <button class="ex-open" data-act="detail" data-i="${i}">${thumb(it.ex)}
          <span class="ex-main"><span class="ex-name">${esc(ex.name)}</span>
          <span class="ex-meta">${roleTag(it)}${done ? '<span class="donechip">Done</span> ' : ''}${nDone} / ${work.length} sets</span></span></button>
        <button class="ex-more" data-act="exmenu" data-i="${i}" aria-label="Options for ${esc(ex.name)}">⋯</button>
      </div>
    </div>`;
  }

  // ---------------- exercise detail (photo, How-to, History, Replace, More) ----------------
  let flipTimer = null;
  function openDetail(i, view) {
    ui.detail = { i, view: view || 'main', tab: 0, q: '' };
    renderDetail();
  }
  function openLibrary() { ui.detail = { library: true, view: 'library', q: '', g: 'All' }; renderDetail(); }
  function libExercises() { return EXERCISES.concat(Object.values(E.S.custom || {})); }
  function renderLibrary(d) {
    const all = libExercises();
    const groups = ['All'].concat([...new Set(all.map((e) => e.group))]);
    const q = (d.q || '').toLowerCase();
    const list = all.filter((e) => (d.g === 'All' || e.group === d.g) && (!q || e.name.toLowerCase().includes(q) || e.group.toLowerCase().includes(q) || muscleLine(e.id).toLowerCase().includes(q)))
      .sort((a, b) => a.group.localeCompare(b.group) || a.name.localeCompare(b.name));
    const row = (e) => {
      const ses = E.sessionsFor(e.id);
      const last = ses[ses.length - 1];
      const ok = E.allowed(e);
      const lastTxt = last ? 'Last: ' + (e.unit === 'lb' ? fmtW(Math.max(...last.sets.map((x) => x.w))) + ' lb × ' + Math.max(...last.sets.map((x) => x.r)) : Math.max(...last.sets.map((x) => x.r)) + (e.unit === 'sec' ? ' sec' : ' reps')) + ', ' + fmtDate(last.date, { month: 'short', day: 'numeric' }) : 'Not done yet';
      return `<button class="rep-row lib-row" data-act="libopen" data-ex="${e.id}" data-key="lib-${e.id}">${thumb(e.id)}<span><b>${esc(e.name)}</b><small>${esc(muscleLine(e.id))}</small><small class="${last ? '' : 'dim'}">${lastTxt}</small></span>${ok ? '' : '<em class="lib-warn">Skipped for your joints</em>'}</button>`;
    };
    return `<div class="dv-bar"><button class="dv-x" data-act="dclose" aria-label="Close">${XICON}</button><span>Exercises</span><span style="width:40px"></span></div>
      <div class="dpad"><input class="text-in" id="lib-q" placeholder="Search ${all.length} exercises" value="${esc(d.q || '')}" autocomplete="off">
      <div class="chips lib-chips">${groups.map((g) => `<button class="chip ${d.g === g ? 'on' : ''}" data-act="libg" data-k="${esc(g)}">${esc(g)}</button>`).join('')}</div>
      ${list.length ? list.map(row).join('') : '<div class="empty">No exercises match.</div>'}</div>`;
  }
  function hideDetail() {
    document.body.classList.remove('noscroll');
    const el = $('#detail .detail');
    if (!el || el.classList.contains('closing')) return;
    el.classList.add('closing');
    setTimeout(() => { if (!ui.detail) detailEl.textContent = ''; }, 260);
  }
  function closeDetail() {
    ui.detail = null;
    render();
  }
  // What to aim for on every set: the reps, and how many you should still have in you when you stop.
  function goalBox(it, sch) {
    const ex = E.exInfo(it.ex), s = it.sets.find((x) => !x.warm) || it.sets[0], n = s.tr || s.r;
    const easy = sch.name === 'Deload' || it.deload, left = it.first && !easy ? 3 : it.rir != null ? it.rir : sch.rir;
    const sore = Object.keys(ex.stress || {}).some((j) => ex.stress[j] && E.S.joints[j] && E.S.joints[j] !== 'ok');
    let stop = `Stop with <b>${left} left</b>`, why = `You could still do ${left} more good rep${left === 1 ? '' : 's'}. Don’t go to failure.`;
    if (ex.unit === 'sec') { stop = 'Hold it <b>steady</b>'; why = 'Stop early if your form slips.'; }
    else if (ex.repWord) { stop = 'Walk <b>tall</b>'; why = 'Put the weight down before your grip or posture goes.'; }
    else if (it.speed) { stop = 'Move it <b>fast</b>'; why = 'Light on purpose. Stop the set if the bar slows down.'; }
    else if (easy) why = 'Easy on purpose, so your body can recover.';
    else if (it.first) why = 'New lift, so learn the move first.';
    else if (sore) why = 'Not to failure, and sooner if your sore joint hurts.';
    else if (ex.kind === 'iso' && left > 1) why = 'On your last set, go until 1 is left. Not to failure.';
    return `<div class="goal"><div class="goal-n"><b>${n}</b><span>${(ex.unit === 'sec' ? 'sec' : ex.repWord || 'reps') + eachSide(ex)}</span></div><div class="goal-t"><span>${stop}</span><small>${why}</small></div><button class="goal-i" data-act="failinfo" aria-label="Should I go to failure?">i</button></div>`;
  }
  function coachLine(it) {
    const plan = curPlan();
    const sch = E.schemeFor(plan.week);
    const tips = {
      Base: 'Smooth, controlled reps.',
      Build: 'A bit more work this week.',
      Strength: 'Your heaviest week.',
      Deload: 'Light and crisp, nothing hard.',
    };
    const sess = E.sessionsFor(it.ex);
    const last = sess[sess.length - 1];
    let reps = '→', weight = '→';
    if (last) {
      const lw = Math.max(...last.sets.map((s) => s.w || 0));
      const lr = Math.max(...last.sets.map((s) => s.r || 0));
      const s0 = it.sets.find((s) => !s.warm) || it.sets[0];
      weight = s0.w > lw ? '↑' : s0.w < lw ? '↓' : '→';
      reps = s0.r > lr ? '↑' : s0.r < lr ? '↓' : '→';
    }
    const ex = E.exInfo(it.ex);
    return `<div class="coach"><div class="coach-t">Week ${plan.week + 1} of 4: ${sch.name}</div><div class="coach-b">${tips[sch.name]}</div>
      ${goalBox(it, sch)}
      ${last ? `<div class="trend">${ex.unit !== 'sec' ? `<span>Reps <b class="t ${reps === '↑' ? 'up' : ''}">${reps}</b></span>` : ''}${ex.unit === 'lb' ? `<span>Weight <b class="t ${weight === '↑' ? 'up' : ''}">${weight}</b></span>` : ''}<span class="sub">vs last time</span></div>` : `<div class="trend"><span class="sub">First time. Pick a weight that feels easy and learn the move.</span></div>`}</div>`;
  }
  function libSummary(id) {
    const ex = E.exInfo(id), ses = E.sessionsFor(id), ok = E.allowed(ex);
    const last = ses[ses.length - 1];
    return `<div class="coach">${ok ? '' : '<div class="coach-t" style="color:var(--hurt)">Skipped right now to protect a sore joint</div>'}
      <div class="coach-b">${last ? `Done ${ses.length} time${ses.length > 1 ? 's' : ''}. Last on ${fmtDate(last.date, { month: 'short', day: 'numeric' })}: ${last.sets.map((x) => (ex.unit === 'lb' ? fmtW(x.w) + '×' + x.r : x.r + (ex.unit === 'sec' ? 's' : ''))).join(', ')}` : 'You haven’t done this one yet.'}</div>
      ${ex.unit === 'lb' && last ? `<div class="trend"><span class="sub">Best est. 1-rep max: ${Math.round(Math.max(...ses.map((x) => E.bestE1rm(x.sets))))} lb</span></div>` : ''}</div>`;
  }
  function renderDetail() {
    clearInterval(flipTimer);
    const d = ui.detail;
    if (!d || !E.S) { hideDetail(); return; }
    const plan = curPlan();
    if (d.view === 'library') {
      document.body.classList.add('noscroll');
      const prevL = $('#detail .detail');
      if (prevL && prevL.classList.contains('closing')) detailEl.textContent = '';
      detailEl.innerHTML = `<div class="detail" role="dialog" aria-modal="true" aria-label="Exercises"><div class="dv-body v-main" data-key="v-library">${renderLibrary(d)}</div></div>`;
      return;
    }
    const lib = d.lib || null;
    const it = lib ? { ex: lib, sets: [], rest: E.S.rest[lib] || 90 } : plan.items[d.i];
    if (!it) { ui.detail = null; hideDetail(); return; }
    document.body.classList.add('noscroll');
    const ex = E.exInfo(it.ex);
    const inf = info(it.ex);
    let body = '';
    const head = (title) => `<div class="dv-bar"><button class="dv-x" data-act="dview" data-v="main" aria-label="Back">${BACKICON}</button><span>${title}</span><span style="width:40px"></span></div>`;
    if (d.view === 'main') {
      const fig = window.Figure3D && Figure3D.has(it.ex) && !Figure3D.failed;
      body = `<div class="hero ${fig ? 'figbg' : ''}">${fig ? `<div class="hero-fig" data-keep data-fig="${it.ex}" data-key="fig-${it.ex}"></div>` : inf.img ? `<img id="hero-img" src="${imgSrc(it.ex, 0)}" alt="${esc(ex.name)}">` : `<div class="hero-none"><span>${esc(ex.group)}</span></div>`}
          <button class="dv-close" data-act="${lib ? 'libback' : 'dclose'}" aria-label="${lib ? 'Back to exercises' : 'Close'}">${lib ? BACKICON : XICON}</button>
          <div class="hero-foot"><h2 class="hero-name">${esc(ex.name)}</h2><button class="howto-btn" data-act="dview" data-v="howto">▶ How-to</button></div></div>
        <div class="dchips">
          ${lib ? '' : `<button class="dchip" data-act="restpick"><svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9.5 2.5h5"/></svg>${mmss(it.rest)}</button>`}
          <button class="dchip" data-act="dview" data-v="history"><svg viewBox="0 0 24 24"><path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1"/><path d="M3.5 4.5v4h4M12 8v4.5l3 2"/></svg>History</button>
          ${lib ? '' : `<button class="dchip" data-act="dview" data-v="replace"><svg viewBox="0 0 24 24"><path d="M4 8h14l-3.5-3.5M20 16H6l3.5 3.5"/></svg>Replace</button>
          <button class="dchip" data-act="dview" data-v="more"><svg viewBox="0 0 24 24"><circle cx="5.5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18.5" cy="12" r="1.3"/></svg>More</button>`}
        </div>
        <div class="dpad">
          <div class="muscle-line">${esc(muscleLine(it.ex))}</div>
          ${lib ? libSummary(it.ex) : coachLine(it)}
          ${E.S.notes[it.ex] ? `<div class="note-show">Your note: ${esc(E.S.notes[it.ex])}</div>` : ''}
          ${!lib && it.addon === 'bench' && (it.heavy || it.speed) ? benchSetup(it) : ''}
          ${lib ? '' : setRows(it, d.i, !!E.S.current)}
          ${!lib && E.S.current && it.addon === 'bench' && it.heavy && it.sets.some((x) => x.done && !x.warm) ? stickAsk() : ''}
          ${machineLine(ex)}
          ${!lib && E.S.current && it.left != null ? `<button class="mach" data-act="leftedit" data-i="${d.i}"><span>More sets you could do: ${it.left === 3 ? '3+' : it.left}</span><em>Change</em></button>` : ''}
          ${lib || E.S.current ? '' : '<div class="sub" style="margin-top:8px">Start the workout to check off sets.</div>'}
        </div>`;
    } else if (d.view === 'howto') {
      const tabs = ['Instructions', 'Target', 'Equipment'];
      const eqNames = ex.eq.length ? ex.eq.map((k) => (EQUIPMENT.find((e) => e.id === k) || { name: k }).name) : ['None. Just you.'];
      const pt = (window.Figure && Figure.defs && Figure.defs[it.ex] && Figure.defs[it.ex].target) || {}, ofPt = (v) => Object.keys(pt).filter((k) => pt[k] === v);
      const tm = { main: (inf.m.length ? inf.m : [ex.group]).concat(ofPt(1)), sec: inf.s.concat(ofPt(2)) };
      const xm = (window.Muscle3D && Muscle3D.EXTRA[it.ex]) || [[], []], tl = [(inf.m.length ? inf.m : [ex.group]).concat(xm[0]), inf.s.concat(xm[1])];
      body = `${head('How-to')}
        ${d.tab === 1 ? `<div class="howto-img figbg">${muscleBody(it.ex, tm.main, tm.sec)}</div>` : window.Figure3D && Figure3D.has(it.ex) && !Figure3D.failed ? `<div class="howto-img figbg"><div class="hero-fig" data-keep data-orbit data-fig="${it.ex}" data-key="figh-${it.ex}"></div><span class="spin-hint">⟲ Swipe to spin</span></div>` : inf.img ? `<div class="howto-img"><img id="hero-img" src="${imgSrc(it.ex, 0)}" alt=""></div>` : ''}
        <div class="dpad howto-pad"><h2 class="dv-title">${esc(ex.name)}</h2>
        <div class="seg seg3">${tabs.map((t, k) => `<button class="${d.tab === k ? 'on' : ''}" data-act="dtab" data-k="${k}">${t}</button>`).join('')}</div>
        <div class="howto-scroll">
        ${d.tab === 0 ? `<ol class="steps-list">${(inf.steps.length ? inf.steps : ['Move slowly and with control through the full range you can do without pain.']).map((s) => `<li>${esc(s)}</li>`).join('')}</ol>` : ''}
        ${d.tab === 1 ? `<div class="target"><div class="tlegend">${tl[0].every((m) => m === 'Other') ? '<span>This exercise was imported, so the app doesn’t know which muscles it works.</span>' : `<span><i class="lg p"></i>Main: ${esc(tl[0].map(cap).join(', '))}</span>`}${tl[1].length ? `<span><i class="lg s"></i>Also: ${esc(tl[1].map(cap).join(', '))}</span>` : ''}</div></div>` : ''}
        ${d.tab === 2 ? `<ul class="eq-list">${eqNames.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
        </div></div>`;
    } else if (d.view === 'history') {
      const sess = E.sessionsFor(it.ex).slice().reverse();
      const series = E.liftSeries(it.ex);
      const wSeries = series.map((p) => ({ date: p.date, v: p.top.w || p.top.r }));
      body = `${head(esc(ex.name))}<div class="dpad">
        <div class="seg seg2">${['Results', 'Trends'].map((t, k) => `<button class="${d.tab === k ? 'on' : ''}" data-act="dtab" data-k="${k}">${t}</button>`).join('')}</div>
        ${!sess.length ? '<div class="empty">No history yet. It fills in after you log this one.</div>' : d.tab === 0 ? sess.map((s, k) => {
          const prev = sess[k + 1];
          const tot = s.sets.reduce((a, x) => a + x.r, 0);
          const ptot = prev ? prev.sets.reduce((a, x) => a + x.r, 0) : null;
          const tw = Math.max(...s.sets.map((x) => x.w || 0)), pw = prev ? Math.max(...prev.sets.map((x) => x.w || 0)) : null;
          const badge = prev ? (tw > pw ? `+${fmtW(tw - pw)} lb` : tw === pw && tot > ptot ? `${tot - ptot} more reps` : '') : '';
          return `<div class="hist"><h3>${fmtDate(s.date, { weekday: 'short', month: 'short', day: 'numeric' })}</h3>${badge ? `<span class="badge">${badge}</span>` : ''}
            ${s.sets.map((x, n) => `<div class="hset"><span class="hn">${n + 1}</span>${x.r}${ex.unit === 'sec' ? ' sec' : ' reps'}${eachSide(ex)}${ex.unit === 'lb' ? ' × ' + fmtW(x.w) + ' lb' : ''}</div>`).join('')}
            ${ex.unit === 'lb' ? `<div class="sub">Est. 1-rep max ${Math.round(E.bestE1rm(s.sets))} lb</div>` : ''}</div>`;
        }).join('') : `${ex.unit === 'lb' ? `<div class="card"><div class="sub">Est. 1-rep max</div><div class="big-num" style="font-size:52px">${Math.round(series[series.length - 1].v)}<small>lb</small></div>${series.length > 1 ? lineChart(series, { h: 150, unit: 'lb' }) : '<div class="empty">Log it again to start the chart.</div>'}</div>` : ''}
          <div class="card"><div class="sub">${ex.unit === 'lb' ? 'Top weight' : ex.unit === 'sec' ? 'Longest round' : 'Best set'}</div><div class="big-num" style="font-size:52px">${fmtW(wSeries[wSeries.length - 1].v)}<small>${ex.unit === 'lb' ? 'lb' : ex.unit === 'sec' ? 'sec' : 'reps'}</small></div>${wSeries.length > 1 ? lineChart(wSeries, { h: 150, unit: ex.unit === 'lb' ? 'lb' : ex.unit === 'sec' ? 'sec' : 'reps' }) : ''}</div>`}
        </div>`;
    } else if (d.view === 'replace') {
      const opts = E.swapOptions(plan, d.i);
      const q = (d.q || '').toLowerCase();
      // v3.7: searching (or "Search all exercises") shows everything; anything risky is marked, never hidden
      const wide = !!q || d.all;
      const warnOf = (e) => {
        const r = E.blockedBy(e); if (!r) return '';
        if (r === 'equipment') { const miss = e.eq.filter((k) => !E.S.settings.equipment[k]).map((k) => ((EQUIPMENT.find((x) => x.id === k) || {}).name || k).toLowerCase()); return 'Needs ' + miss.join(', '); }
        if (r === 'ban') return 'You dropped this one';
        const j = r.split(':')[1]; return 'Hard on your ' + ((JOINTS.find((x) => x.id === j) || {}).name || j).toLowerCase();
      };
      const all = wide ? libExercises().filter((e) => e.id !== it.ex && !plan.items.some((x) => x.ex === e.id) && (!q || e.name.toLowerCase().includes(q) || e.group.toLowerCase().includes(q) || muscleLine(e.id).toLowerCase().includes(q)))
        .sort((a, b) => (b.group === ex.group) - (a.group === ex.group) || !!E.blockedBy(a) - !!E.blockedBy(b) || a.name.localeCompare(b.name)) : opts.filter((e) => e.id !== E.originalOf(plan, d.i));
      const row = (o) => { const w = wide ? warnOf(o) : ''; return `<button class="rep-row" data-act="swapto" data-i="${d.i}" data-ex="${o.id}">${thumb(o.id)}<span><b>${esc(o.name)}</b><small>${esc(muscleLine(o.id))}</small>${w ? `<small class="rep-warn">⚠ ${esc(w)}</small>` : ''}</span></button>`; };
      body = `<div class="dv-bar"><button class="dv-x" data-act="dview" data-v="main" aria-label="Close">${XICON}</button><span>Replace ${esc(ex.name)}</span><span style="width:40px"></span></div>
        <div class="dpad"><input class="text-in" id="rep-q" placeholder="Search all exercises" value="${esc(d.q || '')}" autocomplete="off">
        <div class="rep-cur">${thumb(it.ex)}<span><b>${esc(ex.name)}</b><small>${esc(muscleLine(it.ex))}</small></span></div>
        ${(() => { const o = !q && E.originalOf(plan, d.i); return o && E.EX[o] ? `<div class="lbl">Your plan's pick</div><button class="rep-row rep-back" data-act="swapback" data-i="${d.i}">${thumb(o)}<span><b>Go back to ${esc(E.exInfo(o).name)}</b><small>The original exercise for this spot</small></span></button>` : ''; })()}
        <div class="lbl">${q ? 'Results' : d.all ? 'All exercises' : 'Replace with'}</div>
        ${all.length ? all.map(row).join('') : `<div class="empty">${wide ? 'No exercises match.' : 'Nothing that fits your equipment and joints.'}</div>`}
        ${wide ? '<div class="sub" style="margin-top:10px">Anything hard on a sore joint or missing equipment is marked. You can still pick it.</div>' : '<button class="btn-quiet" data-act="repall" style="margin-top:12px">Search all exercises</button><div class="sub" style="margin-top:10px">These fit your equipment and joints. Search all to pick anything, with warnings.</div>'}</div>`;
    } else if (d.view === 'more') {
      body = `${head(esc(ex.name))}<div class="dpad">
        <div class="lbl">Notes</div><textarea id="ex-note" placeholder="Seat height, grip, how it felt">${esc(E.S.notes[it.ex] || '')}</textarea>
        <button class="btn-quiet" data-act="savenote">Save note</button>
        ${canWarm(it) ? '<button class="btn-quiet" data-act="warmup">Add a warm-up set</button>' : ''}
        <button class="btn-quiet" data-act="dislike" data-i="${d.i}">I don’t like this one</button>
        <button class="btn-quiet hurt-btn" data-act="painsheet" data-i="${d.i}">Something hurts</button>
        <button class="btn-quiet btn-danger" data-act="rmex" data-i="${d.i}">Delete from workout</button></div>`;
    }
    const prev = $('#detail .detail');
    if (prev && prev.classList.contains('closing')) detailEl.textContent = '';
    detailEl.innerHTML = `<div class="detail ${d.view === 'howto' ? 'is-howto' : ''}" role="dialog" aria-modal="true" aria-label="${esc(ex.name)}"><div class="dv-body ${d.view === 'main' ? 'v-main' : 'v-sub'}" data-key="v-${d.view}-${lib || d.i}">${body}</div></div>`;
    if (window.Muscle3D) document.querySelectorAll('#detail [data-m3d]').forEach((el) => Muscle3D.mount(el, el.dataset.main.split(',').filter(Boolean), el.dataset.sec.split(',').filter(Boolean), el.dataset.m3d));
    document.querySelectorAll('#detail [data-fig]').forEach((el) => { if (!el.firstChild) Figure3D.mount(el, el.dataset.fig); });
    // photo flips between start and end position, like a slow animation
    if (!(window.Figure3D && Figure3D.has(it.ex) && !Figure3D.failed) && inf.img > 1 && (d.view === 'main' || d.view === 'howto') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      let k = 0;
      flipTimer = setInterval(() => { const im = $('#hero-img'); if (!im) return clearInterval(flipTimer); k = 1 - k; im.src = imgSrc(it.ex, k); }, 1200);
    }
  }

  // Front and back anatomy map. Muscle names follow the exercise library.
  // Each shape is drawn once for the figure's left half and mirrored; points are smoothed into curves.
  const MM = (() => {
    const sm = (pts, closed) => { // Catmull-Rom through the points → cubic Béziers
      const n = pts.length, P = (i) => pts[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
      let d = `M${pts[0][0]} ${pts[0][1]}`;
      for (let i = 0; i < (closed ? n : n - 1); i++) {
        const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
        const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
        d += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0]} ${p2[1]}`;
      }
      return d + (closed ? 'Z' : '');
    };
    const mir = (pts) => pts.map(([x, y]) => [120 - x, y]);
    const pair = (pts) => [sm(pts, true), sm(mir(pts), true)];
    // body silhouette, left half from the neck down to the crotch
    const half = [[54, 33], [53, 39], [44, 42], [36, 45], [31, 51], [29, 60], [28, 72], [27, 86], [25, 100], [23, 116], [21, 126], [23, 134], [27, 133], [29, 122], [31, 106], [34, 90], [36, 76], [39, 66], [40, 80], [42, 96], [40, 110], [39, 128], [40, 150], [43, 170], [41, 188], [43, 212], [46, 232], [43, 240], [54, 242], [54, 232], [54, 210], [55, 188], [56, 170], [57, 146], [60, 130]];
    const body = sm(half.concat(mir(half).reverse().slice(1)), true);
    const F = {
      shoulders: pair([[33, 50], [39, 45], [44, 48], [41, 58], [35, 64], [31, 58]]),
      chest: pair([[45, 47], [58, 48], [58, 63], [51, 67], [43, 63], [41, 55]]),
      traps: pair([[47, 40], [54, 37], [55, 42], [45, 45]]),
      biceps: pair([[33, 66], [38, 66], [38, 80], [34, 87], [30, 81], [30, 71]]),
      forearms: pair([[28, 91], [34, 91], [33, 104], [29, 117], [25, 115], [25, 101]]),
      abdominals: [sm([[53, 68], [67, 68], [67, 88], [65, 104], [60, 112], [55, 104], [53, 88]], true)],
      obliques: pair([[43, 69], [51, 71], [52, 98], [47, 106], [43, 92], [42, 80]]),
      abductors: pair([[39, 106], [44, 108], [43, 122], [39, 121]]),
      quadriceps: pair([[43, 112], [52, 116], [56, 138], [54, 164], [47, 168], [42, 150], [40, 128]]),
      adductors: pair([[54, 121], [59, 130], [58, 146], [56, 139]]),
      shins: pair([[49, 181], [53, 183], [53, 204], [50, 218], [48.5, 203]]),
      calves: pair([[42, 182], [47, 179], [49, 200], [46, 220], [42, 204]]),
    };
    const B = {
      traps: [sm([[60, 33], [68, 38], [79, 45], [67, 52], [60, 74], [53, 52], [41, 45], [52, 38]], true)],
      shoulders: pair([[32, 53], [38, 46], [44, 50], [41, 60], [34, 63]]),
      triceps: pair([[31, 64], [37, 64], [38, 82], [34, 88], [30, 80]]),
      forearms: F.forearms,
      'middle back': pair([[51, 52], [58, 55], [58, 76], [52, 72], [49, 62]]),
      lats: pair([[42, 60], [52, 66], [56, 90], [49, 99], [44, 88], [40, 72]]),
      obliques: pair([[40, 86], [44, 88], [44, 102], [40, 100]]),
      'lower back': pair([[54, 88], [59, 88], [59, 106], [53, 106]]),
      abductors: pair([[39, 104], [42, 106], [41, 118], [39, 116]]),
      glutes: pair([[43, 105], [58, 107], [59, 126], [50, 131], [42, 125], [40, 114]]),
      hamstrings: pair([[42, 131], [52, 133], [56, 158], [53, 168], [46, 168], [42, 150]]),
      adductors: pair([[54, 129], [59, 131], [57, 150]]),
      calves: pair([[42, 176], [48, 173], [53, 184], [52, 206], [46, 216], [41, 200]]),
    };
    // a few contour lines so the idle muscles read as anatomy
    const linesF = [sm([[60, 48], [60, 66]]), sm([[54, 79], [66, 79]]), sm([[54, 90], [66, 90]]), sm([[60, 70], [60, 106]])];
    const linesB = [sm([[60, 36], [60, 108]])];
    return { body, F, B, linesF, linesB };
  })();
  const ALIAS = { chest: 'chest', back: 'lats', core: 'abdominals', abs: 'abdominals', quads: 'quadriceps', glutes: 'glutes', hamstrings: 'hamstrings', hams: 'hamstrings', lowerback: 'lower back', undefined: '', other: '' };
  function muscleMap(main, sec) {
    const low = (m) => String(m).toLowerCase(), norm = (m) => ALIAS[low(m)] != null ? ALIAS[low(m)] : low(m);
    const P = new Set(main.map(norm)), Sx = new Set((sec || []).map(norm).filter((m) => !P.has(m)));
    const fig = (side, dx) => {
      const R = side === 'front' ? MM.F : MM.B, lines = side === 'front' ? MM.linesF : MM.linesB;
      const head = `<ellipse cx="60" cy="20" rx="10.5" ry="12.5" class="mb"/>`;
      const regs = Object.keys(R).map((m) => { const cls = P.has(m) ? 'mp' : Sx.has(m) ? 'ms' : 'mo'; return R[m].map((d) => `<path class="${cls}" d="${d}"/>`).join(''); }).join('');
      return `<g transform="translate(${dx} 0)">${head}<path class="mb" d="${MM.body}"/>${regs}${lines.map((d) => `<path class="ml" d="${d}"/>`).join('')}<text x="60" y="258" class="mlab">${side === 'front' ? 'Front' : 'Back'}</text></g>`;
    };
    return `<svg class="mmap" viewBox="0 0 240 264" role="img" aria-label="Muscles worked">${fig('front', 0)}${fig('back', 120)}</svg>`;
  }

  // v5.0: the spinning 3D muscle body (js/muscle3d.js); the flat drawing shows until it has loaded, and stays if it can't
  function muscleBody(ex, main, sec) {
    const low = (m) => String(m).toLowerCase(), norm = (m) => ALIAS[low(m)] != null ? ALIAS[low(m)] : low(m), P = [...new Set(main.map(norm))], S = [...new Set((sec || []).map(norm))].filter((m) => !P.includes(m));
    return `<div class="m3d" data-keep data-key="m3d-${ex}"><div class="m3d-stage" data-m3d="${ex}" data-main="${esc(P.join(','))}" data-sec="${esc(S.join(','))}" role="img" aria-label="Muscles worked"><div class="m3d-flat">${muscleMap(main, sec)}</div></div>
      <div class="m3d-btns"><button type="button" class="chip" data-m3="front">Front</button><button type="button" class="chip" data-m3="back">Back</button><button type="button" class="chip" data-m3="zoom">Zoom in</button></div></div>`;
  }

  // ---------------- timer ----------------
  let audioCtx = null;
  function unlockAudio() {
    if (audioCtx) { if (audioCtx.state !== 'running') audioCtx.resume().catch(() => {}); return; }
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const b = audioCtx.createBuffer(1, 1, 22050);
      const src = audioCtx.createBufferSource();
      src.buffer = b; src.connect(audioCtx.destination); src.start(0);
    } catch (e) {}
  }
  function beep() {
    if (!audioCtx || audioCtx.state === 'closed') { audioCtx = null; unlockAudio(); }
    if (!audioCtx) return;
    const go = () => tones();
    if (audioCtx.state !== 'running') audioCtx.resume().then(go, go); else go();
    if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
  }
  function tones() {
    [0, 0.22, 0.44, 0.9, 1.12, 1.34].forEach((t, i) => {
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.frequency.value = i % 3 === 2 ? 1320 : 880;
      o.connect(g); g.connect(audioCtx.destination);
      const at = audioCtx.currentTime + t;
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(0.5, at + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, at + 0.18);
      o.start(at); o.stop(at + 0.2);
    });
  }
  function startTimer(secs, label) {
    E.S.timer = { endsAt: Date.now() + secs * 1000, total: secs, base: secs, label, beeped: false };
    E.save();
    renderTimer();
    app.classList.add('has-timer');
  }
  function stopTimer() {
    if (!E.S) return;
    E.S.timer = null;
    E.save();
    timerEl.innerHTML = '';
    app.classList.remove('has-timer');
  }
  const PLATES = 14;
  function renderTimer() {
    const t = E.S && E.S.timer;
    if (!t) { timerEl.innerHTML = ''; return; }
    if ($('#tdock')) { tick(); return; }
    timerEl.innerHTML = `<div class="timer" id="tdock">
      <div class="stack" id="tstack">${Array.from({ length: PLATES }, () => '<div class="plate"></div>').join('')}</div>
      <div class="timer-body">
        <div class="timer-top"><span class="timer-label" id="tlabel"></span></div>
        <div class="timer-time" id="ttime">0:00</div>
        <div class="timer-btns"><button data-act="t-" aria-label="15 seconds less">−15</button><button data-act="t+" aria-label="15 seconds more">+15</button><button data-act="treset" aria-label="Restart rest timer">↺</button><button class="skip" data-act="tskip">Skip</button></div>
      </div></div>`;
    tick();
  }
  function tick() {
    if (!E.S) return;
    if (clEl) { climbTick(); return; }
    const c = E.S.current;
    const el = $('#elapsed');
    if (c && el) el.textContent = mmss(E.workoutMs() / 1000);
    const pb = $('#pace');
    if (c && pb) {
      const h = paceBar();
      if (pb.dataset.h !== h) { pb.dataset.h = h; pb.innerHTML = h; }
      if (h && !c.paceTold) { c.paceTold = true; E.save(); if (ui.detail) toast('On pace for ' + E.timeCheck().total + ' min'); }
    }
    const t = E.S.timer;
    if (!t) return;
    const left = (t.endsAt - Date.now()) / 1000;
    const dock = $('#tdock');
    if (!dock) return;
    const over = left <= 0;
    dock.classList.toggle('over', over);
    $('#ttime').textContent = over ? 'Go' : mmss(left);
    $('#tlabel').textContent = over ? (left > -5 ? 'Rest is over. Next set.' : 'Rest ended ' + mmss(-left) + ' ago. Next set.') : 'Rest. Next: ' + t.label;
    const frac = Math.max(0, Math.min(1, left / t.total));
    const lit = Math.ceil(frac * PLATES);
    const plates = $('#tstack').children;
    for (let i = 0; i < PLATES; i++) {
      const fromBottom = PLATES - 1 - i;
      plates[i].className = 'plate' + (fromBottom < lit ? (fromBottom === lit - 1 ? ' pin' : ' lit') : '');
    }
    if (over && !t.beeped) { t.beeped = true; E.save(); if (left > -30) beep(); }
    if (left < -600) stopTimer();
  }
  setInterval(tick, 250);

  let wakeLock = null;
  async function keepAwake() {
    if (!E.S || !(E.S.current || clEl) || !('wakeLock' in navigator)) return;
    try { if (!wakeLock) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => (wakeLock = null)); } } catch (e) {}
  }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { keepAwake(); tick(); } });

  // ---------------- sheets ----------------
  function sheet(html) {
    overlay.innerHTML = `<div class="scrim" data-act="close"><div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${html}</div></div>`;
  }
  function closeSheet() {
    const sc = overlay.querySelector('.scrim');
    if (!sc) return;
    sc.classList.add('closing');
    setTimeout(() => { if (overlay.firstChild === sc) overlay.innerHTML = ''; }, 200);
  }
  // After the last set of an exercise: how many more sets could you have done? Drives next time's weight.
  function leftSheet(i, edit) {
    const it = E.S.current.items[i];
    ui.leftVal = edit ? it.left : null;
    ui.leftEdit = !!edit;
    sheet(`<h3>How many more sets could you do?</h3><p>${esc(E.exInfo(it.ex).name)}. Next time’s weight is based on this.</p>
      <div class="left-grid">${[0, 1, 2, 3].map((v) => `<button class="lft l${v}${ui.leftVal === v ? " on" : ""}" data-act="leftpick" data-k="${v}">${v === 3 ? '3+' : v}</button>`).join('')}</div>
      <button class="btn-main" data-act="leftok" data-i="${i}" ${ui.leftVal == null ? 'disabled' : ''}>${edit ? 'Save' : 'OK'}</button>`);
  }

  function exMenu(i) {
    const ex = E.exInfo(curPlan().items[i].ex);
    sheet(`<h3>${esc(ex.name)}</h3><p>${esc(muscleLine(ex.id))}</p>
      <button class="row-btn hurt" data-act="painsheet" data-i="${i}"><span class="ic">!</span><span>Something hurts<small>Log it, swap this out and protect the joint</small></span></button>
      <button class="row-btn" data-act="detailv" data-i="${i}" data-v="replace"><span class="ic">⇄</span><span>Replace exercise<small>Pick another for the same muscles</small></span></button>
      <button class="row-btn" data-act="detailv" data-i="${i}" data-v="howto"><span class="ic">▶</span><span>How-to<small>Steps and muscles worked</small></span></button>
      <button class="row-btn" data-act="dislike" data-i="${i}"><span class="ic">✕</span><span>I don’t like this one<small>Never suggest it again</small></span></button>
      <button class="row-btn" data-act="rmex" data-i="${i}"><span class="ic">−</span><span>Skip it today</span></button>`);
  }
  function restSheet() {
    const it = curPlan().items[ui.detail.i];
    sheet(`<h3>Rest between sets</h3><p>Saved for ${esc(E.exInfo(it.ex).name.toLowerCase())} from now on.</p>
      <div class="opt-grid" style="grid-template-columns:repeat(3,1fr)">${[20, 30, 45, 60, 90, 120, 150, 180, 240].map((s) => `<button class="opt ${it.rest === s ? 'on' : ''}" data-act="restset" data-k="${s}">${mmss(s)}</button>`).join('')}</div>`);
  }
  const pain = { joint: null, sev: null };
  function painSheet(i) {
    const ex = i == null ? null : E.exInfo(curPlan().items[i].ex);
    pain.joint = null; pain.sev = null; pain.i = i;
    sheet(`<h3>${ex ? 'What hurts on ' + esc(ex.name.toLowerCase()) + '?' : 'Log pain'}</h3>
      <p>Where is it?</p>
      <div class="opt-grid" id="pjoint">${JOINTS.map((j) => `<button class="opt" data-act="pj" data-k="${j.id}">${j.name}</button>`).join('')}<button class="opt" data-act="pj" data-k="other">Somewhere else</button></div>
      <p>How bad?</p>
      <div class="opt-grid" id="psev" style="grid-template-columns:repeat(3,1fr)">
        <button class="opt" data-act="ps" data-k="twinge">Twinge</button><button class="opt" data-act="ps" data-k="hurts">Hurts</button><button class="opt" data-act="ps" data-k="sharp">Sharp</button></div>
      <div id="ptip"></div>
      <textarea id="pnote" placeholder="Anything else? Where exactly, what movement (optional)"></textarea>
      <button class="btn-main" data-act="painsave">${ex ? 'Log it and swap' : 'Log it'}</button>`);
  }
  function addExSheet() {
    const c = E.S.current;
    const used = c.items.map((x) => x.ex);
    const list = EXERCISES.filter((e) => E.allowed(e) && !used.includes(e.id));
    const groups = {};
    list.forEach((e) => (groups[e.group] = groups[e.group] || []).push(e));
    sheet(`<h3>Add an exercise</h3>${Object.keys(groups).map((g) => `<p style="margin:14px 0 2px;font-weight:600;color:var(--ink)">${g}</p>${groups[g].map((e) => `<button class="rep-row" data-act="addexpick" data-ex="${e.id}">${thumb(e.id)}<span><b>${esc(e.name)}</b><small>${esc(muscleLine(e.id))}</small></span></button>`).join('')}`).join('')}`);
  }
  const INFO = {
    index: `<h3>Strength index</h3>
      <p>One number for how much stronger you are than when you started.</p>
      <ol class="steps-list">
        <li>For every lift, the app works out your estimated 1-rep max each session from the weight and reps you did (the Epley formula: weight × (1 + reps ÷ 30)).</li>
        <li>Your first session of each lift counts as 100. If your bench estimate goes from 150 to 165 lb, bench is at 110.</li>
        <li>The strength index is the average of all your lifts on that day. 115 means about 15% stronger than when you started.</li>
        <li>Bodyweight and timed moves use your best reps or seconds instead.</li>
      </ol>
      <p>Press and hold any chart to see the exact value on a date.</p>`,
    climb: `<h3>Why climb this way?</h3>
      <ol class="steps-list">
        <li><b>Light pulls, feet on the floor.</b> 10 seconds on, 20 off comes from a finger routine that was compared with all-out hangs in a 2024 study of climbers’ training logs. Finger strength went up about the same with both. The study looked at training, not warm-ups, and people picked their own routine, so it’s a good sign, not proof.</li>
        <li><b>Open hand first, half crimp last, never a full crimp.</b> Finger injuries usually happen when you crimp very hard.</li>
        <li><b>Easy climbs first.</b> The board only wakes up your fingers. The first 5 minutes on the wall finish the warm-up.</li>
        <li><b>After your lifts.</b> Your main goal here is lifting, so that gets your fresh energy. If climbing matters more to you some day, do it first.</li>
      </ol>
      <p>The 5 minutes, the 25 minutes and the grips are our picks for someone newer to finger boards. Climbing isn’t in your calorie estimate.</p>`,
    failure: `<h3>Should I go to failure?</h3>
      <p>No. Get close, then stop. “2 left” means you could have done 2 more good reps.</p>
      <ol class="steps-list">
        <li><b>For strength:</b> stopping a few reps short works about as well as going all the way (2024 review).</li>
        <li><b>For size:</b> ending closer to failure helps a bit, so small-muscle lifts push the last set until 1 is left.</li>
        <li><b>Why not all the way?</b> Reviews found no clear gain from it, and it’s harder to recover from and rougher on sore joints.</li>
        <li><b>Too easy or too hard?</b> If you end up with more left than it says, add weight. If you can’t hit the reps, take some off.</li>
      </ol>`,
    method: `<h3>How your plan works</h3>
      <p>Standard, well-tested strength training methods, set up as a strength and muscle hybrid (mostly 8 to 12 reps).</p>
      <ol class="steps-list">
        <li><b>4-week blocks.</b> Base, Build, Strength, then an easy Deload week so your body recovers. Take more than a week off and the app offers to pick up where you left off. You can also tap the week bar on the Workout tab to switch. Exercises rotate each block. This is called block periodization.</li>
        <li><b>Reps in reserve.</b> Each week says how hard the last set should feel, like "2 reps left". Training close to, but not at, failure builds muscle with less joint wear.</li>
        <li><b>Double progression.</b> Hit every planned rep at a weight, and next time the weight goes up one step. Miss reps, and it holds or eases off.</li>
        <li><b>Your answers count.</b> "How many more sets could you do": 0 holds the weight, 2 or 3+ moves it up faster. Cutting sets short holds the weight and trims the sets.</li>
        <li><b>Joint protection.</b> Moves that load a sore joint are skipped and swapped for ones that don’t.</li>
      </ol>`,
    standards: `<h3>Strength level: main lifts</h3>
      <p>An estimate, not a national database. Each lift’s best recent estimated 1-rep max is divided by your body weight and compared to widely used strength standards for men or women (the middle of the two if you picked nonbinary or prefer not to say), eased off a little for age past 35.</p>
      <ol class="steps-list">
        <li><b>Beginner:</b> new to lifting. <b>Novice:</b> a few months of steady training.</li>
        <li><b>Intermediate:</b> a year or two. <b>Advanced:</b> several years of serious training.</li>
        <li><b>Elite:</b> competitive athlete level.</li>
      </ol>
      <p>Dumbbell lifts are converted to a barbell equivalent, so treat it as a rough guide.</p>`,
  };
  function infoSheet(k) { sheet(INFO[k]); }
  function liftSheet(id) {
    const ex = E.exInfo(id);
    const series = E.liftSeries(id);
    const best = Math.max(...series.map((p) => p.v));
    const label = ex.unit === 'lb' ? 'Est. 1-rep max' : ex.unit === 'sec' ? 'Longest round' : 'Best set';
    sheet(`<h3>${esc(ex.name)}</h3>
      <p>${label}: ${Math.round(best)} ${ex.unit === 'lb' ? 'lb' : ex.unit === 'sec' ? 'sec' : 'reps'} best</p>
      ${series.length > 1 ? lineChart(series, { h: 170, unit: ex.unit === 'lb' ? 'lb' : ex.unit === 'sec' ? 'sec' : 'reps' }) : '<div class="empty">Do this one again to start its chart.</div>'}
      <div style="margin-top:10px">${series.slice().reverse().slice(0, 12).map((p) => `<div class="log-ex" style="margin:0;padding:8px 0"><div><span>${fmtDate(p.date)}</span><span>${ex.unit === 'lb' ? fmtW(p.top.w) + ' lb × ' + p.top.r : p.top.r + (ex.unit === 'sec' ? ' sec' : ' reps')}${ex.unit === 'lb' ? ', est. max ' + Math.round(p.v) : ''}</span></div></div>`).join('')}</div>`);
  }

  // ---------------- workout summary ----------------
  function renderSummary() {
    const h = E.S.history.find((x) => x.id === ui.summary);
    if (!h) { ui.summary = null; return render(); }
    const day = DAYS[h.day];
    const sets = h.entries.reduce((a, e) => a + e.sets.filter((s) => !s.warm).length, 0);
    const reps = h.entries.reduce((a, e) => a + e.sets.filter((s) => !s.warm).reduce((b, s) => b + s.r, 0), 0);
    const recs = h.records || [];
    const rows = h.entries.map((en) => {
      const ex = E.exInfo(en.ex);
      const work = en.sets.filter((s) => !s.warm);
      const sess = E.sessionsFor(en.ex);
      const prev = sess.length > 1 ? sess[sess.length - 2] : null;
      let extra = '';
      if (ex.unit === 'lb') {
        const now = E.bestE1rm(work), was = prev ? E.bestE1rm(prev.sets) : 0;
        const dlt = was ? Math.round(now - was) : 0;
        extra = `<span class="sum-e1">Est. max ${Math.round(now)} lb${dlt ? ` <b class="${dlt > 0 ? 'delta-up' : 'delta-down'}">${dlt > 0 ? '+' : ''}${dlt}</b>` : ''}</span>`;
      }
      const top = ex.unit === 'lb' ? work.map((s) => fmtW(s.w) + '×' + s.r).join(', ') : work.map((s) => s.r + (ex.unit === 'sec' ? 's' : '')).join(', ');
      const pr = recs.some((r) => r.ex === en.ex);
      return `<div class="sum-row">${thumb(en.ex, 'thumb sm')}<div class="sum-main"><div class="sum-name">${esc(ex.name)}${pr ? ' <span class="badge">PR</span>' : ''}</div><div class="sub">${top}</div>${extra}</div></div>`;
    }).join('');
    app.innerHTML = `<div class="summary">
      <div class="kicker">${fmtDate(h.date, { weekday: 'long', month: 'long', day: 'numeric' })}</div>
      <h1>Workout done</h1>
      <div class="sub">${esc(day ? day.name : h.day)}</div>
      <div class="card stats3 sum-stats"><div class="stat"><div class="v">${h.minutes || 0}</div><div class="k">Minutes</div></div>
        <div class="stat"><div class="v">${sets}</div><div class="k">Sets</div></div>
        <div class="stat"><div class="v">${E.volume(h).toLocaleString()}</div><div class="k">Pounds lifted</div></div></div>
      ${(() => { const k = E.kcalFor(h), v = h.kcal || (k && k.kcal);
        return v ? `<button class="card kcal-card" data-act="kcalinfo"><span class="kcal-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.6 1.4-4 2.6-5.4.3 1.6 1 2.6 2.2 3C11.4 8 11.2 5.4 12 3z"/></svg></span><span><b>≈ ${v.toLocaleString()} kcal</b><small>Estimated burn. Tap to see how it’s worked out.</small></span></button>`
          : `<button class="card kcal-card off" data-act="kcalgo"><span class="kcal-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.6 1.4-4 2.6-5.4.3 1.6 1 2.6 2.2 3C11.4 8 11.2 5.4 12 3z"/></svg></span><span><b>Calories burned</b><small>Add your body weight in the Body tab to see an estimate.</small></span></button>`; })()}
      ${['due', 'open', 'done'].includes(E.climbState()) && dkey(new Date(h.date)) === dkey(new Date()) ? climbCard() : ''}
      <h2>${recs.length ? 'Personal records' : 'Achievements'}</h2>
      <div class="card">${recs.length ? recs.map((r) => `<div class="ach"><span class="ach-ic">★</span><div><b>${esc(E.exInfo(r.ex).name)}</b><small>${esc(r.what)}: ${esc(r.val)}</small></div></div>`).join('') : ''}
        <div class="ach"><span class="ach-ic dim">✓</span><div><b>${h.entries.length} exercises, ${reps.toLocaleString()} reps</b><small>${recs.length ? 'Nice work.' : 'No records this time. Consistency is what builds it.'}</small></div></div></div>
      <h2>Exercises</h2>
      <div class="card">${rows}</div>
      <div class="cta-dock"><button class="btn-main" data-act="sumdone">Done</button></div>
    </div>`;
  }

  // ---------------- log ----------------
  function renderLog() {
    const lone = E.S.climbs.filter((c) => !E.S.history.some((h) => dkey(new Date(h.date)) === dkey(new Date(c.date)))); // climbed on a day without a workout: its own card
    const H = E.S.history.concat(lone).sort((a, b) => new Date(b.date) - new Date(a.date));
    app.innerHTML = `<div class="top"><div><div class="kicker">${E.S.history.length} workouts</div><h1>Log</h1></div></div>
      ${monthCal()}
      ${H.length ? H.map((h) => (h.entries ? logCard(h) : `<div class="card"><div class="log-date"><span>${fmtDate(h.date)}, ${fmtTime(h.date)}</span><span>${h.mins} min</span></div><div class="log-title">Bouldering</div><button class="btn-link" style="margin:8px 0 0;padding-left:0" data-act="climbdel" data-k="${esc(h.date)}">Delete</button></div>`)).join('') : '<div class="empty">Finished workouts show up here.</div>'}`;
  }
  // v3.9: one calendar month at a time, a dot under each day you worked out
  const dkey = (d) => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  function monthCal() {
    const now = new Date(), off = ui.calOff || 0;
    const m0 = new Date(now.getFullYear(), now.getMonth() + off, 1);
    const y = m0.getFullYear(), m = m0.getMonth(), days = new Date(y, m + 1, 0).getDate();
    const byDay = {};
    E.S.history.forEach((h) => { const k = dkey(new Date(h.date)); (byDay[k] = byDay[k] || []).push(h.id); });
    E.S.climbs.forEach((c) => { const k = dkey(new Date(c.date)); byDay[k] = byDay[k] || []; });
    const cells = [];
    for (let k = 0; k < m0.getDay(); k++) cells.push('<span></span>');
    for (let d = 1; d <= days; d++) {
      const dt = new Date(y, m, d), ids = byDay[dkey(dt)], today = dkey(dt) === dkey(now), future = dt > now;

      const key = dkey(dt);
      cells.push(`<button class="cal-d ${ids ? 'on' : ''} ${today ? 'today' : ''} ${future ? 'fut' : ''} ${ui.calSel === key ? 'sel' : ''}" ${ids ? `data-act="calday" data-k="${key}"` : 'disabled'}><span>${d}</span><i></i></button>`);
    }
    const selH = ui.calSel ? E.S.history.filter((h) => dkey(new Date(h.date)) === ui.calSel) : [];
    const selC = ui.calSel ? climbLogged(new Date(ui.calSel.replace(/-/g, '/'))) : [];
    const peek = selH.length || selC.length ? `<div class="cal-peek">${selH.map((h) => `<div class="cal-pk"><div class="cal-pk-t"><b>${esc(DAYS[h.day] ? DAYS[h.day].name : h.day)}</b><span>${fmtTime(h.date)}${h.minutes ? ' · ' + h.minutes + ' min' : ''}</span></div><small>${esc(h.entries.map((en) => E.exInfo(en.ex).name).join(', '))}</small></div>`).join('')}${selC.length ? `<div class="cal-pk"><div class="cal-pk-t"><b>Bouldering</b><span>${selC.reduce((a, c) => a + c.mins, 0)} min</span></div></div>` : ''}${selH.length ? '<div class="cal-hint">Tap the day again to jump to it</div>' : ''}</div>` : '';
    return `<div class="card cal">
      <div class="cal-top"><button class="cal-nav" data-act="calm" data-d="-1" aria-label="Previous month">‹</button><b>${m0.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</b><button class="cal-nav" data-act="calm" data-d="1" aria-label="Next month" ${off >= 0 ? 'disabled' : ''}>›</button></div>
      <div class="cal-g cal-h">${['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((w) => `<span>${w}</span>`).join('')}</div>
      <div class="cal-g">${cells.join('')}</div>
      ${peek}
    </div>`;
  }
  function logCard(h) {
    const day = DAYS[h.day];
    const sets = h.entries.reduce((a, e) => a + e.sets.length, 0);
    const open = ui.openLog === h.id;
    return `<div class="card" data-act="openlog" data-id="${h.id}">
      <div class="log-date"><span>${fmtDate(h.date)}, ${fmtTime(h.date)}</span><span>${h.minutes ? h.minutes + ' min' : ''}</span></div>
      <div class="log-title">${esc(day ? day.name : h.day)}</div>
      <div class="stats3"><div class="stat"><div class="v">${h.entries.length}</div><div class="k">Exercises</div></div>
        <div class="stat"><div class="v">${sets}</div><div class="k">Sets</div></div>
        <div class="stat"><div class="v">${E.volume(h).toLocaleString()}</div><div class="k">Pounds lifted</div></div></div>
        ${(() => { const v = h.kcal || (E.kcalFor(h) || {}).kcal; return v ? `<div class="sub kcal-sub">≈ ${v.toLocaleString()} kcal burned (estimate)</div>` : ''; })()}
        ${climbLogged(h.date).length && E.S.history.find((x) => dkey(new Date(x.date)) === dkey(new Date(h.date))) === h ? `<div class="sub cl-log">+ ${climbLogged(h.date).reduce((a, c) => a + c.mins, 0)} min bouldering</div>` : ''}
      ${h.records && h.records.length ? `<div class="rec">${h.records.length} new record${h.records.length > 1 ? 's' : ''}</div>` : ''}
      ${open ? `<div class="log-ex">${h.entries.map((en) => { const ex = E.exInfo(en.ex); return `<div><span>${esc(ex.name)}</span><span>${en.sets.map((s) => (ex.unit === 'lb' ? fmtW(s.w) + '×' + s.r : s.r + (ex.unit === 'sec' ? 's' : ''))).join(', ')}</span></div>`; }).join('')}
        ${(h.records || []).map((r) => `<div class="rec">${esc(E.exInfo(r.ex).name)}: ${esc(r.what)} ${esc(r.val)}</div>`).join('')}
        <button class="btn-quiet btn-danger" data-act="dellog" data-id="${h.id}" style="margin-top:12px">Delete this workout</button>${climbLogged(h.date).map((c) => `<button class="btn-quiet btn-danger" data-act="climbdel" data-k="${esc(c.date)}">Delete the ${c.mins} min climb</button>`).join('')}</div>` : ''}
    </div>`;
  }

  // ---------------- progress ----------------
  function lineChart(pts, o) {
    o = o || {};
    const W = 340, H = o.h || 160, pl = 6, pr = 34, pt = 10, pb = 22;
    const xs = pts.map((p) => +p.date), ys = pts.map((p) => p.v);
    let x0 = Math.min(...xs), x1 = Math.max(...xs);
    if (x1 === x0) { x0 -= 86400000; x1 += 86400000; }
    let y0 = Math.min(...ys), y1 = Math.max(...ys);
    const pad = Math.max((y1 - y0) * 0.15, y1 * 0.03, 1);
    y0 -= pad; y1 += pad;
    const X = (x) => pl + ((x - x0) / (x1 - x0)) * (W - pl - pr);
    const Y = (y) => pt + (1 - (y - y0) / (y1 - y0)) * (H - pt - pb);
    const d = pts.map((p, i) => (i ? 'L' : 'M') + X(+p.date).toFixed(1) + ' ' + Y(p.v).toFixed(1)).join(' ');
    const area = d + ` L${X(x1).toFixed(1)} ${H - pb} L${X(x0).toFixed(1)} ${H - pb} Z`;
    const ticks = [0, 0.5, 1].map((f) => y0 + (y1 - y0) * f);
    const xt = [x0, (x0 + x1) / 2, x1];
    const enc = pts.map((p) => [+X(+p.date).toFixed(1), +Y(p.v).toFixed(1), +p.date, Math.round(p.v * 10) / 10]);
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Chart. Press and hold to see values." data-pts='${JSON.stringify(enc)}' data-unit="${esc(o.unit || '')}" data-h="${H - pb}">
      <defs><linearGradient id="fillgrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--pin)" stop-opacity="0.22"/><stop offset="1" style="stop-color:var(--pin)" stop-opacity="0"/></linearGradient></defs>
      ${ticks.map((t) => `<line class="grid" x1="${pl}" x2="${W - pr}" y1="${Y(t)}" y2="${Y(t)}"/><text class="axis" x="${W - pr + 6}" y="${Y(t) + 4}">${Math.round(t)}</text>`).join('')}
      ${xt.map((t, i) => `<text class="axis" x="${X(t)}" y="${H - 4}" text-anchor="${['start', 'middle', 'end'][i]}">${fmtDate(t, { month: 'short', day: 'numeric' })}</text>`).join('')}
      <path class="area" d="${area}"/><path class="line" d="${d}"/>
      ${pts.length < 40 ? pts.map((p) => `<circle class="dot" cx="${X(+p.date)}" cy="${Y(p.v)}" r="3.5"/>`).join('') : ''}
      <g class="scrub" style="display:none"><line class="scrub-l" x1="0" x2="0" y1="${pt - 6}" y2="${H - pb}"/><circle class="scrub-d" r="5.5"/><g class="scrub-tip"><rect rx="6" height="34" width="92"/><text class="scrub-v" x="8" y="15"></text><text class="scrub-t" x="8" y="28"></text></g></g>
    </svg>`;
  }
  function spark(pts) {
    if (pts.length < 2) return '<svg class="spark"></svg>';
    const ys = pts.map((p) => p.v), y0 = Math.min(...ys), y1 = Math.max(...ys) || 1;
    const d = pts.map((p, i) => (i ? 'L' : 'M') + ((i / (pts.length - 1)) * 68 + 1).toFixed(1) + ' ' + (26 - ((p.v - y0) / (y1 - y0 || 1)) * 24).toFixed(1)).join(' ');
    return `<svg class="spark" viewBox="0 0 70 28"><path d="${d}"/></svg>`;
  }
  function renderProgress() {
    const since = E.rangeStart(ui.range);
    const all = E.strengthSeries();
    const inRange = all.filter((p) => p.date >= since);
    const baseIdx = all.filter((p) => p.date < since).pop();
    const shown = baseIdx ? [baseIdx].concat(inRange) : inRange;
    const cur = all.length ? all[all.length - 1].v : null;
    const delta = shown.length > 1 ? shown[shown.length - 1].v - shown[0].v : null;
    const groups = E.GROUPS.map((g) => ({ g, s: E.strengthSeries([g]) })).filter((x) => x.s.length);
    const week = E.setsByGroup(E.weekStart());
    const lifts = E.liftsTrained()
      .map((id) => ({ id, ex: E.exInfo(id), s: E.liftSeries(id) }))
      .filter((l) => l.s.some((p) => p.date >= since))
      .sort((a, b) => b.s.length - a.s.length || a.ex.name.localeCompare(b.ex.name));
    const rangeName = { week: 'this week', month: 'this month', '6m': 'in 6 months', year: 'this year', all: 'all time' }[ui.range];
    const deltaIn = (ser) => { const inR = ser.filter((p) => p.date >= since); if (!inR.length) return null; const base = ser.filter((p) => p.date < since).pop() || inR[0]; return inR[inR.length - 1].v - base.v; };
    const std = E.standings();
    const W = E.S.weights || [];
    const wIn = W.filter((x) => new Date(x.date) >= since);
    const fold = (k, title, sum, body) => { const o = ui.open && ui.open[k]; return `<div class="fold ${o ? 'open' : ''}"><button class="fold-h" data-act="fold" data-k="${k}" aria-expanded="${!!o}"><span class="fold-t">${title}</span><span class="fold-s">${sum}</span><svg class="fold-c" viewBox="0 0 24 24"><path d="M7 10l5 5 5-5"/></svg></button>${o ? `<div class="fold-b">${body}</div>` : ''}</div>`; };
    app.innerHTML = `<div class="top"><div class="title-i"><h1>Progress</h1><button class="info-btn inline" data-act="idxinfo" aria-label="How progress is measured">i</button></div></div>
      <div class="seg">${[['month', 'Month'], ['6m', '6 months'], ['year', 'Year'], ['all', 'All time']].map(([k, n]) => `<button class="${ui.range === k ? 'on' : ''}" data-act="range" data-k="${k}">${n}</button>`).join('')}</div>
      <div class="card">
        ${cur != null ? `<div class="big-num">${Math.round(cur)}<small>strength index</small></div>
          <div class="sub">${delta != null ? `<span class="${delta >= 0 ? 'delta-up' : 'delta-down'}">${delta >= 0 ? 'Up' : 'Down'} ${Math.abs(delta).toFixed(1)}</span> ${rangeName}. 100 is where each lift started.` : '100 is where each lift started.'}</div>
          ${shown.length > 1 ? lineChart(shown, { unit: '' }) : '<div class="empty">Not enough workouts in this range for a chart yet.</div>'}`
        : `<div class="big-num">100<small>strength index</small></div><div class="empty">Your chart starts once you repeat a lift. Each lift starts at 100 and the number climbs as you get stronger.</div>`}
      </div>
      ${groups.length ? fold('muscle', 'By muscle', groups.slice().sort((x, y) => y.s[y.s.length - 1].v - x.s[x.s.length - 1].v).slice(0, 2).map((x) => x.g + ' ' + Math.round(x.s[x.s.length - 1].v)).join(' · '),
        `<div class="card">${groups.map((x) => { const last = x.s[x.s.length - 1].v; return `<div class="lift"><div class="nm">${x.g}</div>${spark(x.s.slice(-8))}<div class="val">${Math.round(last)}</div></div>`; }).join('')}</div>`) : ''}
      ${fold('lifts', 'By lift', lifts.length ? lifts.length + ' lifts ' + rangeName : 'None ' + rangeName, `<div class="card">${lifts.length ? lifts.map((l) => { const last = l.s[l.s.length - 1]; const d = deltaIn(l.s); return `<button class="lift" data-act="lift" data-id="${l.id}">${thumb(l.id, 'thumb sm')}<div class="nm">${esc(l.ex.name)}<small>${l.s.length} session${l.s.length > 1 ? 's' : ''}${d ? `, <span class="${d > 0 ? 'delta-up' : 'delta-down'}">${d > 0 ? '+' : ''}${Math.round(d)}</span> ${rangeName}` : ''}</small></div>${spark(l.s)}<div class="val">${Math.round(last.v)}<small style="color:var(--muted)">${l.ex.unit === 'lb' ? 'est. max' : l.ex.unit === 'sec' ? 'sec' : 'reps'}</small></div></button>`; }).join('') : '<div class="empty">No lifts in this range.</div>'}</div>`)}
      ${fold('sets', 'Sets this week', (() => { const n = E.GROUPS.reduce((a, g) => a + week[g], 0), t = E.GROUPS.reduce((a, g) => a + E.WEEKLY_TARGET[g], 0); return n + ' of ' + t; })(),
        `<div class="card bars">${E.GROUPS.map((g) => { const n = week[g], t = E.WEEKLY_TARGET[g]; return `<div class="b"><span>${g}</span><div class="track"><div class="fill ${n >= t ? 'met' : ''}" style="width:${Math.min(100, (n / t) * 100)}%"></div></div><span class="n">${n} / ${t}</span></div>`; }).join('')}</div>`)}
      ${(() => { const sc = std ? E.strengthScores() : null; const o = sc && sc.now.overall; return fold('level', 'Strength level', std === null ? 'Add your info' : o != null ? o + '/100 · ' + scoreLabel(o) : 'No standard lifts yet',
        resultsHTML() + `<div class="lbl" style="margin:14px 4px 8px">Main lifts</div>` + `<div class="card"><div class="std-info"><button class="btn-link" data-act="stdinfo">How this is worked out</button></div>${std === null ? `<div class="empty">Add your body weight, sex and age in the Body tab to see where your lifts rank, from beginner to elite.</div>` : std.length ? std.map((x) => `<div class="std"><div class="std-top"><b>${esc(x.name)}</b><span class="std-lv">${x.level}</span></div>
          <div class="std-bar"><i style="left:${(x.pos * 100).toFixed(1)}%"></i></div><div class="std-scale">${E.LEVELS.map((l) => `<span>${l}</span>`).join('')}</div>
          <div class="sub">Est. max ${x.e1rm} lb${x.from && E.exInfo(x.from).eq.includes('dumbbell') ? ' (barbell equivalent)' : ''}, ${x.ratio.toFixed(2)}× body weight.${x.next ? ` ${x.nextLevel} at about ${x.next} lb.` : ''}</div></div>`).join('') : '<div class="empty">None of your logged lifts match the standard lifts (bench, overhead press, squat, deadlift, row) yet.</div>'}</div>`); })()}
      ${W.length ? fold('bw', 'Body weight', fmtW(W[W.length - 1].lb) + ' lb', `<div class="card"><div class="big-num">${fmtW(W[W.length - 1].lb)}<small>lb</small></div>
        ${wIn.length > 1 ? `<div class="sub">${(() => { const dw = wIn[wIn.length - 1].lb - wIn[0].lb; return dw ? `<span class="${dw < 0 ? 'delta-up' : 'delta-down'}">${dw > 0 ? '+' : ''}${fmtW(dw)} lb</span> ${rangeName}` : 'No change ' + rangeName; })()}</div>${lineChart(wIn.map((x) => ({ date: new Date(x.date), v: x.lb })), { h: 140, unit: 'lb' })}` : '<div class="sub">Log it a few times to see a chart.</div>'}</div>`) : ''}
      <button class="btn-quiet" data-act="openlib">See all exercises</button>
      <button class="pull-tab" data-act="methodinfo"><span class="pt-grab"></span><span class="pt-row"><span>How weights and reps are picked</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 14l5-5 5 5"/></svg></span></button>`;
  }

  // ---------------- body ----------------
  // v4.0: Body > Results. Strength scores (0-100) from your best recent lifts against the strength standards.
  function scoreLabel(v) { return v >= 85 ? 'Elite' : v >= 62 ? 'Advanced' : v >= 37 ? 'Intermediate' : v >= 12 ? 'Novice' : 'Beginner'; }
  function trendBadge(d) { return !d ? '<span class="tb flat">–</span>' : `<span class="tb ${d > 0 ? 'up' : 'down'}">${d > 0 ? '▲' : '▼'} ${Math.abs(d)}</span>`; }
  function scoreSpark(vals, big) {
    const W = big ? 300 : 60, H = big ? 70 : 20, pad = big ? 6 : 2;
    const nums = vals.filter((x) => x != null);
    if (nums.length < 2) return `<svg class="spark${big ? ' big' : ''}" viewBox="0 0 ${W} ${H}"></svg>`;
    const lo = Math.min(...nums) - 2, hi = Math.max(...nums) + 2, n = vals.length;
    const pts = vals.map((x, i) => (x == null ? null : [(i / (n - 1)) * (W - 2 * pad) + pad, H - pad - ((x - lo) / (hi - lo)) * (H - 2 * pad)])).filter(Boolean);
    const last = pts[pts.length - 1];
    return `<svg class="spark${big ? ' big' : ''}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><polyline points="${pts.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ')}"/><circle cx="${last[0].toFixed(1)}" cy="${last[1].toFixed(1)}" r="${big ? 4 : 2}"/></svg>`;
  }
  function resultsHTML() {
    const P = E.S.profile, bw = E.bodyweight();
    if (!P.sex || !bw) return `<div class="card"><div class="empty" style="padding:4px 0">Add your gender and body weight in the Body tab to see your strength level.</div></div>`;
    const sc = E.strengthScores();
    if (!sc || sc.now.overall == null) return `<div class="card"><div class="empty" style="padding:4px 0">Log a few main lifts (bench, rows, squats, deadlifts, presses, curls) to see your strength level.</div></div>`;
    const o = sc.now.overall, segs = 12, lit = Math.round((o / 100) * segs);
    ui.scoreOpen = ui.scoreOpen || {};
    return `<div class="card score-hero" data-act="scoreinfo">
        <div class="sh-top"><div><div class="lbl">Overall</div><div class="sh-num">${o}<small>/100</small></div><div class="sub">${scoreLabel(o)}</div></div>${trendBadge(sc.trend.overall)}</div>
        <div class="segbar">${Array.from({ length: segs }, (_, i) => `<i class="${i < lit ? 'on' : ''}" style="--h:${(i / segs) * 40}"></i>`).join('')}</div>
        <div class="sub" style="font-size:12px;margin-top:6px">Compared with other lifters your size. The strength index above compares you with your past self. Tap for more.</div></div>
      ${Object.keys(sc.groupsOf).map((g) => { const gv = sc.now.groups[g], open = ui.scoreOpen[g] !== false; const ms = sc.groupsOf[g];
        return `<div class="card score-grp ${open ? 'open' : ''}"><button class="sg-head" data-act="scoregrp" data-k="${g}"><span class="sg-name">${g}</span><span class="sg-val">${gv == null ? '—' : gv}</span>${trendBadge(sc.trend.groups[g])}<svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5"/></svg></button>
          ${open ? ms.map((m) => { const v = sc.now.muscles[m]; return `<button class="sm-row" data-act="scoremus" data-k="${m}"><span class="sm-name">${m}</span>${scoreSpark(sc.weeks.map((w) => (w && w.muscles[m] != null ? w.muscles[m] : null)))}<span class="sm-val">${v == null ? '—' : v}</span>${v == null ? '<span class="tb flat">–</span>' : trendBadge(sc.trend.muscles[m])}<span class="sm-go">›</span></button>`; }).join('') : ''}</div>`; }).join('')}`;
  }

  // v4.3: the equipment picker (Setup page and first-run setup share it)
  const GYM_DEFAULT = ['dumbbell', 'kettlebell', 'barbell', 'ezbar', 'smith', 'bench', 'cable', 'legpress', 'legmachine', 'chestmachine', 'pullup', 'dip', 'abwheel'];
  const eqDefault = (place) => Object.fromEntries(EQUIPMENT.map((e) => [e.id, place === 'gym' ? GYM_DEFAULT.includes(e.id) : e.id === 'dumbbell']));
  function eqGrid(on, act) {
    return `<div class="eq-bar"><span>${EQUIPMENT.filter((e) => on[e.id]).length} of ${EQUIPMENT.length} picked</span><button data-act="${act}all" data-k="1">Select all</button><button data-act="${act}all" data-k="0">Clear</button></div>
      ${[...new Set(EQUIPMENT.map((e) => e.grp))].map((g) => `<div class="eq-grp">${esc(g)}</div><div class="eq-grid">${EQUIPMENT.filter((e) => e.grp === g).map((e) => { const sel = !!on[e.id]; const n = EXERCISES.filter((x) => x.eq.includes(e.id)).length; return `<button class="eq-tile ${sel ? 'on' : ''}" data-act="${act}" data-k="${e.id}" aria-pressed="${sel}"><span class="eq-ic">${EQ_IC[e.id] || ''}</span><b>${esc(e.name)}</b><small>${n} lift${n === 1 ? '' : 's'}</small><span class="tile-check"></span></button>`; }).join('')}</div>`).join('')}`;
  }
  // v4.3: equipment icons (48×48 line drawings, they light up when picked)
  const EQ_IC = ((d) => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, `<svg viewBox="0 0 48 48" aria-hidden="true">${v}</svg>`])))({
    dumbbell: '<rect x="8" y="14" width="7" height="20" rx="2"/><rect x="33" y="14" width="7" height="20" rx="2"/><rect x="3" y="18" width="5" height="12" rx="1.5"/><rect x="40" y="18" width="5" height="12" rx="1.5"/><path d="M15 24h18"/>',
    kettlebell: '<path d="M16 21c-1-10 17-10 16 0"/><circle cx="24" cy="31" r="11"/><path d="M19 36h10"/>',
    medball: '<circle cx="24" cy="24" r="17"/><path d="M7 24h34M24 7c-9 9-9 25 0 34M24 7c9 9 9 25 0 34"/>',
    barbell: '<path d="M10 5v38M38 5v38M5 43h10M33 43h10M3 17h42"/><rect x="5" y="11" width="4" height="12" rx="1"/><rect x="39" y="11" width="4" height="12" rx="1"/><path d="M10 13h3v4M38 13h-3v4"/>',
    ezbar: '<path d="M2 24h8l4-5 5 10 5-10 5 10 5-10 4 5h8"/><rect x="6" y="15" width="5" height="18" rx="1.5"/><rect x="37" y="15" width="5" height="18" rx="1.5"/>',
    trapbar: '<path d="M24 9l15 8v14l-15 8-15-8V17z"/><path d="M17 20v8M31 20v8M2 24h7M39 24h7"/>',
    smith: '<path d="M10 4v40M38 4v40M5 44h38M4 21h40"/><rect x="7" y="17" width="6" height="8" rx="1.5"/><rect x="35" y="17" width="6" height="8" rx="1.5"/>',
    bench: '<rect x="5" y="18" width="38" height="7" rx="2.5"/><path d="M12 25v14M36 25v14M7 39h10M31 39h10"/>',
    cable: '<rect x="6" y="4" width="10" height="40" rx="2"/><circle cx="11" cy="9" r="2.5"/><path d="M13 9l20 18"/><path d="M30 27h8l-2 6h-4z"/><path d="M9 30h4M9 34h4M9 38h4"/>',
    legpress: '<path d="M8 42l26-30"/><path d="M29 6l12 10"/><path d="M6 32l8 10h10"/><rect x="40" y="34" width="5" height="10" rx="1"/><path d="M34 12l9 7"/>',
    legmachine: '<path d="M12 6v26h16M12 32v12M28 32v12"/><path d="M28 32l11 6"/><circle cx="40" cy="39" r="3.5"/><path d="M8 44h24"/>',
    chestmachine: '<path d="M14 6v30M14 26h12v12M10 44h20M14 36v8"/><path d="M14 14h22M36 9v10M14 20h18"/>',
    pullup: '<path d="M6 6v36M42 6v36M6 12h36"/><path d="M18 12v6M30 12v6"/>',
    dip: '<path d="M4 18h16M28 18h16M12 18v26M36 18v26M8 44h8M32 44h8"/><path d="M12 30h24"/>',
    trx: '<circle cx="24" cy="6" r="2.5"/><path d="M24 8.5v6M24 14.5l-9 22M24 14.5l9 22"/><path d="M11 37h8M29 37h8"/>',
    band: '<ellipse cx="24" cy="17" rx="17" ry="7"/><ellipse cx="24" cy="31" rx="13" ry="6"/>',
    box: '<path d="M8 17l16-8 16 8v19l-16 8-16-8z"/><path d="M8 17l16 8 16-8M24 25v19"/>',
    abwheel: '<circle cx="24" cy="27" r="12"/><circle cx="24" cy="27" r="3"/><path d="M3 27h9M36 27h9"/>',
  });
  // v4.4: spinning previews of both figure styles on the Setup page (drawn once, then flipped through like a flipbook)
  const figPrev = {};
  let figPrevTimer = null;
  function startFigPrev() {
    const els = [...document.querySelectorAll('[data-prev]')];
    if (!els.length || !window.Figure3D || !Figure3D.turntable || Figure3D.failed) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    els.forEach((el) => {
      const st = el.dataset.prev, k = Figure3D.key(st); // each saved character keeps its own spinning preview, so switching never shows the old one
      const show = (fr) => { if (!el.firstChild) { const im = new Image(); im.alt = ''; el.appendChild(im); } el.firstChild.src = fr[0]; el._fr = fr; };
      if (figPrev[k]) show(figPrev[k]);
      else if (!figPrev[k + '_busy']) { figPrev[k + '_busy'] = 1; setTimeout(() => Figure3D.turntable(st, 'db_shoulder_press', still ? 1 : 36, 240).then((fr) => { figPrev[k] = fr; if (el.isConnected) show(fr); else document.querySelectorAll(`[data-prev="${st}"]`).forEach((e) => { if (!e.firstChild) { const im = new Image(); im.alt = ''; e.appendChild(im); } e.firstChild.src = fr[0]; e._fr = fr; }); }).catch(() => {}), ({ classic: 50, male: 250, female: 450, custom: 600 }[k] || 700)); }
    });
    if (figPrevTimer || still) return;
    let i = 0;
    figPrevTimer = setInterval(() => {
      const live = [...document.querySelectorAll('[data-prev]')];
      if (!live.length) { clearInterval(figPrevTimer); figPrevTimer = null; return; }
      i++;
      live.forEach((el) => { if (el._fr && el.firstChild) el.firstChild.src = el._fr[i % el._fr.length]; });
    }, 90);
  }
  // v4.4: Setup page sections fold up; ui.suOpen remembers which are open
  const DD_IC = {
    sliders: '<svg viewBox="0 0 24 24"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2.2"/><circle cx="10" cy="17" r="2.2"/></svg>',
    plus: '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.5v7M8.5 12h7"/></svg>',
    dumbbell: '<svg viewBox="0 0 24 24"><path d="M7 12h10M4.5 9v6M7 7.5v9M17 7.5v9M19.5 9v6"/></svg>',
    person: '<svg viewBox="0 0 24 24"><circle cx="12" cy="6" r="2.6"/><path d="M12 9.5v6M8 21l4-5.5 4 5.5M6.5 12.5l5.5-2 5.5 2"/></svg>',
    steps: '<svg viewBox="0 0 24 24"><path d="M3.5 16.5V8.5c1.6 1.4 3.6 1.4 4.8-.6l5 4.6c1.4 1.2 3 1.7 4.7 1.9 1.600.2 2.500 1 2.500 2.600v1H4.500a1 1 0 0 1-1-1z"/><path d="M10.500 12.500l1.500-1.700M13 14.500l1.400-1.600"/></svg>',
    palette: '<svg viewBox="0 0 24 24"><path d="M12 3.5a8.500 8.500 0 1 0 0 17c1.500 0 2-1 1.700-2.100-.4-1.600.5-2.700 2-2.700h2.300c1.600 0 2.500-1.200 2.500-3 0-5-3.800-9.200-8.500-9.200z"/><circle cx="8" cy="11" r="1"/><circle cx="11.500" cy="7.500" r="1"/><circle cx="15.800" cy="9.500" r="1"/></svg>',
    folder: '<svg viewBox="0 0 24 24"><path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.2h7a2 2 0 0 1 2 2v7.8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/></svg>',
  };
  // v4.14: colour themes (the colours themselves live in index.html)
  const THEMES = { gold: 'Gold', ocean: 'Ocean', teal: 'Teal', grape: 'Grape', pink: 'Pink' }, MODES = { dark: 'Dark', light: 'Light', auto: 'Match phone' };
  const themeNow = () => { const g = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } }; return { c: document.documentElement.dataset.theme || 'gold', m: MODES[g('gfj.mode')] ? g('gfj.mode') : 'dark' }; };
  if (window.matchMedia) { const mq = matchMedia('(prefers-color-scheme: light)'), f = () => window.applyTheme && applyTheme(); mq.addEventListener ? mq.addEventListener('change', f) : mq.addListener && mq.addListener(f); }
  const ddOpen = (k) => !!(ui.suOpen && ui.suOpen[k]);
  // opens a section box; the caller closes it with '</div>' after the (optional) body
  const ddHead = (k, title, sum, ic, force) => { const o = ddOpen(k) || !!force; return `<div class="dd ${o ? 'open' : ''}"><button class="dd-h" data-act="suopen" data-k="${k}" aria-expanded="${o}"><span class="dd-ic">${DD_IC[ic] || ''}</span><span class="dd-t"><b>${esc(title)}</b><small>${esc(sum)}</small></span><svg class="dd-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5"/></svg></button>`; };
  function renderBody() {
    const S = E.S;
    const P = S.profile;
    const bans = Object.keys(S.bans).filter(E.banActive);
    const hurt = JOINTS.filter((j) => S.joints[j.id] && S.joints[j.id] !== 'ok');
    const recAll = E.recovery();
    const rec = E.GROUPS.map((g) => recAll.find((r) => r.group === g) || { group: g, pct: 100 }).concat(recAll.filter((r) => r.group === 'Forearms')).sort((x, y) => x.pct - y.pct);
    const bw = E.bodyweight();
    if (ui.bodyView === 'setup') { // v3.6: settings you set once live on their own page, off the Body page
      app.innerHTML = `<div class="top"><div><button class="back-link" data-act="bodyview" data-k="">‹ Body</button><h1>Settings</h1></div></div>
      <h2>Your plan</h2>
      ${(() => { const cur = { goal: P.goal, split: P.split, minutes: S.settings.minutes}; const D = Object.assign({}, cur, ui.planDraft || {}); const dirty = Object.keys(D).some((k) => D[k] !== cur[k]); const ch = (k, v) => (D[k] === v ? 'on' : '') + (D[k] === v && cur[k] !== v ? ' pending' : ''); const pp = planFor(P.place || (S.settings.equipment.barbell ? 'gym' : 'home'), D.goal, D.split); const rv = ui.suPlanKey !== pp.key; ui.suPlanKey = pp.key; const sum = [GOALS[D.goal] ? GOALS[D.goal].name : '', SPLITS[D.split] ? SPLITS[D.split].name : '', D.minutes + ' min'].filter(Boolean).join(', ');
        return `${planCard(pp, { reveal: rv && dirty, addons: S.addons, tags: [D.minutes + ' min', dirty ? 'Not saved yet' : ''] })}${ddHead('plan', 'Plan settings', dirty ? 'Changed, not saved yet' : sum, 'sliders', dirty)}${ddOpen('plan') || dirty ? `<div class="plan-box dd-b dd-pad ${dirty ? 'dirty' : ''}">
        <div class="lbl">Goal</div>
        <div class="chips">${Object.keys(GOALS).map((k) => `<button class="chip ${ch('goal', k)}" data-act="plandraft" data-k="goal" data-v="${k}">${GOALS[k].name}</button>`).join('')}</div>
        <div class="lbl">Weekly plan</div>
        <div class="chips">${Object.keys(SPLITS).map((k) => `<button class="chip ${ch('split', k)}" data-act="plandraft" data-k="split" data-v="${k}">${SPLITS[k].name}</button>`).join('')}</div>
        <div class="lbl">Workout length</div>
        <div class="chips">${[30, 40, 45, 60, 75, 90].map((m) => `<button class="chip ${ch('minutes', m)}" data-act="plandraft" data-k="minutes" data-v="${m}">${m} min</button>`).join('')}</div>
        ${dirty ? `<div class="plan-save"><button class="btn-main" data-act="plansave">Save changes</button><button class="btn-link" data-act="planundo">Undo</button></div>` : ''}
        <button class="pull-tab" data-act="methodinfo"><span class="pt-grab"></span><span class="pt-row"><span>How weights and reps are picked</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 14l5-5 5 5"/></svg></span></button>
      </div>` : ''}</div>`; })()}

      <h2 class="dd-group">Training</h2>
      ${(() => { const on = Object.keys(ADDONS).filter((k) => S.addons && S.addons[k]).map((k) => ADDONS[k].name); return ddHead('addons', 'Add-ons', on.length ? on.join(', ') + ' on' : 'None on', 'plus') + (ddOpen('addons') ? `<div class="dd-b dd-pad"><div class="sub" style="margin:0 2px 12px">Stack a method on top of your plan. Off goes straight back to the normal plan.</div>${addonCards(S.addons, 'addon')}</div>` : '') + '</div>'; })()}

      ${ddHead('equip', 'Equipment', EQUIPMENT.filter((e) => S.settings.equipment[e.id]).length + ' of ' + EQUIPMENT.length + ' picked', 'dumbbell')}${ddOpen('equip') ? `<div class="dd-b dd-pad">
      ${eqGrid(S.settings.equipment, 'eq')}
      ${S.settings.equipment.dumbbell ? (() => { const pairs = S.settings.dbMode === 'pairs' || (S.settings.dumbbells && S.settings.dumbbells.length); const max = S.settings.rackMax || 100; return `<div class="lbl" style="margin:16px 4px 8px">Dumbbells</div>
      <div class="seg seg2"><button class="${pairs ? '' : 'on'}" data-act="dbmode" data-k="rack">Gym rack</button><button class="${pairs ? 'on' : ''}" data-act="dbmode" data-k="pairs">Only certain pairs</button></div>
      ${pairs ? `<div class="card"><div class="sub" style="margin-bottom:10px">Tap each pair you own (lb). Weights only go up through these.</div>${dbGrid(S.settings.dumbbells || [], 'dbown')}</div>`
        : `<div class="card"><div class="rack-line"><b>2.5 – 25 lb</b><span>in 2.5 lb steps</span></div><div class="rack-line"><b>30 – ${max} lb</b><span>in 5 lb steps</span></div>
          <div class="lbl" style="margin-top:12px">Heaviest pair</div><div class="chips">${[50, 75, 100, 120, 150].map((m) => `<button class="chip ${max === m ? 'on' : ''}" data-act="rackmax" data-k="${m}">${m} lb</button>`).join('')}</div></div>`}`; })() : ''}
      ${S.settings.equipment.cable ? cableCard() : ''}</div>` : ''}</div>

      <div class="dd step-set"><button class="dd-h" data-act="stepsw" role="switch" aria-checked="${!!P.stepGoal}"><span class="dd-ic">${DD_IC.steps}</span><span class="dd-t"><b>Step counter</b><small>${P.stepGoal ? 'On, ' + P.stepGoal.toLocaleString() + ' a day' : 'Off'}</small></span><span class="sw ${P.stepGoal ? 'on' : ''}"></span></button>
      ${P.stepGoal ? `<div class="dd-b dd-pad"><div class="lbl" style="margin-top:0">Daily goal</div><div class="chips">${[6000, 8000, 10000, 12000].map((n) => `<button class="chip ${P.stepGoal === n ? 'on' : ''}" data-act="stepgoal" data-k="${n}">${n.toLocaleString()}</button>`).join('')}</div></div>` : ''}</div>

      <h2 class="dd-group">App</h2>
      ${(() => { const n = themeNow(), mode = document.documentElement.dataset.mode || 'dark'; return ddHead('theme', 'Colors', THEMES[n.c] + ', ' + MODES[n.m].toLowerCase(), 'palette') + (ddOpen('theme') ? `<div class="dd-b dd-pad"><div class="th-grid">${Object.keys(THEMES).map((k) => `<button class="th ${n.c === k ? 'on' : ''}" data-act="theme" data-k="${k}" aria-pressed="${n.c === k}"><i data-sw="${k}-${mode}"></i>${THEMES[k]}</button>`).join('')}</div>
      <div class="seg seg3" style="margin-bottom:0">${Object.keys(MODES).map((k) => `<button class="${n.m === k ? 'on' : ''}" data-act="thememode" data-k="${k}" aria-pressed="${n.m === k}">${MODES[k]}</button>`).join('')}</div></div>` : '') + '</div>'; })()}
      ${(() => { const st = window.Figure3D && Figure3D.style ? Figure3D.style() : 'classic'; return ddHead('figure', 'Exercise figure', { jake3d: 'Jake', jake: 'Jake', classic: 'Classic', male: 'Basic male', female: 'Basic female', custom: 'Your own' }[st] || 'Classic', 'person'); })()}${ddOpen('figure') ? `<div class="dd-b dd-pad">
      ${(() => { const st = window.Figure3D && Figure3D.style ? Figure3D.style() : 'classic'; const opt = (k, n, d) => `<button class="fig-opt ${st === k ? 'on' : ''}" data-act="figstyle" data-k="${k}" aria-pressed="${st === k}"><span class="fig-prev" data-prev="${k}"></span><b>${n}</b><small>${d}</small><span class="tile-check"></span></button>`;
        const slots = charSlots(), act = activeCharSlot(slots), full = slots.every(Boolean);
        const PH = '<span class="fig-prev fig-plus"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.6"/><path d="M5 20c.8-4 3.6-6 7-6s6.2 2 7 6"/><path d="M19 3v5M16.5 5.5h5"/></svg></span>';
        const slotCard = (c, i) => c
          ? `<div class="ch-slot ${st === 'custom' && act === i ? 'on' : ''}"><button class="ch-use ${st === 'custom' && act === i ? 'on' : ''}" data-act="charuse" data-i="${i}" aria-pressed="${st === 'custom' && act === i}">${st === 'custom' && act === i ? `<span class="fig-prev" data-prev="custom">${c.thumb ? `<img src="${c.thumb}" alt="">` : ''}</span>` : c.thumb ? `<img class="fig-prev" src="${c.thumb}" alt="">` : '<span class="fig-prev ch-ph"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.6"/><path d="M5 20c.8-4 3.6-6 7-6s6.2 2 7 6"/></svg></span>'}<b>${c.name ? esc(c.name) : 'Character ' + (i + 1)}</b><small>${c.kind === 'file' ? '3D file' : (c.sex === 'female' ? 'Female' : 'Male') + (c.face ? ', your face' : '')}</small><span class="tile-check"></span></button>
             <div class="ch-acts"><button data-act="${c.kind === 'file' ? 'modelinfo' : 'charedit'}" data-i="${i}">${c.kind === 'file' ? 'Change' : 'Edit'}</button><button data-act="chardel" data-i="${i}" aria-label="Delete character ${i + 1}">Delete</button></div></div>`
          : `<div class="ch-slot"><button class="ch-use ch-new" data-act="charnew" data-i="${i}">${PH}<b>New character</b><small>Empty slot ${i + 1}</small></button></div>`;
        const mine = `<div class="ch-head"><b>Make your own</b><small>Save up to 3. Tap one to use it.</small></div><div class="ch-slots">${slots.map(slotCard).join('')}</div>${full ? '<button class="btn-quiet ch-more" data-act="charnew" data-i="-1">Replace a character with a new one</button>' : ''}<button class="btn-quiet ch-more" data-act="modelinfo" data-i="-1">Upload a 3D figure (.glb)</button><input type="file" id="fileglb" accept=".glb,model/gltf-binary,application/octet-stream" hidden>`;
        return `<div class="fig-opts">${opt('jake3d', 'Jake', 'The real 3D you')}${opt('classic', 'Classic', 'Grey figure, worked muscles lit up')}${opt('male', 'Basic male', 'Drawn guy, blue tank')}${opt('female', 'Basic female', 'Brown hair, brown eyes')}</div>${mine}`; })()}</div>` : ''}</div>

      ${ddHead('data', 'Your data', 'Import, export and backups', 'folder')}${ddOpen('data') ? `<div class="dd-b dd-pad">
      <div class="sub" style="margin:0 2px 4px">Everything is saved on this phone only. Back it up now and then.</div>
      <button class="btn-quiet" data-act="importfb">Import workout history</button>
      <div class="sub" style="margin:6px 4px 0;font-size:13px">From Fitbod, Strong, Hevy, JEFIT, FitNotes or any CSV with date, exercise, weight and reps.</div>
      <button class="btn-quiet" data-act="exportcsv">Export all workouts (CSV)</button>
      <button class="btn-quiet" data-act="export">Save a backup</button>
      <button class="btn-quiet" data-act="importbk">Restore a backup</button>
      <button class="btn-quiet btn-danger" data-act="reset">Erase everything and start over</button></div>` : ''}</div>
      <input type="file" id="filebk" accept=".json,application/json" hidden>
      <input type="file" id="filefb" accept=".csv,text/csv,text/plain" hidden>
      <div class="sub ver-tap" data-act="ver" style="margin:22px 4px 0;color:var(--dim)">Get F*ing Jacked! v4.16.1</div>
      <div class="sub" style="margin:6px 4px 0;color:var(--dim);font-size:12px;line-height:1.45">Muscle body adapted from <a href="https://github.com/Charleeh/ecorche" target="_blank" rel="noopener" style="color:inherit">Écorché</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener" style="color:inherit">CC BY-SA 4.0</a>. Based on BodyParts3D, © The Database Center for Life Science, CC BY 4.0, and Z-Anatomy by Gauthier Kervyn, CC BY-SA 4.0.</div>`;
      return;
    }
    app.innerHTML = `<div class="top"><div class="title-i"><h1>Body</h1><button class="info-btn inline" data-act="bodyinfo" aria-label="What’s on this page">i</button></div><button class="setup-btn" data-act="bodyview" data-k="setup" aria-label="Settings: plan, equipment, figure and data"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/></svg>Settings</button></div>

      <h2>Muscle recovery <button class="info-btn inline" data-act="recinfo" aria-label="How recovery is estimated">i</button></h2>
      <div class="card">${window.Muscle3D ? `<div class="m3d rec-body" data-keep data-key="m3d-recovery"><div class="m3d-stage" data-m3d="recovery" role="img" aria-label="Your muscles, coloured by how recovered they are"><div class="rec-wait">${muscleMap([], []).replace('0 0 240 264', '0 0 120 250')}Loading your body</div></div>
        <div class="m3d-btns"><button type="button" class="chip" data-m3="front">Front</button><button type="button" class="chip" data-m3="back">Back</button></div></div>
        <div class="rec-key"><span><i class="k-low"></i>Tired</span><span><i class="k-mid"></i>Recovering</span><span><i class="k-ok"></i>Ready</span></div>` : ''}${rec.map((r) => `<div class="rec-row"><span class="rec-g">${r.group}</span><div class="track"><div class="fill ${r.pct >= 90 ? 'met' : r.pct < 50 ? 'low' : ''}" style="width:${r.pct}%"></div></div><span class="rec-p">${r.pct}%</span><small>${r.pct >= 90 ? 'Ready' : 'Trained ' + (r.hoursAgo < 24 ? r.hoursAgo + ' h ago' : Math.round(r.hoursAgo / 24) + ' d ago')}</small></div>`).join('')}</div>

      <h2>Injuries &amp; avoiding</h2>
      <div class="card">
        ${hurt.length ? hurt.map((j) => { const lv = S.joints[j.id]; return `<div class="inj"><div class="inj-top"><b>${j.name}</b><span class="inj-lv ${lv}">${lv === 'injured' ? 'Injured' : 'Sore'}</span></div>
          <div class="inj-tip">${lv === 'injured' ? 'Skipping anything that loads it.' : 'Skipping the hardest moves for it.'} ${esc(JOINT_TIPS[j.id] || '')}</div>
          <div class="inj-btns"><button class="ghost" data-act="joint" data-j="${j.id}" data-k="${lv === 'injured' ? 'sore' : 'injured'}">${lv === 'injured' ? 'Feeling better: just sore' : 'Worse: mark injured'}</button><button class="ghost" data-act="joint" data-j="${j.id}" data-k="ok">Healed</button></div></div>`; }).join('') : '<div class="empty" style="padding:4px 0 8px">No injuries. Everything is in the plan.</div>'}
        <div class="two-btn"><button class="btn-quiet" data-act="injadd">+ Add an injury</button><button class="btn-quiet" data-act="painsheet">Log pain</button></div>
        <div class="inj-sub">Avoiding these exercises</div>
        ${bans.length ? bans.map((id) => { const b = S.bans[id]; return `<div class="ban"><div>${esc(E.exInfo(id).name)}<small>${esc(b.note || '')}${b.until ? ' Back on ' + fmtDate(b.until, { month: 'short', day: 'numeric' }) + '.' : ''}</small></div><button data-act="unban" data-id="${id}">Allow again</button></div>`; }).join('') : '<div class="sub">None. Tap ⋯ on an exercise to drop it.</div>'}
      </div>

      <h2>Pain log</h2>
      <div class="card">${S.painLog.length ? S.painLog.slice().reverse().slice(0, 12).map((p) => `<div class="pain"><b>${fmtDate(p.at, { month: 'short', day: 'numeric' })}: ${esc((JOINTS.find((j) => j.id === p.joint) || { name: 'Other' }).name)}, ${esc(p.severity)}</b>${p.ex ? ` <span>on ${esc(E.exInfo(p.ex).name.toLowerCase())}</span>` : ''}${p.note ? `<br><span>${esc(p.note)}</span>` : ''}</div>`).join('') : '<div class="empty">No pain logged.</div>'}</div>

      <h2>Talk it through</h2>
      <div class="card"><div class="sub" style="color:var(--soft)">Copy a summary of your injuries, pain log and last workouts, then paste it to Claude. Claude can work out what’s causing it and update the app.</div>
        <button class="btn-main" data-act="copysum" style="margin-top:12px;height:52px;font-size:21px">Copy summary for Claude</button>
        <div class="sub" style="color:var(--soft);margin-top:14px">Or copy your workouts (sets, weights, minutes, estimated calories) to track alongside food in Claude.</div>
        <div class="two-btn"><button class="btn-quiet" data-act="copyclaude" data-k="7">Last 7 days</button><button class="btn-quiet" data-act="copyclaude" data-k="30">Last 30 days</button></div></div>

      <h2>About you</h2>
      <div class="card">
        <div class="about-note ${P.sex && P.age && bw ? 'ok' : ''}">${P.sex && P.age && bw ? `✓ Your lifts are rated against ${P.sex === 'f' ? 'strength standards for women' : P.sex === 'm' ? 'strength standards for men' : 'the middle of the men’s and women’s strength standards'} around ${P.age} at ${fmtW(bw)} lb. See Strength level on Progress.` : `Add ${[!P.sex && 'gender', !P.age && 'age', !bw && 'body weight'].filter(Boolean).join(', ')} to rate your lifts against strength standards (Progress → Strength level).`}</div>
        <div class="chips">${WHO.map(([k, n]) => `<button class="chip ${P.sex === k ? 'on' : ''}" data-act="sex" data-k="${k}" aria-pressed="${P.sex === k}">${n}</button>`).join('')}</div>
        <div class="about-row"><label>Age<input id="age-in" class="text-in" inputmode="numeric" value="${P.age || ''}" placeholder="—"></label>
          <label>Height<span class="ht"><input id="ht-ft" class="text-in" inputmode="numeric" value="${P.heightIn ? Math.floor(P.heightIn / 12) : ''}" placeholder="ft"><input id="ht-in" class="text-in" inputmode="numeric" value="${P.heightIn ? P.heightIn % 12 : ''}" placeholder="in"></span></label></div>
        <div class="lbl" style="margin-top:14px">Body weight</div>
        <div class="bw-row"><input id="bw-in" class="text-in" inputmode="decimal" placeholder="${bw ? fmtW(bw) : 'Weight'}" aria-label="Body weight in pounds"><span class="bw-u">lb</span><button class="btn-small" data-act="bwsave">Save</button></div>
        <div class="sub" style="margin-top:8px">${bw ? `Last: ${fmtW(bw)} lb on ${fmtDate(S.weights[S.weights.length - 1].date, { month: 'short', day: 'numeric' })}. Chart is on the Progress tab.` : 'Log it now and then. The chart shows on Progress.'}</div>
      </div>

`;
  }


  // ---------------- actions ----------------
  function updateSet(i, j, field, val) {
    const plan = curPlan();
    const it = plan && plan.items[i];
    if (!it || !it.sets[j]) return; // that set was removed while its box was still being typed in
    it.sets[j][field] = val;
    if (it.sets[j].warm) return E.save();
    for (let k = j + 1; k < it.sets.length; k++) if (!it.sets[k].done && !it.sets[k].warm) it.sets[k][field] = val;
    E.save();
  }
  function nextLabel(c, i, j) {
    const it = c.items[i];
    const nj = it.sets.findIndex((s, k) => k > j && !s.done);
    if (nj >= 0) return E.exInfo(it.ex).name + (it.sets[nj].warm ? ', warm-up' : ', set ' + (it.sets.slice(0, nj + 1).filter((s) => !s.warm).length)); // warm-ups aren't counted in the set number
    const ni = c.items.findIndex((x, k) => k > i && x.sets.some((s) => !s.done));
    if (ni >= 0) return E.exInfo(c.items[ni].ex).name;
    const anyLeft = c.items.findIndex((x) => x.sets.some((s) => !s.done));
    return anyLeft >= 0 ? E.exInfo(c.items[anyLeft].ex).name : 'Finish workout';
  }
  function lastWeight(id) {
    const s = E.sessionsFor(id);
    if (!s.length) return null;
    return Math.max(...s[s.length - 1].sets.map((x) => x.w));
  }
  function afterPlanChange() {
    if (!E.S.current) ui.plan = null;
  }

  document.addEventListener('keydown', (ev) => {
    if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches && ev.target.matches('.block-box')) { ev.preventDefault(); ev.target.click(); }
  });
  document.addEventListener('click', (ev) => {
    unlockAudio();
    if (eatClick) { ev.preventDefault(); ev.stopPropagation(); eatClick = false; return; }
    const el = ev.target.closest('[data-act]');
    if (!el) return;
    const ae = document.activeElement;
    if (ae && ae !== el && ae.matches && ae.matches('input[data-f], #steps-in, #bw-in')) ae.blur(); // fires 'change' first
    const act = el.dataset.act;
    if (!ui.detail && ['dview', 'dtab', 'libg', 'libopen', 'libback', 'restpick', 'restset', 'repall', 'savenote', 'warmup'].includes(act)) return;
    if (act === 'close' && ev.target !== el) return;
    const i = el.dataset.i != null ? +el.dataset.i : null;
    const j = el.dataset.j != null ? +el.dataset.j : null;
    const c = E.S && E.S.current;
    const s = ui.setup;
    switch (act) {
      // setup
      case 'su': { const v = el.dataset.v; s[el.dataset.k] = isNaN(+v) ? v : +v; if (el.dataset.k === 'goal') s.split = v === 'tone' ? 'glute' : 'ppl'; if (el.dataset.k === 'place' && v === 'gym') s.minutes = Math.max(s.minutes, 60); if (el.dataset.k === 'place') s.eq = eqDefault(v); renderSetup(); break; }
      case 'suchar': { const a = charSlots(), k = activeCharSlot(a), c = a[k]; openBuilder(el, c && c.kind !== 'file' ? { slot: k } : { fresh: true, sex: s.sex === 'f' ? 'female' : 'male' }); break; }
      case 'suskip': s.skipChar = true; renderSetup(); break;
      case 'suunskip': s.skipChar = false; renderSetup(); break;
      case 'sudb': { const w = +el.dataset.v; s.dumbbells = s.dumbbells.includes(w) ? s.dumbbells.filter((x) => x !== w) : s.dumbbells.concat(w); renderSetup(); break; }
      case 'suaddon': s.addons[el.dataset.k] = !s.addons[el.dataset.k]; renderSetup(); break;
      case 'climbgo': E.climbStart('finger'); openClimb(); break;
      case 'climbopen': E.climbPause(false); openClimb(); break;
      case 'climbhide': E.climbPause(true); E.climbLook(false); hideClimb(); break;
      case 'climbpause': E.climbPause(!E.S.climb.pausedAt); unlockAudio(); drawClimb(); break;
      case 'climbphase': unlockAudio(); E.climbStart('climb'); openClimb(); break;
      case 'climbmore': E.S.climb.start = Date.now() - E.climbLen(); E.S.climb.mins += 5; E.save(); drawClimb(); break;
      case 'climbstop': { const early = E.climbMs() < E.climbLen(), m = E.climbEnd(); hideClimb(); if (wakeLock && !E.S.current) { wakeLock.release(); wakeLock = null; } toast(m ? m + ' min of climbing saved' : 'Climb ended. Nothing saved' + (early ? ' (under a minute)' : '')); break; }
      case 'climbskip': E.S.climbSkip = el.dataset.v === '1' ? Date.now() : null; E.save(); render(); break;
      case 'climbdel': if (confirm('Delete this climb from your log?')) { E.S.climbs = E.S.climbs.filter((x) => x.date !== el.dataset.k); E.save(); render(); } break;
      case 'climbinfo': infoSheet('climb'); break;
      case 'addon': { const k = el.dataset.k; E.S.addons[k] = !E.S.addons[k]; E.save(); ui.plan = null; render(); toast(ADDONS[k].name + (E.S.addons[k] ? ' added to your plan' + (E.S.current && k !== 'climb' ? '. It starts next workout' : '') : ' off. Back to the normal plan')); break; }
      case 'stickpick': if (!el.dataset.k) { closeSheet(); nextUp(i); break; } // falls through
      case 'stick': { E.setSticking(el.dataset.k); ui.plan = null; if (act === 'stickpick') { closeSheet(); nextUp(i); } else render(); const m = { bottom: 'Next chest day adds a deep chest press for the bottom.', mid: 'Next chest day adds overhead press for the middle.', top: 'Next chest day adds lockout work for the top.', smooth: 'Smooth. No weak-point lift next time.' }; toast(m[el.dataset.k]); break; }
      case 'sujoint': s.joints[el.dataset.k] = s.joints[el.dataset.k] ? null : 'sore'; renderSetup(); break;
      case 'sustart': {
        s.name = $('#su-name').value.trim();
        if (s.place === 'home' && s.eq.dumbbell && !s.dumbbells.length) { toast('Pick the dumbbells you have'); break; }
        const joints = {}; Object.keys(s.joints).forEach((k) => s.joints[k] && (joints[k] = 'sore'));
        E.setup(Object.assign({}, s, { joints, equipment: s.eq }));
        E.S.addons = Object.assign({}, s.addons); E.save();
        { const cs = charSlots(); if (window.Figure3D && Figure3D.setStyle) Figure3D.setStyle(cs[activeCharSlot(cs)] && !s.skipChar ? 'custom' : basicFig(s.sex)); }
        ui.setup = null; ui.plan = null; render(); window.scrollTo(0, 0);
        toast('You’re set' + (s.name ? ', ' + s.name : '') + '. First workout is ready');
        break;
      }

      case 'ver': { // hidden: tap the version 5 times quickly
        const now = Date.now(); ui.verTaps = (ui.verTaps || []).filter((t) => now - t < 3000).concat(now);
        if (ui.verTaps.length >= 5) { ui.verTaps = []; const on = localStorage.getItem('gfj.honest') !== '1'; if (window.Figure3D && Figure3D.setHonest) Figure3D.setHonest(on); else localStorage.setItem('gfj.honest', on ? '1' : '0'); toast(on ? 'Anatomically honest mode: on' : 'Anatomically honest mode: off'); }
        break;
      }
      case 'charnew': { const i = +el.dataset.i; if (i < 0 && charSlots().every(Boolean)) { replaceSheet('charover', 'You can keep 3. Pick the one your new character will replace. Nothing changes until you save.'); break; } openBuilder(el, i >= 0 ? { slot: i, fresh: true } : { fresh: true }); break; }
      case 'charover': closeSheet(); openBuilder(el, { slot: +el.dataset.i, fresh: true }); break;
      case 'modelinfo': ui.modelSlot = +el.dataset.i;
        if (ui.modelSlot < 0 && charSlots().every(Boolean)) { replaceSheet('modelinfo', 'You can keep 3. Pick the one your 3D figure will replace. Nothing changes until you save.'); break; }
        sheet(`<h3>Upload a 3D figure</h3><p>Got a 3D model of yourself? It can do your exercises. It stays on this phone.</p><ul class="mdl-need"><li><b>A .glb file</b>, up to 60 MB</li><li><b>One standing person</b>, arms out to the sides</li><li><b>Rigged</b>, so it has a skeleton. Mixamo and Higgsfield can both add one.</li></ul><button class="btn-main" data-act="modelpick">Choose file</button><button class="btn-quiet" data-act="close">Not now</button>`); break;
      case 'modelpick': $('#fileglb') && $('#fileglb').click(); break;
      case 'modelsave': case 'modelput': { const m = ui.model; if (!m || m.busy) break;
        if (el.dataset.act === 'modelsave') m.name = ($('#mdlname') ? $('#mdlname').value : '').trim().slice(0, 14);
        let to = el.dataset.act === 'modelput' ? +el.dataset.i : ui.modelSlot; const a = charSlots();
        if (!(to >= 0)) to = a.findIndex((x) => !x);
        if (!(to >= 0)) { replaceSheet('modelput', 'You can keep 3. The one you pick is replaced.'); break; }
        m.busy = true;
        Promise.all([import('./custom/char.js'), import('./custom/face.js')]).then(([C, F]) => F.saveModel(m.file, to).then(() => { F.deleteFace(to); C.setCfg(Object.assign(C.defaults('male'), { kind: 'file', name: m.name || '3D figure', thumb: m.thumb }), to); ui.model = null; closeSheet(); charChanged('Saved. Your 3D figure is in use.'); }))
          .catch(() => { m.busy = false; toast('Could not save it. This phone may be out of space.'); });
        break; }
      case 'charedit': openBuilder(el, { slot: +el.dataset.i }); break;
      case 'charuse': import('./custom/char.js').then((C) => { C.getSlots(); C.useSlot(+el.dataset.i); charChanged('Figure: character ' + (+el.dataset.i + 1)); }); break;
      case 'chardel': { const i = +el.dataset.i;
        sheet(`<h3>Delete character ${i + 1}?</h3><p>Its body, hair and face photo are removed from this phone. This can’t be undone.</p><button class="btn-main" style="background:#e5484d;color:#fff" data-act="chardelok" data-i="${i}">Delete character ${i + 1}</button><button class="btn-quiet" data-act="close">Keep it</button>`); break; }
      case 'chardelok': { const i = +el.dataset.i; closeSheet();
        Promise.all([import('./custom/char.js'), import('./custom/face.js')]).then(([C, F]) => { const on = !window.Figure3D || Figure3D.style() === 'custom', msg = 'Character ' + (i + 1) + ' deleted'; C.deleteSlot(i); F.deleteFace(i); F.deleteModel(i); if (on) charChanged(msg); else { Figure3D.reloadCustom(); render(); toast(msg); } }); break; }
      case 'theme': case 'thememode': try { localStorage.setItem(act === 'theme' ? 'gfj.theme' : 'gfj.mode', el.dataset.k); } catch (e) { toast('Not saved: this phone is full.'); break; } applyTheme(); render(); break;
      case 'figstyle': if (window.Figure3D && Figure3D.setStyle) { Figure3D.setStyle(el.dataset.k); render(); toast('Figure: ' + ({ jake3d: 'Jake', classic: 'Classic', male: 'Basic male', female: 'Basic female' }[el.dataset.k] || 'Classic')); } break;
      case 'plandraft': { const k = el.dataset.k, v = el.dataset.v; ui.planDraft = ui.planDraft || {}; ui.planDraft[k] = isNaN(+v) ? v : +v; render(); break; }
      case 'stepsw': { const P = E.S.profile; if (P.stepGoal) { P.lastStepGoal = P.stepGoal; P.stepGoal = 0; } else P.stepGoal = P.lastStepGoal || 8000; E.save(); render(); toast(P.stepGoal ? 'Step counter on' : 'Step counter off'); break; }
      case 'stepgoal': E.S.profile.stepGoal = +el.dataset.k; E.save(); render(); break;
      case 'planundo': ui.planDraft = null; render(); break;
      case 'plansave': {
        const d = ui.planDraft || {}; const P = E.S.profile;
        if (d.goal != null) P.goal = d.goal;
        if (d.split != null && d.split !== P.split) { P.split = d.split; E.S.rotIdx = 0; ui.planDay = null; }
        if (d.minutes != null) E.S.settings.minutes = d.minutes;
        ui.planDraft = null; E.save(); afterPlanChange(); render(); toast('Saved ✓ Your next workout uses the new plan');
        break;
      }
      case 'bodytab': ui.bodyTab = el.dataset.k; render(); break;
      case 'scoregrp': ui.scoreOpen = ui.scoreOpen || {}; ui.scoreOpen[el.dataset.k] = ui.scoreOpen[el.dataset.k] === false; render(); break;
      case 'scoreinfo': sheet(`<h3>Strength level</h3><ol class="steps-list"><li>The strength index at the top of Progress compares you with yourself (every lift starts at 100). Strength level compares you with other lifters like you, at your size.</li><li>Each muscle gets a level from 0 to 100: where your best recent lifts for it sit on strength standards for men or women at your body weight (the middle of the two if you picked nonbinary or prefer not to say). 0 is just starting, 100 is elite.</li><li>A lift counts fully for the muscle it mainly works and partly for its helpers (bench press also counts a little for shoulders and triceps).</li><li>Push, Pull and Legs average their muscles. Strength level averages all of them.</li><li>The arrows compare with 4 weeks ago. The little lines show the last 8 weeks.</li><li>Calves and core aren’t scored: there’s no good strength standard for them.</li></ol>`); break;
      case 'scoremus': { const m = el.dataset.k, sc = E.strengthScores(); const v = sc && sc.now.muscles[m]; const L = sc ? sc.liftsOf[m] : {};
        const rows = Object.keys(L).sort((a, b) => L[b] - L[a]).map((k) => { const x = sc.now.lifts[k]; const st = sc.standards[k];
          return `<div class="sm-lift"><div><b>${esc(st.name)}</b><small>${L[k] === 1 ? 'Main lift' : 'Helps (' + Math.round(L[k] * 100) + '%)'}</small></div>${x ? `<div class="sm-lift-r"><b>${Math.round(x.pos * 100)}</b><small>${esc(x.level || '')}${x.from ? ' · from ' + esc(E.exInfo(x.from).name.toLowerCase()) : ''}</small></div>` : '<div class="sm-lift-r"><small>Not logged yet</small></div>'}</div>`; }).join('');
        sheet(`<h3>${esc(m)}: ${v == null ? '—' : v}/100</h3><div class="sub" style="margin-bottom:6px">${v == null ? '' : scoreLabel(v) + '. '}Change vs 4 weeks ago: ${sc ? (sc.trend.muscles[m] > 0 ? '+' : '') + (sc.trend.muscles[m] || 0) : 0}</div>${scoreSpark(sc ? sc.weeks.map((w) => (w && w.muscles[m] != null ? w.muscles[m] : null)) : [], true)}<div class="lbl" style="margin-top:12px">From these lifts</div>${rows}`); break; }
      case 'suopen': { ui.suOpen = ui.suOpen || {}; ui.suOpen[el.dataset.k] = !ui.suOpen[el.dataset.k]; render(); break; }
      case 'bodyview': ui.bodyView = el.dataset.k || null; render(); window.scrollTo(0, 0); break;
      case 'tab': if (ui.tab !== el.dataset.k) { ui.bodyView = null; if (ui.planDraft) { ui.planDraft = null; toast('Plan changes not saved'); } ui.tab = el.dataset.k; ui.detail = null; app.classList.remove('tabin'); void app.offsetWidth; app.classList.add('tabin'); render(); window.scrollTo(0, 0); } break;
      case 'close': closeSheet(); break;
      case 'pacesheet': paceSheet(); break;
      case 'pacetrim': E.trimSets(); closeSheet(); render(); toast('One less set on what’s left'); break;
      case 'paceskip': if (c && c.items[i] && c.items[i].ex === el.dataset.id) { c.items.splice(i, 1); E.save(); } closeSheet(); render(); break;
      case 'paceok': c.paceOk = E.timeCheck().over; E.save(); closeSheet(); render(); break;
      case 'weeksheet': { const t = ev.target.closest('[data-w]'); ui.weekPick = t ? +t.dataset.w : E.blockInfo(new Date()).week; weekSheet(); break; }
      case 'weekpick': ui.weekPick = +el.dataset.k; weekSheet(); break;
      case 'backgo': { const c = E.takeComeback(); afterPlanChange(); render(); window.scrollTo(0, 0); if (c) toast('Now on ' + c.name + ', easing back in'); break; }
      case 'backskip': E.skipComeback(); afterPlanChange(); render(); toast('Plan left as it was'); break;
      case 'backwhy': sheet(`<h3>What time off does</h3><ol class="steps-list">
        <li><b>Up to about 4 weeks:</b> strength barely drops. That’s from a 2013 review of 103 studies. So you carry on instead of starting over.</li>
        <li><b>3 weeks off, then back:</b> people who took breaks ended up as strong and as big as people who never stopped (2011 study, new lifters).</li>
        <li><b>10 weeks off:</b> strength and size dropped, but came back fast once training restarted (2024 study).</li>
        <li><b>Over 60?</b> Strength can fade a little sooner, so go lighter if it feels heavy.</li></ol>
        <p>One less set and the lighter weights after a long break are common coaching practice, not exact numbers from a study. If you were sick or hurt, take it slower.</p><button class="btn-main" data-act="close">Got it</button>`); break;
      case 'weekset': { const live = !!E.S.current; E.setWeek(ui.weekPick); afterPlanChange(); closeSheet(); render(); toast(live ? WEEKS[ui.weekPick].name + ' starts with your next workout' : 'Now on ' + WEEKS[ui.weekPick].name); break; }
      case 'pickday': ui.planDay = el.dataset.k; ui.plan = null; render(); break;
      case 'start': E.startWorkout(ensurePlan()); ui.plan = null; ui.planDay = null; keepAwake(); render(); window.scrollTo(0, 0); break;
      case 'detail': openDetail(i); break;
      case 'detailv': closeSheet(); openDetail(i, el.dataset.v); break;
      case 'dclose': closeDetail(); break;
      case 'dview': ui.detail.view = el.dataset.v; ui.detail.tab = 0; ui.detail.q = ''; renderDetail(); $('#detail .detail').scrollTop = 0; break;
      case 'dtab': ui.detail.tab = +el.dataset.k; renderDetail(); break;
      case 'repall': ui.detail.all = true; renderDetail(); break;
      case 'calm': ui.calOff = Math.min(0, (ui.calOff || 0) + +el.dataset.d); ui.calSel = null; render(); break;
      case 'calday': { // first tap: highlight and show what you did; second tap: jump to it in the list
        const k = el.dataset.k;
        if (ui.calSel !== k) { ui.calSel = k; render(); break; }
        const hs = E.S.history.filter((h) => dkey(new Date(h.date)) === k); const id = hs.length ? hs[hs.length - 1].id : null;
        ui.calSel = null; ui.openLog = id; render();
        const c = id && app.querySelector(`.card[data-id="${id}"]`); if (c) c.scrollIntoView({ behavior: 'smooth', block: 'start' });
        break; }
      case 'restpick': restSheet(); break;
      case 'restset': { const plan = curPlan(); const it = plan.items[ui.detail.i]; it.rest = +el.dataset.k; E.S.rest[it.ex] = it.rest; (E.S.restSet = E.S.restSet || {})[it.ex] = 1; E.save(); closeSheet(); renderDetail(); render(); break; }
      case 'savenote': { const it = curPlan().items[ui.detail.i]; const v = $('#ex-note').value.trim(); if (v) E.S.notes[it.ex] = v; else delete E.S.notes[it.ex]; E.save(); toast('Note saved'); ui.detail.view = 'main'; renderDetail(); break; }
      case 'warmup': addWarm(curPlan().items[ui.detail.i]); ui.detail.view = 'main'; renderDetail(); render(); break;
      case 'leftedit': leftSheet(i, true); break;
      case 'machine': machineSheet(el.dataset.ex); break;
      case 'cableown': machineSheet(cableLifts()[0].id, 'all'); break;
      case 'cablestep': { const k = +el.dataset.k; ui.mach = { id: cableLifts()[0].id, scope: 'all' }; machineSave(k === 5 ? null : stackList(k, k, CABLE_TOP[k])); break; }
      case 'machscope': ui.mach.scope = el.dataset.k; overlay.querySelectorAll('[data-act="machscope"]').forEach((b) => b.classList.toggle('on', b === el)); break;
      case 'machsave': { const L = parseWeights($('#mc-list').value); if (L.length < 2) { toast('Enter at least two weights'); break; } machineSave(L); break; }
      case 'machclear': machineSave(null); break;
      case 'addwarm': addWarm(curPlan().items[i]); setOpen = null; render(); break;
      case 'w': case 'r': {
        const it = curPlan().items[i], st = it && it.sets[j]; if (!st) { render(); break; } // the set is gone: just redraw
        const ex = E.exInfo(it.ex), d = +el.dataset.d;
        const val = act === 'w' ? E.nudgeW(st.w, ex, d) : Math.max(0, st.r + d * (ex.unit === 'sec' ? 5 : 1));
        updateSet(i, j, act, val); render(); break;
      }
      case 'check': {
        const it = c.items[i], st = it.sets[j];
        if (!st) { renderDetail(); break; } // that set was just removed
        st.done = !st.done;
        if (st.done && E.S.notes[it.ex] && !it.noted) { it.noted = true; toast('📝 ' + E.S.notes[it.ex], 4500); }
        if (st.done) {
          // Real rest = time since the last set of this exercise, minus about how long a set takes.
          const now = Date.now(), ex = E.exInfo(it.ex);
          if (it.lastAt && !st.warm) {
            const rest = (now - it.lastAt) / 1000 - (ex.unit === 'sec' ? st.r : 30);
            if (rest >= 10 && rest <= 420) (it.rests = it.rests || []).push(Math.round(rest));
          }
          it.lastAt = now;
          // Short on reps? Aim the rest of the sets at what you actually got.
          if (!st.warm && st.tr && st.r < st.tr) it.sets.forEach((x, k) => { if (k > j && !x.done && !x.warm) x.r = st.r; });
          // a warm-up you skipped doesn't hold anything up
          const allDone = c.items.every((x) => x.sets.every((y) => y.done || y.warm));
          if (!allDone) startTimer(it.rest, nextLabel(c, i, j)); else stopTimer();
          if (it.sets.every((y) => y.done || y.warm)) it.open = false;
        }
        E.save();
        render();
        if (st.done && !st.warm && it.sets.every((y) => y.done || y.warm)) leftSheet(i);
        break;
      }
      case 'leftpick': ui.leftVal = +el.dataset.k; overlay.querySelectorAll('.lft').forEach((b) => b.classList.toggle('on', b === el)); overlay.querySelector('[data-act="leftok"]').disabled = false; break;
      case 'leftok': {
        if (ui.leftVal == null) break;
        c.items[i].left = ui.leftVal; E.save();
        if (!ui.leftEdit && stickDue(c.items[i])) { stickSheet(i); break; }
        closeSheet();
        if (ui.leftEdit) { ui.leftEdit = false; renderDetail(); render(); toast('Changed'); break; }
        nextUp(i);
        break;
      }
      case 'treset': E.S.timer.endsAt = Date.now() + (E.S.timer.base || E.S.timer.total) * 1000; E.S.timer.total = E.S.timer.base || E.S.timer.total; E.S.timer.beeped = false; E.save(); tick(); break;
      case 'kcalinfo': { const h = E.S.history.find((x) => x.id === ui.summary) || E.S.history[E.S.history.length - 1], k = h.kcalMeta || E.kcalFor(h), P = E.S.profile;
        sheet(`<h3>How calories are estimated</h3><ol class="steps-list"><li>Effort level (MET) × your resting burn × minutes. The effort levels come from the 2024 Compendium of Physical Activities, the standard research table: 3.5 for normal sets with rests, 5.0–6.0 for hard heavy lifting, 5.8 for circuits.</li><li>This workout: ${k ? `${k.mins} active minutes at effort ${k.met}, ${fmtW(k.bw)} lb` : 'your logged minutes and weight'}. More sets in less time means a higher effort level.</li><li>${k && k.how === 'yours' ? 'Your resting burn is worked out from your age, height, weight and gender (the Harris-Benedict equation; nonbinary and prefer not to say use the middle of its two versions).' : k && h && h.kcalMeta && !h.kcalMeta.how ? 'This workout was logged before the app used your own resting burn, so it uses the standard average for your weight.' : 'Add your sex, age and height in About you to use your own resting burn. Until then it uses the standard average for your weight.'}</li><li>It’s an estimate. Research puts these within about 20% for most people. A heart-rate watch will be closer.</li></ol><button class="btn-main" data-act="close">Got it</button>`); break; }
      case 'kcalgo': ui.summary = null; ui.tab = 'body'; render(); window.scrollTo(0, 0); break;
      case 'sumdone': ui.tab = 'log'; ui.openLog = ui.summary; ui.summary = null; render(); window.scrollTo(0, 0); break;
      case 'addset': { const it = curPlan().items[i]; const last = it.sets[it.sets.length - 1]; it.sets.push({ w: last.w, r: last.r, tr: last.tr, done: false }); it.open = true; E.save(); render(); break; }
      case 'delset': { const it = curPlan().items[i], j = +el.dataset.j; if (it.sets.length > 1) { it.sets.splice(j, 1); setOpen = null; E.save(); render(); toast('Set deleted'); } break; }
      case 'rmset': { const it = curPlan().items[i]; const k = it.sets.map((x) => x.done).lastIndexOf(false); it.sets.splice(k >= 0 ? k : it.sets.length - 1, 1); E.save(); render(); break; }
      case 't-': E.S.timer.endsAt -= 15000; E.S.timer.total = Math.max(15, E.S.timer.total - 15); E.save(); tick(); break;
      case 't+': if (E.S.timer.endsAt < Date.now()) { E.S.timer.endsAt = Date.now(); E.S.timer.beeped = false; } E.S.timer.endsAt += 15000; E.S.timer.total += 15; E.save(); tick(); break;
      case 'tskip': stopTimer(); break;
      case 'exmenu': exMenu(i); break;
      case 'swapback': { const plan = curPlan(); const o = E.revertSwap(plan, i); if (!o) break; E.save(); closeSheet(); if (ui.detail) { const ni = plan.items.findIndex((x) => x.ex === o); ui.detail = { i: ni, view: 'main', tab: 0 }; } render(); toast('Back to ' + E.exInfo(o).name.toLowerCase()); break; }
      case 'swapto': { const plan = curPlan(); E.swapTo(plan, i, el.dataset.ex); E.save(); closeSheet(); if (ui.detail) { const ni = plan.items.findIndex((x) => x.ex === el.dataset.ex); ui.detail = { i: ni, view: 'main', tab: 0 }; } render(); toast('Swapped to ' + E.exInfo(el.dataset.ex).name.toLowerCase()); break; }
      case 'dislike': {
        const plan = curPlan(); const id = plan.items[i].ex; E.dislike(id);
        const opts = E.swapOptions(plan, i);
        if (opts.length) E.swapTo(plan, i, opts[0].id); else if (!plan.items[i].sets.some((x) => x.done)) plan.items.splice(i, 1);
        E.save(); closeSheet(); ui.detail = null; render(); toast('Got it. ' + E.exInfo(id).name + ' won’t come up again'); break;
      }
      case 'rmex': { const plan = curPlan(); if (c && plan.items[i] && plan.items[i].sets.some((x) => x.done) && !confirm('Remove ' + E.exInfo(plan.items[i].ex).name + '? Its logged sets won’t be saved.')) break; plan.items.splice(i, 1); E.save(); closeSheet(); ui.detail = null; render(); break; }
      case 'painsheet': painSheet(i); break;
      case 'pj': pain.joint = el.dataset.k; document.querySelectorAll('#pjoint .opt').forEach((b) => b.classList.toggle('on', b === el)); $('#ptip').innerHTML = JOINT_TIPS[pain.joint] ? `<div class="tip">${esc(JOINT_TIPS[pain.joint])}</div>` : ''; break;
      case 'ps': pain.sev = el.dataset.k; document.querySelectorAll('#psev .opt').forEach((b) => b.classList.toggle('on', b === el)); break;
      case 'painsave': {
        if (!pain.joint || !pain.sev) { toast('Pick where and how bad'); break; }
        const note = $('#pnote').value.trim();
        if (pain.i != null) {
          const plan = curPlan(); const id = plan.items[pain.i].ex;
          E.reportPain(id, pain.joint, pain.sev, note);
          const opts = E.swapOptions(plan, pain.i);
          if (opts.length) E.swapTo(plan, pain.i, opts[0].id); else if (!plan.items[pain.i].sets.some((x) => x.done)) plan.items.splice(pain.i, 1);
          E.save(); closeSheet(); ui.detail = null; render();
          toast(opts.length ? 'Logged. Swapped to ' + opts[0].name.toLowerCase() : 'Logged and removed');
        } else { E.reportPain(null, pain.joint, pain.sev, note); closeSheet(); afterPlanChange(); render(); toast('Logged'); }
        break;
      }
      case 'addex': addExSheet(); break;
      case 'addexpick': {
        const ex = E.EX[el.dataset.ex];
        const t = E.itemFor(ex.id, c);
        const lw = lastWeight(ex.id);
        if (ex.unit === 'lb' && lw) t.sets.forEach((x) => (x.w = E.machineList(ex) ? E.roundW(lw, ex) : lw));
        c.items.push(t); E.save(); closeSheet(); render(); break;
      }
      case 'finish': {
        const anyDone = c.items.some((it) => it.sets.some((x) => x.done && !x.warm)); // warm-ups alone aren't saved
        if (!anyDone) { toast('Check off at least one working set first'); break; }
        const rec = E.finishWorkout(); stopTimer();
        if (wakeLock) { wakeLock.release(); wakeLock = null; }
        ui.plan = null; ui.detail = null; ui.summary = rec ? rec.id : null; if (!rec) ui.tab = 'log';
        render(); window.scrollTo(0, 0);
        break;
      }
      case 'discard': if (confirm('Discard this workout? Nothing will be saved.')) { E.S.current = null; stopTimer(); E.save(); render(); } break;
      case 'openlog': if (ev.target.closest('[data-act="dellog"]')) break; ui.openLog = ui.openLog === el.dataset.id ? null : el.dataset.id; render(); break;
      case 'dellog': ev.stopPropagation(); if (confirm('Delete this workout from your log?')) { E.S.history = E.S.history.filter((h) => h.id !== el.dataset.id); E.save(); render(); } break;
      case 'range': ui.range = el.dataset.k; render(); break;
      case 'openlib': openLibrary(); break;
      case 'libg': ui.detail.g = el.dataset.k; renderDetail(); break;
      case 'libopen': ui.detail = { lib: el.dataset.ex, fromLib: { q: ui.detail.q, g: ui.detail.g, y: ($('#detail .detail') || {}).scrollTop || 0 }, view: 'main', tab: 0, q: '' }; renderDetail(); $('#detail .detail').scrollTop = 0; break;
      case 'libback': { const f = ui.detail.fromLib || { q: '', g: 'All' }; ui.detail = { library: true, view: 'library', q: f.q, g: f.g }; renderDetail(); const dl = $('#detail .detail'); if (dl && f.y) { dl.style.animation = 'none'; dl.scrollTop = f.y; } break; } // back to the list where you left it
      case 'failinfo': infoSheet('failure'); break;
      case 'idxinfo': infoSheet('index'); break;
      case 'methodinfo': infoSheet('method'); break;
      case 'stdinfo': infoSheet('standards'); break;
      case 'bwsave': { const v = parseFloat(($('#bw-in') || {}).value); if (!(v > 50 && v < 700)) { toast('Type your weight in pounds'); break; } E.logWeight(Math.round(v * 10) / 10); toast('Weight saved'); render(); break; }
      case 'sex': E.S.profile.sex = el.dataset.k; E.save(); render(); toast('Saved: ' + WHO.find((x) => x[0] === el.dataset.k)[1].toLowerCase()); break;
      case 'recinfo': sheet(`<h3>Muscle recovery</h3><p>An estimate of how recovered each muscle group is, not a measurement.</p><ol class="steps-list"><li>Every hard set adds fatigue to the muscle it trains. Helper muscles get half (bench press tires triceps and shoulders a bit too).</li><li>Fatigue clears over about 2 days after a normal session, up to 3 or more after a big one.</li><li>Your answer to “how many more sets could you do” counts: 0 left means slower recovery, 3+ means faster.</li><li>Around 90% or more is ready to train hard again.</li></ol>`); break;
      case 'copyclaude': {
        const txt = E.exportForClaude(+el.dataset.k || 30);
        (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast('Copied. Paste it into Claude'), () => { sheet(`<h3>Copy this</h3><textarea style="min-height:300px">${esc(txt)}</textarea>`); });
        break;
      }
      case 'lift': liftSheet(el.dataset.id); break;
      case 'joint': E.S.joints[el.dataset.j] = el.dataset.k; E.save(); afterPlanChange(); render(); if (el.dataset.k === 'ok') toast('Marked healed. Back in the plan'); break;
      case 'unban': E.unban(el.dataset.id); afterPlanChange(); render(); break;
      case 'mins': E.S.settings.minutes = +el.dataset.k; E.save(); afterPlanChange(); render(); break;
      case 'prof': { const v = el.dataset.v; E.S.profile[el.dataset.k] = isNaN(+v) ? v : +v; if (el.dataset.k === 'split') { E.S.rotIdx = 0; ui.planDay = null; } E.save(); afterPlanChange(); render(); break; }
      case 'sueq': ui.setup.eq[el.dataset.k] = !ui.setup.eq[el.dataset.k]; renderSetup(); break;
      case 'sueqall': EQUIPMENT.forEach((e) => (ui.setup.eq[e.id] = el.dataset.k === '1')); renderSetup(); break;
      case 'eqall': { const on = el.dataset.k === '1'; if (!on && !confirm('Clear all equipment? You’ll get bodyweight lifts only until you pick some again.')) break; EQUIPMENT.forEach((e) => (E.S.settings.equipment[e.id] = on)); E.save(); afterPlanChange(); render(); break; }
      case 'eq': E.S.settings.equipment[el.dataset.k] = !E.S.settings.equipment[el.dataset.k]; E.save(); afterPlanChange(); render(); break;
      case 'dbown': { const w = +el.dataset.v; const cur = E.S.settings.dumbbells || []; const nx = cur.includes(w) ? cur.filter((x) => x !== w) : cur.concat(w).sort((a, b) => a - b); E.S.settings.dumbbells = nx; E.S.settings.dbMode = 'pairs'; E.save(); afterPlanChange(); render(); break; }
      case 'dbrack': E.S.settings.dumbbells = null; E.save(); afterPlanChange(); render(); break;
      case 'dbmode': if (el.dataset.k === 'rack') { if (E.S.settings.dumbbells && E.S.settings.dumbbells.length) E.S.settings.dbPairs = E.S.settings.dumbbells; E.S.settings.dumbbells = null; E.S.settings.dbMode = 'rack'; } else { E.S.settings.dbMode = 'pairs'; E.S.settings.dumbbells = E.S.settings.dbPairs || E.S.settings.dumbbells || []; } E.save(); afterPlanChange(); render(); break;
      case 'rackmax': E.S.settings.rackMax = +el.dataset.k; E.save(); afterPlanChange(); render(); toast('Heaviest pair: ' + el.dataset.k + ' lb'); break;
      case 'fold': ui.open = ui.open || {}; ui.open[el.dataset.k] = !ui.open[el.dataset.k]; render(); break;
      case 'copysum': {
        const txt = E.summaryForClaude();
        (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast('Copied. Paste it to Claude'), () => { sheet(`<h3>Copy this</h3><textarea style="min-height:300px">${esc(txt)}</textarea>`); });
        break;
      }
      case 'export': saveFile('Backup', 'export', 'jacked-backup-' + new Date().toLocaleDateString('en-CA') + '.json', 'application/json', 'Get F*ing Jacked! backup', () => E.exportJSON()); break;
      case 'importbk': $('#filebk').click(); break;
      case 'importfb': $('#filefb').click(); break;
      case 'reset': {
        const t = prompt('This erases every workout, your pain log and settings on this phone.\n\nType ERASE to confirm.');
        if (t == null) break;
        if (t.trim().toUpperCase() !== 'ERASE') { toast('Not erased. Type ERASE to confirm.'); break; }
        const copy = () => { localStorage.setItem('gfj.lastErased', localStorage.getItem('spotter.v1') || ''); localStorage.setItem('gfj.lastErasedAt', new Date().toISOString()); };
        try { copy(); } catch (e) { localStorage.removeItem('gfj.figthumbs.v11'); try { copy(); } catch (er) { toast('Not erased: this phone is too full to keep an undo copy.'); break; } } // never erase without a way back
        localStorage.removeItem('spotter.v1'); location.reload(); break;
      }
      case 'unerase': { const v = localStorage.getItem('gfj.lastErased'); if (v && confirm('Bring back everything you erased?')) { localStorage.setItem('spotter.v1', v); localStorage.removeItem('gfj.lastErased'); location.reload(); } break; }
      case 'exportcsv': saveFile('Workout list', 'exportcsv', 'jacked-workouts-' + new Date().toLocaleDateString('en-CA') + '.csv', 'text/csv', 'Workout history', () => E.exportCSV()); break;
      case 'bodyinfo': sheet(`<h3>Body</h3><ol class="steps-list"><li><b>Injuries &amp; avoiding:</b> joints you’re protecting and exercises you’ve dropped. The plan works around both.</li><li><b>Muscle recovery:</b> how rested each muscle is, from what you’ve trained lately. Swipe the body to spin it.</li><li><b>Pain log:</b> everything you’ve reported, for spotting patterns.</li><li><b>Talk it through:</b> copy a summary to paste to Claude.</li><li><b>About you:</b> age, height and body weight.</li><li><b>Settings</b> (top right): your plan, equipment, exercise figure, and your data (import, export, backups). Everything stays on this phone.</li></ol>`); break;
      case 'injadd': sheet(`<h3>Add an injury</h3><p>Pick the joint and how bad. The plan will work around it.</p>${JOINTS.filter((j) => (E.S.joints[j.id] || 'ok') === 'ok').map((j) => `<div class="inj-pick"><span>${j.name}</span><button class="opt" data-act="injset" data-j="${j.id}" data-k="sore">Sore</button><button class="opt" data-act="injset" data-j="${j.id}" data-k="injured">Injured</button></div>`).join('') || '<div class="empty">Every joint is already flagged.</div>'}`); break;
      case 'injset': E.S.joints[el.dataset.j] = el.dataset.k; E.save(); closeSheet(); afterPlanChange(); render(); toast((JOINTS.find((j) => j.id === el.dataset.j) || {}).name + ': ' + el.dataset.k + '. Plan updated'); break;
    }
  });

  // ---------------- press and hold a chart to read values ----------------
  let scrub = null;
  function scrubAt(svg, clientX) {
    const pts = JSON.parse(svg.dataset.pts || '[]');
    if (!pts.length) return;
    const r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal;
    const x = ((clientX - r.left) / r.width) * vb.width;
    let best = pts[0];
    for (const p of pts) if (Math.abs(p[0] - x) < Math.abs(best[0] - x)) best = p;
    const g = svg.querySelector('.scrub');
    g.style.display = '';
    const l = g.querySelector('.scrub-l'); l.setAttribute('x1', best[0]); l.setAttribute('x2', best[0]);
    const dt = g.querySelector('.scrub-d'); dt.setAttribute('cx', best[0]); dt.setAttribute('cy', best[1]);
    const unit = svg.dataset.unit;
    g.querySelector('.scrub-v').textContent = fmtW(best[3]) + (unit ? ' ' + unit : '');
    g.querySelector('.scrub-t').textContent = fmtDate(best[2], { month: 'short', day: 'numeric', year: 'numeric' });
    const tip = g.querySelector('.scrub-tip');
    const tx = Math.max(2, Math.min(vb.width - 96, best[0] - 46));
    tip.setAttribute('transform', `translate(${tx} 0)`);
  }
  document.addEventListener('touchmove', (ev) => { if (scrub) ev.preventDefault(); }, { passive: false });
  document.addEventListener('pointerdown', (ev) => {
    const svg = ev.target.closest && ev.target.closest('svg.chart[data-pts]');
    if (!svg) return;
    scrub = { svg, id: ev.pointerId };
    scrubAt(svg, ev.clientX);
  });
  document.addEventListener('pointermove', (ev) => { if (scrub && ev.pointerId === scrub.id) scrubAt(scrub.svg, ev.clientX); });
  const endScrub = (ev) => { if (!scrub || ev.pointerId !== scrub.id) return; const g = scrub.svg.querySelector('.scrub'); if (g) g.style.display = 'none'; scrub = null; };
  document.addEventListener('pointerup', endScrub);
  document.addEventListener('pointercancel', endScrub);

  // ---------------- press and hold an exercise to move it ----------------
  let drag = null, hold = null, eatClick = false;
  function startDrag(st) {
    const cards = [...app.querySelectorAll('.ex[data-i]')];
    const from = cards.indexOf(st.card);
    if (from < 0) return;
    const sy = window.scrollY;
    drag = { from, to: from, card: st.card, cards, y0: st.y + sy, lastY: st.y, mids: cards.map((c) => { const r = c.getBoundingClientRect(); return r.top + sy + r.height / 2; }), h: st.card.getBoundingClientRect().height + 10, id: st.id };
    st.card.classList.remove('pressing');
    st.card.classList.add('dragging');
    document.body.classList.add('is-dragging');
    eatClick = true;
    if (navigator.vibrate) navigator.vibrate(12);
  }
  function moveDrag(clientY) {
    drag.lastY = clientY;
    const dy = clientY + window.scrollY - drag.y0;
    drag.card.style.transform = `translateY(${dy}px) scale(1.02)`;
    const mid = drag.mids[drag.from] + dy;
    let to = drag.from;
    if (dy > 0) { for (let k = drag.from + 1; k < drag.mids.length; k++) if (mid > drag.mids[k]) to = k; }
    else { for (let k = drag.from - 1; k >= 0; k--) if (mid < drag.mids[k]) to = k; }
    drag.to = to;
    drag.cards.forEach((c, k) => {
      if (c === drag.card) return;
      const shift = drag.from < to && k > drag.from && k <= to ? -drag.h : drag.from > to && k < drag.from && k >= to ? drag.h : 0;
      c.style.transform = shift ? `translateY(${shift}px)` : '';
    });
  }
  document.addEventListener('pointerdown', (ev) => {
    if (!E.S || ui.detail || drag) return;
    const head = ev.target.closest('.ex[data-i] .ex-head');
    if (!head || ev.target.closest('.ex-more')) return;
    const card = head.closest('.ex');
    hold = { card, id: ev.pointerId, x: ev.clientX, y: ev.clientY, t: setTimeout(() => { if (hold) { startDrag(hold); hold = null; } }, 380) };
    card.classList.add('pressing');
  });
  const cancelHold = () => { if (hold) { clearTimeout(hold.t); hold.card.classList.remove('pressing'); hold = null; } };
  document.addEventListener('pointermove', (ev) => {
    if (hold && ev.pointerId === hold.id && Math.hypot(ev.clientX - hold.x, ev.clientY - hold.y) > 8) cancelHold();
    if (drag && ev.pointerId === drag.id) {
      drag.pendY = ev.clientY;
      if (!drag.raf) drag.raf = requestAnimationFrame(() => { if (!drag) return; drag.raf = 0; moveDrag(drag.pendY); });
    }
  });
  // While dragging, stop the page from scrolling under your finger; scroll it ourselves near the edges.
  document.addEventListener('touchmove', (ev) => { if (drag) ev.preventDefault(); }, { passive: false });
  setInterval(() => {
    if (!drag) return;
    const y = drag.lastY;
    const v = y < 110 ? -12 : y > innerHeight - 170 ? 12 : 0;
    if (v) { window.scrollBy(0, v); moveDrag(y); }
  }, 16);
  function endDrag(ev) {
    if (hold && (!ev || ev.pointerId === hold.id)) cancelHold();
    if (!drag || (ev && ev.pointerId !== drag.id)) return;
    const { from, to, cards } = drag;
    cards.forEach((c) => { c.style.transform = ''; c.classList.remove('dragging', 'pressing'); });
    document.body.classList.remove('is-dragging');
    drag = null;
    setTimeout(() => (eatClick = false), 350);
    if (to !== from) {
      const items = curPlan().items;
      const [m] = items.splice(from, 1);
      items.splice(to, 0, m);
      E.save();
      render();
    }
  }
  document.addEventListener('pointerup', endDrag);
  document.addEventListener('pointercancel', endDrag);
  document.addEventListener('contextmenu', (ev) => { if (ev.target.closest && ev.target.closest('.ex-head')) ev.preventDefault(); });

  // ---------------- v3.9: swipe an exercise left for Replace / Skip ----------------
  const SW_OPEN = 152;
  let swipe2 = null, swOpen = null;
  const swSet = (head, x, anim) => { head.style.transition = anim ? 'transform .24s cubic-bezier(.2,.8,.2,1)' : 'none'; head.style.transform = x ? `translateX(${x}px)` : ''; };
  const swClose = () => { if (swOpen) { swSet(swOpen, 0, true); swOpen.closest('.ex').classList.remove('swiped'); swOpen = null; } };
  document.addEventListener('pointerdown', (ev) => {
    if (!E.S || ui.detail) return;
    const head = ev.target.closest && ev.target.closest('.ex[data-i] .ex-head');
    if (swOpen && head !== swOpen && !(ev.target.closest && ev.target.closest('.ex-swipe'))) swClose();
    if (!head || ev.target.closest('.ex-more')) return;
    swipe2 = { head, id: ev.pointerId, x: ev.clientX, y: ev.clientY, base: head === swOpen ? -SW_OPEN : 0, on: false };
  });
  document.addEventListener('pointermove', (ev) => {
    if (!swipe2 || ev.pointerId !== swipe2.id || drag) return;
    const dx = ev.clientX - swipe2.x, dy = ev.clientY - swipe2.y;
    if (!swipe2.on) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { swipe2 = null; return; }
      if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.3) return;
      swipe2.on = true; cancelHold(); const cd = swipe2.head.closest('.ex'); cd.querySelector('.ex-swipe').style.height = swipe2.head.offsetHeight + 'px'; cd.classList.add('swiped');
    }
    const x = Math.min(0, Math.max(-SW_OPEN - 30, swipe2.base + dx));
    swSet(swipe2.head, x, false); swipe2.cur = -x;
  });
  const swEnd = (ev) => {
    if (!swipe2 || ev.pointerId !== swipe2.id) return;
    const st = swipe2; swipe2 = null;
    if (!st.on) { if (st.head === swOpen) { swClose(); eatClick = true; setTimeout(() => (eatClick = false), 350); } return; }
    eatClick = true; setTimeout(() => (eatClick = false), 350);
    if (st.cur > SW_OPEN * 0.45) { swSet(st.head, -SW_OPEN, true); swOpen = st.head; }
    else { swSet(st.head, 0, true); st.head.closest('.ex').classList.remove('swiped'); if (swOpen === st.head) swOpen = null; }
  };
  document.addEventListener('pointerup', swEnd);
  document.addEventListener('pointercancel', swEnd);

  // ---------------- v4.0: swipe a set left to reveal Delete ----------------
  const SET_OPEN = 92;
  let sw3 = null, setOpen = null;
  const setX = (row, x, anim) => { row.style.transition = anim ? 'transform .24s cubic-bezier(.2,.8,.2,1)' : 'none'; row.style.transform = x ? `translateX(${x}px)` : ''; };
  const setClose = () => { if (setOpen) { setX(setOpen, 0, true); const w = setOpen.parentElement; setTimeout(() => w && w.classList.remove('swiped'), 240); setOpen = null; } };
  document.addEventListener('pointerdown', (ev) => {
    if (!E.S) return;
    const row = ev.target.closest && ev.target.closest('.set-wrap > .set');
    if (setOpen && row !== setOpen && !(ev.target.closest && ev.target.closest('.set-del'))) setClose();
    if (!row || !row.parentElement.querySelector('.set-del')) return;
    sw3 = { row, id: ev.pointerId, x: ev.clientX, y: ev.clientY, base: row === setOpen ? -SET_OPEN : 0, on: false };
  });
  document.addEventListener('pointermove', (ev) => {
    if (!sw3 || ev.pointerId !== sw3.id || drag) return;
    const dx = ev.clientX - sw3.x, dy = ev.clientY - sw3.y;
    if (!sw3.on) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { sw3 = null; return; }
      if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.3) return;
      sw3.on = true; const a = document.activeElement; if (a && a.tagName === 'INPUT') a.blur(); sw3.row.parentElement.classList.add('swiped');
    }
    const x = Math.min(0, Math.max(-SET_OPEN - 30, sw3.base + dx));
    setX(sw3.row, x, false); sw3.cur = -x;
  });
  const sw3End = (ev) => {
    if (!sw3 || ev.pointerId !== sw3.id) return;
    const st = sw3; sw3 = null;
    if (!st.on) { if (st.row === setOpen) { setClose(); eatClick = true; setTimeout(() => (eatClick = false), 350); } return; }
    eatClick = true; setTimeout(() => (eatClick = false), 350);
    if (st.cur > SET_OPEN * 0.45) { setX(st.row, -SET_OPEN, true); setOpen = st.row; }
    else { setX(st.row, 0, true); setTimeout(() => st.row.parentElement && st.row.parentElement.classList.remove('swiped'), 240); if (setOpen === st.row) setOpen = null; }
  };
  document.addEventListener('pointerup', sw3End);
  document.addEventListener('pointercancel', sw3End);

  // ---------------- swipe down to close sheets and the exercise screen ----------------
  let swipe = null;
  document.addEventListener('touchstart', (ev) => {
    const el = ev.target.closest && (ev.target.closest('.sheet') || ev.target.closest('#detail .detail'));
    if (!el || ev.target.closest('svg.chart') || ev.target.closest('.hero-fig') || ev.target.closest('.m3d')) return; // a finger on the figure or the muscle body only spins it
    const inner = ev.target.closest('.howto-scroll');
    if (inner && inner.scrollTop > 0) return;
    if (el.scrollTop > 0) return;
    swipe = { el, y: ev.touches[0].clientY, dy: 0, sheet: el.classList.contains('sheet'), lastY: ev.touches[0].clientY, dir: 0, t: Date.now(), v: 0 };
  }, { passive: true });
  document.addEventListener('touchmove', (ev) => {
    if (!swipe || drag) return;
    const cy = ev.touches[0].clientY, dy = cy - swipe.y, now = Date.now();
    if (Math.abs(cy - swipe.lastY) > 0.5) { swipe.dir = cy > swipe.lastY ? 1 : -1; swipe.v = (cy - swipe.lastY) / Math.max(1, now - swipe.t); }
    swipe.lastY = cy; swipe.t = now;
    if (swipe.el.scrollTop > 0 || dy < 0) { if (!swipe.dy) { swipe = null; return; } }
    swipe.dy = Math.max(0, dy);
    if (swipe.dy > 6) { ev.preventDefault(); swipe.el.style.transition = 'none'; swipe.el.style.transform = `translateY(${swipe.dy}px)`; }
  }, { passive: false });
  document.addEventListener('touchend', () => {
    if (!swipe) return;
    const { el, dy, sheet: isSheet, dir, v } = swipe;
    swipe = null;
    el.style.transition = 'transform .22s ease';
    // closes only if you were still pulling down when you let go (or flicked down fast); any move back up keeps it open
    if ((dy > 110 && dir > 0) || (dy > 30 && v > 0.9)) {
      el.style.transform = 'translateY(100%)';
      if (!isSheet) document.body.classList.remove('noscroll'); // timer lifts back up while the page slides away
      setTimeout(() => { el.style.transition = ''; el.style.transform = ''; if (isSheet) overlay.innerHTML = ''; else { ui.detail = null; detailEl.textContent = ''; document.body.classList.remove('noscroll'); render(); } }, 200);
    } else { el.style.transform = ''; setTimeout(() => (el.style.transition = ''), 230); }
  });

  document.addEventListener('change', (ev) => {
    const t = ev.target;
    if (t.dataset && t.dataset.f) {
      const isR = t.dataset.f === 'r', v = isR ? Math.round(parseFloat(t.value)) : parseFloat(t.value);
      // a typo (4500 for 45, a minus sign) would wreck the next targets and strength scores: keep the old value
      if (!isNaN(v) && v >= 0 && v <= (isR ? 200 : 1500)) updateSet(+t.dataset.i, +t.dataset.j, t.dataset.f, v);
      else if (t.value.trim() !== '') toast(isR ? 'Reps must be 0 to 200' : 'Weight must be 0 to 1500');
      render();
    } else if (t.id === 'age-in' || t.id === 'ht-ft' || t.id === 'ht-in') {
      const P = E.S.profile;
      if (t.id === 'age-in') { const v = parseInt(t.value, 10); P.age = v > 10 && v < 100 ? v : null; toast(P.age ? 'Saved: age ' + P.age : 'Type an age between 11 and 99'); }
      else { const ft = parseInt(($('#ht-ft') || {}).value, 10) || 0, inch = parseInt(($('#ht-in') || {}).value, 10) || 0; P.heightIn = ft ? ft * 12 + inch : null; if (P.heightIn) toast('Saved: ' + ft + ' ft ' + inch + ' in'); }
      E.save();
      if (t.id === 'age-in' && window.Figure3D && Figure3D.reloadCustom) { const c = charSlots()[activeCharSlot(charSlots())]; if (c && !c.face && c.kind !== 'file') Figure3D.reloadCustom(); } // a character without a face photo shows your age
      render();
    } else if (t.id === 'steps-in') {
      const v = parseInt(t.value.replace(/\D/g, ''), 10) || 0;
      E.S.steps[todayKey()] = v; E.save(); render();
    } else if (t.id === 'fileglb') { // v4.8: an uploaded 3D figure: read it, show it, then ask before saving
      const f = t.files && t.files[0]; t.value = ''; if (!f) return;
      sheet('<h3 id="mdl-reading">Reading your figure</h3><p>This can take a few seconds.</p>');
      Promise.all([import('./vendor/three.module.min.js'), import('./vendor/GLTFLoader.js'), import('./custom/model.js')]).then(([T, G, M]) => new Promise((r) => setTimeout(r, 60)).then(() => M.readModel(T, G.GLTFLoader, f)).then((m) => {
        const rd = $('#mdl-reading'); if (!rd || rd.closest('.closing')) { m.scene.traverse((x) => { if (x.isMesh) { x.geometry.dispose(); [].concat(x.material).forEach((q) => { q.map && q.map.dispose(); q.dispose(); }); } }); return; } // closed while it was reading: they changed their mind
        ui.model = { file: f, thumb: M.portrait(T, m) };
        m.scene.traverse((x) => { if (x.isMesh) { x.geometry.dispose(); [].concat(x.material).forEach((q) => { q.map && q.map.dispose(); q.normalMap && q.normalMap.dispose(); q.dispose(); }); } });
        sheet(`<h3>Does this look right?</h3><img class="mdl-pic" src="${ui.model.thumb}" alt="Your 3D figure">${m.fingers ? '' : '<p>This file has no finger bones the app can use, so it will borrow the app’s gripping hands in your skin tone.</p>'}<input class="mdl-name" id="mdlname" maxlength="14" placeholder="Name it" aria-label="Name" autocomplete="off"><button class="btn-main" data-act="modelsave">Save figure</button><button class="btn-quiet" data-act="close">Cancel</button>`);
      }).catch((e) => { console.warn('3D file', e); if (!$('#mdl-reading')) return; sheet(`<h3>That file won’t work</h3><p>${esc(M.problemText(e))}</p><button class="btn-main" data-act="modelpick">Choose another file</button><button class="btn-quiet" data-act="close">Close</button>`); }))
        .catch(() => { closeSheet(); toast('Could not open the file. Check your connection.'); });
    } else if (t.id === 'filebk' || t.id === 'filefb') {
      const f = t.files[0];
      t.value = ''; // so picking the same file again still works
      if (!f) return;
      f.text().then((txt) => {
        try {
          if (t.id === 'filebk') { E.importJSON(txt); if (window.Figure3D && Figure3D.reloadCustom) Figure3D.reloadCustom(); toast('Backup restored'); }
          else { const r = E.importHistory(txt); toast('Added ' + r.added + ' workouts' + (r.app !== 'CSV' ? ' from ' + r.app : '') + (r.unknown.length ? '. ' + r.unknown.length + ' exercises kept as custom' : '')); }
          ui.plan = null; render();
        } catch (e) { toast(e.message || 'Couldn’t read that file'); }
      });
    }
  });
  document.addEventListener('input', (ev) => {
    if (/^mc-(lo|st|hi)$/.test(ev.target.id)) {
      const n = (k) => parseFloat($('#mc-' + k).value), L = stackList(n('lo'), n('st'), n('hi'));
      if (L.length) $('#mc-list').value = L.map(fmtW).join(', ');
    }
    if (ev.target.id === 'su-name' && ui.setup) ui.setup.name = ev.target.value;
    if (ev.target.id === 'lib-q' && ui.detail) {
      ui.detail.q = ev.target.value;
      const pos = ev.target.selectionStart;
      renderDetail();
      const q = $('#lib-q'); if (q) { q.focus(); q.setSelectionRange(pos, pos); }
    }
    if (ev.target.id === 'rep-q' && ui.detail) {
      ui.detail.q = ev.target.value;
      const pos = ev.target.selectionStart;
      renderDetail();
      const q = $('#rep-q'); if (q) { q.focus(); q.setSelectionRange(pos, pos); }
    }
  });
  document.addEventListener('focusin', (ev) => { if (ev.target.matches && ev.target.matches('.field input')) setTimeout(() => ev.target.select(), 0); });

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    const sw = navigator.serviceWorker, mine = ((document.querySelector('script[src*="app.js"]') || {}).src || '').split('v=')[1];
    sw.register('sw.js').then((r) => document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); })).catch(() => {});
    // v4.15: the app opens from its saved copy, so a new version waits for the next open: say so
    sw.addEventListener('controllerchange', () => caches.keys().then((ks) => { const num = (x) => x.split('.').reduce((a, n) => a * 1000 + (+n || 0), 0); if (mine && ks.some((k) => k.startsWith('gfj-v') && num(k.slice(5)) > num(mine))) toast('Update ready. Close the app and open it again to get it.', 6000); }).catch(() => {}));
  }
  keepAwake();
  render();
  if (E.S && E.S.climb && E.S.climb.seen) openClimb(); // closed mid-climb: the timer kept going, so go straight back to it
  // A figure picture is ready: swap just that picture, not the whole page.
  window.addEventListener('figthumbs', (ev) => {
    document.querySelectorAll(`[data-th="${ev.detail}"]`).forEach((el) => { el.outerHTML = thumb(ev.detail, el.classList.contains('sm') ? 'thumb sm' : 'thumb'); });
  });
  if (window.Figure3D) Figure3D.warm();
  setTimeout(() => { if (!document.hidden && E.S && window.Muscle3D) Muscle3D.preload(); }, 3500); // after the opening title has slid away
})();
