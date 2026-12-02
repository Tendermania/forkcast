/* Forkcast illustrations: hand-built inline SVG in the warm palette. No images, works offline. */
(function () {
  'use strict';
  const C = { tomato: '#f0562a', red: '#e03131', orange: '#f59f00', cream: '#fff4e6', peach: '#ffd8a8', green: '#40a64f', leaf: '#69c36f', dark: '#2b8a3e', brown: '#a8672a', yellow: '#ffd43b', pink: '#ffa8c5', blue: '#5c7cfa' };
  const svg = (vb, inner, cls) => `<svg class="${cls || ''}" viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${inner}</svg>`;
  const steam = (x, y) => `<path d="M${x} ${y}q-7-9 0-17t0-15M${x + 16} ${y + 4}q-7-9 0-17t0-15" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="3.5" stroke-linecap="round"/>`;
  const shadow = (cx, cy, rx) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="7" fill="#7a3b0c" opacity=".14"/>`;
  const sprinkles = '<circle cx="28" cy="26" r="3" fill="#fff" opacity=".6"/><circle cx="212" cy="34" r="4" fill="#fff" opacity=".5"/><circle cx="196" cy="104" r="2.5" fill="#fff" opacity=".6"/><circle cx="40" cy="96" r="2.5" fill="#fff" opacity=".5"/>';

  const FOOD = {
    dinner: () => shadow(120, 106, 70) + `<path d="M52 64h136a68 48 0 0 1-136 0z" fill="${C.cream}"/><path d="M52 64h136" stroke="#e8c9a4" stroke-width="3"/>
      <ellipse cx="120" cy="62" rx="56" ry="21" fill="${C.peach}"/>
      <path d="M78 62q21-17 42 0t42 0M82 55q19-13 38 0t38 0M90 68q15-9 30 0t30 0" fill="none" stroke="${C.orange}" stroke-width="4.5" stroke-linecap="round"/>
      <circle cx="104" cy="54" r="6" fill="${C.tomato}"/><circle cx="132" cy="50" r="5" fill="${C.tomato}"/><circle cx="148" cy="60" r="5" fill="${C.tomato}"/>
      <ellipse cx="120" cy="46" rx="9" ry="5" fill="${C.green}" transform="rotate(-25 120 46)"/><ellipse cx="130" cy="44" rx="7" ry="4" fill="${C.leaf}" transform="rotate(20 130 44)"/>` + steam(104, 34),
    breakfast: () => shadow(120, 106, 66) + [92, 78, 64].map((y) => `<ellipse cx="120" cy="${y + 8}" rx="62" ry="13" fill="#c98a45"/><rect x="58" y="${y}" width="124" height="8" fill="#d9a15a"/><ellipse cx="120" cy="${y}" rx="62" ry="13" fill="#eab56f"/>`).join('') +
      `<path d="M70 62q50-15 100 0q5 10-5 12q-4-9-10 0q-6 14-14 0q-8 9-17-2q-13 9-27 0q-20 4-27-10z" fill="#b45309"/>
      <rect x="107" y="48" width="26" height="13" rx="3" fill="${C.yellow}"/><circle cx="88" cy="58" r="5" fill="${C.blue}"/><circle cx="150" cy="56" r="5" fill="${C.blue}"/><circle cx="141" cy="64" r="4.5" fill="#4263eb"/>`,
    lunch: () => shadow(120, 106, 70) + `<path d="M50 62h140a70 46 0 0 1-140 0z" fill="#c98a45"/><path d="M60 62h120" stroke="#a8672a" stroke-width="3"/>
      <circle cx="82" cy="56" r="17" fill="${C.green}"/><circle cx="108" cy="46" r="19" fill="${C.leaf}"/><circle cx="136" cy="48" r="18" fill="${C.green}"/><circle cx="160" cy="58" r="16" fill="${C.leaf}"/><circle cx="120" cy="58" r="16" fill="#8ad07f"/>
      <circle cx="96" cy="52" r="9" fill="${C.red}"/><circle cx="148" cy="46" r="8" fill="${C.red}"/><circle cx="124" cy="40" r="7" fill="${C.tomato}"/>
      <circle cx="108" cy="62" r="8" fill="#d8f5a2" stroke="${C.dark}" stroke-width="2"/><rect x="138" y="56" width="11" height="11" rx="2" fill="${C.yellow}" transform="rotate(14 143 61)"/>`,
    appetizer: () => shadow(120, 106, 74) + [[84, 90], [150, 90], [118, 70]].map(([x, y]) => `<path d="M${x - 34} ${y}a34 34 0 0 1 68 0z" fill="${C.cream}" stroke="#eab879" stroke-width="3" stroke-linejoin="round"/><path d="M${x - 24} ${y - 4}v-8M${x - 12} ${y - 4}v-14M${x} ${y - 4}v-16M${x + 12} ${y - 4}v-14M${x + 24} ${y - 4}v-8" stroke="#eab879" stroke-width="3" stroke-linecap="round"/>`).join('') +
      `<ellipse cx="190" cy="98" rx="20" ry="7" fill="#fff"/><ellipse cx="190" cy="96" rx="14" ry="4" fill="#5a2d0c"/><circle cx="52" cy="46" r="4" fill="${C.green}"/><circle cx="60" cy="40" r="3" fill="${C.leaf}"/>`,
    side: () => shadow(120, 112, 46) + [[96, 30, 20], [110, 24, 18], [124, 28, 22], [138, 22, 20], [152, 30, 18], [103, 36, 16], [145, 38, 15]].map(([x, y, h], i) => `<rect x="${x - 5}" y="${y}" width="10" height="${74 - y + 4}" rx="3" fill="${i % 2 ? '#ffe066' : C.yellow}" transform="rotate(${(i - 3) * 5} ${x} 70)"/>`).join('') +
      `<path d="M88 112 80 70h80l-8 42z" fill="${C.red}"/><path d="M95 112 90 70h14l-1 42z" fill="#fff" opacity=".28"/><rect x="76" y="64" width="88" height="10" rx="4" fill="#c92a2a"/>`,
    dessert: () => shadow(120, 108, 74) + `<ellipse cx="120" cy="100" rx="70" ry="10" fill="#fff"/><path d="M68 98V70h104v28z" fill="#f3c58b"/><rect x="68" y="80" width="104" height="9" fill="#fff4e6"/><rect x="68" y="89" width="104" height="9" fill="${C.pink}"/>
      <path d="M66 72q10-16 28-14t26-6q18 6 30 2t22 18z" fill="${C.pink}"/><path d="M82 70v8M108 66v9M134 68v7M156 70v8" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/>
      <circle cx="120" cy="48" r="9" fill="${C.red}"/><path d="M120 40q4-9 12-10" stroke="${C.dark}" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="117" cy="45" r="2.5" fill="#fff" opacity=".6"/>`,
  };
  const thumb = (meal) => svg('0 0 240 130', sprinkles + (FOOD[meal] || FOOD.dinner)(), 'food');

  // decorative items for hero banners
  const I = {
    tomato: (x, y, s = 1, col = C.tomato) => `<g transform="translate(${x} ${y}) scale(${s})"><circle r="26" fill="${col}"/><ellipse cx="-8" cy="-9" rx="6" ry="9" fill="#fff" opacity=".28" transform="rotate(35)"/><path d="M0-24l-8-8 10 3 6-9 2 10 9 1-9 6z" fill="${C.dark}"/></g>`,
    leaf: (x, y, s = 1, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M0 0C12-30 46-30 56 0 46 30 12 30 0 0z" fill="${C.green}"/><path d="M4 0h46" stroke="#b8e6b4" stroke-width="3" stroke-linecap="round"/></g>`,
    lemon: (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><circle r="26" fill="${C.yellow}"/><circle r="21" fill="#fff3bf"/><path d="M0 0V-19M0 0 17-9M0 0 17 9M0 0V19M0 0-17 9M0 0-17-9" stroke="${C.orange}" stroke-width="2.5" stroke-linecap="round" opacity=".7"/></g>`,
    carrot: (x, y, s = 1, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M-14-6 0 58 14-6q0-14-14-14t-14 14z" fill="#f76707"/><path d="M-6 8h8M-4 24h7M-2 38h5" stroke="#d9480f" stroke-width="2.5" stroke-linecap="round"/><path d="M0-18q-12-12-8-24M0-18q0-16 2-26M0-18q12-12 12-22" stroke="${C.green}" stroke-width="5" fill="none" stroke-linecap="round"/></g>`,
    bowl: (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-46 0h92a46 34 0 0 1-92 0z" fill="#fff4e6"/><ellipse cy="0" rx="40" ry="14" fill="${C.peach}"/><circle cx="-16" cy="-6" r="6" fill="${C.tomato}"/><circle cx="12" cy="-8" r="6" fill="${C.leaf}"/><circle cx="26" cy="-2" r="5" fill="${C.yellow}"/></g>`,
    coin: (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><circle r="26" fill="#f2b705"/><circle r="20" fill="#ffd43b"/><text y="9" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="26" fill="#b57e00">$</text></g>`,
    tag: (x, y, s = 1, r = -18) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M-30-20h44l22 20-22 20h-44z" fill="${C.green}"/><circle cx="-20" cy="0" r="5" fill="#fff4e6"/><text x="2" y="8" font-family="system-ui,sans-serif" font-weight="800" font-size="22" fill="#fff">%</text></g>`,
    heart: (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 24C-34 2-30-24-12-24 -4-24 0-18 0-14 0-18 4-24 12-24 30-24 34 2 0 24z" fill="#e8590c"/><path d="M-16-14q4-6 10-5" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round" opacity=".5"/></g>`,
    pulse: (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><circle r="30" fill="#fff4e6"/><path d="M-24 2h12l6-16 10 30 6-14h14" stroke="${C.tomato}" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`,
  };
  const KINDS = {
    find: () => I.bowl(176, 96, 1.2) + I.tomato(70, 44, 1) + I.leaf(228, 40, 0.9, -30) + I.lemon(262, 100, 0.8),
    like: () => I.heart(170, 68, 1.7) + I.tomato(80, 96, 0.8) + I.carrot(244, 56, 0.9, 25) + I.leaf(100, 30, 0.7, -20),
    balance: () => I.leaf(70, 60, 1.1, -25) + I.bowl(170, 98, 1.15) + I.carrot(250, 50, 0.9, 20) + I.tomato(130, 36, 0.7, '#74b816'),
    plan: () => I.coin(70, 52, 1.15) + I.bowl(180, 96, 1.2) + I.leaf(250, 44, 0.9, -20) + I.lemon(120, 100, 0.7),
    deals: () => I.tag(84, 56, 1.4) + I.coin(190, 78, 1.2) + I.tomato(260, 42, 0.8) + I.leaf(140, 28, 0.7, 10),
    me: () => I.pulse(88, 62, 1.3) + I.leaf(176, 44, 1) + I.carrot(244, 62, 0.9, 20) + I.tomato(150, 100, 0.75),
  };
  const hero = (kind, title, sub, extra) => `<section class="hero"><div class="hero-text"><h2>${title}</h2><p>${sub}</p>${extra || ''}</div>${svg('0 0 320 140', '<circle cx="160" cy="76" r="88" fill="#fff" opacity=".28"/><circle cx="270" cy="22" r="34" fill="#fff" opacity=".22"/>' + (KINDS[kind] || KINDS.find)(), 'hero-art')}</section>`;

  const empty = (title, sub, action) => `<div class="empty">${svg('0 0 200 120', `<ellipse cx="100" cy="104" rx="62" ry="7" fill="#7a3b0c" opacity=".12"/><path d="M44 62h112a56 40 0 0 1-112 0z" fill="${C.cream}" stroke="#e8c9a4" stroke-width="3"/>${steam(88, 50)}<circle cx="146" cy="40" r="5" fill="${C.orange}" opacity=".5"/><circle cx="52" cy="34" r="4" fill="${C.green}" opacity=".5"/>`, 'empty-art')}<h4>${title}</h4>${sub ? `<p>${sub}</p>` : ''}${action || ''}</div>`;

  const scoreColor = (s) => (s >= 75 ? '#2b8a3e' : s >= 60 ? '#74a82a' : s >= 45 ? '#e67700' : '#c92a2a');
  const ring = (score, label, size = 74) => { const r = 30, c = 2 * Math.PI * r, d = (Math.max(0, Math.min(100, score)) / 100) * c; return `<div class="ring" style="width:${size}px;height:${size}px">${svg('0 0 76 76', `<circle cx="38" cy="38" r="${r}" fill="none" stroke="currentColor" stroke-opacity=".14" stroke-width="7"/><circle cx="38" cy="38" r="${r}" fill="none" stroke="${scoreColor(score)}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${d} ${c}" transform="rotate(-90 38 38)"/>`)}<div><b>${score}</b><small>${label}</small></div></div>`; };

  const donut = (p, c, f) => { const kp = p * 4, kc = c * 4, kf = f * 9, tot = kp + kc + kf || 1, r = 28, C2 = 2 * Math.PI * r; let off = 0; const seg = (v, col) => { const len = (v / tot) * C2; const el = `<circle cx="40" cy="40" r="${r}" fill="none" stroke="${col}" stroke-width="12" stroke-dasharray="${len} ${C2 - len}" stroke-dashoffset="${-off}" transform="rotate(-90 40 40)"/>`; off += len; return el; };
    return `<div class="donut">${svg('0 0 80 80', seg(kp, '#2b8a3e') + seg(kc, '#f59f00') + seg(kf, '#e8590c'))}<ul><li><i style="background:#2b8a3e"></i>Protein ${Math.round((kp / tot) * 100)}%</li><li><i style="background:#f59f00"></i>Carbs ${Math.round((kc / tot) * 100)}%</li><li><i style="background:#e8590c"></i>Fat ${Math.round((kf / tot) * 100)}%</li></ul></div>`; };

  const logo = () => svg('0 0 40 40', `<defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff922b"/><stop offset="1" stop-color="#e8590c"/></linearGradient></defs><rect width="40" height="40" rx="12" fill="url(#lg)"/><path d="M13 9v8a3 3 0 0 0 3 3v11M10 9v7M16 9v7M13 9v8" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M25 31V9c-4 2-5 7-5 11 0 2 1 3 3 3h2z" fill="#fff"/><path d="M30 12c4 0 6 3 6 3s-3 3-6 3z" fill="#b2f2bb" opacity=".95"/>`, 'logo-svg');

  window.Art = { thumb, hero, empty, ring, donut, logo };
})();
