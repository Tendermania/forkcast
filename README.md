# 🍴 Forkcast

A single-page food companion: **find recipes by filters, budget your groceries, hunt deals, and balance your nutrition.** No build step, no backend, no API keys – open `index.html` (or serve the folder).

## Features
| Tab | What it does |
|---|---|
| **Find recipes** | Filter by meal type (appetizer, breakfast, lunch, dinner, side, dessert), cuisine (Italian, Greek, Thai…), diet/goal (vegetarian, vegan, high-protein, high-fiber, low-sodium), max calories, max $/serving, min health score, and "ingredients I have". Searches 48 built-in recipes **plus** thousands online via [TheMealDB](https://www.themealdb.com) (falls back to built-in when offline). |
| **Like my past meals** | Logged meals and ♡ favourites drive recommendations by ingredient overlap, cuisine and meal type ("Because you had…"). Can pull extra candidates from the online API. |
| **Nutrition** | Estimates calories, protein, fiber, sat. fat, sodium, sugar and veg/fruit per serving, gives each meal a 0–100 balance score, tracks your day against targets, and **suggests the next meal that fills the gaps**. Quick-log free text like `2 eggs, 1 slice toast, 1 banana`. |
| **Plan & budget** | Build a meal plan, set a budget, get an aggregated grocery list with per-item cost, tick pantry items, set your own prices, see cheaper swaps when over budget. |
| **Deals** | One-click searches for every list item at Walmart, Target, Amazon Fresh, Instacart, Kroger, Aldi, Flipp; nearby stores/weekly ads by ZIP or location; a **deal log** whose prices flow into recipe costs and your budget. |

## Run
```bash
python3 -m http.server 8000   # then open http://localhost:8000
node tests/nutrition.test.js  # engine tests
```
Data (log, plan, favourites, deals, budget) is stored in your browser's `localStorage`.

## Honest limitations
- **Nutrition & prices are rough estimates** from a ~50-row ingredient table (`js/nutrition.js`) and generic US prices. Not medical or dietary advice. Recipes show how many ingredients were recognised.
- **Deals:** there is no free, universal grocery-deals API, so Forkcast links out to retailers/flyers and lets you log deals you find rather than inventing data. A real store-price integration (Kroger/Instacart partner APIs) would be the next step.
- Online recipes carry no time/servings data; servings default to 4.

## Layout
`js/nutrition.js` engine (tested) · `js/api.js` TheMealDB client · `js/recipes-data.js` built-in recipes · `js/app.js` UI · `css/style.css`

## Ideas next
Store-specific price APIs, allergen filters, editable daily targets, GitHub Pages deploy, recipe import by URL.
