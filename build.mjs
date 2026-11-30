import { createHash } from 'node:crypto';
import { writeFileSync, existsSync, readFileSync, rmSync, mkdirSync, cpSync } from 'node:fs';
import { business as b, categories, dishes, featured, gallery, chefs, faqs } from './content.mjs';
import { credits } from './photo-credits.mjs';
import { policies } from './policies.mjs';

// Vercel publishes public/, which is recreated by every build. The editable files in site/ are never deleted.
const publicDir = new URL('./public/', import.meta.url);
rmSync(publicDir, { recursive: true, force: true });

// Never put the preview on the public production domain. Publish only a "coming soon" page there.
if (process.env.VERCEL_ENV === 'production' && b.preview) {
  const holding = (title, heading, text) => `<!doctype html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="robots" content="noindex">
<meta name="theme-color" content="#0f3d2b">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/style.css">
</head>
<body>
<main class="holding"><p class="holdingname"><span lang="kn">ಮನಿ ರುಚಿ</span> Mani Ruchi</p><h1>${heading}</h1>${text}</main>
</body>
</html>
`;
  mkdirSync(publicDir);
  const put = (file, text) => writeFileSync(new URL(file, publicDir), text);
  put('index.html', holding('Mani Ruchi | Coming soon', 'Our website is coming soon.', '<p>We are not taking orders here yet.</p>'));
  put('404.html', holding('Page not found | Mani Ruchi', 'This page is not available.', '<p><a class="btn" href="/">Go to the home page</a></p>'));
  put('robots.txt', 'User-agent: *\nAllow: /\n');
  for (const [from, to] of [['style.css', 'style.css'], ['img/favicon.svg', 'favicon.svg']]) {
    cpSync(new URL(`./site/assets/${from}`, import.meta.url), new URL(to, publicDir));
  }
  console.log('Built the "coming soon" page only, because content.mjs still has preview: true.');
  process.exit(0);
}

// Catch mistakes in the menu in every build.
const problems = [];
if (new Set(dishes.map(d => d.id)).size !== dishes.length) problems.push('every dish needs a different id');
for (const d of dishes) {
  if (!categories.some(c => c.id === d.category)) problems.push(`${d.id}: unknown category "${d.category}"`);
  if (!['veg', 'nonveg'].includes(d.diet)) problems.push(`${d.id}: diet must be "veg" or "nonveg"`);
  if (d.price !== null && !(Number.isFinite(d.price) && d.price > 0)) problems.push(`${d.id}: price must be a number above 0, or null`);
  if (d.chef && !chefs.some(c => c.name === d.chef)) problems.push(`${d.id}: chef "${d.chef}" is not in the chefs list`);
}
for (const id of featured) if (!dishes.some(d => d.id === id)) problems.push(`featured dish "${id}" is not on the menu`);

// The address used for search engines and shared links.
const siteAddress = b.siteUrl || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '');
let origin = '';
if (siteAddress) {
  const url = URL.canParse(siteAddress) ? new URL(siteAddress) : null;
  if (url?.protocol === 'https:' && url.pathname === '/' && !url.search && !url.hash) origin = url.origin;
  else problems.push('siteUrl must look like https://example.com');
}
if (problems.length) {
  console.error(`Site not built. Fix these in content.mjs:\n- ${problems.join('\n- ')}`);
  process.exit(1);
}

// Stop a live site from being built without its legal details or a real menu.
const filled = v => typeof v === 'string' && v.trim() !== '';
const isFssai = v => /^\d{14}$/.test(v);
const g = b.grievance;
const missing = Object.entries({
  siteUrl: origin, legalName: filled(b.legalName), address: filled(b.address), 'fssai (14 digits)': isFssai(b.fssai),
  'grievance.name': filled(g.name), 'grievance.designation': filled(g.designation), 'grievance.phone or grievance.email': filled(g.phone) || filled(g.email),
  'policiesApproved: true': b.policiesApproved === true, policyDate: filled(b.policyDate),
  'claimsApproved: true': b.claimsApproved === true, 'complianceApproved: true': b.complianceApproved === true,
  'fssai (14 digits) for every chef': chefs.every(c => isFssai(c.fssai)),
  'at least one dish': dishes.length > 0,
  'real dishes instead of samples': dishes.every(d => !d.sample),
  'ingredients and allergens for every dish': dishes.every(d => filled(d.ingredients) && filled(d.allergens)),
}).filter(([, value]) => !value).map(([name]) => name);
if (!b.preview && missing.length) {
  console.error(`Live site not built. Complete these in content.mjs first:\n- ${missing.join('\n- ')}`);
  process.exit(1);
}

const out = new URL('./site/', import.meta.url);
for (const file of [...categories, ...dishes, ...chefs].map(x => x.image).concat(gallery.map(g => g[0]))) {
  if (!existsSync(new URL(`assets/img/${file}`, out))) throw new Error(`Missing image: site/assets/img/${file}`);
}

const esc = v => String(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const wa = text => `https://wa.me/${b.whatsapp}?text=${encodeURIComponent((b.preview ? '[TEST from website preview] ' : '') + text)}`;

// Smaller copies for phones. Their names include a hash of the original, so a replaced photo never shows an old copy.
const webpWidth = buf => ({
  'VP8X': () => buf.readUIntLE(24, 3) + 1, 'VP8 ': () => buf.readUInt16LE(26) & 0x3fff, 'VP8L': () => (buf.readUInt16LE(21) & 0x3fff) + 1,
})[buf.toString('latin1', 12, 16)]?.();
const srcsets = new Map();
const srcset = file => {
  if (!srcsets.has(file)) {
    const buf = readFileSync(new URL(`assets/img/${file}`, out));
    const hash = createHash('sha256').update(buf).digest('hex').slice(0, 10);
    const small = [480, 800].filter(w => existsSync(new URL(`assets/img/small/${hash}-${w}.webp`, out)));
    const full = small.length ? webpWidth(buf) : 0;
    srcsets.set(file, full ? [...small.map(w => `assets/img/small/${hash}-${w}.webp ${w}w`), `assets/img/${esc(file)} ${full}w`].join(', ') : '');
  }
  return srcsets.get(file);
};
const imgSizes = (file, cls) => {
  if (/\bp2\b/.test(cls)) return '(max-width: 37.5em) 66vw, max(16rem, 31.5vw)';
  if (/\bplate\b/.test(cls)) return '(max-width: 37.5em) 50vw, max(13rem, 25vw)';
  if (/\bfloat\b/.test(cls)) return '(max-width: 37.5em) 15vw, 8vw';
  if (cls === 'pic') return '(max-width: 45em) 50vw, (max-width: 67.5em) 33vw, 20vw';
  if (/\bside\b/.test(cls)) return 'max(15rem, 25vw)';
  if (file.startsWith('cutouts/')) return '(max-width: 37.5em) 8.25rem, (max-width: 56.25em) 13.75rem, 19.375rem';
  return '(max-width: 45em) 100vw, 50vw';
};
const responsive = (file, cls) => srcset(file) ? ` srcset="${srcset(file)}" sizes="${imgSizes(file, cls)}"` : '';
const img = (file, alt = '', cls = '', [w, h] = file.startsWith('photos/') ? [1080, 900] : [800, 800], lazy = true) => `<img src="assets/img/${esc(file)}"${responsive(file, cls)} alt="${esc(alt)}" width="${w}" height="${h}"${cls ? ` class="${cls}"` : ''}${lazy ? ' loading="lazy"' : ''}>`;
const hero = (name, cls) => img(`cutouts/${name}.webp`, '', cls, [800, 800], false);
const scene = (name, alt) => img(`photos/${name}.webp`, alt, 'scene');
const areaOptions = b.areas.map(a => `<option>${esc(a)}</option>`).join('');
const nav = [['menu.html', 'Menu'], ['chefs.html', 'Our chefs'], ['join.html', 'Become a chef'], ['about.html', 'About']];
const legalLinks = [...policies.map(p => [p.file, p.name]), ['credits.html', 'Photo credits']];
const year = new Date().getFullYear();
const years = year > b.copyrightYear ? `${b.copyrightYear}–${year}` : b.copyrightYear;
const privacyNote = '<p class="hint">Our <a href="privacy.html">Privacy policy</a> explains how we use your details.</p>';
const brand = `<a class="brand" href="index.html" aria-label="${esc(b.name)} home"><img src="assets/img/logo-small.webp" alt="" width="192" height="192"><b><span lang="kn">${esc(b.kannada)}</span><small>${esc(b.name)}</small></b></a>`;
const footLogo = `<a class="brand" href="index.html"><img src="assets/img/logo.webp" alt="${esc(b.name)} home" width="600" height="600" loading="lazy"></a>`;

const steps = list => `<ol class="steps">${list.map(([h, t]) => `<li><h3>${h}</h3><p>${t}</p></li>`).join('')}</ol>`;
const faqList = `<div class="faqs">${faqs.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>`;
const closing = `<section class="closing">${img('cutouts/gulab-jamun.webp', '', 'side left')}<div class="wrap"><h2>What would you like to eat?</h2><div class="actions"><a class="btn light" href="menu.html">See the menu</a><a class="btn outline" href="${wa('Hi Mani Ruchi, I have a question.')}">Ask on WhatsApp</a></div></div>${img('cutouts/samosa.webp', '', 'side right')}</section>`;

const heroImage = 'cutouts/biryani.webp';
const heroPreload = `<link rel="preload" as="image" href="assets/img/${heroImage}"${responsive(heroImage, 'p2').replace(' srcset=', ' imagesrcset=').replace(' sizes=', ' imagesizes=')} fetchpriority="high">`;
const indexed = [];

function page(file, title, desc, main, end = '') {
  const notFound = file === '404.html';
  const url = origin && !notFound ? `${origin}/${file === 'index.html' ? '' : file}` : '';
  if (url) indexed.push(url);
  const ld = {
    '@context': 'https://schema.org', '@type': 'Organization', name: b.name, alternateName: b.kannada,
    telephone: `+${b.whatsapp}`, sameAs: [`https://www.instagram.com/${b.instagram}/`],
    ...(origin && { url: `${origin}/`, logo: `${origin}/assets/img/logo.webp` }),
  };
  const html = `<!doctype html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${b.preview || notFound ? '<meta name="robots" content="noindex">' : ''}
${url ? `<link rel="canonical" href="${esc(url)}">\n<meta property="og:url" content="${esc(url)}">` : ''}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(b.name)}">
<meta property="og:locale" content="en_IN">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
${origin ? `<meta property="og:image" content="${origin}/assets/img/share.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Mani Ruchi logo beside a pan of biryani">
<meta name="twitter:card" content="summary_large_image">` : ''}
${file === 'index.html' ? heroPreload : ''}
<meta name="theme-color" content="#0f3d2b">
<link rel="icon" href="assets/img/favicon.png" type="image/png">
<link rel="apple-touch-icon" href="assets/img/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Anek+Latin:wght@400;500;600;700&family=Baloo+Tamma+2:wght@600;700;800&display=swap">
<link rel="stylesheet" href="assets/style.css">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
</head>
<body data-wa="${esc(b.whatsapp)}" data-preview="${b.preview}">
<a class="skip" href="#main">Skip to content</a>
<header class="head"><div class="wrap">${brand}
<button class="navbtn" type="button" aria-expanded="false" aria-controls="nav" aria-label="Site navigation"></button>
<nav id="nav" aria-label="Main">${nav.map(([h, t]) => `<a href="${h}"${h === file ? ' aria-current="page"' : ''}>${t}</a>`).join('')}<a class="btn small" href="menu.html">Order food</a></nav>
</div></header>
<main id="main">
${main}
${end}
</main>
<footer class="foot"><div class="wrap">
<div>${footLogo}<p>Homemade food. Made with love.</p></div>
<div><h2>Explore</h2>${nav.map(([h, t]) => `<a href="${h}">${t}</a>`).join('')}</div>
<div><h2>We serve</h2><p>${esc(b.areas.join(', '))}</p></div>
<div><h2>Get in touch</h2><a href="tel:+${esc(b.whatsapp)}">${esc(b.phone)}</a><a href="${wa('Hi Mani Ruchi!')}">WhatsApp</a><a href="https://www.instagram.com/${esc(b.instagram)}/">@${esc(b.instagram)}</a>${b.email ? `<a href="mailto:${esc(b.email)}">${esc(b.email)}</a>` : ''}</div>
<div class="legal"><nav aria-label="Policies and credits">${legalLinks.map(([h, t]) => `<a href="${h}"${h === file ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
<p>Allergies? Tell us every time you order, and check the ingredients before you confirm. Food photos are for illustration only.</p>
${b.legalName || b.address ? `<p>${[b.legalName, b.address].filter(Boolean).map(esc).join(', ')}</p>` : ''}
${b.fssai || b.gstin ? `<p>${[b.fssai && `FSSAI Lic. No. ${esc(b.fssai)}`, b.gstin && `GSTIN ${esc(b.gstin)}`].filter(Boolean).join('. ')}</p>` : ''}
${b.preview && missing.length ? '<p>Preview: the details and checks needed for launch are not complete.</p>' : ''}
<p class="copyright">© ${years} ${esc(b.legalName || b.name)}. All rights reserved. Photos with their own licences are listed in Photo credits.</p></div>
</div></footer>
<script src="assets/app.js" defer></script>
</body>
</html>
`;
  // The 404 page can appear at any address, so its links must start from the top of the site.
  writeFileSync(new URL(file, out), notFound
    ? html.replace(/(href|src)="(?!https?:|tel:|mailto:|#|\/)/g, '$1="/')
    : html);
}

const customerSteps = [
  ['Browse', 'See what you can order in each food category.'],
  ['Order', 'Pick your dishes and send your order on WhatsApp.'],
  ['We deliver', 'Once it is confirmed, we bring it to your door.'],
  ['Enjoy', 'Share homemade food with your family.'],
];
const chefSteps = [
  ['Join', 'Register as a home chef.'],
  ['List your menu', 'Add your dishes and set your timings.'],
  ['Cook', 'Cook fresh in your own kitchen.'],
  ['Earn', 'We deliver, and you earn with every order.'],
];

page('index.html', 'Mani Ruchi | Homemade food in West Bengaluru',
  'Homemade meals, snacks, pickles and sweets from home chefs in West Bengaluru. Order from Mani Ruchi on WhatsApp.', `
<section class="hero"><div class="wrap herotext"><h1>Food that feels like home, because it is made at home.</h1>
<p>Mani Ruchi brings you food from home chefs who cook in their own kitchens.</p><div class="actions"><a class="btn" href="menu.html">Order food</a><a class="btn outline" href="join.html">Become a chef</a></div></div>
${hero('chilli', 'float f1')}${hero('tomato', 'float f2')}${hero('tomato', 'float f3')}${hero('chilli', 'float f4')}
<div class="spread" role="img" aria-label="Masala dosa, biryani and chicken curry">${hero('masala-dosa', 'plate p1')}${hero('chicken-curry', 'plate p3')}${hero('curry-leaf', 'float f5')}${hero('tomato', 'float f6')}${hero('curry-leaf', 'float f7')}${hero('biryani', 'plate p2')}</div></section>

<section class="areas"><div class="wrap"><h2>We serve</h2><ul>${b.areas.map(a => `<li>${esc(a)}</li>`).join('')}</ul></div></section>

<section class="band"><div class="wrap"><div class="title"><h2>What are you hungry for?</h2><p>Everyday meals and evening snacks, plus pickles and sweets to keep at home.</p></div>
<div class="cats">${categories.map(c => `<a class="cat ${c.id}" href="menu.html#${c.id}"><div><h3>${esc(c.name)}</h3><p>${esc(c.text)}</p></div>${img(c.image)}</a>`).join('')}</div></div></section>

<section class="band green"><div class="wrap"><div class="title"><h2>A taste of what you could order</h2><div><p>${b.preview ? 'These are sample dishes. The real menu is on its way.' : 'Pick a dish to see more like it on the menu.'}</p><a class="btn light" href="menu.html">See the full menu</a></div></div>
<div class="features">${featured.map(id => dishes.find(d => d.id === id)).map(d => `<a class="feature" href="menu.html#${d.category}">${img(d.image, d.name)}<h3>${esc(d.name)}</h3><p>${esc(d.text)}</p></a>`).join('')}</div></div></section>

<section class="band"><div class="wrap split">${scene('spice-box', 'A steel spice box filled with Indian spices')}<div><h2>Not a cloud kitchen. A home kitchen.</h2>
<p class="lead">No restaurant is involved. We connect you with verified home chefs who cook in their own kitchens.</p>
<ul class="ticks"><li>No bulk cooking and no reheating</li><li>Small batches for maximum freshness</li><li>Support for local home chefs and women entrepreneurs</li><li>More variety and more taste in every meal</li></ul>
<a class="btn" href="chefs.html">About our chefs</a></div></div></section>

<section class="band green"><div class="wrap split"><div><h2>Order in one WhatsApp message</h2>${steps(customerSteps)}</div>
<figure class="chat"><div class="chathead">Mani Ruchi on WhatsApp</div><div class="bubble">Hi Mani Ruchi, I would like to order:<br><br>2 x Idli and sambar<br>1 x Medu vada<br><br>Area: Vijayanagar<br>When: Tomorrow at 8 am<br><br>Please confirm availability, price, delivery and payment.</div><figcaption>An example order. The website writes yours for you.</figcaption></figure></div></section>

<section class="band turmeric"><div class="wrap"><div class="title"><h2>Love cooking? Earn from your own kitchen.</h2><div><p>Homemakers, passionate cooks, retired people and anyone who loves cooking can apply.</p><a class="btn dark" href="join.html">Become a home chef</a></div></div>${steps(chefSteps)}</div></section>

<section class="band galleryband"><div class="wrap"><h2>Good food, close up</h2><div class="gallery">${gallery.map(([f, alt]) => img(f, alt)).join('')}</div></div></section>

<section class="band"><div class="wrap split top"><h2>Good to know before you order</h2>${faqList}</div></section>`, closing);

const dishInfo = d => {
  const chef = d.chef && chefs.find(c => c.name === d.chef);
  const more = [['Ingredients', d.ingredients], ['Nutrition', d.nutrition]].filter(([, v]) => filled(v));
  return (chef ? `<p>Made by ${esc(chef.name)}${chef.fssai ? `. FSSAI: ${esc(chef.fssai)}` : ''}</p>\n` : '')
    + (filled(d.allergens) ? `<p><strong>Allergens:</strong> ${esc(d.allergens)}</p>\n` : '')
    + (more.length ? `<details class="dishinfo"><summary>${more.map(([h]) => h).join(' and ')}</summary>${more.map(([h, v]) => `<p><strong>${h}:</strong> ${esc(v)}</p>`).join('')}</details>\n` : '');
};

const dishCard = d => `<article class="dish" data-dish data-id="${esc(d.id)}" data-name="${esc(d.name)}" data-price="${d.price ?? ''}">
${img(d.image, d.name, 'pic')}
<div class="dishtext"><h3><span class="diet ${d.diet}-mark" role="img" aria-label="${d.diet === 'veg' ? 'Vegetarian' : 'Non-vegetarian'}"></span>${esc(d.name)}</h3><p>${esc(d.text)}</p>
${dishInfo(d)}<div class="buy"><span class="price">${d.price == null ? 'Price on WhatsApp' : `₹${Number(d.price)}`}</span>
<button type="button" class="add" aria-label="Add ${esc(d.name)}">Add</button>
<span class="stepper" hidden><button type="button" data-step="-1" aria-label="Remove one ${esc(d.name)}">−</button><output>0</output><button type="button" data-step="1" aria-label="Add one more ${esc(d.name)}">+</button></span></div></div></article>`;

page('menu.html', 'Menu | Mani Ruchi',
  'Browse veg and non-veg meals, snacks, salads, pickles and sweets, then order from Mani Ruchi on WhatsApp.', `
<section class="pagehead"><div class="wrap title"><h1>Build your order</h1><p>Add what you like, then send your order on WhatsApp. It is final only after the team confirms it.</p></div></section>
${b.preview ? '<div class="notice"><p class="wrap">Sample menu for this website preview. These dishes are not on sale yet, and the photos do not show Mani Ruchi food.</p></div>' : ''}
<div class="chips"><div class="wrap" role="group" aria-label="Filter the menu"><button type="button" data-filter="all" aria-pressed="true">All</button>${categories.map(c => `<button type="button" data-filter="${c.id}" aria-pressed="false">${esc(c.name)}</button>`).join('')}</div></div>
<section class="band menuband" aria-label="Menu and order"><div class="wrap menu"><div>${categories.map(c => `<section class="group" data-group="${c.id}" aria-labelledby="h-${c.id}"><h2 id="h-${c.id}">${esc(c.name)}</h2><div class="dishes">${dishes.filter(d => d.category === c.id).map(dishCard).join('')}</div></section>`).join('')}</div>
<aside class="slip" id="order" tabindex="-1" aria-labelledby="orderh"><h2 id="orderh">Your order</h2><p id="empty">Nothing added yet. Choose a dish to start.</p><ul id="lines"></ul><p id="total" hidden></p>
<form id="orderform" hidden>
<label for="o-name">Your name</label><input id="o-name" name="name" autocomplete="name" required>
<label for="o-area">Your area</label><select id="o-area" name="area" required><option value="">Choose your area</option>${areaOptions}</select>
<label for="o-when">When would you like it?</label><input id="o-when" name="when" placeholder="Tomorrow at 1 pm" required>
<label for="o-notes">Allergies or requests (optional)</label><textarea id="o-notes" name="notes" rows="2"></textarea>
<button class="btn" type="submit">Continue to WhatsApp</button>
<p class="hint">WhatsApp opens with your order written out. Press send there to request your order.</p>${privacyNote}
<button type="button" class="textbtn" id="clear">Clear order</button></form></aside></div></section>
<a class="cartbar" id="cartbar" href="#order" hidden><span id="cartcount"></span><strong>Review order</strong></a>`);

page('chefs.html', 'Our home chefs | Mani Ruchi',
  'Mani Ruchi connects food lovers with verified home chefs who cook in their own kitchens in West Bengaluru.', `
<section class="pagehead"><div class="wrap title"><h1>Real cooks, real home kitchens</h1><p>Our home chefs cook fresh food in small batches.</p></div></section>
<section class="band"><div class="wrap">${chefs.length
    ? `<div class="chefs">${chefs.map(c => `<article class="chef">${img(c.image, c.name)}<h2>${esc(c.name)}</h2><p><strong>${esc(c.speciality)}</strong>, ${esc(c.area)}</p><p>${esc(c.story)}</p>${c.fssai ? `<p>FSSAI: ${esc(c.fssai)}</p>` : ''}</article>`).join('')}</div>`
    : `<div class="split">${scene('spices', 'Steel tins of turmeric, chilli and other ground spices')}<div><h2>Chef profiles are coming soon</h2><p class="lead">Soon you can meet the people behind the food here, with their areas, specialities and stories.</p><p>Do people always ask you to cook your best dish again? You could be one of our chefs.</p><a class="btn after" href="join.html">Become a home chef</a></div></div>`}</div></section>
<section class="band green"><div class="wrap"><h2>How our chefs cook</h2><ul class="promises"><li><h3>In real homes</h3><p>Verified home chefs cook in their own clean kitchens.</p></li><li><h3>In small batches</h3><p>There is no bulk cooking, so your food is as fresh as possible.</p></li><li><h3>Without reheating</h3><p>Your food is cooked fresh, not warmed up again.</p></li></ul></div></section>`, closing);

page('join.html', 'Become a home chef | Mani Ruchi',
  'Cook from your own kitchen in West Bengaluru and earn with every order. Apply to become a Mani Ruchi home chef on WhatsApp.', `
<section class="pagehead turmeric"><div class="wrap title"><h1>Cook at home. Earn from every order.</h1><p>Choose your own dishes and timings. You do the cooking, and we take care of delivery.</p></div></section>
<section class="band"><div class="wrap split top"><div><h2>How it works</h2>${steps(chefSteps)}
<h2 class="gap">Who can apply?</h2><ul class="ticks"><li>Homemakers</li><li>Passionate cooks</li><li>Retired people</li><li>Anyone who loves cooking</li></ul>
<p>Ask the team about kitchen checks, food-safety registration, earnings and payments before you start.</p></div>
<form class="slip" id="joinform"><h2>Apply on WhatsApp</h2>
<label for="j-name">Your name</label><input id="j-name" name="name" autocomplete="name" required>
<label for="j-area">Your area</label><select id="j-area" name="area" required><option value="">Choose your area</option>${areaOptions}<option>Another area</option></select>
<fieldset><legend>What do you cook?</legend>${categories.map(c => `<label class="check" for="j-${c.id}"><input type="checkbox" id="j-${c.id}" name="food" value="${esc(c.name)}">${esc(c.name)}</label>`).join('')}</fieldset>
<label for="j-dishes">Your best dishes</label><textarea id="j-dishes" name="dishes" rows="3" required></textarea>
<button class="btn" type="submit">Continue to WhatsApp</button><p class="hint">WhatsApp opens with your application written out. Press send there to apply.</p>${privacyNote}</form></div></section>`);

page('about.html', 'About and contact | Mani Ruchi',
  'Learn about Mani Ruchi, the home chef platform serving West Bengaluru, and contact the team.', `
<section class="pagehead"><div class="wrap title"><h1>Homemade food, shared with more homes</h1><p>Mani Ruchi connects talented home chefs with people who love homemade food.</p></div></section>
<section class="band"><div class="wrap split"><div><h2>Good for those who cook and those who eat</h2><p class="lead">Customers get hygienic, fresh and tasty food. Home chefs earn from what they love doing.</p><p>Every order supports a local home chef. Together, we build a community of love.</p></div>${scene('banana-leaf-meal', 'Rice, papad and side dishes on a banana leaf')}</div></section>
<section class="band terracotta" id="contact"><div class="wrap"><h2>Talk to us</h2><div class="contacts"><a href="${wa('Hi Mani Ruchi, I have a question.')}"><span>WhatsApp</span><strong>${esc(b.phone)}</strong></a><a href="tel:+${esc(b.whatsapp)}"><span>Call</span><strong>${esc(b.phone)}</strong></a><a href="https://www.instagram.com/${esc(b.instagram)}/"><span>Instagram</span><strong>@${esc(b.instagram)}</strong></a></div></div></section>
<section class="band"><div class="wrap split top"><h2>Common questions</h2>${faqList}</div></section>`);

page('credits.html', 'Photo credits | Mani Ruchi', 'Sources, photographers and licences for the photos on the Mani Ruchi website.', `
<section class="pagehead"><div class="wrap title"><h1>Photo credits</h1><p>Thank you to these photographers. Their photos illustrate types of food and are not photos of Mani Ruchi food.</p></div></section>
<section class="band"><div class="wrap"><p class="lead">We cropped, resized and adjusted the colours of these photos, and removed some backgrounds. The photographers do not endorse Mani Ruchi.</p>
<ul class="credits">${credits.map(p => `<li><h2>${esc(p.shows)}</h2><p>${p.by ? `Photo by ${esc(p.by)}. ` : ''}Source: <a href="${esc(p.source)}">${esc(p.title)}</a></p><p>Licence: ${p.licenceUrl ? `<a href="${esc(p.licenceUrl)}">${esc(p.licence)}</a>` : esc(p.licence)}</p></li>`).join('')}</ul></div></section>`);

const contactBlock = `<section><h2>Contact us</h2>
${b.legalName || b.address ? `<p>${[b.legalName, b.address].filter(Boolean).map(esc).join(', ')}</p>` : ''}
<p>Phone or WhatsApp: <a href="tel:+${esc(b.whatsapp)}">${esc(b.phone)}</a>${b.email ? `. Email: <a href="mailto:${esc(b.email)}">${esc(b.email)}</a>` : ''}</p>
${g.name ? `<h3>Grievance officer</h3><p>${[g.name, g.designation].filter(Boolean).map(esc).join(', ')}</p><p>${[g.phone, g.email].filter(Boolean).map(esc).join(', ')}</p>`
    : b.preview ? '<p><strong>Preview:</strong> the grievance officer’s name, role and contact details must be added here before launch.</p>' : ''}</section>`;

for (const p of policies) {
  page(p.file, `${p.name} | Mani Ruchi`, p.intro, `
<section class="pagehead"><div class="wrap title"><h1>${esc(p.name)}</h1><p>${esc(p.intro)}</p></div></section>
${b.policiesApproved ? '' : '<div class="notice"><p class="wrap">Draft for review. This policy is not in force yet.</p></div>'}
<section class="band"><div class="wrap policy">${b.policiesApproved && b.policyDate ? `<p>Last updated: ${esc(b.policyDate)}</p>` : ''}
${p.sections.map(([h, text]) => `<section><h2>${esc(h)}</h2>${text.map(t => `<p>${esc(t)}</p>`).join('')}</section>`).join('')}
${contactBlock}</div></section>`);
}

page('404.html', 'Page not found | Mani Ruchi', 'This page could not be found.', `
<section class="pagehead"><div class="wrap title"><h1>We could not find that page</h1><p>The link may be old or typed incorrectly.</p></div></section>
<section class="band"><div class="wrap actions"><a class="btn" href="menu.html">See the menu</a><a class="btn dark" href="index.html">Go to the home page</a></div></section>`);

// Search engines must be able to open preview pages to see that they should not be listed.
const sitemap = !b.preview && origin;
writeFileSync(new URL('robots.txt', out), `User-agent: *\nAllow: /\n${sitemap ? `Sitemap: ${origin}/sitemap.xml\n` : ''}`);
if (sitemap) {
  writeFileSync(new URL('sitemap.xml', out), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${indexed.map(u => `<url><loc>${esc(u)}</loc></url>`).join('\n')}\n</urlset>\n`);
} else rmSync(new URL('sitemap.xml', out), { force: true });

cpSync(out, publicDir, { recursive: true });

console.log(`Built ${7 + policies.length} pages in site/`);
if (missing.length) console.log(`Before launch, complete in content.mjs: ${missing.join(', ')}`);
