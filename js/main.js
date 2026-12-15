const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

$('#year').textContent = new Date().getFullYear();

/* Mobile menu */
const menuBtn = $('.menu-btn');
const menu = $('#menu');
const setMenu = open => {
  menu.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', open);
};
menuBtn.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
menu.addEventListener('click', e => { if (e.target.tagName === 'A') setMenu(false); });
addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

/* Header, progress bar, active link */
const sections = $$('main section');
function onScroll() {
  const max = document.documentElement.scrollHeight - innerHeight;
  $('.progress').style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  $('.nav').classList.toggle('solid', scrollY > 20);
  let current = sections[0];
  for (const s of sections) if (s.getBoundingClientRect().top < innerHeight * 0.45) current = s;
  $$('#menu a').forEach(a => a.classList.toggle('active', a.hash === '#' + current.id));
}
addEventListener('scroll', onScroll, { passive: true });
onScroll();

/* Reveal on scroll, with count-up numbers */
function countUp(el) {
  const end = +el.dataset.count;
  const start = performance.now();
  const step = now => {
    const t = Math.max(0, Math.min((now - start) / 1400, 1));
    el.textContent = Math.round(end * (1 - (1 - t) ** 3));
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.classList.add('in');
    if (!still) $$('[data-count]', entry.target).forEach(countUp);
    observer.unobserve(entry.target);
  }
}, { threshold: 0.12 });
$$('.reveal').forEach(el => observer.observe(el));

/* 3D tilt on hover (mouse only) */
if (!still && matchMedia('(hover: hover) and (pointer: fine)').matches) {
  $$('.tilt').forEach(card => {
    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = `perspective(900px) rotateX(${-y * 10}deg) rotateY(${x * 12}deg)`;
    });
    card.addEventListener('pointerleave', () => { card.style.transform = ''; });
  });
}

/* Typing line */
const phrases = ['enterprise web platforms', 'ACA compliance systems', 'AI-powered automation', 'high-volume data pipelines', 'secure cloud solutions'];
if (!still) {
  const out = $('#typed');
  let i = 0, n = phrases[0].length, deleting = true;
  const type = () => {
    const word = phrases[i];
    n += deleting ? -1 : 1;
    out.textContent = word.slice(0, n);
    let wait = deleting ? 30 : 60;
    if (!deleting && n === word.length) { deleting = true; wait = 1800; }
    else if (deleting && n === 0) { deleting = false; i = (i + 1) % phrases.length; wait = 250; }
    setTimeout(type, wait);
  };
  setTimeout(type, 2200);
}

/* Rotating 3D skill sphere (drag to spin) */
const cloud = $('#cloud');
const words = ['C#', '.NET 9', 'ASP.NET Core', 'Azure', 'AWS', 'SQL Server', 'Angular', 'React', 'JavaScript', 'Web API', 'Entity Framework', 'Azure OpenAI', 'Hangfire', 'NUnit', 'Playwright', 'DevOps', 'Git', 'REST', 'Python', 'PHP', 'Laravel', 'Flutter', 'jQuery', 'CI/CD', 'DUO MFA', 'EPPlus'];
const colors = ['#38e1ff', '#8b6cff', '#ff6ec7', '#e9ecff'];
const points = words.map((word, i) => {
  const el = document.createElement('span');
  el.textContent = word;
  el.style.color = colors[i % colors.length];
  cloud.append(el);
  const y = 1 - (2 * (i + 0.5)) / words.length;
  const r = Math.sqrt(1 - y * y);
  const a = i * Math.PI * (3 - Math.sqrt(5));
  return { el, x: Math.cos(a) * r, y, z: Math.sin(a) * r };
});

let vx = 0.0016, vy = 0.004, drag = null, visible = false, frame = 0;
function spin() {
  const radius = Math.min(cloud.clientWidth * 0.38, cloud.clientHeight * 0.42);
  const cy = Math.cos(vy), sy = Math.sin(vy), cx = Math.cos(vx), sx = Math.sin(vx);
  for (const p of points) {
    const x = p.x * cy + p.z * sy;
    const z1 = p.z * cy - p.x * sy;
    const y = p.y * cx - z1 * sx;
    const z = p.y * sx + z1 * cx;
    Object.assign(p, { x, y, z });
    const depth = (z + 1) / 2;
    p.el.style.transform = `translate(-50%,-50%) translate(${x * radius}px,${y * radius}px) scale(${0.65 + depth * 0.55})`;
    p.el.style.opacity = 0.25 + depth * 0.75;
    p.el.style.zIndex = Math.round(depth * 100);
  }
}
function loop() {
  spin();
  if (!drag) { vx += (0.0016 - vx) * 0.03; vy += (0.004 - vy) * 0.03; }
  else { vx *= 0.8; vy *= 0.8; }
  frame = visible && !still ? requestAnimationFrame(loop) : 0;
}
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  if (visible && !frame) frame = requestAnimationFrame(loop);
}).observe(cloud);
cloud.addEventListener('pointerdown', e => { drag = e; cloud.setPointerCapture(e.pointerId); });
cloud.addEventListener('pointermove', e => {
  if (!drag) return;
  vy = (e.clientX - drag.clientX) * 0.005;
  vx = -(e.clientY - drag.clientY) * 0.005;
  drag = e;
  if (still) spin();
});
['pointerup', 'pointercancel'].forEach(t => cloud.addEventListener(t, () => { drag = null; }));
spin();

/* Copy email */
const copyBtn = $('#copy-email');
copyBtn.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(copyBtn.dataset.email);
    copyBtn.textContent = 'Copied ✓';
  } catch {
    copyBtn.textContent = copyBtn.dataset.email;
  }
  setTimeout(() => { copyBtn.textContent = 'Copy email'; }, 2500);
});
