// Libraries: GSAP + ScrollTrigger + SplitText (animation), Lenis (smooth scroll)
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const rtl = document.documentElement.dir === 'rtl';
const $ = (s, c = document) => [...c.querySelectorAll(s)];
const header = document.querySelector('header');
const ready = window.gsap && window.ScrollTrigger;
if (ready) gsap.registerPlugin(ScrollTrigger);

// sliding white pill in the nav
const menu = document.querySelector('.menu'), ink = menu.querySelector('.ink'), links = $('a', menu);
const sections = ['top', 'work', 'about', 'expertise', 'contact'].map(id => document.getElementById(id));
const isHome = !!document.querySelector('.hero');
let current;
function mark(a) {
  links.forEach(x => x.classList.toggle('on', x === a));
  ink.style.width = a.offsetWidth + 'px';
  ink.style.transform = `translateX(${a.offsetLeft}px)`;
}
function spy() {
  let id = 'work';
  if (isHome) {
    // the last section, in page order, whose top has passed the middle of the screen
    id = sections.filter(s => s && s.getBoundingClientRect().top < innerHeight * .5)
      .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top).pop()?.id || 'top';
    if (innerHeight + scrollY >= document.body.scrollHeight - 4) id = 'contact';
  }
  const a = links.find(x => x.dataset.s === id);
  if (a !== current) { current = a; mark(a); }
}
let lastY = scrollY;
function onScroll() {
  header.classList.toggle('solid', scrollY > 30);
  header.classList.toggle('away', scrollY > 500 && scrollY > lastY);
  lastY = scrollY;
  document.querySelector('.progress').style.transform = `scaleX(${scrollY / Math.max(1, document.body.scrollHeight - innerHeight)})`;
  spy();
}
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', () => current && mark(current));
document.fonts.ready.then(() => { current = null; onScroll(); });

// smooth scroll
let lenis;
if (!calm && window.Lenis) {
  lenis = new Lenis({ duration: 1.15, anchors: { offset: -90 } });
  if (ready) {
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
}

// videos play only while visible
const vio = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting && !calm) e.target.play().catch(() => {}); else e.target.pause();
}), { threshold: .2 });
$('video').forEach(v => { if (calm) v.controls = true; vio.observe(v); });

// category filter
const buttons = $('.filters button');
buttons.forEach(b => b.addEventListener('click', () => {
  buttons.forEach(x => x.setAttribute('aria-pressed', x === b));
  const shown = $('.works .card').filter(c => !(c.hidden = b.dataset.f !== 'all' && !c.dataset.cat.split(' ').includes(b.dataset.f)));
  if (ready) {
    if (!calm) gsap.fromTo(shown, { opacity: 0, y: 40 }, { opacity: 1, y: 0, stagger: .08, overwrite: true });
    ScrollTrigger.refresh();
  }
}));

// copy email
document.querySelector('.copy')?.addEventListener('click', async e => {
  const b = e.currentTarget, label = b.textContent;
  try { await navigator.clipboard.writeText(b.dataset.copy); } catch { return; }
  b.textContent = b.dataset.done;
  setTimeout(() => b.textContent = label, 1600);
});

if (ready && !calm) document.fonts.ready.then(() => {
  gsap.defaults({ ease: 'power3.out', duration: 1 });
  const once = (trigger, start = 'top 88%') => ({ trigger, start, once: true });

  // headings rise word by word (never by letter, so Arabic stays joined)
  if (window.SplitText) {
    gsap.registerPlugin(SplitText);
    $('h2, .case-head h1').forEach(h => {
      const split = new SplitText(h, { type: 'words', aria: 'none' });
      gsap.from(split.words, { yPercent: 70, opacity: 0, rotate: rtl ? -4 : 4, stagger: .08,
        scrollTrigger: once(h, 'top 92%') });
    });
  }
  if (isHome) {
    gsap.to('.hero > .wrap', { yPercent: 18, opacity: .2, ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  }
  // everything else
  $('.rv').filter(el => !el.closest('.hero')).forEach(el =>
    gsap.from(el, { y: 50, opacity: 0, clearProps: 'transform', scrollTrigger: once(el) }));
  [['.tiles', 'a'], ['.list', 'li']].forEach(([p, c]) => $(p).forEach(box =>
    gsap.from($(c, box), { y: 34, opacity: 0, stagger: .07, clearProps: 'all', scrollTrigger: once(box) })));
  // parallax inside project covers
  $('.card .shot img').forEach(img => gsap.fromTo(img, { yPercent: -12 }, { yPercent: 0, ease: 'none',
    scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } }));
  // count up
  $('[data-count]').forEach(el => {
    const o = { n: 0 };
    gsap.to(o, { n: +el.dataset.count, duration: 1.4, scrollTrigger: once(el),
      onUpdate: () => el.textContent = (el.dataset.pre || '') + Math.round(o.n) });
  });
  if (fine) {
    // magnetic buttons
    $('.btn, .lang, .copy').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        gsap.to(b, { x: (e.clientX - r.left - r.width / 2) * .25, y: (e.clientY - r.top - r.height / 2) * .35, duration: .4 });
      });
      b.addEventListener('pointerleave', () => gsap.to(b, { x: 0, y: 0, duration: .7, ease: 'elastic.out(1,.4)' }));
    });
    // 3D tilt
    $('.vcard').forEach(el => {
      const max = el.classList.contains('vcard') ? 5 : 10;
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        gsap.to(el, { rotateY: ((e.clientX - r.left) / r.width - .5) * max, rotateX: ((e.clientY - r.top) / r.height - .5) * -max,
          transformPerspective: 900, duration: .4 });
      });
      el.addEventListener('pointerleave', () => gsap.to(el, { rotateX: 0, rotateY: 0, duration: .8 }));
    });
    // "view" badge following the cursor over projects
    const f = document.createElement('div');
    f.className = 'follow'; f.setAttribute('aria-hidden', 'true'); f.textContent = rtl ? 'شوف' : 'View';
    document.body.append(f);
    const x = gsap.quickTo(f, 'x', { duration: .35 }), y = gsap.quickTo(f, 'y', { duration: .35 });
    addEventListener('pointermove', e => {
      x(e.clientX); y(e.clientY);
      f.classList.toggle('show', !!e.target.closest?.('.card .shot'));
    }, { passive: true });
  }
  ScrollTrigger.refresh();
});

// ---------- hero: typewriter ----------
// Whole text nodes grow one character at a time, so Arabic letters stay joined.
const typed = $('.hero .type');
let typing = 0;
typed.forEach(el => { el.setAttribute('aria-label', el.textContent); });
const parts = typed.map(el => {
  const nodes = [];
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) nodes.push([walk.currentNode, walk.currentNode.textContent]);
  return { el, nodes };
});
const wait = ms => new Promise(r => setTimeout(r, ms));
function clearTyped() {
  typing++;
  parts.forEach(p => { p.el.style.minHeight = ''; p.nodes.forEach(([n, t]) => n.textContent = t); });
  if (calm) return;
  parts.forEach(p => { p.el.style.minHeight = p.el.offsetHeight + 'px'; });
  parts.forEach(p => p.nodes.forEach(([n]) => n.textContent = ''));
}
async function type() {
  if (calm) return;
  const run = typing;
  for (const [i, p] of parts.entries()) {
    p.el.classList.add('caret');
    for (const [node, text] of p.nodes) {
      for (let c = 1; c <= text.length; c++) {
        if (run !== typing) return;
        node.textContent = text.slice(0, c);
        await wait(i === 0 ? 70 : 16);
      }
    }
    if (i < parts.length - 1) { p.el.classList.remove('caret'); await wait(250); }
  }
}

// ---------- opening animation (the motion itself is CSS, so it starts at once) ----------
const root = document.documentElement;
const splash = document.querySelector('.splash');
let prepared = Promise.resolve();
function endIntro() {
  if (!root.classList.contains('intro')) return;
  root.classList.remove('intro');
  lenis?.start();
  prepared.then(type);
}
function playIntro() {
  prepared = document.fonts.ready.then(clearTyped);
  root.classList.remove('intro'); void root.offsetWidth; // restart the CSS animations
  root.classList.add('intro');
  lenis?.stop();
}
splash?.addEventListener('animationend', e => { if (e.target === splash) setTimeout(endIntro, 450); });
splash?.addEventListener('click', endIntro);
addEventListener('keydown', e => { if (e.key === 'Escape') endIntro(); });
if (isHome) {
  if (root.classList.contains('intro')) {
    lenis?.stop();
    prepared = document.fonts.ready.then(clearTyped);
    setTimeout(endIntro, 3200); // in case the animation had already finished
  } else document.fonts.ready.then(() => { clearTyped(); type(); });
}
// header and top pictures: replay the opening and return to the top (not the About photo)
$('.brand, .portrait-btn, .who-row img').forEach(el => el.addEventListener('click', e => {
  e.preventDefault();
  if (!isHome) { location.href = document.querySelector('.brand').getAttribute('href').split('#')[0]; return; }
  lenis ? lenis.scrollTo(0, { immediate: true, force: true }) : scrollTo(0, 0);
  header.classList.remove('away');
  playIntro();
}));

// ---------- expertise: a thread that colours itself while scrolling ----------
const thread = document.querySelector('.thread');
if (thread) {
  const nodes = $('.node', thread), tip = thread.querySelector('.tip');
  const [base, lit] = $('svg', thread);
  let pts = [];
  function draw() {
    const box = thread.getBoundingClientRect();
    pts = nodes.map(n => {
      const r = n.querySelector('.dot').getBoundingClientRect();
      return { x: r.left - box.left + r.width / 2, y: r.top - box.top + r.height / 2 };
    });
    const all = [{ x: pts[0].x, y: 0 }, ...pts];
    const d = all.map((p, i) => {
      if (!i) return `M${p.x} ${p.y}`;
      const q = all[i - 1], m = (p.y - q.y) / 2;
      return `C${q.x} ${q.y + m} ${p.x} ${p.y - m} ${p.x} ${p.y}`;
    }).join(' ');
    [base, lit].forEach(s => s.querySelector('path').setAttribute('d', d));
    paint();
  }
  function paint() {
    const h = thread.offsetHeight;
    let y = Math.max(0, Math.min(h, innerHeight * .68 - thread.getBoundingClientRect().top));
    if (innerHeight + scrollY >= root.scrollHeight - 4) y = h;
    lit.style.clipPath = `inset(0 0 ${h - y}px 0)`;
    // find the point of the curve at height y, so the glowing tip rides on the thread
    const path = lit.querySelector('path');
    let lo = 0, hi = path.getTotalLength();
    for (let i = 0; i < 18; i++) { const mid = (lo + hi) / 2; path.getPointAtLength(mid).y < y ? lo = mid : hi = mid; }
    const p = path.getPointAtLength(lo);
    tip.style.transform = `translate(${p.x}px, ${p.y}px)`;
    tip.style.opacity = y > 0 && y < pts[pts.length - 1].y ? 1 : 0;
    nodes.forEach((n, i) => n.classList.toggle('on', y >= pts[i].y - 2));
  }
  addEventListener('scroll', paint, { passive: true });
  new ResizeObserver(draw).observe(thread);
  document.fonts.ready.then(draw);
}

// ---------- industries: show project pictures ----------
const rows = $('.list li[data-shots]');
if (rows.length) {
  const peek = document.createElement('div'); peek.className = 'peek'; peek.setAttribute('aria-hidden', 'true');
  document.body.append(peek);
  let timer;
  const fill = (box, li) => {
    const shots = JSON.parse(li.dataset.shots);
    box.textContent = '';
    if (!shots.length) { const p = document.createElement('p'); p.textContent = li.dataset.empty; box.append(p); return; }
    shots.forEach(([src, label], i) => {
      const f = document.createElement('figure'), im = document.createElement('img'), c = document.createElement('figcaption');
      im.src = src; im.alt = label; c.textContent = label; f.append(im, c); box.append(f);
      if (i === 0) f.classList.add('on');
    });
  };
  const hide = () => { clearInterval(timer); peek.classList.remove('show'); };
  const place = (x, y) => {
    const w = peek.offsetWidth, h = peek.offsetHeight;
    const left = x + 28 + w > innerWidth - 12 ? x - w - 28 : x + 28;
    peek.style.left = Math.max(12, left) + 'px';
    peek.style.top = Math.min(Math.max(90, y - h / 2), innerHeight - h - 12) + 'px';
  };
  const show = (li, x, y) => {
    clearInterval(timer);
    fill(peek, li); peek.classList.add('show'); place(x, y);
    let i = 0;
    const figs = $('figure', peek);
    if (figs.length > 1) timer = setInterval(() => {
      figs[i].classList.remove('on'); i = (i + 1) % figs.length; figs[i].classList.add('on');
    }, 900);
  };
  rows.forEach(li => {
    if (fine) {
      li.addEventListener('pointerenter', e => show(li, e.clientX, e.clientY));
      li.addEventListener('pointermove', e => place(e.clientX, e.clientY));
      li.addEventListener('pointerleave', hide);
      li.addEventListener('focus', () => { const r = li.getBoundingClientRect(); show(li, r.left + r.width / 2, r.top); });
      li.addEventListener('blur', hide);
    } else {
      li.addEventListener('click', () => {
        const old = li.querySelector('.inline');
        $('.list .inline').forEach(x => x.remove());
        if (old) return;
        const box = document.createElement('div'); box.className = 'inline'; fill(box, li); li.append(box);
        ScrollTrigger?.refresh();
      });
    }
  });
  addEventListener('scroll', hide, { passive: true });
}

// ---------- hero follows the pointer ----------
if (isHome && fine && ready && !calm) {
  const hero = document.querySelector('.hero');
  const glow = document.createElement('div'); glow.className = 'glow'; glow.setAttribute('aria-hidden', 'true'); hero.append(glow);
  const gx = gsap.quickTo(glow, 'x', { duration: .6 }), gy = gsap.quickTo(glow, 'y', { duration: .6 });
  hero.addEventListener('pointermove', e => {
    const r = hero.getBoundingClientRect(), dx = e.clientX / innerWidth - .5, dy = e.clientY / innerHeight - .5;
    gx(e.clientX - r.left); gy(e.clientY - r.top);
    gsap.to('.portrait-btn', { x: dx * 26, y: dy * 18, duration: .8 });
    gsap.to('.beam', { xPercent: dx * 8, duration: 1.2 });
  });
}
