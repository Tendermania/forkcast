/* Forkcast UI. Vanilla JS, state in localStorage. */
(async function () {
  'use strict';
  const N = window.Nutri, API = window.MealAPI;
  const $ = (s, el) => (el || document).querySelector(s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (n) => '$' + (n || 0).toFixed(2);
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const MEALS = ['appetizer', 'breakfast', 'lunch', 'dinner', 'side', 'dessert'];
  const EMOJI = { appetizer: '🥟', breakfast: '🥞', lunch: '🥗', dinner: '🍝', side: '🥔', dessert: '🍰' };
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  // ---------- state ----------
  const KEY = 'forkcast.v1';
  const DEFAULTS = { log: [], favs: [], plan: [], budget: 100, deals: [], zip: '', pantry: {}, prices: {}, saved: {}, targets: null };
  let S = Object.assign({}, DEFAULTS);
  // When run through the Forkcast app/server, state lives in data/state.json next to it; opened as a plain
  // file (no server), it falls back to this browser's localStorage.
  let remote = false, remoteTimer;
  try {
    const r = await fetch('/api/state'); const j = r.ok ? await r.json() : null;
    if (j) { remote = true; Object.assign(S, j); }
  } catch (e) { /* no server */ }
  if (!remote || !Object.keys(S).some((k) => S[k] && S[k].length)) { try { Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* ignore */ } }
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage full / blocked */ }
    if (remote) { clearTimeout(remoteTimer); remoteTimer = setTimeout(() => fetch('/api/state', { method: 'PUT', body: JSON.stringify(S) }).catch(() => toast('Could not save to disk')), 300); }
    updateBadges();
  };
  const TARGETS = Object.assign({}, N.TARGETS, S.targets || {});

  // ---------- recipe registry ----------
  const REG = new Map();
  window.BUILTIN_RECIPES.forEach((r) => REG.set(r.id, r));
  Object.values(S.saved).forEach((r) => { if (!REG.has(r.id)) REG.set(r.id, r); });
  const keep = (r) => { S.saved[r.id] = r; REG.set(r.id, r); };

  // Deal-based price overrides: rowId -> $/100g (lowest active deal, then manual overrides)
  function priceMap() {
    const m = {};
    const now = today();
    for (const d of S.deals) {
      if (d.until && d.until < now) continue;
      const row = N.match(d.item); if (!row) continue;
      const p = N.pricePer100g(d.price, d.qty, d.unit, row);
      if (p > 0 && (m[row.id] == null || p < m[row.id])) m[row.id] = p;
    }
    for (const k of Object.keys(S.prices)) m[k] = S.prices[k];
    return m;
  }
  let PM = priceMap();
  const cacheA = new Map();
  function an(r, servings) {
    const key = r.id + '|' + (servings || r.servings) + '|' + JSON.stringify(PM);
    if (!cacheA.has(key)) cacheA.set(key, N.analyze(Object.assign({}, r, { servings: servings || r.servings }), { prices: PM }));
    return cacheA.get(key);
  }
  const withA = (r) => Object.assign({}, r, { analysis: an(r) });
  const refreshPrices = () => { PM = priceMap(); cacheA.clear(); };

  // ---------- ui helpers ----------
  let toastT;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (t.hidden = true), 2200); }
  function updateBadges() {
    const n = S.log.filter((e) => e.date === today()).length;
    $('#badge-log').textContent = n || '';
    $('#badge-plan').textContent = S.plan.length || '';
  }
  const scoreBadge = (a) => `<span class="score s-${a.label}" title="Rough balance score: ${a.score}/100">${a.label} ${a.score}</span>`;
  function bar(val, max, over) { const p = Math.max(0, Math.min(100, (val / max) * 100)); return `<div class="bar ${over ? 'over' : ''}"><i style="width:${p}%"></i></div>`; }

  // ---------- Find tab ----------
  const F = { meal: '', area: '', diet: '', q: '', ing: '', maxKcal: 1500, maxCost: 10, minScore: 0, sort: 'best', online: true, results: [], status: '', loading: false, areas: [] };
  const BUILTIN_AREAS = [...new Set(window.BUILTIN_RECIPES.map((r) => r.area))];
  F.areas = BUILTIN_AREAS.slice().sort();
  API.areas().then((a) => { F.areas = [...new Set([...a, ...BUILTIN_AREAS])].sort(); if (tab === 'find') render(); }).catch(() => {});

  function localMatch(r) {
    if (F.meal && r.meal !== F.meal) return false;
    if (F.area && r.area !== F.area) return false;
    if (F.q && !(r.name + ' ' + r.area + ' ' + r.cat).toLowerCase().includes(F.q.toLowerCase()) && !r.ingredients.some((i) => i.name.toLowerCase().includes(F.q.toLowerCase()))) return false;
    const have = F.ing.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
    if (have.length && !have.every((h) => r.ingredients.some((i) => i.name.toLowerCase().includes(h)))) return false;
    return true;
  }
  function postFilter(r) {
    const a = an(r);
    if (F.diet === 'vegetarian' && !a.diet.vegetarian) return false;
    if (F.diet === 'vegan' && !a.diet.vegan) return false;
    if (F.diet === 'high-protein' && a.per.p < 30) return false;
    if (F.diet === 'high-fiber' && a.per.fib < 7) return false;
    if (F.diet === 'low-sodium' && a.per.na > 600) return false;
    if (a.per.kcal > F.maxKcal || a.costPer > F.maxCost || a.score < F.minScore) return false;
    return true;
  }
  function sortResults(list) {
    const by = { best: (r) => -an(r).score, cheap: (r) => an(r).costPer, protein: (r) => -an(r).per.p, quick: (r) => (r.time == null ? 999 : r.time), cal: (r) => an(r).per.kcal }[F.sort];
    return list.slice().sort((a, b) => by(a) - by(b));
  }
  async function runSearch() {
    F.loading = true; F.status = '';
    const builtin = window.BUILTIN_RECIPES.filter(localMatch);
    F.results = builtin.map((r) => r.id); render();
    if (F.online) {
      try {
        let online = [];
        const firstIng = F.ing.split(',')[0].trim();
        if (F.q && !firstIng) online = (await API.search(F.q)).filter(localMatch);
        else if (F.meal || F.area || firstIng) online = (await API.find({ meal: F.meal, area: F.area, ingredient: firstIng })).filter(localMatch);
        else online = await API.find({});
        online.forEach((r) => { if (!REG.has(r.id)) REG.set(r.id, r); });
        F.results = [...new Set([...F.results, ...online.map((r) => r.id)])];
        F.status = `${builtin.length} built-in + ${online.length} online recipes matched.`;
      } catch (e) {
        F.status = 'Online search unavailable (offline or blocked) – showing built-in recipes only.';
      }
    }
    F.loading = false; render();
  }
  function recipeCard(r, extra) {
    const a = an(r);
    const img = r.img ? `style="background-image:url('${esc(r.img)}')"` : '';
    return `<div class="card"><div class="thumb" ${img} data-act="view" data-id="${esc(r.id)}">${r.img ? '' : EMOJI[r.meal] || '🍽️'}</div>
      <div class="body"><h4 data-act="view" data-id="${esc(r.id)}">${esc(r.name)}</h4>
      <div class="meta"><span>${esc(r.area || '—')}</span><span>${esc(cap(r.meal))}</span>${r.time ? `<span>⏱ ${r.time} min</span>` : ''}${r.src === 'TheMealDB' ? '<span>🌐 online</span>' : ''}</div>
      <div>${scoreBadge(a)} <span class="meta" style="display:inline"> ${Math.round(a.per.kcal)} kcal · ${Math.round(a.per.p)}g protein · ~${money(a.costPer)}/serving</span></div>
      ${extra ? `<div class="why">${extra}</div>` : ''}
      <div class="acts"><button class="btn sm" data-act="view" data-id="${esc(r.id)}">View</button><button class="btn sm" data-act="plan" data-id="${esc(r.id)}">+ Plan</button><button class="btn sm" data-act="ate" data-id="${esc(r.id)}">I ate this</button><button class="btn sm" data-act="fav" data-id="${esc(r.id)}">${S.favs.includes(r.id) ? '♥' : '♡'}</button></div></div></div>`;
  }
  const chipRow = (key, values, label) => `<div class="lbl">${label}</div><div class="chips">${['', ...values].map((v) => `<button class="chip ${F[key] === v ? 'on' : ''}" data-act="filter" data-k="${key}" data-v="${esc(v)}">${v ? esc(cap(v)) : 'Any'}</button>`).join('')}</div>`;

  function viewFind() {
    if (!F.results.length && !F.status && !F.loading) setTimeout(runSearch, 0);
    const res = sortResults(F.results.map((id) => REG.get(id)).filter(Boolean).filter(postFilter));
    return `<h2>Find recipes</h2><p class="sub">Filter by meal type, cuisine, diet and budget. Health score and cost are estimated per serving.</p>
    <div class="panel">${chipRow('meal', MEALS, 'Meal type')}${chipRow('area', F.areas, 'Cuisine')}${chipRow('diet', ['vegetarian', 'vegan', 'high-protein', 'high-fiber', 'low-sodium'], 'Diet / goal')}
      <div class="row">
        <label>Search<input id="f-q" value="${esc(F.q)}" placeholder="name or ingredient"></label>
        <label>Ingredients I have<input id="f-ing" value="${esc(F.ing)}" placeholder="chicken, rice, spinach"></label>
        <label>Max kcal/serving: ${F.maxKcal}<input type="range" min="200" max="1500" step="50" value="${F.maxKcal}" data-bind="maxKcal"></label>
        <label>Max $/serving: ${money(F.maxCost)}<input type="range" min="0.5" max="10" step="0.5" value="${F.maxCost}" data-bind="maxCost"></label>
        <label>Min health score: ${F.minScore}<input type="range" min="0" max="90" step="5" value="${F.minScore}" data-bind="minScore"></label>
        <label>Sort<select data-bind="sort">${[['best', 'Healthiest'], ['cheap', 'Cheapest'], ['protein', 'Most protein'], ['quick', 'Quickest'], ['cal', 'Fewest calories']].map(([v, l]) => `<option value="${v}" ${F.sort === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <label><span>&nbsp;</span><span><input type="checkbox" data-bind="online" ${F.online ? 'checked' : ''}> include online recipes</span></label>
        <button class="btn pri" data-act="search">Search</button>
      </div></div>
    ${F.status ? `<div class="msg">${esc(F.status)}</div>` : ''}${F.loading ? '<div class="msg">Searching online…</div>' : ''}
    ${res.length ? `<div class="grid">${res.map((r) => recipeCard(r)).join('')}</div>` : '<div class="empty">No recipes match these filters. Loosen a filter or try another cuisine.</div>'}`;
  }

  // ---------- recipe modal ----------
  let modalServ = 1;
  function openRecipe(id) {
    const r = REG.get(id); if (!r) return;
    modalServ = r.servings;
    const draw = () => {
      const a = an(r, modalServ), p = a.per, t = { kcal: TARGETS.kcal / 3, p: TARGETS.p / 3, fib: TARGETS.fib / 3, sat: TARGETS.sat / 3, na: TARGETS.na / 3, sug: TARGETS.sug / 3 };
      const row = (l, v, m, u, over) => `<span>${l}</span>${bar(v, m, over && v > m)}<span class="v">${Math.round(v)}${u} <small>/ ${Math.round(m)}</small></span>`;
      $('.sheet').innerHTML = `<button class="x" data-act="close" aria-label="Close">×</button>
      <h2>${esc(r.name)}</h2><div class="meta"><span>${esc(r.area || '')}</span><span>${esc(r.cat || '')}</span>${r.time ? `<span>⏱ ${r.time} min</span>` : ''}<span>${a.diet.vegan ? 'Vegan' : a.diet.vegetarian ? 'Vegetarian' : ''}</span></div>
      <p>${scoreBadge(a)} ${a.good.length ? '✔ ' + esc(a.good.join(', ')) : ''} ${a.notes.length ? ' · ⚠ ' + esc(a.notes.join(', ')) : ''}</p>
      ${a.coverage < 0.7 ? `<div class="msg warn">Only ${Math.round(a.coverage * 100)}% of ingredients were recognised, so numbers are rougher than usual.</div>` : ''}
      <div class="row"><label>Servings<span><button class="btn sm" data-act="serv" data-d="-1">−</button> <b>${modalServ}</b> <button class="btn sm" data-act="serv" data-d="1">+</button></span></label>
        <span>Cost <b>${money(a.cost)}</b> (${money(a.costPer)}/serving)</span></div>
      <div class="two"><div><h3>Per serving (vs. a third of a day)</h3><div class="nut">${row('Calories', p.kcal, t.kcal, '', true)}${row('Protein', p.p, t.p, 'g')}${row('Fiber', p.fib, t.fib, 'g')}${row('Sat. fat', p.sat, t.sat, 'g', true)}${row('Sodium', p.na, t.na, 'mg', true)}${row('Sugar', p.sug, t.sug, 'g', true)}</div>
        <p class="meta">Carbs ${Math.round(p.c)}g · Fat ${Math.round(p.f)}g</p></div>
        <div><h3>Ingredients</h3><table>${a.lines.map((l) => `<tr><td>${esc(l.name)}${l.onDeal ? ' <span class="tag deal">deal</span>' : ''}</td><td>${esc(l.measure)}</td><td class="n">${money(l.cost)}</td></tr>`).join('')}</table></div></div>
      <h3>Method</h3><div class="steps">${esc(r.steps || 'See source for method.')}</div>
      <p class="links">${r.link ? `<a href="${esc(r.link)}" target="_blank" rel="noopener">Original source</a>` : ''}${r.video ? `<a href="${esc(r.video)}" target="_blank" rel="noopener">Video</a>` : ''}</p>
      <div class="acts"><button class="btn pri" data-act="plan" data-id="${esc(r.id)}" data-s="${modalServ}">+ Add to plan</button><button class="btn" data-act="ate" data-id="${esc(r.id)}" data-s="1">I ate a serving</button><button class="btn" data-act="fav" data-id="${esc(r.id)}">${S.favs.includes(r.id) ? '♥ Saved' : '♡ Save'}</button></div>`;
    };
    openRecipe.redraw = draw; draw();
    $('#modal').hidden = false; document.body.style.overflow = 'hidden';
  }
  const closeModal = () => { $('#modal').hidden = true; document.body.style.overflow = ''; };

  // ---------- actions ----------
  function addPlan(id, s) { const r = REG.get(id); keep(r); const e = S.plan.find((p) => p.id === id); if (e) e.servings = s || e.servings; else S.plan.push({ id, servings: s || r.servings }); save(); toast('Added to plan'); }
  function logMeal(id, servings) { const r = REG.get(id); keep(r); S.log.push({ id, date: today(), servings: servings || 1, t: Date.now() }); save(); toast('Logged – see Nutrition for what to eat next'); }
  function toggleFav(id) { const r = REG.get(id); keep(r); S.favs = S.favs.includes(id) ? S.favs.filter((x) => x !== id) : [...S.favs, id]; save(); }

  // ---------- Like past meals ----------
  let likeExtra = '';
  function historyRecipes() {
    const ids = [...new Set([...S.log.slice().reverse().map((e) => e.id), ...S.favs])];
    return ids.map((id) => REG.get(id)).filter(Boolean);
  }
  function viewLike() {
    const hist = historyRecipes();
    if (!hist.length) return `<h2>Like my past meals</h2><div class="empty">Log meals ("I ate this") or save favourites (♡) and I'll find recipes with similar ingredients and cuisines.<br><br><button class="btn pri" data-tab-go="find">Browse recipes</button></div>`;
    const pool = [...REG.values()];
    const sim = N.similar(pool, hist).slice(0, 18);
    return `<h2>Like my past meals</h2><p class="sub">Matched on shared ingredients, cuisine and meal type with your ${hist.length} logged/saved meals.</p>
    <div class="panel"><span class="lbl">Based on</span><div class="chips">${hist.slice(0, 12).map((h) => `<span class="chip">${esc(h.name)}</span>`).join('')}</div>
    <button class="btn" data-act="like-online">Look online for more like these</button> <span class="meta">${esc(likeExtra)}</span></div>
    ${sim.length ? `<div class="grid">${sim.map((s) => recipeCard(s.recipe, `Because you had ${esc(s.because.name)}`)).join('')}</div>` : '<div class="empty">Nothing similar yet – try the online lookup.</div>'}`;
  }
  async function likeOnline() {
    const hist = historyRecipes().slice(0, 3); let added = 0; likeExtra = 'Searching…'; render();
    try {
      for (const h of hist) {
        const main = (h.ingredients[0] || {}).name;
        const found = [...(h.area ? await API.find({ area: h.area, limit: 12 }) : []), ...(main ? await API.find({ ingredient: main, limit: 12 }) : [])];
        found.forEach((r) => { if (!REG.has(r.id)) { REG.set(r.id, r); added++; } });
      }
      likeExtra = `Added ${added} online recipes to compare.`;
    } catch (e) { likeExtra = 'Online lookup unavailable right now.'; }
    render();
  }

  // ---------- Nutrition tab ----------
  function dayEntries(date) { return S.log.filter((e) => e.date === date).map((e, i) => ({ e, r: REG.get(e.id) })).filter((x) => x.r).map((x) => ({ id: x.e.id, servings: x.e.servings, recipe: x.r, analysis: an(x.r, x.r.servings), entry: x.e })); }
  function viewBalance() {
    const entries = dayEntries(today());
    const total = N.sumLog(entries);
    const findings = N.assessDay(total, TARGETS, entries.length);
    const rec = N.recommendNext([...REG.values()].map(withA), entries, TARGETS, { exclude: new Set(entries.map((e) => e.id)) });
    const nutRow = (l, k, u, lim) => `<span>${l}</span>${bar(total[k], TARGETS[k], lim && total[k] > TARGETS[k])}<span class="v">${Math.round(total[k])}${u} / ${TARGETS[k]}${u}</span>`;
    // last 7 days
    const days = []; for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); days.push(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')); }
    const weekRows = days.map((d) => { const es = dayEntries(d); if (!es.length) return `<tr><td>${d}</td><td colspan="4" class="n">–</td></tr>`; const t = N.sumLog(es); const avg = Math.round(es.reduce((s, e) => s + e.analysis.score, 0) / es.length); return `<tr><td>${d}</td><td class="n">${es.length} meals</td><td class="n">${Math.round(t.kcal)} kcal</td><td class="n">${Math.round(t.p)}g protein</td><td class="n">avg score ${avg}</td></tr>`; }).join('');
    return `<h2>Nutrition & what to eat next</h2><p class="sub">Log what you eat today; I'll compare it to daily targets and suggest a meal that fills the gaps.</p>
    <div class="two"><div class="panel"><h3 style="margin-top:0">Today</h3>
      ${entries.length ? `<table>${entries.map((x) => `<tr><td>${esc(x.recipe.name)}</td><td>${scoreBadge(x.analysis)}</td><td class="n">${Math.round(x.analysis.per.kcal * x.servings)} kcal</td><td><button class="btn sm" data-act="unlog" data-t="${x.entry.t}">✕</button></td></tr>`).join('')}</table>` : '<div class="empty">Nothing logged yet today.</div>'}
      <h3>Log something not in the app</h3><textarea id="free" rows="2" style="width:100%" placeholder="2 eggs, 1 slice toast, 1 banana, 200 g chicken"></textarea>
      <div class="row"><label>Name<input id="free-name" placeholder="Breakfast" value=""></label><button class="btn" data-act="free">Estimate & log</button></div></div>
    <div class="panel"><h3 style="margin-top:0">Day so far vs. targets</h3><div class="nut">${nutRow('Calories', 'kcal', '', 1)}${nutRow('Protein', 'p', 'g')}${nutRow('Fiber', 'fib', 'g')}${nutRow('Veg/fruit', 'veg', 'g')}${nutRow('Sat. fat', 'sat', 'g', 1)}${nutRow('Sodium', 'na', 'mg', 1)}${nutRow('Sugar', 'sug', 'g', 1)}</div>
      ${findings.length ? findings.map((f) => `<div class="msg warn">${f.level === 'low' ? '⬇' : '⬆'} ${esc(f.text)}</div>`).join('') : entries.length ? '<div class="msg ok">✔ Your day is looking balanced so far.</div>' : ''}</div></div>
    <h3>Suggested next meal</h3><div class="grid">${rec.ranked.slice(0, 6).map((x) => recipeCard(x.recipe, '→ ' + esc(x.why.join(' · ')))).join('')}</div>
    <h3>Last 7 days</h3><div class="panel"><table>${weekRows}</table></div>`;
  }
  function logFree() {
    const text = $('#free').value.trim(); if (!text) return;
    const ingredients = N.parseFreeText(text); const name = $('#free-name').value.trim() || text.slice(0, 40);
    const r = { id: 'c-' + Date.now(), name, area: '', cat: 'Custom', meal: 'lunch', time: null, servings: 1, ingredients, steps: 'Quick-logged meal: ' + text, src: 'custom' };
    keep(r); S.log.push({ id: r.id, date: today(), servings: 1, t: Date.now() }); save(); toast('Logged'); render();
  }

  // ---------- Plan & budget ----------
  const GROUP_LABEL = { meat: 'Meat', fish: 'Fish & seafood', egg: 'Eggs', legume: 'Beans & tofu', dairy: 'Dairy', grain: 'Grains & bakery', veg: 'Produce – vegetables', fruit: 'Produce – fruit', herb: 'Herbs', nut: 'Nuts & seeds', fat: 'Oils & fats', sweet: 'Sweet & sauces', other: 'Pantry & spices' };
  function grams(g) { return g >= 450 ? (g / 453.6).toFixed(1) + ' lb' : Math.round(g) + ' g'; }
  function buildList() {
    const plan = S.plan.map((p) => ({ recipe: REG.get(p.id), servings: p.servings })).filter((p) => p.recipe);
    return N.groceryList(plan, { prices: PM });
  }
  function viewPlan() {
    const list = buildList();
    const need = list.filter((i) => !S.pantry[i.id]);
    const total = need.reduce((s, i) => s + i.cost, 0);
    const left = S.budget - total, over = left < 0;
    const planRows = S.plan.map((p) => { const r = REG.get(p.id); if (!r) return ''; const a = an(r, p.servings); return `<tr><td>${esc(r.name)}</td><td><button class="btn sm" data-act="pserv" data-id="${esc(p.id)}" data-d="-1">−</button> ${p.servings} <button class="btn sm" data-act="pserv" data-id="${esc(p.id)}" data-d="1">+</button></td><td class="n">${money(a.cost)}</td><td>${scoreBadge(a)}</td><td><button class="btn sm" data-act="unplan" data-id="${esc(p.id)}">✕</button></td></tr>`; }).join('');
    const byGroup = {}; list.forEach((i) => (byGroup[i.group] = byGroup[i.group] || []).push(i));
    const listHtml = Object.keys(GROUP_LABEL).filter((g) => byGroup[g]).map((g) => `<h3>${GROUP_LABEL[g]}</h3><table>${byGroup[g].map((i) => `<tr><td><input type="checkbox" data-act="pantry" data-id="${i.id}" ${S.pantry[i.id] ? 'checked' : ''} title="I already have this"></td><td style="${S.pantry[i.id] ? 'text-decoration:line-through;opacity:.5' : ''}">${esc(i.name)} ${i.onDeal ? '<span class="tag deal">deal price</span>' : ''}<div class="meta">${esc(i.uses.slice(0, 3).join(', '))}</div></td><td class="n">${grams(i.grams)}</td><td class="n">${money(i.cost)}</td><td>${i.rowId >= 0 ? `<button class="btn sm" data-act="setprice" data-row="${i.rowId}" data-name="${esc(i.name)}">$/lb</button>` : ''}</td></tr>`).join('')}</table>`).join('');
    // cheaper swaps for the priciest planned dish
    let swaps = '';
    if (S.plan.length) {
      const priciest = S.plan.map((p) => ({ p, r: REG.get(p.id) })).filter((x) => x.r).sort((a, b) => an(b.r, b.p.servings).costPer - an(a.r, a.p.servings).costPer)[0];
      if (priciest) {
        const base = an(priciest.r, priciest.p.servings);
        const alts = [...REG.values()].filter((r) => r.id !== priciest.r.id && r.meal === priciest.r.meal && !S.plan.some((p) => p.id === r.id)).map(withA).filter((r) => r.analysis.costPer < base.costPer * 0.8 && r.analysis.score >= base.score - 5).sort((a, b) => b.analysis.score - a.analysis.score).slice(0, 3);
        if (alts.length) swaps = `<h3>Cheaper swaps for ${esc(priciest.r.name)} (${money(base.costPer)}/serving)</h3><div class="grid">${alts.map((r) => recipeCard(r, `Saves ~${money((base.costPer - r.analysis.costPer) * priciest.p.servings)}`)).join('')}</div>`;
      }
    }
    return `<h2>Plan & budget</h2><p class="sub">Add recipes to your plan, set a budget, tick what's already in your pantry. Prices are rough US averages unless you log a deal or set your own.</p>
    <div class="panel"><div class="row"><label>Grocery budget ($)<input id="budget" type="number" min="0" step="5" value="${S.budget}"></label>
      <div style="flex:1;min-width:220px"><div><b>${money(total)}</b> estimated · <b style="color:var(${over ? '--bad' : '--accent2'})">${over ? money(-left) + ' over' : money(left) + ' left'}</b></div>${bar(total, S.budget || 1, over)}</div></div>
      ${over ? '<div class="msg warn">Over budget. Try cheaper swaps below, lower servings, tick items you already own, or check the Deals tab.</div>' : S.plan.length ? '<div class="msg ok">Within budget 👍</div>' : ''}</div>
    ${S.plan.length ? `<div class="panel"><table><tr><th>Recipe</th><th>Servings</th><th class="n">Cost</th><th>Health</th><th></th></tr>${planRows}</table></div>
    <div class="panel"><div class="row"><h3 style="margin:0;flex:1">Grocery list (${need.length} to buy)</h3><button class="btn" data-act="copylist">Copy list</button><button class="btn" data-act="clearplan">Clear plan</button></div>${listHtml}</div>${swaps}`
      : '<div class="empty">Your plan is empty. Add recipes from <a href="#" data-tab-go="find">Find recipes</a>.</div>'}`;
  }

  // ---------- Deals ----------
  const STORES = [
    ['Walmart', (q) => 'https://www.walmart.com/search?q=' + q], ['Target', (q) => 'https://www.target.com/s?searchTerm=' + q],
    ['Amazon Fresh', (q) => 'https://www.amazon.com/s?k=' + q + '&i=amazonfresh'], ['Instacart', (q) => 'https://www.instacart.com/store/s?k=' + q],
    ['Kroger', (q) => 'https://www.kroger.com/search?query=' + q], ['Aldi', (q) => 'https://www.aldi.us/results?q=' + q],
    ['Google Shopping', (q) => 'https://www.google.com/search?tbm=shop&q=' + q + '+grocery'],
  ];
  const mapsUrl = (zip, loc) => loc ? `https://www.google.com/maps/search/grocery+store/@${loc.lat},${loc.lng},13z` : `https://www.google.com/maps/search/grocery+store+near+${encodeURIComponent(zip || 'me')}`;
  let dealTerm = '';
  function viewDeals() {
    const zip = S.zip, enc = encodeURIComponent;
    const terms = dealTerm ? [dealTerm] : buildList().filter((i) => !S.pantry[i.id]).slice(0, 10).map((i) => i.name);
    const activeDeals = S.deals.filter((d) => !d.until || d.until >= today());
    const dealRecipes = [...REG.values()].map(withA).map((r) => ({ r, n: r.analysis.lines.filter((l) => l.onDeal).length })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n || b.r.analysis.score - a.r.analysis.score).slice(0, 6);
    return `<h2>Deals</h2><p class="sub">There's no free, universal grocery-deals feed, so Forkcast gives you one-click searches at online retailers and your local weekly ads, plus a deal log. Any deal you log feeds straight into your recipe costs and budget.</p>
    <div class="panel"><h3 style="margin-top:0">Nearby stores & weekly ads</h3><div class="row"><label>ZIP / postal code<input id="zip" value="${esc(zip)}" placeholder="e.g. 60601" size="10"></label><button class="btn" data-act="geo">Use my location</button></div>
      <p class="links"><a target="_blank" rel="noopener" href="${mapsUrl(zip, S.loc)}">🗺 Grocery stores near ${zip ? esc(zip) : 'me'}</a>
      <a target="_blank" rel="noopener" href="https://flipp.com/en-us/${zip ? 'weekly-ads?postal_code=' + enc(zip) : ''}">📰 Flipp weekly ads</a>
      <a target="_blank" rel="noopener" href="https://www.google.com/search?q=${enc('grocery weekly ad ' + zip)}">🔎 Weekly ads near ${zip ? esc(zip) : 'me'}</a>
      <a target="_blank" rel="noopener" href="https://www.google.com/search?q=${enc('grocery coupons deals ' + zip)}">🏷 Coupons & deals</a></p></div>
    <div class="panel"><h3 style="margin-top:0">Search online for your list items</h3>
      <div class="row"><label>Item<input id="dealterm" value="${esc(dealTerm)}" placeholder="${terms.length ? 'or pick from your plan below' : 'e.g. chicken thighs'}"></label><button class="btn" data-act="dealsearch">Set</button></div>
      ${terms.length ? `<table>${terms.map((t) => `<tr><td><b>${esc(t)}</b></td><td class="links">${STORES.map(([n, f]) => `<a target="_blank" rel="noopener" href="${f(enc(t))}">${n}</a>`).join('')}<a target="_blank" rel="noopener" href="https://flipp.com/en-us/search/${enc(t)}${zip ? '?postal_code=' + enc(zip) : ''}">Flipp</a></td></tr>`).join('')}</table>` : '<div class="empty">Add recipes to your plan to get a shopping list to search, or type an item above.</div>'}</div>
    <div class="panel"><h3 style="margin-top:0">Deal log</h3>
      <div class="row"><label>Item<input id="d-item" placeholder="chicken thighs"></label><label>Price $<input id="d-price" type="number" step="0.01" min="0" size="6" style="width:90px"></label><label>For<input id="d-qty" type="number" step="0.1" min="0" value="1" style="width:70px"></label>
        <label>Unit<select id="d-unit"><option>lb</option><option>oz</option><option>kg</option><option>g</option><option>each</option><option>can</option></select></label><label>Store<input id="d-store" placeholder="Aldi" style="width:110px"></label><label>Valid until<input id="d-until" type="date"></label><button class="btn pri" data-act="adddeal">Add deal</button></div>
      ${activeDeals.length ? `<table>${activeDeals.map((d) => { const i = S.deals.indexOf(d); const row = N.match(d.item); return `<tr><td>${esc(d.item)}${row ? '' : ' <span class="tag">not recognised – no effect on costs</span>'}</td><td class="n">${money(d.price)} / ${d.qty} ${esc(d.unit)}</td><td>${esc(d.store || '')}</td><td>${d.until ? 'until ' + esc(d.until) : ''}</td><td><button class="btn sm" data-act="deldeal" data-i="${i}">✕</button></td></tr>`; }).join('')}</table>` : '<p class="meta">No deals logged yet. When you spot a sale, add it here and your recipe costs update.</p>'}</div>
    ${dealRecipes.length ? `<h3>Recipes that use your deals</h3><div class="grid">${dealRecipes.map((x) => recipeCard(x.r, `${x.n} ingredient${x.n > 1 ? 's' : ''} on sale`)).join('')}</div>` : ''}`;
  }

  // ---------- router / render ----------
  let tab = 'find';
  const VIEWS = { find: viewFind, like: viewLike, balance: viewBalance, plan: viewPlan, deals: viewDeals };
  function render() {
    const active = document.activeElement; const keepId = active && active.id;
    $('#view').innerHTML = VIEWS[tab]();
    document.querySelectorAll('#tabs button').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
    updateBadges();
    if (keepId) { const el = document.getElementById(keepId); if (el && el.focus) el.focus(); }
  }
  const go = (t) => { tab = t; render(); window.scrollTo(0, 0); };

  document.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-act],[data-tab],[data-tab-go]'); if (!el) { if (ev.target.id === 'modal') closeModal(); return; }
    if (el.dataset.tab) return go(el.dataset.tab);
    if (el.dataset.tabGo) { ev.preventDefault(); return go(el.dataset.tabGo); }
    const a = el.dataset.act, id = el.dataset.id;
    switch (a) {
      case 'view': return openRecipe(id);
      case 'close': return closeModal();
      case 'serv': modalServ = Math.max(1, modalServ + +el.dataset.d); return openRecipe.redraw();
      case 'plan': addPlan(id, el.dataset.s ? +el.dataset.s : null); return tab === 'plan' ? render() : updateBadges();
      case 'ate': logMeal(id, el.dataset.s ? +el.dataset.s : 1); return tab === 'balance' ? render() : updateBadges();
      case 'fav': toggleFav(id); el.textContent = S.favs.includes(id) ? (el.classList.contains('sm') ? '♥' : '♥ Saved') : (el.classList.contains('sm') ? '♡' : '♡ Save'); return;
      case 'filter': F[el.dataset.k] = el.dataset.v; return runSearch();
      case 'search': F.q = $('#f-q').value; F.ing = $('#f-ing').value; return runSearch();
      case 'like-online': return likeOnline();
      case 'unlog': S.log = S.log.filter((e) => String(e.t) !== el.dataset.t); save(); return render();
      case 'free': return logFree();
      case 'unplan': S.plan = S.plan.filter((p) => p.id !== id); save(); return render();
      case 'pserv': { const p = S.plan.find((x) => x.id === id); p.servings = Math.max(1, p.servings + +el.dataset.d); save(); return render(); }
      case 'pantry': S.pantry[id] = el.checked; if (!el.checked) delete S.pantry[id]; save(); return render();
      case 'setprice': { const v = parseFloat(prompt(`Price per lb for ${el.dataset.name}? (leave blank to reset)`)); if (isNaN(v)) { delete S.prices[el.dataset.row]; } else S.prices[el.dataset.row] = (v / 453.6) * 100; save(); refreshPrices(); return render(); }
      case 'copylist': { const txt = buildList().filter((i) => !S.pantry[i.id]).map((i) => `- ${i.name}: ${grams(i.grams)}`).join('\n'); (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast('List copied'), () => prompt('Copy your list:', txt)); return; }
      case 'clearplan': S.plan = []; save(); return render();
      case 'geo': return navigator.geolocation ? navigator.geolocation.getCurrentPosition((p) => { S.loc = { lat: +p.coords.latitude.toFixed(2), lng: +p.coords.longitude.toFixed(2) }; save(); render(); }, () => toast('Location blocked – enter a ZIP instead')) : toast('Geolocation not supported');
      case 'dealsearch': dealTerm = $('#dealterm').value.trim(); return render();
      case 'adddeal': {
        const item = $('#d-item').value.trim(), price = parseFloat($('#d-price').value), qty = parseFloat($('#d-qty').value) || 1;
        if (!item || isNaN(price)) return toast('Enter an item and a price');
        S.deals.push({ item, price, qty, unit: $('#d-unit').value, store: $('#d-store').value.trim(), until: $('#d-until').value }); save(); refreshPrices(); toast(N.match(item) ? 'Deal saved – costs updated' : 'Saved, but item not recognised'); return render();
      }
      case 'deldeal': S.deals.splice(+el.dataset.i, 1); save(); refreshPrices(); return render();
    }
  });
  document.addEventListener('change', (ev) => {
    const el = ev.target;
    if (el.dataset.bind) { const k = el.dataset.bind; F[k] = el.type === 'checkbox' ? el.checked : el.type === 'range' || el.type === 'number' ? +el.value : el.value; return k === 'online' ? runSearch() : render(); }
    if (el.id === 'budget') { S.budget = Math.max(0, +el.value || 0); save(); render(); }
    if (el.id === 'zip') { S.zip = el.value.trim(); save(); render(); }
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') closeModal();
    if (ev.key === 'Enter' && ev.target.id && /^f-(q|ing)$/.test(ev.target.id)) { F.q = $('#f-q').value; F.ing = $('#f-ing').value; runSearch(); }
    if (ev.key === 'Enter' && ev.target.id === 'dealterm') { dealTerm = ev.target.value.trim(); render(); }
  });

  updateBadges(); render();
})();
