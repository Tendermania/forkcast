/* Forkcast nutrition + budget engine. Pure logic, no DOM. Works in browser (window.Nutri) and Node (tests).
 * All numbers are rough ESTIMATES built from a small ingredient table (per 100 g). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Nutri = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // [aliases, kcal, protein, carbs, fat, fiber, sugar, sodium(mg), satfat, group, $/100g, gramsPerCup, gramsEach]
  const ROWS = [
    ['chicken', 190, 27, 0, 8, 0, 0, 80, 2.2, 'meat', 0.6, 140, 200],
    ['beef|steak|ground beef|mince', 250, 26, 0, 17, 0, 0, 72, 7, 'meat', 1.0, 225, 200],
    ['pork|bacon|ham|sausage|chorizo|pancetta|prosciutto|salami', 260, 20, 0, 20, 0, 0, 700, 7, 'meat', 0.8, 140, 80],
    ['lamb|goat|mutton', 290, 25, 0, 21, 0, 0, 72, 9, 'meat', 1.4, 225, 200],
    ['salmon', 208, 20, 0, 13, 0, 0, 59, 3, 'fish', 1.5, 140, 180],
    ['cod|haddock|white fish|fish fillet|tuna|mackerel|sea bass|trout|fish|anchov|sardine', 110, 24, 0, 1.5, 0, 0, 70, 0.3, 'fish', 1.2, 140, 150],
    ['prawn|shrimp|mussel|clam|squid|scallop|crab|lobster', 100, 20, 1, 1.5, 0, 0, 200, 0.3, 'fish', 1.8, 140, 20],
    ['egg', 143, 13, 1, 10, 0, 1, 142, 3.1, 'egg', 0.35, 240, 50],
    ['tofu|tempeh|seitan', 120, 13, 3, 7, 1, 0, 10, 1, 'legume', 0.6, 250, 100],
    ['chickpea|lentil|bean|hummus|falafel', 125, 8, 20, 1.5, 7, 1, 10, 0.2, 'legume', 0.25, 180, 100],
    ['milk', 50, 3.4, 5, 2, 0, 5, 44, 1.2, 'dairy', 0.08, 245, 245],
    ['coconut milk|coconut cream', 200, 2, 3, 21, 0, 2, 13, 19, 'fat', 0.3, 240, 240],
    ['cream|double cream|heavy cream|sour cream|creme fraiche', 300, 2.5, 3.5, 30, 0, 3, 30, 19, 'dairy', 0.5, 240, 240],
    ['yogurt|yoghurt', 60, 4, 7, 2, 0, 6, 45, 1.3, 'dairy', 0.2, 245, 125],
    ['cheese|cheddar|mozzarella|parmesan|feta|gruyere|halloumi|ricotta|mascarpone|paneer|cream cheese', 330, 22, 2, 26, 0, 1, 600, 16, 'dairy', 1.0, 110, 30],
    ['butter|ghee', 717, 0.9, 0, 81, 0, 0, 11, 51, 'fat', 0.9, 227, 14],
    ['oil|olive oil|sesame oil|vegetable oil|sunflower oil|lard|shortening', 884, 0, 0, 100, 0, 0, 0, 14, 'fat', 0.25, 216, 14],
    ['mayonnaise|mayo', 680, 1, 0.6, 75, 0, 0.5, 630, 12, 'fat', 0.4, 220, 14],
    ['pasta|spaghetti|penne|linguine|fettuccine|macaroni|lasagne|lasagna|noodle|rigatoni|tagliatelle|orzo|gnocchi', 360, 13, 72, 1.5, 3, 3, 6, 0.3, 'grain', 0.25, 100, 100],
    ['rice|basmati|couscous|quinoa|bulgur|polenta|arborio', 355, 7, 78, 0.6, 1.5, 0, 5, 0.2, 'grain', 0.2, 185, 185],
    ['bread|dough|breadcrumb|bun|tortilla|pita|naan|pastry|filo|phyllo|wrap|flatbread|baguette|croissant|toast|crouton', 265, 9, 49, 3.2, 2.7, 5, 490, 0.7, 'grain', 0.4, 60, 40],
    ['flour|cornflour|cornstarch|semolina|oats|oat|cereal|granola', 360, 10, 74, 1.5, 4, 1, 2, 0.3, 'grain', 0.1, 125, 30],
    ['sweet potato|yam', 86, 1.6, 20, 0.1, 3, 4.2, 55, 0, 'veg', 0.2, 133, 200],
    ['potato', 77, 2, 17, 0.1, 2.2, 0.8, 6, 0, 'veg', 0.12, 150, 170],
    ['onion|shallot|leek|spring onion|scallion', 40, 1, 9, 0.1, 1.7, 4.2, 4, 0, 'veg', 0.12, 160, 110],
    ['garlic', 149, 6, 33, 0.5, 2.1, 1, 17, 0.1, 'veg', 0.5, 136, 5],
    ['tomato', 18, 0.9, 3.9, 0.2, 1.2, 2.6, 5, 0, 'veg', 0.25, 180, 120],
    ['tinned tomato|chopped tomato|canned tomato|passata|tomato puree|tomato paste|tomato sauce', 35, 1.7, 7, 0.3, 1.5, 4.5, 150, 0, 'veg', 0.2, 240, 400],
    ['carrot', 41, 0.9, 10, 0.2, 2.8, 4.7, 69, 0, 'veg', 0.1, 128, 60],
    ['pepper|capsicum|bell pepper', 30, 1, 6, 0.3, 2, 4, 4, 0, 'veg', 0.3, 150, 150],
    ['spinach|kale|lettuce|cabbage|rocket|arugula|chard|greens|bok choy|pak choi|salad', 25, 2.5, 4, 0.4, 2.3, 1, 40, 0, 'veg', 0.35, 40, 100],
    ['broccoli|cauliflower|courgette|zucchini|aubergine|eggplant|cucumber|celery|mushroom|asparagus|green bean|beetroot|pumpkin|squash|corn|sweetcorn|peas|pea|okra|fennel|radish|turnip|parsnip|vegetable|olive|caper|pickle|gherkin|artichoke', 32, 2.5, 6, 0.4, 2.5, 2.5, 25, 0, 'veg', 0.3, 100, 150],
    ['ginger', 80, 1.8, 18, 0.8, 2, 1.7, 13, 0.2, 'veg', 0.5, 96, 25],
    ['parsley|coriander leaves|cilantro|basil|mint|thyme|rosemary|oregano|dill|sage|chive|bay leaf|tarragon|herbs', 40, 3, 7, 0.7, 3, 0.5, 30, 0, 'herb', 1.5, 25, 3],
    ['lemon|lime', 29, 1.1, 9, 0.3, 2.8, 2.5, 2, 0, 'fruit', 0.3, 245, 60],
    ['avocado', 160, 2, 9, 15, 7, 0.7, 7, 2.1, 'fruit', 0.8, 150, 150],
    ['apple|banana|orange|berries|berry|strawberr|raspberr|blueberr|mango|pineapple|grape|peach|pear|cherry|fig|apricot|plum|melon|fruit', 55, 0.8, 13, 0.2, 2, 10, 2, 0, 'fruit', 0.35, 150, 130],
    ['raisin|sultana|dates|dried fruit|cranberr', 290, 3, 75, 0.5, 6, 60, 10, 0, 'fruit', 0.6, 150, 8],
    ['almond|walnut|cashew|peanut|pecan|pistachio|hazelnut|nut|sesame|seed|tahini|peanut butter', 600, 20, 20, 52, 8, 4, 10, 7, 'nut', 0.9, 140, 10],
    ['sugar|honey|syrup|jam|icing sugar|caster sugar|brown sugar|molasses|marshmallow|jelly', 380, 0, 98, 0, 0.2, 95, 5, 0, 'sweet', 0.12, 200, 4],
    ['chocolate|cocoa|cacao|biscuit|cookie|cake|ice cream', 500, 6, 60, 27, 5, 45, 50, 15, 'sweet', 0.8, 170, 30],
    ['soy sauce|fish sauce|worcestershire|miso|oyster sauce|hoisin|teriyaki', 60, 8, 6, 0, 0.5, 4, 5000, 0, 'other', 0.4, 255, 15],
    ['vinegar|wine|beer|sherry|mirin|sake|brandy|rum', 60, 0, 3, 0, 0, 1, 10, 0, 'other', 0.2, 240, 240],
    ['stock|broth|bouillon', 5, 0.5, 0.7, 0.1, 0, 0.3, 350, 0, 'other', 0.08, 240, 240],
    ['ketchup|bbq sauce|sweet chilli|chilli sauce|hot sauce|sriracha', 110, 1, 26, 0.1, 0, 22, 900, 0, 'sweet', 0.3, 240, 17],
    ['mustard|curry paste|harissa|pesto|salsa|tapenade|sauce', 100, 3, 6, 7, 2, 2, 1000, 1, 'other', 0.6, 240, 15],
    ['salt', 0, 0, 0, 0, 0, 0, 38758, 0, 'other', 0.02, 288, 6],
    ['black pepper|pepper flakes|white pepper|paprika|cumin|turmeric|cinnamon|garam masala|curry powder|cayenne|nutmeg|clove|cardamom|saffron|spice|seasoning|baking powder|vanilla|yeast|bicarbonate|baking soda|chilli|chili|za\'atar|sumac|allspice|mixed herbs', 280, 11, 55, 5, 30, 2, 50, 1, 'other', 3, 100, 3],
    ['water|ice', 0, 0, 0, 0, 0, 0, 0, 0, 'other', 0, 240, 240],
  ];
  const DB = ROWS.map((r, i) => ({
    id: i, key: r[0].split('|')[0], aliases: r[0].split('|'),
    kcal: r[1], p: r[2], c: r[3], f: r[4], fib: r[5], sug: r[6], na: r[7], sat: r[8],
    group: r[9], price: r[10], cup: r[11], each: r[12],
  }));
  const UNKNOWN = { id: -1, key: 'other ingredient', kcal: 100, p: 3, c: 15, f: 3, fib: 1, sug: 2, na: 100, sat: 1, group: 'other', price: 0.3, cup: 150, each: 60 };

  const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();

  /** Find the DB row whose alias (longest) appears in the ingredient name. */
  function match(name) {
    const n = ' ' + norm(name) + ' ';
    let best = null, bestLen = 0;
    for (const row of DB) {
      for (const a of row.aliases) {
        if (a.length > bestLen && n.includes(a)) { best = row; bestLen = a.length; }
      }
    }
    return best;
  }

  const FR = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3 };
  function parseQty(str) {
    let s = String(str).replace(/[½¼¾⅓⅔]/g, (m) => ' ' + FR[m]).trim();
    let q = 0, len = 0, m;
    if ((m = s.match(/^(\d+)\s+(\d+)\/(\d+)/))) { q = +m[1] + +m[2] / +m[3]; len = m[0].length; }
    else if ((m = s.match(/^(\d+)\/(\d+)/))) { q = +m[1] / +m[2]; len = m[0].length; }
    else if ((m = s.match(/^(\d*\.?\d+)(?:\s*[½¼¾⅓⅔])?/))) { q = parseFloat(m[1]); len = m[0].length; }
    else if ((m = s.match(/^ (\d*\.\d+)/))) { q = parseFloat(m[1]); len = m[0].length; }
    return { q, rest: s.slice(len).trim() };
  }

  /** Convert a measure like "2 tbsp", "200g", "1 1/2 cups", "3 large" into grams for a DB row. */
  function toGrams(measure, row) {
    const m = String(measure || '').toLowerCase().replace(/\(.*?\)/g, '').split(/(?<=[a-z])\s*\/\s*(?=\d)|,| or /)[0]; // "200g/7oz" -> "200g"
    const { q, rest } = parseQty(m);
    const u = rest.replace(/[.,]/g, '');
    const cup = row.cup, each = row.each;
    if (!q) {
      if (/pinch|dash|sprinkle|garnish|taste|drizzle/.test(u) || !u) return 0.5;
      if (/handful/.test(u)) return 25;
      return 1;
    }
    const first = u.split(' ')[0];
    const unit = (re) => re.test(first);
    if (unit(/^(g|gr|gram|grams)$/) || /^\d*(g|gr)$/.test(first)) return q;
    if (unit(/^(kg|kilo|kilos|kilogram|kilograms)$/)) return q * 1000;
    if (unit(/^(oz|ounce|ounces)$/)) return q * 28.35;
    if (unit(/^(lb|lbs|pound|pounds)$/)) return q * 453.6;
    if (unit(/^(ml|millilitre|milliliter|millilitres|milliliters)$/)) return q * cup / 240;
    if (unit(/^(cl)$/)) return q * cup / 24;
    if (unit(/^(dl)$/)) return q * cup / 2.4;
    if (unit(/^(l|litre|liter|litres|liters)$/)) return q * cup * 1000 / 240;
    if (unit(/^(cup|cups)$/)) return q * cup;
    if (unit(/^(tbsp|tbs|tablespoon|tablespoons|tblsp)$/)) return q * cup / 16;
    if (unit(/^(tsp|teaspoon|teaspoons)$/)) return q * cup / 48;
    if (unit(/^(pint|pints)$/)) return q * cup * 2;
    if (unit(/^(can|cans|tin|tins)$/)) return q * 400;
    if (unit(/^(handful|handfuls)$/)) return q * 25;
    if (unit(/^(bunch|bunches)$/)) return q * 40;
    if (unit(/^(slice|slices)$/)) return q * Math.min(each, 30);
    if (unit(/^(clove|cloves)$/)) return q * 5;
    if (unit(/^(pinch|dash)/)) return q * 0.5;
    return q * each; // "3 large", "2", "1 medium"
  }

  /** Analyze a recipe: {ingredients:[{name,measure}], servings}. Optional prices: {rowId: $/100g override}. */
  function analyze(recipe, opts) {
    opts = opts || {};
    const prices = opts.prices || {};
    const servings = Math.max(1, recipe.servings || 4);
    const tot = { kcal: 0, p: 0, c: 0, f: 0, fib: 0, sug: 0, na: 0, sat: 0 };
    const groups = {};
    let cost = 0, known = 0;
    const lines = [];
    for (const ing of recipe.ingredients || []) {
      const row = match(ing.name);
      const r = row || UNKNOWN;
      if (row) known++;
      const g = toGrams(ing.measure, r);
      const k = g / 100;
      for (const key of Object.keys(tot)) tot[key] += r[key] * k;
      groups[r.group] = (groups[r.group] || 0) + g;
      const price = prices[r.id] != null && r.id >= 0 ? prices[r.id] : r.price;
      const lineCost = price * k;
      cost += lineCost;
      lines.push({ name: ing.name, measure: ing.measure, grams: g, rowId: r.id, rowKey: r.key, group: r.group, cost: lineCost, onDeal: prices[r.id] != null && r.id >= 0 });
    }
    const per = {};
    for (const key of Object.keys(tot)) per[key] = tot[key] / servings;
    const perGroups = {};
    for (const g of Object.keys(groups)) perGroups[g] = groups[g] / servings;
    const coverage = recipe.ingredients && recipe.ingredients.length ? known / recipe.ingredients.length : 0;
    const res = { per, groups: perGroups, cost, costPer: cost / servings, coverage, lines, servings };
    Object.assign(res, healthScore(per, perGroups));
    res.diet = diet(recipe, groups);
    return res;
  }

  function diet(recipe, groups) {
    const names = (recipe.ingredients || []).map((i) => i.name).join(' ').toLowerCase();
    const meat = (groups.meat || 0) > 0 || (groups.fish || 0) > 0;
    const animal = meat || (groups.egg || 0) > 0 || (groups.dairy || 0) > 0 || /honey|gelatin|butter|ghee|lard/.test(names);
    return { vegetarian: !meat, vegan: !animal };
  }

  /** Rough 0-100 "how balanced is this meal" score, tuned for a ~700 kcal meal. */
  function healthScore(per, g) {
    let s = 50; const notes = []; const good = [];
    const pctProtein = per.kcal > 0 ? (per.p * 4) / per.kcal : 0;
    if (per.p >= 20 && pctProtein >= 0.15) { s += 10; good.push('good protein'); }
    else if (per.p < 12) { s -= 6; notes.push('low in protein'); }
    const fib = Math.min(per.fib / 8, 1) * 15; s += fib;
    if (per.fib >= 6) good.push('good fiber'); else if (per.fib < 3) notes.push('low in fiber');
    const veg = (g.veg || 0) + (g.fruit || 0);
    if (veg >= 200) { s += 18; good.push('plenty of veg/fruit'); }
    else if (veg >= 100) { s += 10; good.push('some veg/fruit'); }
    else { notes.push('few vegetables or fruit'); }
    if ((g.fish || 0) > 40 || (g.legume || 0) > 40) { s += 5; good.push('fish/legumes'); }
    if (per.kcal > 800) { s -= Math.min(15, (per.kcal - 800) / 20); notes.push('high in calories'); }
    if (per.kcal < 250 && per.kcal > 0) { notes.push('very light - pair with something filling'); }
    if (per.sat > 10) { s -= Math.min(15, (per.sat - 10) * 1.5); notes.push('high in saturated fat'); }
    if (per.na > 900) { s -= Math.min(15, (per.na - 900) / 60); notes.push('high in sodium'); }
    if (per.sug > 25) { s -= Math.min(10, (per.sug - 25) / 2); notes.push('high in sugar'); }
    s = Math.max(0, Math.min(100, Math.round(s)));
    const label = s >= 75 ? 'Great' : s >= 60 ? 'Good' : s >= 45 ? 'Okay' : 'Indulgent';
    return { score: s, label, notes, good };
  }

  // Daily reference targets (generic adult; adjustable in the UI).
  const TARGETS = { kcal: 2000, p: 60, c: 260, f: 70, fib: 28, sug: 50, na: 2300, sat: 20, veg: 400 };

  function sumLog(entries) {
    const t = { kcal: 0, p: 0, c: 0, f: 0, fib: 0, sug: 0, na: 0, sat: 0, veg: 0 };
    for (const e of entries) {
      const a = e.analysis, n = e.servings || 1;
      for (const k of Object.keys(a.per)) t[k] += a.per[k] * n;
      t.veg += ((a.groups.veg || 0) + (a.groups.fruit || 0)) * n;
    }
    return t;
  }

  /** Assess a day's total vs targets -> readable findings. */
  function assessDay(total, targets, mealsLogged) {
    targets = targets || TARGETS;
    const out = [];
    const frac = mealsLogged >= 3 ? 1 : mealsLogged / 3 || 0;
    const check = (k, label, kind) => {
      const pct = total[k] / targets[k];
      if (kind === 'need' && mealsLogged >= 1 && pct < frac * 0.7) out.push({ k, level: 'low', text: `${label} is behind (${Math.round(total[k])} of ${targets[k]})` });
      if (kind === 'limit' && pct > Math.max(frac, 0.34) * 1.3) out.push({ k, level: 'high', text: `${label} is running high (${Math.round(total[k])} of ${targets[k]} limit)` });
    };
    check('p', 'Protein', 'need'); check('fib', 'Fiber', 'need'); check('veg', 'Vegetables/fruit', 'need');
    check('sat', 'Saturated fat', 'limit'); check('sug', 'Sugar', 'limit'); check('na', 'Sodium', 'limit'); check('kcal', 'Calories', 'limit');
    return out;
  }

  /** Rank candidate recipes by how well they fill what today's log is missing. */
  function recommendNext(candidates, loggedEntries, targets, opts) {
    targets = targets || TARGETS; opts = opts || {};
    const total = sumLog(loggedEntries);
    const mealsLeft = Math.max(1, 3 - loggedEntries.length);
    const rem = {};
    for (const k of Object.keys(targets)) rem[k] = Math.max(0, targets[k] - total[k]);
    const allow = {}; for (const k of Object.keys(targets)) allow[k] = rem[k] / mealsLeft;
    const out = [];
    for (const r of candidates) {
      const a = r.analysis; if (!a) continue;
      if (opts.exclude && opts.exclude.has(r.id)) continue;
      const veg = (a.groups.veg || 0) + (a.groups.fruit || 0);
      const need = (have, want, w) => (want <= 0 ? 0 : (Math.min(have, want * 1.3) / want) * w);
      let fit = 0; const why = [];
      fit += need(a.per.p, allow.p, 22); fit += need(a.per.fib, allow.fib, 22); fit += need(veg, allow.veg, 22);
      if (a.per.p >= allow.p * 0.6 && total.p < targets.p * 0.5 * (loggedEntries.length / 3 + 0.2)) why.push(`adds ~${Math.round(a.per.p)}g protein`);
      if (a.per.fib >= 5 && total.fib < targets.fib * 0.6) why.push(`~${Math.round(a.per.fib)}g fiber`);
      if (veg >= 150 && total.veg < targets.veg * 0.75) why.push(`~${Math.round(veg)}g veg/fruit`);
      const over = (have, cap, w) => (cap <= 0 ? w : Math.max(0, have - cap) / cap * w);
      let pen = over(a.per.kcal, allow.kcal * 1.15, 25) + over(a.per.sat, allow.sat * 1.3, 15) + over(a.per.na, allow.na * 1.3, 12) + over(a.per.sug, allow.sug * 1.5, 8);
      if (total.sat > targets.sat * 0.7 && a.per.sat < 6) why.push('light on saturated fat');
      if (total.na > targets.na * 0.7 && a.per.na < 600) why.push('lower sodium');
      const value = fit - Math.min(pen, 40) + a.score * 0.3;
      out.push({ recipe: r, value, why: why.length ? why : ['balanced all-rounder'] });
    }
    out.sort((x, y) => y.value - x.value);
    return { ranked: out, total, remaining: rem };
  }

  /** Content-based "more like what I've had": ingredient overlap + cuisine/meal match. */
  function ingSet(r) { return new Set((r.ingredients || []).map((i) => (match(i.name) || { key: norm(i.name) }).key).filter((k) => !/^(salt|water|oil|black pepper)/.test(k))); }
  function similar(candidates, history, opts) {
    opts = opts || {};
    const hist = history.map((h) => ({ h, set: ingSet(h) }));
    const seen = new Set(history.map((h) => h.id));
    const out = [];
    for (const c of candidates) {
      if (seen.has(c.id)) continue;
      const cs = ingSet(c);
      let best = null, bestScore = 0, sum = 0;
      for (const { h, set } of hist) {
        let inter = 0; cs.forEach((x) => { if (set.has(x)) inter++; });
        const union = cs.size + set.size - inter || 1;
        const sc = 0.7 * (inter / union) + (c.area && c.area === h.area ? 0.2 : 0) + (c.meal && c.meal === h.meal ? 0.1 : 0);
        sum += sc; if (sc > bestScore) { bestScore = sc; best = h; }
      }
      if (best && bestScore > 0.12) out.push({ recipe: c, score: bestScore + sum / hist.length * 0.3, because: best });
    }
    out.sort((a, b) => b.score - a.score);
    return out;
  }

  /** Aggregate a plan [{recipe, servings}] into a shopping list. */
  function groceryList(plan, opts) {
    opts = opts || {}; const items = new Map();
    for (const p of plan) {
      const a = analyze(Object.assign({}, p.recipe, { servings: p.recipe.servings || 4 }), opts);
      const scale = (p.servings || p.recipe.servings || 4) / (p.recipe.servings || 4);
      for (const l of a.lines) {
        if (l.group === 'other' && l.rowKey === 'water') continue;
        const id = l.rowId >= 0 ? 'r' + l.rowId : 'n:' + norm(l.name);
        const it = items.get(id) || { id, rowId: l.rowId, name: l.rowId >= 0 ? l.rowKey : l.name, group: l.group, grams: 0, cost: 0, onDeal: false, uses: [] };
        it.grams += l.grams * scale; it.cost += l.cost * scale; it.onDeal = it.onDeal || l.onDeal;
        if (!it.uses.includes(p.recipe.name)) it.uses.push(p.recipe.name);
        items.set(id, it);
      }
    }
    return [...items.values()].sort((a, b) => a.group.localeCompare(b.group) || a.name.localeCompare(b.name));
  }

  /** "2 eggs, 1 slice toast, 1 banana" -> ingredient list for a quick-logged custom meal. */
  function parseFreeText(text) {
    return String(text || '').split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean).map((s) => {
      const { q, rest } = parseQty(s);
      const m = rest.match(/^(g|kg|oz|lb|lbs|ml|l|cups?|tbsp|tsp|slices?|cans?|handfuls?|cloves?)\b\.?\s*(?:of\s+)?(.*)$/i);
      if (m) return { name: m[2] || rest, measure: `${q} ${m[1]}` };
      return { name: rest || s, measure: q ? String(q) : '1' };
    });
  }

  function pricePer100g(price, qty, unit, row) {
    const grams = toGrams(`${qty} ${unit}`, row || UNKNOWN);
    return grams > 0 ? (price / grams) * 100 : 0;
  }


  // ---------- health profile ----------
  const ACTIVITY = { sedentary: 1.2, light: 1.375, moderate: 1.55, high: 1.725 };
  /** Personal daily targets (Mifflin-St Jeor estimate + simple condition tweaks). Not medical advice. */
  function targetsFromProfile(p) {
    p = p || {}; const cond = p.conditions || []; const t = Object.assign({}, TARGETS);
    if (p.age && p.height && p.weight) {
      const sexAdj = p.sex === 'male' ? 5 : p.sex === 'female' ? -161 : -78;
      const bmr = 10 * p.weight + 6.25 * p.height - 5 * p.age + sexAdj;
      let kcal = bmr * (ACTIVITY[p.activity] || 1.375);
      if (p.goal === 'lose') kcal -= 500; else if (p.goal === 'gain') kcal += 300;
      t.kcal = Math.max(p.sex === 'male' ? 1500 : 1200, Math.round(kcal / 50) * 50);
      const perKg = p.goal === 'lose' ? 1.6 : p.goal === 'gain' ? 1.8 : (p.activity === 'high' || p.activity === 'moderate') ? 1.3 : 1.0;
      t.p = Math.round(Math.min(perKg * p.weight, t.kcal * 0.35 / 4));
    }
    if (p.kcalOverride > 0) t.kcal = Math.round(p.kcalOverride);
    if (p.proteinOverride > 0) t.p = Math.round(p.proteinOverride);
    t.f = Math.round(t.kcal * 0.3 / 9);
    t.c = Math.max(0, Math.round((t.kcal - t.p * 4 - t.f * 9) / 4));
    t.fib = Math.round(14 * t.kcal / 1000);
    t.sug = Math.round(t.kcal * (cond.includes('diabetes') ? 0.07 : 0.10) / 4);
    t.sat = Math.round(t.kcal * (cond.includes('cholesterol') ? 0.07 : 0.10) / 9);
    t.na = cond.includes('hypertension') ? 1500 : 2300;
    return t;
  }

  const ALLERGENS = {
    peanut: { words: ['peanut'] },
    'tree nut': { words: ['almond', 'walnut', 'cashew', 'pecan', 'pistachio', 'hazelnut', 'macadamia'] },
    dairy: { words: ['milk', 'cheese', 'butter', 'cream', 'yogurt', 'yoghurt', 'ghee', 'paneer', 'mascarpone', 'ricotta', 'parmesan', 'mozzarella', 'feta', 'cheddar', 'gruyere', 'halloumi'], skip: /coconut|almond|oat|soy|rice|peanut butter|butternut|butter bean|cocoa butter/ },
    gluten: { words: ['flour', 'bread', 'pasta', 'spaghetti', 'penne', 'macaroni', 'noodle', 'couscous', 'pastry', 'filo', 'phyllo', 'tortilla', 'pita', 'naan', 'bun', 'breadcrumb', 'baguette', 'croissant', 'toast', 'crouton', 'semolina', 'lasagne', 'orzo', 'beer', 'seitan', 'soy sauce', 'biscuit', 'cake', 'ladyfinger'], skip: /\b(corn|rice|gluten[- ]?free)\b/ },
    egg: { words: ['egg', 'mayonnaise', 'mayo'], skip: /eggplant/ },
    shellfish: { words: ['shrimp', 'prawn', 'crab', 'lobster', 'mussel', 'clam', 'scallop', 'squid', 'oyster'] },
    fish: { words: ['salmon', 'cod', 'haddock', 'tuna', 'mackerel', 'sea bass', 'trout', 'anchov', 'sardine', 'fish'] },
    soy: { words: ['soy', 'tofu', 'tempeh', 'miso', 'edamame'] },
    sesame: { words: ['sesame', 'tahini'] },
  };

  /** Ingredients in a recipe that clash with the profile's allergies or avoid list. */
  function conflicts(recipe, p) {
    if (!p) return [];
    const out = [];
    const avoid = String(p.avoid || '').toLowerCase().split(',').map((x) => x.trim()).filter(Boolean);
    for (const ing of recipe.ingredients || []) {
      const n = ' ' + norm(ing.name) + ' ';
      for (const al of p.allergies || []) {
        const def = ALLERGENS[al]; if (!def) continue;
        if (def.skip && def.skip.test(n)) continue;
        if (def.words.some((w) => n.includes(w))) { out.push({ ingredient: ing.name, reason: al }); break; }
      }
      for (const a of avoid) if (n.includes(a)) out.push({ ingredient: ing.name, reason: 'avoid: ' + a });
    }
    return out;
  }

  /** Short cautions/tips about a meal, given the person's goals and conditions. */
  function profileNotes(a, p, t) {
    if (!p) return [];
    const cond = p.conditions || [], n = [];
    if (cond.includes('hypertension') && a.per.na > t.na * 0.4) n.push(`High sodium for your ${t.na} mg goal`);
    if (cond.includes('diabetes') && (a.per.sug > t.sug * 0.4 || a.per.c > t.c * 0.4)) n.push('Carb/sugar heavy – pair with protein or fiber, or take a smaller portion');
    if (cond.includes('cholesterol') && a.per.sat > t.sat * 0.4) n.push('High in saturated fat for your goal');
    if (p.goal === 'lose' && a.per.kcal > t.kcal * 0.45) n.push('Big meal for your calorie goal');
    if (p.goal === 'gain' && a.per.kcal < t.kcal * 0.2 && a.per.p < 15) n.push('Light – you may want a bigger portion or a side');
    return n;
  }

  return { targetsFromProfile, conflicts, profileNotes, ALLERGENS, DB, TARGETS, match, toGrams, parseQty, analyze, healthScore, sumLog, assessDay, recommendNext, similar, groceryList, parseFreeText, pricePer100g, norm };
});
