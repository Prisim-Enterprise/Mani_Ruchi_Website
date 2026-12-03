// 3D movement. The page works normally without this file. Styles are at the end of style.css.
(() => {
  const $$ = q => [...document.querySelectorAll(q)];
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const still = () => reduce.matches || root.classList.contains('still');
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

  // Sections swing into view. Anything already on screen is never hidden.
  const targets = '.cat, .feature, .treat, .dish, .chef, .gallery img, .scene, .steps li, .ticks li, .promises li, .contacts a, .slip, .faqs details, .credits li, .policy section, .band h2';
  const show = el => {
    if (!el.classList.contains('rise')) return;
    el.classList.remove('rise');
    if (!still()) el.classList.add('risen');
  };
  if ('IntersectionObserver' in window && !still()) {
    const seen = new IntersectionObserver(entries => entries.forEach(e => {
      if (e.isIntersecting) { show(e.target); seen.unobserve(e.target); }
    }), { rootMargin: '0px 0px -6% 0px' });
    const waiting = $$(targets).filter(el => !el.parentElement.closest(targets)
      && (el.offsetParent === null || el.getBoundingClientRect().top > innerHeight));
    waiting.forEach(el => {
      el.style.setProperty('--wait', `${([...el.parentElement.children].indexOf(el) % 3) * 90}ms`);
      el.classList.add('rise');
      seen.observe(el);
    });
  }

  // Stop looping movement while it is off screen.
  if ('IntersectionObserver' in window) {
    const active = new IntersectionObserver(entries => entries.forEach(e => e.target.classList.toggle('away', !e.isIntersecting)));
    $$('.hero, .pagehead, .turntable').forEach(el => active.observe(el));
  }

  // Dishes swing in again when the menu filter changes.
  $$('[data-filter]').forEach(b => b.addEventListener('click', () => {
    if (still()) return;
    const dishes = $$('.dish').filter(el => el.offsetParent !== null && !el.classList.contains('rise'));
    dishes.forEach(el => el.classList.remove('risen'));
    void document.body.offsetWidth;
    dishes.forEach(el => el.classList.add('risen'));
  }));

  // Cards tilt towards a mouse. Touch screens skip this.
  $$('.cat, .feature, .treat, .dish, .chef, .gallery img, .scene, .contacts a').forEach(el => {
    el.classList.add('tilt');
    const strength = el.matches('.dish, .scene') ? 5 : 9;
    el.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || still()) return;
      const r = el.getBoundingClientRect();
      const x = clamp((e.clientX - r.left) / r.width, 0, 1);
      const y = clamp((e.clientY - r.top) / r.height, 0, 1);
      el.style.setProperty('--ry', `${(x - .5) * 2 * strength}deg`);
      el.style.setProperty('--rx', `${(.5 - y) * 2 * strength}deg`);
      el.style.setProperty('--mx', `${x * 100}%`);
      el.style.setProperty('--my', `${y * 100}%`);
    });
    el.addEventListener('pointerleave', () => ['--rx', '--ry'].forEach(p => el.style.removeProperty(p)));
  });

  // Home page: every dish moves along one place, so the dish on the right becomes the centre dish.
  // Places: 0 centre, 1 and 2 right, 3 and 4 out of sight, 5 and 6 left. style.css sets where each one is.
  const hero = document.querySelector('.hero');
  const items = $$('.showcase .item');
  if (items.length) {
    const slot = el => Number(el.dataset.slot);
    let busy = false;
    const next = async () => {
      if (busy || still() || document.hidden || hero.classList.contains('away')) return;
      busy = true;
      // Wait for the next pictures, so a dish never appears blank.
      const coming = items.filter(el => [1, 3].includes(slot(el))).map(el => el.querySelector('img').decode());
      const ready = (await Promise.allSettled(coming)).every(r => r.status === 'fulfilled');
      busy = false;
      if (!ready || still()) return;
      items.forEach(el => { el.dataset.slot = (slot(el) + items.length - 1) % items.length; });
    };
    // Start as soon as the page has loaded. Each move takes 1 second (set in style.css), then the dishes rest for 2 seconds.
    const start = () => { next(); setInterval(next, 3000); };
    if (document.readyState === 'complete') start(); else addEventListener('load', start, { once: true });
  }

  // Dishes beside the closing message move with scrolling.
  const closing = document.querySelector('.closing');
  let queued = false;
  const onScroll = () => {
    queued = false;
    if (still() || !closing) return;
    const r = closing.getBoundingClientRect();
    closing.style.setProperty('--p', clamp((r.top + r.height / 2 - innerHeight / 2) / innerHeight, -1, 1).toFixed(3));
  };
  if (closing) {
    addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(onScroll); } }, { passive: true });
    onScroll();
  }

  // Pause and play buttons control all movement on the page.
  const buttons = $$('[data-motion]');
  const reset = () => {
    $$('.rise').forEach(show);
    $$('.tilt').forEach(el => ['--rx', '--ry'].forEach(p => el.style.removeProperty(p)));
    if (closing) closing.style.removeProperty('--p');
  };
  buttons.forEach(b => {
    b.hidden = false;
    b.addEventListener('click', () => {
      const paused = root.classList.toggle('still');
      buttons.forEach(x => { x.textContent = paused ? 'Play animations' : 'Pause animations'; });
      if (paused) reset(); else onScroll();
    });
  });
  reduce.addEventListener('change', () => { if (reduce.matches) reset(); else onScroll(); });
})();
