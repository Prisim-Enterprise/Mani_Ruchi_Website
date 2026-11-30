(() => {
  const $ = (q, el = document) => el.querySelector(q);
  const $$ = (q, el = document) => [...el.querySelectorAll(q)];
  const { wa, preview } = document.body.dataset;

  const navBtn = $('.navbtn');
  const nav = $('#nav');
  const setNav = open => {
    nav.classList.toggle('open', open);
    navBtn.setAttribute('aria-expanded', open);
  };
  navBtn.addEventListener('click', () => setNav(!nav.classList.contains('open')));
  nav.addEventListener('click', e => { if (e.target.closest('a')) setNav(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) { setNav(false); navBtn.focus(); }
  });

  // Opens WhatsApp with the message filled in. The visitor still has to press send.
  const openWhatsApp = lines => {
    const text = (preview === 'true' ? '[TEST from website preview]\n' : '') + lines.join('\n');
    location.href = `https://wa.me/${wa}?text=${encodeURIComponent(text)}`;
  };

  const join = $('#joinform');
  if (join) join.addEventListener('submit', e => {
    e.preventDefault();
    const d = new FormData(join);
    openWhatsApp(['Hi Mani Ruchi, I would like to become a home chef.', '',
      `Name: ${d.get('name')}`, `Area: ${d.get('area')}`,
      `I cook: ${d.getAll('food').join(', ') || 'Not selected'}`, `My best dishes: ${d.get('dishes')}`]);
  });

  const form = $('#orderform');
  if (!form) return;

  const KEY = 'mani-ruchi-order';
  const MAX = 20;
  const cards = new Map($$('[data-dish]').map(el => [el.dataset.id, el]));
  let cart = {};
  try {
    const saved = JSON.parse(localStorage.getItem(KEY)) || {};
    for (const [id, n] of Object.entries(saved)) {
      if (cards.has(id) && Number.isInteger(n) && n > 0) cart[id] = Math.min(n, MAX);
    }
  } catch { cart = {}; }

  const items = () => Object.entries(cart).map(([id, n]) => {
    const { name, price } = cards.get(id).dataset;
    return { n, name, price: price === '' ? null : Number(price) };
  });
  const allPriced = list => list.every(i => i.price !== null);
  const totalText = list => allPriced(list)
    ? `Food total: ₹${list.reduce((t, i) => t + i.price * i.n, 0)}, before delivery`
    : 'The team will confirm the total on WhatsApp.';

  const render = () => {
    const list = items();
    const count = list.reduce((t, i) => t + i.n, 0);
    cards.forEach((el, id) => {
      const n = cart[id] || 0;
      $('.add', el).hidden = n > 0;
      $('.stepper', el).hidden = n === 0;
      $('output', el).textContent = n;
    });
    $('#lines').replaceChildren(...list.map(i => {
      const li = document.createElement('li');
      const name = document.createElement('span');
      const qty = document.createElement('span');
      name.textContent = i.name;
      qty.textContent = i.price === null ? `x ${i.n}` : `x ${i.n}, ₹${i.price * i.n}`;
      li.append(name, qty);
      return li;
    }));
    $('#empty').hidden = count > 0;
    form.hidden = count === 0;
    $('#total').hidden = count === 0;
    $('#total').textContent = count ? totalText(list) : '';
    $('#cartbar').hidden = count === 0;
    $('#cartcount').textContent = `${count} ${count === 1 ? 'item' : 'items'}`;
    document.body.classList.toggle('has-cart', count > 0);
    try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch { /* Ordering still works without storage. */ }
  };

  const change = (id, by) => {
    const n = Math.max(0, Math.min(MAX, (cart[id] || 0) + by));
    if (n) cart[id] = n; else delete cart[id];
    render();
  };
  cards.forEach((el, id) => el.addEventListener('click', e => {
    const step = e.target.closest('[data-step]');
    if (e.target.closest('.add')) {
      change(id, 1);
      $('[data-step="1"]', el).focus();
    } else if (step) {
      change(id, Number(step.dataset.step));
      if (!cart[id]) $('.add', el).focus();
    }
  }));
  $('#clear').addEventListener('click', () => { cart = {}; render(); $('#order').focus(); });

  // Hide the floating bar while the order form itself is on screen.
  new IntersectionObserver(([entry]) => {
    $('#cartbar').style.visibility = entry.isIntersecting ? 'hidden' : '';
  }).observe($('#order'));

  form.addEventListener('submit', e => {
    e.preventDefault();
    const d = new FormData(form);
    const list = items();
    const priced = allPriced(list);
    const notes = d.get('notes').trim();
    openWhatsApp(['Hi Mani Ruchi, I would like to order:', '', ...list.map(i => `${i.n} x ${i.name}`), '',
      ...(priced ? [totalText(list)] : []),
      `Name: ${d.get('name')}`, `Area: ${d.get('area')}`, `When: ${d.get('when')}`,
      ...(notes ? [`Notes: ${notes}`] : []), '',
      `Please confirm availability, ${priced ? '' : 'price, '}delivery and payment.`]);
  });

  const filters = $$('[data-filter]');
  const filter = id => {
    filters.forEach(b => {
      const on = b.dataset.filter === id;
      b.setAttribute('aria-pressed', on);
      if (on) b.parentElement.scrollLeft = b.offsetLeft - b.parentElement.offsetLeft - 18;
    });
    $$('[data-group]').forEach(g => { g.hidden = id !== 'all' && g.dataset.group !== id; });
  };
  const fromHash = () => {
    const id = location.hash.slice(1);
    if (filters.some(b => b.dataset.filter === id)) filter(id);
  };
  filters.forEach(b => b.addEventListener('click', () => {
    filter(b.dataset.filter);
    history.replaceState(null, '', `#${b.dataset.filter}`);
    const bars = ['.head', '.chips'].map(q => $(q)).filter(el => getComputedStyle(el).position === 'sticky');
    const top = $('.menuband').getBoundingClientRect().top + scrollY - bars.reduce((h, el) => h + el.offsetHeight, 0);
    if (scrollY > top) scrollTo({ top });
  }));
  addEventListener('hashchange', fromHash);
  fromHash();
  render();
})();
