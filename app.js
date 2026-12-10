// Время в Алматы в шапке
const clock = document.getElementById('clock');
const fmt = new Intl.DateTimeFormat({ en: 'en-GB', kk: 'kk-KZ' }[document.documentElement.lang] || 'ru-RU', { timeZone: 'Asia/Almaty', hour: '2-digit', minute: '2-digit' });
const tick = () => { clock.textContent = fmt.format(new Date()); };
tick();
setInterval(tick, 15000);

// Плавное появление блоков при прокрутке (один раз)
const items = document.querySelectorAll('[data-reveal]');
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.documentElement.classList.add('js');
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      io.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  items.forEach((el) => {
    const siblings = [...el.parentElement.children].filter((c) => c.hasAttribute('data-reveal'));
    el.style.setProperty('--stagger', `${Math.min(siblings.indexOf(el), 4) * 70}ms`);
    io.observe(el);
  });
}

// Шесть работ: список-выбор, на экране одна работа, подробности свёрнуты
const works = [...document.querySelectorAll('.work')];
if (works.length) {
  const more = { ru: 'Подробнее', kk: 'Толығырақ', en: 'Details' }[document.documentElement.lang] || 'Details';
  const tabs = document.createElement('div');
  tabs.className = 'tabs wrap';
  tabs.setAttribute('role', 'tablist');
  works.forEach((w) => {
    const rest = [w.querySelector('.meta'), w.querySelector('.story p'), w.querySelector('.features')].filter(Boolean);
    const d = document.createElement('details');
    d.className = 'more';
    d.innerHTML = `<summary>${more}</summary>`;
    rest.forEach((el) => d.append(el));
    w.querySelector('.story').before(d);
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'tab');
    b.dataset.id = w.id;
    b.innerHTML = `<i>${w.querySelector('.work-num').textContent}</i>${w.querySelector('h3').textContent}`;
    tabs.append(b);
  });
  document.querySelector('.works-head').after(tabs);
  const show = (id, scroll) => {
    const cur = works.find((w) => w.id === id) || works[0];
    works.forEach((w) => { w.hidden = w !== cur; });
    tabs.querySelectorAll('button').forEach((b) => {
      const on = b.dataset.id === cur.id;
      b.setAttribute('aria-selected', on);
      b.tabIndex = on ? 0 : -1;
      // На телефоне лента листается вбок — держим выбранную кнопку на виду
      if (on && tabs.scrollWidth > tabs.clientWidth) tabs.scrollTo({ left: b.offsetLeft - (tabs.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' });
    });
    if (scroll) cur.scrollIntoView();
  };
  const pick = (b) => {
    history.replaceState(null, '', '#' + b.dataset.id);
    show(b.dataset.id, false);
    // Если лента прилипла сверху, а работа ушла выше — возвращаем к её началу
    const cur = document.getElementById(b.dataset.id);
    if (cur.getBoundingClientRect().top < tabs.getBoundingClientRect().bottom) cur.scrollIntoView();
  };
  tabs.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) pick(b);
  });
  tabs.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    const all = [...tabs.querySelectorAll('button')];
    const b = all[(all.indexOf(document.activeElement) + step + all.length) % all.length];
    b.focus();
    pick(b);
  });
  addEventListener('hashchange', () => show(location.hash.slice(1), true));
  show(location.hash.slice(1), !!location.hash.slice(1) && works.some((w) => w.id === location.hash.slice(1)));
}

// Линия прокрутки сверху
const bar = document.createElement('div');
bar.className = 'progress';
bar.setAttribute('aria-hidden', 'true');
document.body.append(bar);
let pending = false;
const upd = () => { pending = false; const m = document.documentElement.scrollHeight - innerHeight; bar.style.transform = `scaleX(${m > 0 ? Math.min(scrollY / m, 1) : 0})`; };
addEventListener('scroll', () => { if (!pending) { pending = true; requestAnimationFrame(upd); } }, { passive: true });
