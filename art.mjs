// Original food illustrations, drawn in code. `npm run build` writes them to site/assets/img.
let s = 7;
const seed = n => { s = n; };
const R = () => (s = s * 16807 % 2147483647) / 2147483647;
const rr = (a, b) => a + R() * (b - a);
const pick = a => a[Math.floor(R() * a.length)];
const f = n => +n.toFixed(1);
const C = (x, y, r, fill, extra = '') => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${fill}" ${extra}/>`;
const E = (x, y, rx, ry, fill, rot = 0, extra = '') => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="${fill}" transform="rotate(${f(rot)} ${f(x)} ${f(y)})" ${extra}/>`;
const shadow = (x, y, rx, ry = rx) => E(x + rx * .07, y + ry * .12, rx * 1.01, ry * 1.01, '#06251a', 0, 'opacity=".28"');
const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const spread = (x, y, r, n, fn) => many(n, () => {
  const a = rr(0, 6.283), d = Math.sqrt(R()) * r;
  return fn(x + Math.cos(a) * d, y + Math.sin(a) * d);
});
const ring = (x, y, r, n, fn) => many(n, i => {
  const a = i / n * 6.283 + .5;
  return fn(x + Math.cos(a) * r, y + Math.sin(a) * r, i);
});
const rough = (x, y, r, n, lo, hi) => Array.from({ length: n }, (_, i) => {
  const a = i / n * 6.283, d = r * rr(lo, hi);
  return `${f(x + Math.cos(a) * d)} ${f(y + Math.sin(a) * d)}`;
}).join('L');

const defs = `<defs>
<linearGradient id="steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbfdfc"/><stop offset=".45" stop-color="#b9c4c2"/><stop offset=".7" stop-color="#e9efed"/><stop offset="1" stop-color="#8d9a98"/></linearGradient>
<radialGradient id="fried" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#e9a343"/><stop offset=".6" stop-color="#c06f22"/><stop offset="1" stop-color="#8a4413"/></radialGradient>
<radialGradient id="white" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset=".7" stop-color="#f4efe2"/><stop offset="1" stop-color="#d3cbb6"/></radialGradient>
<linearGradient id="dosa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7cf7c"/><stop offset=".45" stop-color="#d98f35"/><stop offset="1" stop-color="#96501a"/></linearGradient>
<linearGradient id="leaf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#78b843"/><stop offset=".5" stop-color="#4d9437"/><stop offset="1" stop-color="#2f7433"/></linearGradient>
</defs>`;
const svg = (w, h, body, par = 'xMidYMid meet') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" preserveAspectRatio="${par}">${defs}${body}</svg>`;

const herb = (x, y, k = 10) => [0, 125, 235].map(a => {
  const deg = a + rr(-20, 20), t = deg * Math.PI / 180;
  return E(x + Math.cos(t) * k * .6, y + Math.sin(t) * k * .6, k * .75, k * .45, pick(['#3f8f2f', '#2c7427', '#5ca83c']), deg);
}).join('');
const bowl = (x, y, r, fill, inside = '') => shadow(x, y, r) + C(x, y, r, 'url(#steel)') + C(x, y, r * .9, '#7f8d8a') + C(x, y, r * .86, fill) + inside
  + `<path d="M${f(x - r * .91)} ${f(y - r * .25)}A${f(r * .94)} ${f(r * .94)} 0 0 1 ${f(x - r * .1)} ${f(y - r * .935)}" fill="none" stroke="#fff" stroke-width="${f(r * .04)}" stroke-linecap="round"/>`;
const grains = (x, y, r, n, cols, k = 5) => spread(x, y, r, n, (a, b) => E(a, b, k, k * .34, pick(cols), rr(0, 180)));
const gloss = (x, y, r) => spread(x, y, r * .7, 12, (a, b) => C(a, b, rr(r * .02, r * .06), '#ffc35a', 'opacity=".65"'));
const chunk = (x, y, k, fill) => `<path d="M${rough(x, y, k, 7, .75, 1.1)}Z" fill="${fill}" stroke="${fill}" stroke-width="${f(k * .4)}" stroke-linejoin="round"/>`
  + E(x - k * .25, y - k * .3, k * .4, k * .16, '#fff', -25, 'opacity=".25"');

const rice = (x, y, r) => shadow(x, y, r) + C(x, y, r, '#efe9d8') + grains(x, y, r * .95, Math.round(r * 2.6), ['#fff', '#fffdf5', '#ddd4bd', '#f7f1e0'], r * .075) + herb(x, y, r * .14);
const biryani = (x, y, r) => bowl(x, y, r, '#b9601c',
  grains(x, y, r * .78, Math.round(r * 3), ['#f7c04a', '#fff0c4', '#e58b2b', '#d56a1e', '#fbdc8b'], r * .065)
  + ring(x, y, r * .42, 4, (a, b) => chunk(a, b, r * .15, pick(['#8d3c14', '#a34a18'])))
  + grains(x, y, r * .5, Math.round(r * .5), ['#f7c04a', '#fff0c4', '#6b2c10'], r * .06)
  + spread(x, y, r * .65, 8, (a, b) => herb(a, b, r * .07)));
const curry = (x, y, r, base, bit, n = 5) => bowl(x, y, r, base,
  gloss(x, y, r) + ring(x, y, r * .42, n, (a, b) => chunk(a, b, r * .18, bit)) + spread(x, y, r * .5, 5, (a, b) => herb(a, b, r * .08)));
const sambar = (x, y, r) => bowl(x, y, r, '#cf6a1d',
  gloss(x, y, r) + spread(x, y, r * .6, 7, (a, b) => chunk(a, b, r * .09, pick(['#e8912c', '#b5361b', '#6f9a35'])))
  + spread(x, y, r * .6, 8, (a, b) => C(a, b, r * .025, '#2b140a')) + herb(x, y, r * .12));
const chutney = (x, y, r, col = '#8dbb57') => bowl(x, y, r, col,
  spread(x, y, r * .65, 22, (a, b) => C(a, b, rr(1, r * .05), pick(['#fff', '#3d2413', '#6f9a35']), 'opacity=".75"')));
const idli = (x, y, r) => shadow(x, y, r) + C(x, y, r, 'url(#white)') + C(x, y, r * .78, '#fff', 'opacity=".55"')
  + spread(x, y, r * .7, 24, (a, b) => C(a, b, rr(.8, r * .03), '#cfc6ae', 'opacity=".8"'));
const vada = (x, y, r, hole = '#4d9437') => shadow(x, y, r) + C(x, y, r, 'url(#fried)')
  + spread(x, y, r * .88, 50, (a, b) => C(a, b, rr(1, r * .05), pick(['#f3bd63', '#743609', '#d98a33']), 'opacity=".7"'))
  + C(x, y, r * .3, '#6b300c') + C(x + r * .02, y + r * .04, r * .22, hole);
const papad = (x, y, r) => shadow(x, y, r) + `<path d="M${rough(x, y, r, 30, .96, 1.03)}Z" fill="#f3d48c"/>`
  + spread(x, y, r * .88, 60, (a, b) => C(a, b, rr(2, r * .07), pick(['#fae6b3', '#dfb05a', '#fff0c9']), 'opacity=".8"'))
  + spread(x, y, r * .85, 26, (a, b) => C(a, b, r * .016, '#51310f'));
const dosa = (x, y, w, h, rot) => `<g transform="translate(${x} ${y}) rotate(${rot})"><rect x="${-w / 2 + 6}" y="${-h / 2 + 12}" width="${w}" height="${h}" rx="${h / 2}" fill="#06251a" opacity=".28"/>
<path d="M${-w / 2} ${-h * .42}Q0 ${-h * .58} ${w / 2} ${-h * .38}Q${w / 2 + h * .25} 0 ${w / 2} ${h * .42}Q0 ${h * .56} ${-w / 2} ${h * .44}Q${-w / 2 - h * .16} 0 ${-w / 2} ${-h * .42}Z" fill="url(#dosa)"/>
${many(34, () => E(rr(-w * .42, w * .4), rr(-h * .34, h * .34), rr(6, 22), rr(1.5, 4), pick(['#fbe0a0', '#a75a1c', '#e9ab51']), rr(-8, 8), 'opacity=".55"'))}
<ellipse cx="${w / 2}" cy="${h * .02}" rx="${h * .15}" ry="${h * .4}" fill="#8b4817"/><ellipse cx="${w / 2 + 1}" cy="${h * .04}" rx="${h * .09}" ry="${h * .28}" fill="#f2c84f"/></g>`;
const laddu = (x, y, r, [mid, light, dark] = ['#f3b52f', '#ffd564', '#d88a1a']) => shadow(x, y, r) + C(x, y, r, dark)
  + spread(x - r * .06, y - r * .08, r * .84, 90, (a, b) => C(a, b, r * .085, pick([mid, light, dark])))
  + E(x - r * .3, y - r * .4, r * .28, r * .16, '#fff', -35, 'opacity=".4"')
  + E(x + r * .08, y - r * .1, r * .2, r * .09, '#fff0cf', 30) + E(x - r * .1, y + r * .1, r * .13, r * .06, '#7d9b3c', -20);
const cucumber = (x, y, r) => C(x, y, r, '#2f7a34') + C(x, y, r * .88, '#d8efac') + C(x, y, r * .5, '#bfe08a') + ring(x, y, r * .34, 7, (a, b) => C(a, b, r * .06, '#f7ffdf'));
const tomato = (x, y, r) => C(x, y, r, '#c92c1c') + C(x, y, r * .86, '#ec5238') + ring(x, y, r * .47, 4, (a, b) => C(a, b, r * .24, '#ffa064') + C(a, b, r * .06, '#ffe9a8'));
const onion = (x, y, r) => [1, .72, .44].map((k, i) => C(x, y, r * k, i % 2 ? '#f9e9f3' : '#f3d8ea', `stroke="#a4457f" stroke-width="${f(r * .09)}"`)).join('');
const salad = (x, y, r) => bowl(x, y, r, '#4f9338',
  spread(x, y, r * .7, 14, (a, b) => herb(a, b, r * .12))
  + ring(x, y, r * .52, 7, (a, b, i) => [cucumber, tomato, onion][i % 3](a, b, r * .25))
  + cucumber(x - r * .06, y - r * .08, r * .26) + tomato(x + r * .15, y + r * .13, r * .2));
const samosa = (x, y, k, rot) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${k})"><path d="M8 -68L90 72Q6 98 -74 74Z" fill="#06251a" opacity=".25"/>
<path d="M0 -80Q8 -82 14 -70L84 52Q86 64 74 67Q0 84 -74 67Q-86 64 -82 52L-12 -70Q-8 -80 0 -80Z" fill="url(#fried)"/>
<path d="M2 -78L22 73Q52 72 74 67Q86 64 84 52L14 -70Z" fill="#7b390d" opacity=".35"/>
<path d="M-70 52Q0 68 72 52" fill="none" stroke="#f3bd63" stroke-width="5" stroke-dasharray="9 7" stroke-linecap="round"/>
${[[-30, 20], [-10, -24], [-44, 36], [30, 34], [12, -4], [-16, 40]].map(([a, b]) => C(a, b, 4, '#f3bd63', 'opacity=".7"')).join('')}</g>`;
const jar = (x, y, k, base, bits) => `<g transform="translate(${x} ${y}) scale(${k})">${E(8, 142, 98, 16, '#06251a', 0, 'opacity=".28"')}
<path d="M-62 -98H62Q60 -74 82 -56Q94 -46 94 -24V112Q94 144 62 144H-62Q-94 144 -94 112V-24Q-94 -46 -82 -56Q-60 -74 -62 -98Z" fill="#e7f1e8"/>
<path d="M-84 -34H84V110Q84 135 60 135H-60Q-84 135 -84 110Z" fill="${base}"/>
${many(30, () => chunk(rr(-62, 62), rr(-14, 112), rr(8, 14), pick(bits)))}
${E(0, -34, 84, 9, '#f0a12f')}<rect x="-70" y="-136" width="140" height="44" rx="9" fill="#c94f2a"/><rect x="-70" y="-108" width="140" height="16" rx="6" fill="#8f3016"/>
${many(10, i => `<path d="M${-58 + i * 13} -130v20" stroke="#e67a51" stroke-width="3"/>`)}
<path d="M-74 -20V96" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".6"/></g>`;
const thali = (x, y, r) => shadow(x, y, r) + C(x, y, r, 'url(#steel)') + C(x, y, r * .93, '#93a19e') + C(x, y, r * .91, '#d9e1df')
  + rice(x, y + r * .38, r * .38) + sambar(x - r * .58, y - r * .08, r * .26) + curry(x - r * .25, y - r * .57, r * .26, '#7c9a32', '#d9b44a', 4)
  + chutney(x + r * .3, y - r * .56, r * .24, '#f4efe0') + curry(x + r * .6, y - r * .06, r * .25, '#b5361b', '#e99b3a', 4);
const egg = (x, y, r, rot) => E(x, y, r, r * .76, '#fffdf4', rot) + C(x, y, r * .42, '#f3a91f') + C(x - r * .1, y - r * .1, r * .16, '#ffd669');

export const art = {};
const tile = (name, n, body) => { seed(n); art[name] = svg(400, 400, body()); };
const CURD = '#f4efe0';
tile('veg-thali', 11, () => thali(200, 195, 178));
tile('idli-sambar', 12, () => idli(132, 128, 82) + idli(276, 134, 80) + idli(130, 276, 80) + sambar(280, 284, 84));
tile('masala-dosa', 13, () => sambar(112, 106, 74) + chutney(304, 316, 62, CURD) + dosa(196, 212, 300, 92, -32));
tile('chicken-biryani', 14, () => biryani(200, 195, 176));
tile('chicken-curry', 15, () => curry(200, 195, 174, '#a93418', '#d8823a', 6));
tile('egg-curry', 16, () => bowl(200, 195, 174, '#c2541b', gloss(200, 195, 174) + egg(143, 160, 52, -20) + egg(257, 168, 52, 30) + egg(198, 262, 52, 5) + spread(200, 195, 110, 10, (a, b) => herb(a, b, 13))));
tile('medu-vada', 17, () => vada(120, 124, 84, '#f3b52f') + vada(284, 146, 82, '#f3b52f') + vada(134, 288, 80, '#f3b52f') + chutney(290, 306, 64, CURD));
tile('samosa', 18, () => samosa(138, 136, 1.2, -14) + samosa(258, 252, 1.25, 14) + chutney(98, 314, 60));
const fritter = (x, y, r) => shadow(x, y, r) + chunk(x, y, r, pick(['#b9651f', '#cf7f2c', '#a3521a']))
  + spread(x, y, r * .8, 14, (c, d) => E(c, d, rr(4, 13), 2.5, pick(['#f3bd63', '#743609', '#e9a0b6']), rr(0, 180)));
tile('onion-pakoda', 19, () => ring(200, 200, 110, 7, (a, b) => fritter(a, b, 46)) + fritter(200, 200, 54) + herb(200, 190, 20));
tile('garden-salad', 20, () => salad(200, 195, 176));
tile('kosambari', 21, () => bowl(200, 195, 174, '#d9a52c', grains(200, 195, 134, 380, ['#f9d85d', '#ffe994', '#e8b432', '#e86b22', '#fff8dc'], 9) + spread(200, 195, 120, 18, (a, b) => herb(a, b, 10))));
tile('sprouts-salad', 22, () => bowl(200, 195, 174, '#6f8d36', spread(200, 195, 124, 150, (a, b) => C(a, b, 8, pick(['#8dab45', '#5f8030', '#a9c45f'])) + `<path d="M${f(a)} ${f(b)}q10 -12 15 4" fill="none" stroke="#fbfbe8" stroke-width="3.5" stroke-linecap="round"/>`) + spread(200, 195, 100, 7, (a, b) => tomato(a, b, 17))));
tile('mango-pickle', 23, () => jar(200, 196, 1.2, '#a82f12', ['#d9742a', '#e89b36', '#8f9b32']));
tile('lime-pickle', 24, () => jar(200, 196, 1.2, '#a8641a', ['#d6b13a', '#b98c26', '#e8cd62']));
tile('garlic-pickle', 25, () => jar(200, 196, 1.2, '#8f2412', ['#f0d6a0', '#e3b877', '#c9542a']));
const pile = cols => laddu(126, 262, 82, cols) + laddu(278, 262, 82, cols) + laddu(202, 138, 84, cols);
tile('rava-laddu', 26, () => pile(['#fff4d6', '#fffbed', '#e0cfa3']));
tile('besan-laddu', 27, () => pile());
tile('mysore-pak', 28, () => [[130, 82], [44, 212], [216, 224]].map(([a, b]) => `<path d="M${a + 8} ${b + 36}h116l24 -24v68l-24 24h-116z" fill="#06251a" opacity=".22"/>
<path d="M${a} ${b + 26}l26 -26h114l-24 26z" fill="#ffd977"/><path d="M${a} ${b + 26}h116v66h-116z" fill="#e5a632"/><path d="M${a + 116} ${b + 26}l24 -26v66l-24 26z" fill="#b87517"/>`
  + many(24, () => C(a + rr(8, 108), b + rr(34, 86), rr(1.5, 4), pick(['#b87517', '#f5c75c'])))).join(''));

// Hero: a full-width banana leaf laid out for a meal.
seed(99);
const edge = 'M-40 190C120 60 420 22 800 22C1180 22 1480 60 1640 160V480C1480 580 1160 608 800 608C430 608 130 580 -40 450Z';
const veins = many(74, i => {
  const x = -100 + i * 24, strong = i % 3 === 0;
  return `<path d="M${x} 318Q${x + 34} 160 ${x + 96} 0M${x} 318Q${x + 34} 470 ${x + 96} 630" fill="none" stroke="${strong ? '#235f2c' : '#9ccf5e'}" stroke-width="${strong ? 2.4 : 1.6}" opacity=".5"/>`;
});
art['hero-leaf'] = svg(1600, 630, `<path d="${edge}" fill="#05231a" opacity=".45" transform="translate(0 18)"/><clipPath id="lc"><path d="${edge}"/></clipPath>
<g clip-path="url(#lc)"><path d="${edge}" fill="url(#leaf)"/>${veins}<path d="M-40 318Q800 300 1640 318" fill="none" stroke="#d3e88f" stroke-width="13"/><path d="M-40 323Q800 305 1640 323" fill="none" stroke="#5b8f37" stroke-width="4"/></g>`
  + salad(116, 318, 96) + dosa(312, 330, 340, 98, -62) + sambar(548, 180, 96) + chutney(420, 250, 44, CURD)
  + idli(462, 410, 62) + idli(566, 482, 62) + idli(578, 352, 60)
  + biryani(800, 316, 184) + curry(1046, 184, 98, '#a93418', '#d8823a', 5) + vada(1034, 408, 66) + vada(1120, 506, 64)
  + papad(1274, 230, 120) + chutney(1262, 442, 60) + laddu(1390, 484, 46) + laddu(1472, 432, 46) + rice(1490, 260, 88), 'xMidYMid slice');

// A home kitchen: window, shelf and a pot on the stove.
seed(41);
const dabba = (x, y, w, h) => `<rect x="${x}" y="${y - h}" width="${w}" height="${h}" rx="6" fill="url(#steel)"/><rect x="${x - 3}" y="${y - h - 8}" width="${w + 6}" height="18" rx="6" fill="#d9e1df"/><circle cx="${x + w / 2}" cy="${y - h - 11}" r="6" fill="#8d9a98"/>`;
art.kitchen = svg(800, 640, `<rect width="800" height="640" fill="#f3b52f"/>
<rect x="70" y="60" width="270" height="290" rx="8" fill="#8f3016"/><rect x="84" y="74" width="242" height="262" fill="#cdeadb"/><circle cx="270" cy="130" r="32" fill="#fff3b8"/>
<path d="M84 270Q150 204 210 252T326 226V336H84Z" fill="#5ba544"/><path d="M84 302Q190 240 326 300V336H84Z" fill="#2f7433"/><path d="M205 74V336M84 196H326" stroke="#8f3016" stroke-width="10"/><rect x="54" y="338" width="302" height="20" rx="4" fill="#6f2410"/>
${[-58, -30, 0, 30, 58].map((a, i) => `<ellipse cx="130" cy="246" rx="12" ry="42" fill="${i % 2 ? '#2f7d38' : '#1f6330'}" transform="rotate(${a} 130 288)"/>`).join('')}<path d="M94 284h72l-9 54h-54z" fill="#c94f2a"/><rect x="89" y="278" width="82" height="14" rx="4" fill="#e67a51"/>
<rect x="410" y="176" width="330" height="16" rx="3" fill="#6f2410"/>${dabba(428, 176, 58, 78)}${dabba(502, 176, 50, 58)}${jar(606, 131, .31, '#a82f12', ['#d9742a', '#e89b36'])}${jar(684, 131, .31, '#a8641a', ['#d6b13a', '#e8cd62'])}
<rect y="500" width="800" height="140" fill="#8f3016"/><rect y="484" width="800" height="26" fill="#fff6e3"/>
<path d="M0 575H800M270 510V640M535 510V640" stroke="#6f2410" stroke-width="5"/><path d="M110 542h52M376 542h52M642 542h52" stroke="#f3b52f" stroke-width="8" stroke-linecap="round"/>
<rect x="382" y="452" width="350" height="34" rx="8" fill="#26322e"/><circle cx="424" cy="469" r="8" fill="#c94f2a"/><circle cx="690" cy="469" r="8" fill="#c94f2a"/>
<path d="M496 452q5 -16 12 0q6 -18 14 0q6 -18 14 0q6 -18 14 0q6 -18 14 0q6 -18 14 0q6 -18 14 0q6 -16 12 0z" fill="#58b7e8"/>
<path d="M430 348h-28q-12 0 -12 14t12 14h28M682 348h28q12 0 12 14t-12 14h-28" fill="none" stroke="#7f8d8a" stroke-width="10"/>
<path d="M420 326H690V388Q690 438 640 438H470Q420 438 420 388Z" fill="url(#steel)"/><rect x="408" y="314" width="294" height="20" rx="10" fill="#f4f8f6"/>
<g fill="none" stroke="#fffaf0" stroke-width="12" stroke-linecap="round" opacity=".9"><path d="M510 296q-18 -18 0 -36t0 -36"/><path d="M556 296q-18 -18 0 -36t0 -36"/><path d="M602 296q-18 -18 0 -36t0 -36"/></g>
${[[96, 26], [144, 32], [194, 28], [226, 20]].map(([x, r], i) => C(x, 428, r, i % 2 ? '#d8402a' : '#5ba544')).join('')}<path d="M60 430H250Q244 484 206 484H104Q66 484 60 430Z" fill="#c94f2a"/><path d="M60 430H250Q249 444 246 450H64Q61 444 60 430Z" fill="#e67a51"/>`, 'xMidYMid slice');

art.favicon = svg(64, 64, '<rect width="64" height="64" rx="16" fill="#0f3d2b"/><path d="M12 32L32 14L52 32V50H12Z" fill="#fff6e3"/><path d="M20 35H44Q43 47 32 47T20 35Z" fill="#c94f2a"/><path d="M27 31q-3 -4 0 -7M36 31q-3 -4 0 -7" fill="none" stroke="#c94f2a" stroke-width="2.6" stroke-linecap="round"/>');
