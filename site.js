const root = document.documentElement;
const theme = document.getElementById('theme');
const meta = document.querySelector('meta[name="theme-color"]');

function setTheme(mode) {
  root.dataset.theme = mode;
  const action = mode === 'light' ? 'Switch to dark mode' : 'Switch to light mode';
  theme.setAttribute('aria-label', action);
  theme.title = action;
  meta.setAttribute('content', mode === 'light' ? '#fcfbfa' : '#0d0d0f');
}
setTheme(root.dataset.theme);
theme.hidden = false;
theme.addEventListener('click', () => {
  setTheme(root.dataset.theme === 'light' ? 'dark' : 'light');
  try { localStorage.setItem('theme', root.dataset.theme); } catch {}
});

const links = Array.from(document.querySelectorAll('nav a'));
function highlight() {
  let active = links[0];
  for (const link of links) {
    if (document.querySelector(link.hash).getBoundingClientRect().top < innerHeight * .35) active = link;
  }
  if (scrollY > 1 && innerHeight + scrollY >= root.scrollHeight - 2) {
    active = location.hash === '#research' ? links[1] : links[2];
  }
  for (const link of links) {
    if (link === active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
addEventListener('scroll', highlight, {passive:true});
addEventListener('hashchange', highlight);
addEventListener('resize', highlight);
highlight();

const actions = document.querySelectorAll('.paper-actions button');
for (const button of actions) {
  button.addEventListener('click', () => {
    const open = button.getAttribute('aria-expanded') === 'false';
    for (const action of actions) {
      const selected = action === button && open;
      action.setAttribute('aria-expanded', String(selected));
      document.getElementById(action.getAttribute('aria-controls')).hidden = !selected;
    }
    highlight();
  });
}

const copy = document.getElementById('copy');
let reset;
copy.addEventListener('click', async () => {
  const code = document.querySelector('#citation code');
  clearTimeout(reset);
  try {
    await navigator.clipboard.writeText(code.textContent);
    copy.textContent = 'Copied';
  } catch {
    getSelection().selectAllChildren(code);
    copy.textContent = 'Text selected — copy with Ctrl+C or ⌘C';
  }
  reset = setTimeout(() => { copy.textContent = 'Copy BibTeX'; }, 3200);
});

const viewer = document.getElementById('viewer');
const pan = viewer.querySelector('.pan');
const zoom = document.getElementById('zoom');
function setZoom(enlarged, fraction = .5) {
  pan.classList.toggle('zoom', enlarged);
  zoom.textContent = enlarged ? 'Fit to screen' : 'Zoom in';
  pan.scrollLeft = enlarged ? pan.scrollWidth * fraction - pan.clientWidth / 2 : 0;
  pan.scrollTop = 0;
}
document.querySelector('.diagram').addEventListener('click', event => {
  if (!viewer.showModal || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  viewer.showModal();
  setZoom(window.innerWidth < 760, 0);
});
zoom.addEventListener('click', () => setZoom(!pan.classList.contains('zoom')));
pan.addEventListener('click', event => {
  const x = event.clientX - pan.getBoundingClientRect().left;
  setZoom(!pan.classList.contains('zoom'), x / pan.clientWidth);
});
document.getElementById('close-figure').addEventListener('click', () => viewer.close());
viewer.addEventListener('click', event => {
  if (event.target === viewer) viewer.close();
});

// Align each element's gradient with the same pointer in viewport coordinates.
// Only the nearby elements get a paint update. Text and links remain selectable.
const ink = document.querySelectorAll([
  '.monogram', 'nav a', 'h1 > span', '.affiliation > *', '.intro p',
  '.contact a span', 'h2 > span:first-child', '.paper h3 a', '.authors',
  '.venue span', '.paper-actions button', '.extra p', 'pre', '#copy',
  '.degree h3', '.degree p', 'footer > :not(.rule)', '.viewer-bar > *'
].join(','));
ink.forEach(el => el.classList.add('ink'));
const surfaces = document.querySelectorAll('.ink, .rule, .contact a, #theme');
const colored = new Set();
let pointer, frame, tap;

function schedulePaint() {
  if (!frame) frame = requestAnimationFrame(paint);
}
function paint() {
  frame = 0;
  const near = new Map();
  if (pointer) {
    for (const el of surfaces) {
      if (viewer.open && !viewer.contains(el)) continue;
      const box = el.getBoundingClientRect();
      if (!box.width || !box.height) continue;
      const x = pointer.x - box.left, y = pointer.y - box.top;
      const dx = Math.max(-x, 0, x - box.width);
      const dy = Math.max(-y, 0, y - box.height);
      const icon = el.matches('.contact a, #theme');
      const radius = icon ? 45 : 154;
      if (dx * dx + dy * dy < radius * radius) near.set(el, {x,y,icon});
    }
  }
  for (const el of colored) {
    if (!near.has(el)) {
      el.classList.remove('tinted', 'lit');
      el.style.removeProperty('--x');
      el.style.removeProperty('--y');
      colored.delete(el);
    }
  }
  for (const [el, {x,y,icon}] of near) {
    if (!icon) {
      el.style.setProperty('--x', Math.round(x) + 'px');
      el.style.setProperty('--y', Math.round(y) + 'px');
    }
    if (!colored.has(el)) el.classList.add(icon ? 'tinted' : 'lit');
    colored.add(el);
  }
}
function clearLight() {
  pointer = null;
  schedulePaint();
}
function track(event) {
  clearTimeout(tap);
  pointer = { x: event.clientX, y: event.clientY };
  schedulePaint();
}
document.addEventListener('pointermove', event => {
  if (event.pointerType !== 'touch') track(event);
}, { passive: true });
document.addEventListener('pointerdown', event => {
  if (event.pointerType === 'touch') {
    track(event);
    tap = setTimeout(clearLight, 380);
  }
}, { passive: true });
document.documentElement.addEventListener('pointerleave', clearLight);
document.addEventListener('pointercancel', clearLight);
window.addEventListener('blur', clearLight);
document.addEventListener('visibilitychange', clearLight);
document.addEventListener('keydown', event => { if (event.key === 'Tab') clearLight(); });
document.addEventListener('scroll', schedulePaint, { capture: true, passive: true });
window.addEventListener('resize', schedulePaint);
document.addEventListener('click', schedulePaint);
viewer.addEventListener('close', schedulePaint);
