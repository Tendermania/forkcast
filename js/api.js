/* TheMealDB client (free public API, CORS-enabled). Everything degrades gracefully when offline. */
(function () {
  const BASE = 'https://www.themealdb.com/api/json/v1/1/';
  const MEAL_CATS = {
    appetizer: ['Starter'], breakfast: ['Breakfast'], lunch: ['Pasta', 'Vegetarian', 'Vegan', 'Seafood'],
    dinner: ['Beef', 'Chicken', 'Lamb', 'Pork', 'Pasta', 'Seafood', 'Goat', 'Miscellaneous'],
    side: ['Side'], dessert: ['Dessert'],
  };
  const CAT_TO_MEAL = { Starter: 'appetizer', Breakfast: 'breakfast', Side: 'side', Dessert: 'dessert', Pasta: 'dinner', Vegetarian: 'dinner', Vegan: 'dinner' };
  const cache = new Map();

  async function get(path) {
    if (cache.has(path)) return cache.get(path);
    const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 9000);
    try {
      const res = await fetch(BASE + path, { signal: ctl.signal });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const j = await res.json(); cache.set(path, j); return j;
    } finally { clearTimeout(to); }
  }

  function toRecipe(m) {
    const ingredients = [];
    for (let i = 1; i <= 20; i++) {
      const name = (m['strIngredient' + i] || '').trim();
      if (name) ingredients.push({ name, measure: (m['strMeasure' + i] || '').trim() });
    }
    return {
      id: 'm-' + m.idMeal, name: m.strMeal, area: m.strArea || '', cat: m.strCategory || '',
      meal: CAT_TO_MEAL[m.strCategory] || 'dinner', time: null, servings: 4, ingredients,
      steps: (m.strInstructions || '').replace(/\r?\n+/g, '\n').trim(), img: m.strMealThumb || '', src: 'TheMealDB',
      link: m.strSource || '', video: m.strYoutube || '',
    };
  }

  const api = {
    async lookup(id) { const j = await get('lookup.php?i=' + encodeURIComponent(id)); return j.meals ? toRecipe(j.meals[0]) : null; },
    async search(q) { const j = await get('search.php?s=' + encodeURIComponent(q)); return (j.meals || []).map(toRecipe); },
    async areas() { const j = await get('list.php?a=list'); return (j.meals || []).map((x) => x.strArea).filter((a) => a !== 'Unknown'); },
    async filterIds(kind, value) { // kind: a | c | i
      const j = await get('filter.php?' + kind + '=' + encodeURIComponent(value));
      return (j.meals || []).map((x) => x.idMeal);
    },
    async random() { const j = await get('random.php'); return j.meals ? toRecipe(j.meals[0]) : null; },
    /** Find recipes by meal type (appetizer, dinner...) and/or cuisine (Italian, Greek...) and/or main ingredient. */
    async find({ meal, area, ingredient, limit = 24 }) {
      let ids = null;
      const intersect = (list) => { ids = ids ? ids.filter((x) => list.includes(x)) : list; };
      if (area) intersect(await api.filterIds('a', area));
      if (meal) {
        const lists = await Promise.all(MEAL_CATS[meal].map((c) => api.filterIds('c', c)));
        intersect([...new Set(lists.flat())]);
      }
      if (ingredient) intersect(await api.filterIds('i', ingredient.trim().replace(/\s+/g, '_')));
      if (!ids) { const rs = await Promise.all(Array.from({ length: 8 }, () => api.random())); return rs.filter(Boolean); }
      ids = ids.slice(0, limit);
      const out = []; // look up in small batches to be polite to the free API
      for (let i = 0; i < ids.length; i += 8) out.push(...(await Promise.all(ids.slice(i, i + 8).map((id) => api.lookup(id).catch(() => null)))));
      return out.filter(Boolean);
    },
  };
  window.MealAPI = api;
})();
