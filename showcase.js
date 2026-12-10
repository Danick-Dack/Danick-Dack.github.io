// Витрина: счётчик работ и 3D-телефон с экранами проектов (three.js грузится только когда блок виден)
const root = document.getElementById('count');
if (root) {
  const dark = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const odo = root.querySelector('.odo');
  const items = [...document.querySelectorAll('.desk a')].map((a) => ({
    id: a.getAttribute('href').slice(1),
    name: a.querySelector('span').textContent,
    src: a.querySelector('img').src.replace('-m-360', '-m-600'),
  }));
  const ticks = root.querySelector('.ticks');
  const nameEl = root.querySelector('.now-name');
  const linkEl = root.querySelector('.now-link');
  let cur = 0, onSelect = () => {}, lastPick = -1e9;
  items.forEach((it, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = String(i + 1).padStart(2, '0');
    b.setAttribute('aria-label', it.name);
    b.addEventListener('click', () => { lastPick = performance.now(); select(i); });
    ticks.append(b);
  });
  function select(i) {
    cur = i;
    ticks.querySelectorAll('button').forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    nameEl.textContent = items[i].name;
    linkEl.setAttribute('href', '#' + items[i].id);
    onSelect(i);
  }
  select(0);

  // Одометр: цифры накручиваются, когда блок появился на экране
  const io = new IntersectionObserver((es) => {
    if (es.some((e) => e.isIntersecting)) { odo.classList.add('on'); io.disconnect(); }
  }, { threshold: 0.35 });
  io.observe(root);

  const stage = root.querySelector('.stage');
  const canvas = stage.querySelector('canvas');
  const save = navigator.connection && navigator.connection.saveData;
  const load = () => { loader.disconnect(); if (!save) start().catch(() => {}); };
  const loader = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) load(); }, { rootMargin: '300px' });
  loader.observe(stage);

  async function start() {
    const T = await import('/vendor/three.module.min.js');
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(28, 1, 0.1, 50);
    camera.position.set(0, 0, 6.5);

    // Студийный свет: несколько светящихся панелей для отражений на металле
    const envScene = new T.Scene();
    const panel = (c, w, h, x, y, z, k) => {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); envScene.add(m);
    };
    panel(0xfff4e6, 8, 5, -6, 4, 5, 6);
    panel(0xe8845a, 4, 8, 7, 0, 3, 4);
    panel(0xbfd0ff, 10, 2, 0, -6, 4, 2);
    panel(0xffffff, 10, 10, 0, 8, -4, 1.5);
    const pm = new T.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(envScene, 0.04).texture;

    const W = 1, H = 1298 / 600, D = 0.13, R = 0.17;
    const rr = (w, h, r) => {
      const s = new T.Shape(), x = -w / 2, y = -h / 2;
      s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
      s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
      s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
      return s;
    };
    const phone = new T.Group();
    const bodyGeo = new T.ExtrudeGeometry(rr(W + 0.1, H + 0.1, R), { depth: D, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 6, curveSegments: 18 });
    bodyGeo.translate(0, 0, -D / 2);
    const metal = new T.MeshPhysicalMaterial({ color: 0x2b2824, metalness: 1, roughness: 0.32, clearcoat: 0.4, clearcoatRoughness: 0.35 });
    phone.add(new T.Mesh(bodyGeo, metal));

    // Экран: скруглённая пластина с картинкой проекта
    const sg = new T.ShapeGeometry(rr(W, H, 0.12), 18);
    const p = sg.attributes.position, uv = sg.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / W + 0.5, p.getY(i) / H + 0.5);
    const cv = document.createElement('canvas'); cv.width = 600; cv.height = 1298;
    const cx = cv.getContext('2d');
    const tex = new T.CanvasTexture(cv);
    tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    const screen = new T.Mesh(sg, new T.MeshBasicMaterial({ map: tex, toneMapped: false }));
    screen.position.z = D / 2 + 0.036;
    phone.add(screen);

    // Остров камер сзади
    const plate = new T.Mesh(new T.ExtrudeGeometry(rr(0.46, 0.46, 0.11), { depth: 0.02, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, curveSegments: 10 }),
      new T.MeshPhysicalMaterial({ color: 0x15130f, metalness: 0.7, roughness: 0.25 }));
    plate.position.set(-0.22, H / 2 - 0.3, -D / 2 - 0.05); plate.rotation.y = Math.PI;
    phone.add(plate);
    const lensMat = new T.MeshPhysicalMaterial({ color: 0x050505, metalness: 0.2, roughness: 0.05, clearcoat: 1 });
    [[-0.12, 0.1], [0.12, 0.1], [0, -0.12]].forEach(([x, y]) => {
      const l = new T.Mesh(new T.CylinderGeometry(0.075, 0.075, 0.03, 28), lensMat);
      l.rotation.x = Math.PI / 2;
      l.position.set(-0.22 - x, H / 2 - 0.3 + y, -D / 2 - 0.085);
      phone.add(l);
    });
    scene.add(phone);

    // Тень на «столе»
    const sh = document.createElement('canvas'); sh.width = sh.height = 128;
    const sx = sh.getContext('2d'), g = sx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    sx.fillStyle = g; sx.fillRect(0, 0, 128, 128);
    const shadow = new T.Mesh(new T.PlaneGeometry(2.4, 0.5), new T.MeshBasicMaterial({ map: new T.CanvasTexture(sh), transparent: true, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = -H / 2 - 0.34;
    scene.add(shadow);

    // Картинки и плавная смена экрана
    const imgs = items.map((it) => { const im = new Image(); im.decoding = 'async'; im.src = it.src; return im; });
    let shown = -1, from = -1, fade = 1;
    const paint = () => {
      cx.fillStyle = '#1c1a17'; cx.fillRect(0, 0, 600, 1298);
      if (from >= 0 && imgs[from].complete && fade < 1) { cx.globalAlpha = 1; cx.drawImage(imgs[from], 0, 0, 600, 1298); }
      if (imgs[shown].complete) { cx.globalAlpha = from >= 0 ? fade : 1; cx.drawImage(imgs[shown], 0, 0, 600, 1298); }
      cx.globalAlpha = 1; tex.needsUpdate = true;
    };
    onSelect = (i) => { if (i === shown) return; from = shown; shown = i; fade = from < 0 ? 1 : 0; paint(); };
    onSelect(cur);
    imgs.forEach((im) => im.addEventListener('load', paint));

    // Управление: наклон за курсором, вращение пальцем или мышью
    let tx = 0, ty = 0, drag = false, lx = 0, spin = 0, vel = 0, hover = false;
    stage.addEventListener('pointermove', (e) => {
      const r = stage.getBoundingClientRect();
      if (drag) { vel = (e.clientX - lx) * 0.012; spin += vel; lx = e.clientX; return; }
      tx = ((e.clientX - r.left) / r.width - 0.5) * 2; ty = ((e.clientY - r.top) / r.height - 0.5) * 2; hover = true;
    });
    stage.addEventListener('pointerleave', () => { tx = ty = 0; hover = false; });
    stage.addEventListener('pointerdown', (e) => { drag = true; lx = e.clientX; vel = 0; stage.setPointerCapture(e.pointerId); stage.classList.add('grab'); lastPick = performance.now(); });
    const up = () => { drag = false; stage.classList.remove('grab'); };
    stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);

    const resize = () => {
      const w = stage.clientWidth, h = stage.clientHeight;
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
      camera.aspect = w / h; camera.updateProjectionMatrix();
      camera.position.z = w / h < 0.8 ? 7.6 : 6.5;
    };
    new ResizeObserver(resize).observe(stage); resize();

    let vis = true, raf = 0, prev = performance.now(), t = 0, yaw = 0, pit = 0, auto = performance.now();
    const frame = (now) => {
      raf = 0; if (!vis || document.hidden) return;
      const dt = Math.min((now - prev) / 1000, 0.05); prev = now; t += dt;
      if (fade < 1) { fade = Math.min(1, fade + dt / 0.6); paint(); }
      if (!drag) { spin += vel; vel *= Math.pow(0.04, dt); spin *= Math.pow(0.35, dt); }
      const sway = dark && !hover && !drag ? Math.sin(t * 0.7) * 0.4 : 0;
      const k = 1 - Math.pow(0.002, dt);
      yaw += ((tx * 0.55 + sway + spin) - yaw) * k;
      pit += ((ty * 0.22) - pit) * k;
      phone.rotation.y = yaw; phone.rotation.x = pit;
      phone.position.y = dark ? Math.sin(t * 1.3) * 0.05 : 0;
      shadow.scale.setScalar(1 - Math.sin(t * 1.3) * 0.03);
      if (dark && now - lastPick > 9000 && now - auto > 3800) { auto = now; select((cur + 1) % items.length); }
      renderer.render(scene, camera);
      raf = requestAnimationFrame(frame);
    };
    const kick = () => { if (!raf) { prev = performance.now(); raf = requestAnimationFrame(frame); } };
    new IntersectionObserver((es) => { vis = es[0].isIntersecting; kick(); }).observe(stage);
    document.addEventListener('visibilitychange', kick);
    stage.classList.add('ready');
    kick();
  }
}
