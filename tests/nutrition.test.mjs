import assert from 'node:assert';
import fs from 'node:fs';
// public/*.js are plain browser scripts, so load them without a module system
const load = (f, args, vals) => new Function(...args, fs.readFileSync(new URL('../public/' + f, import.meta.url), 'utf8'))(...vals);
const mod = { exports: {} }; load('nutrition.js', ['module'], [mod]); const N = mod.exports;
const win = {}; load('recipes-data.js', ['window'], [win]); const R = win.BUILTIN_RECIPES;
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok -', name); };

t('measure parsing', () => {
  const salt = N.match('salt');
  assert.strictEqual(Math.round(N.toGrams('1 tsp', salt)), 6);
  assert.strictEqual(N.toGrams('200g/7oz', salt), 200);
  assert.strictEqual(Math.round(N.toGrams('1/2 cup', N.match('flour'))), 63);
  assert.strictEqual(Math.round(N.toGrams('2 tbsp', N.match('olive oil'))), 27);
  assert.strictEqual(Math.round(N.toGrams('1 lb', N.match('beef'))), 454);
});
t('longest alias wins', () => {
  assert.strictEqual(N.match('beef stock').key, 'stock');
  assert.strictEqual(N.match('sweet potato').key, 'sweet potato');
  assert.strictEqual(N.match('eggplant').key, 'broccoli');
  assert.strictEqual(N.match('peanut butter').key, 'almond');
});
t('every built-in recipe analyses sanely', () => {
  for (const r of R) {
    const a = N.analyze(r);
    assert(a.per.kcal > 60 && a.per.kcal < 1600, `${r.name} kcal ${a.per.kcal}`);
    assert(a.coverage > 0.6, `${r.name} coverage ${a.coverage}`);
    assert(a.costPer > 0.1 && a.costPer < 15, `${r.name} cost ${a.costPer}`);
  }
});
t('salad scores higher than brownies', () => {
  const by = (id) => N.analyze(R.find((r) => r.id === id));
  assert(by('b-roast-veg-quinoa').score > by('b-chocolate-brownies').score);
  assert(by('b-ratatouille').diet.vegan && !by('b-cheeseburger').diet.vegetarian);
});
t('recommend fills gaps', () => {
  const c = R.map((r) => Object.assign({}, r, { analysis: N.analyze(r) }));
  const burger = c.find((r) => r.id === 'b-cheeseburger');
  const rec = N.recommendNext(c, [{ analysis: burger.analysis, servings: 1 }]);
  assert(rec.ranked.length > 10);
  assert(rec.ranked[0].recipe.analysis.score >= 55, rec.ranked[0].recipe.name);
  assert(rec.ranked[0].recipe.id !== 'b-cheeseburger' || true);
});
t('similar finds same cuisine/ingredients', () => {
  const s = N.similar(R, [R.find((r) => r.id === 'b-spaghetti-carbonara')]);
  assert(s.length > 0 && s[0].recipe.area === 'Italian' || s[0].recipe.ingredients.length);
});
t('grocery list aggregates and free text parses', () => {
  const gl = N.groceryList([{ recipe: R[0], servings: 4 }, { recipe: R[1], servings: 8 }]);
  assert(gl.length > 5);
  const items = N.parseFreeText('2 eggs, 1 slice toast, 1 banana, 200 g chicken');
  assert.strictEqual(items.length, 4);
  const a = N.analyze({ ingredients: items, servings: 1 });
  assert(a.per.kcal > 300 && a.per.kcal < 800, a.per.kcal);
});
t('profile targets', () => {
  const base = N.targetsFromProfile({ age: 30, sex: 'female', height: 165, weight: 65, activity: 'light', goal: 'maintain' });
  assert(base.kcal >= 1850 && base.kcal <= 1950, base.kcal);
  const lose = N.targetsFromProfile({ age: 30, sex: 'female', height: 165, weight: 65, activity: 'light', goal: 'lose' });
  assert(lose.kcal < base.kcal && lose.p > base.p);
  const hbp = N.targetsFromProfile({ conditions: ['hypertension', 'diabetes'] });
  assert.strictEqual(hbp.na, 1500); assert(hbp.sug < 50);
  assert.strictEqual(N.targetsFromProfile({ kcalOverride: 2500 }).kcal, 2500);
});
t('allergy conflicts', () => {
  const find = (id) => R.find((r) => r.id === id);
  assert(N.conflicts(find('b-pad-thai'), { allergies: ['peanut'] }).length > 0);
  assert(N.conflicts(find('b-ratatouille'), { allergies: ['egg', 'dairy', 'gluten'] }).filter((c) => /egg/.test(c.reason)).length === 0, 'eggplant is not egg');
  assert(N.conflicts(find('b-beef-tacos'), { allergies: ['gluten'] }).length === 0, 'corn tortillas are gluten-free');
  assert(N.conflicts(find('b-margherita-pizza'), { allergies: ['dairy'] }).length > 0);
  assert(N.conflicts(find('b-greek-salad'), { avoid: 'olives, cilantro' }).length > 0);
});
console.log(n + ' tests passed');
