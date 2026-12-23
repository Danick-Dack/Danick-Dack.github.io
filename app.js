// Первый экран: выбранный проект заливает страницу своим цветом
const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const hero = $('.hero'), flood = $('.flood'), slides = $$('.slide'), keys = $$('.dock button'), bar = $('#bar');
let now = 0, timer = 0, auto = true, seen = true, token = 0;

async function go(n) {
  if (n === now) return;
  const mine = ++token, next = slides[n], img = $('.shot img', next);
  $$('img', next).forEach((i) => { i.loading = 'eager'; });
  await Promise.race([img.decode().catch(() => {}), new Promise((r) => setTimeout(r, 900))]); // медленная сеть не держит переключение
  if (mine !== token) return;
  const prev = slides[now], style = next.getAttribute('style'), key = keys[n];
  now = n;
  slides.forEach((s) => s.classList.remove('off'));
  prev.classList.replace('on', 'off'); next.classList.add('on');
  setTimeout(() => prev.classList.remove('off'), 420);
  keys.forEach((k, i) => k.setAttribute('aria-pressed', i === n));
  const dock = key.parentElement; // только сама полка, без прокрутки страницы
  dock.scrollTo({ left: key.offsetLeft - dock.offsetLeft - (dock.clientWidth - key.offsetWidth) / 2, behavior: calm.matches ? 'auto' : 'smooth' });
  const color = next.style.getPropertyValue('--c'), old = getComputedStyle(document.body).getPropertyValue('--c');
  document.body.setAttribute('style', style);
  $('meta[name=theme-color]').content = color;
  if (calm.matches) return;
  // Новый цвет расходится кругом от нажатой игрушки поверх старого
  const h = hero.getBoundingClientRect(), k = key.getBoundingClientRect(), x = Math.min(h.width, Math.max(0, k.left + k.width / 2)), y = k.top + 38 - h.top;
  hero.style.backgroundColor = old; flood.style.background = color;
  const a = flood.animate([{ clipPath: `circle(0 at ${x}px ${y}px)` }, { clipPath: `circle(${Math.hypot(h.width, h.height)}px at ${x}px ${y}px)` }], { duration: 750, easing: 'cubic-bezier(.5,0,.2,1)' });
  a.onfinish = () => { hero.style.backgroundColor = ''; flood.style.background = ''; };
}
// Сам листает, пока человек не вмешался и сцена на экране
const tick = () => { clearInterval(timer); if (auto && seen && !calm.matches && !document.hidden) timer = setInterval(() => go((now + 1) % slides.length), 4200); };
const stop = () => { auto = false; tick(); };
keys.forEach((k, n) => k.addEventListener('click', () => { stop(); go(n); }));
hero.addEventListener('focusin', stop);
$('.stage').addEventListener('pointerenter', () => clearInterval(timer));
$('.stage').addEventListener('pointerleave', tick);
let x0 = null; // смахивание на телефоне
$('.stage').addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
$('.stage').addEventListener('touchend', (e) => { const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 50) { stop(); go((now + (d < 0 ? 1 : slides.length - 1)) % slides.length); } });
new IntersectionObserver(([e]) => { seen = e.isIntersecting; tick(); }, { threshold: .4 }).observe(hero);
document.addEventListener('visibilitychange', tick);
calm.addEventListener('change', tick);

const stuck = () => bar.classList.toggle('stuck', scrollY > 30);
addEventListener('scroll', stuck, { passive: true }); stuck();

// Окно «Что внутри»
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-open]');
  if (b) return document.getElementById('d-' + b.dataset.open).showModal();
  if (e.target.matches('dialog')) { const r = e.target.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) e.target.close(); }
});
