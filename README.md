# Forkcast

A local-first food assistant. It runs on your own computer: a small Node server plus a browser UI.

- **Find recipes**: filter by meal type (appetizer, breakfast, lunch, dinner, side, dessert), cuisine (Italian, Greek, Thai…),
  diet/goal (vegetarian, vegan, high-protein, high-fiber, low-sodium), calories, cost per serving, health score, and
  "ingredients I have". Searches 48 built-in recipes plus thousands online from [TheMealDB](https://www.themealdb.com)
  (built-in only when offline).
- **Like my past meals**: meals you log or favourite drive suggestions by shared ingredients, cuisine and meal type.
- **My health**: enter age, size, activity, goal, diet, allergies, conditions (diabetes, blood pressure, cholesterol) and foods to avoid. Calorie, protein, sodium, sugar and saturated-fat targets adapt, allergen recipes are hidden, and meals get personal warnings. Estimates only, not medical advice.
- **Nutrition**: rough calories, protein, fiber, saturated fat, sodium, sugar and veg/fruit per serving, a 0–100 balance
  score, your day against targets, and the next meal that fills the gaps. Quick-log text like `2 eggs, 1 slice toast, 1 banana`.
- **Plan & budget**: meal plan, budget, grocery list with costs, pantry check-offs, your own prices, cheaper swaps.
- **Deals**: one-click searches at Walmart, Target, Amazon Fresh, Instacart, Kroger, Aldi and Flipp, nearby stores and
  weekly ads by ZIP or location, and a deal log whose prices feed your recipe costs and budget.

Nutrition and prices are **estimates** from a small ingredient table (`public/nutrition.js`), not dietary advice.
There is no free universal grocery-deals feed, so Forkcast links out and lets you log deals rather than invent prices.

## Single-file Windows app
Run `scripts/build-exe.sh` to build `dist/Forkcast.exe`: one file with the app and its pages inside. Double-click it;
your browser opens. Your data is saved in a `data` folder next to the `.exe`. (`TARGET=linux scripts/build-exe.sh` builds a Linux binary for testing.)

## Setup
You need [Node.js](https://nodejs.org) 20 or newer. There are no dependencies to install.

```bash
git clone https://github.com/Tendermania/forkcast.git
```

```bash
cd forkcast
```

```bash
npm start
```

Then open http://localhost:5318 (it opens by itself). To use another port: `PORT=8080 npm start`. Run the tests with `npm test`.

## Privacy
- Everything you enter is saved as JSON in `data/state.json` (in `.gitignore`).
- The server only listens on `127.0.0.1` and rejects requests from other websites.
- The only outside calls are to TheMealDB from your browser when you search online.

## Project layout
```
server.js          local HTTP server + state API (no framework)
lib/store.js       JSON file store in data/
lib/paths.js       app folder, and embedded files inside the .exe
public/            the UI: index.html, app.js, styles.css, art.js (SVG art), nutrition.js (engine), api.js, recipes-data.js
scripts/           build-exe.sh (+ strip-signature.py)
tests/             engine tests
```
