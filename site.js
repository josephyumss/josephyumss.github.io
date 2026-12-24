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

const rules = document.querySelectorAll('.rule');
const reach = 154;
for (const rule of rules) rule.style.setProperty('--reach', reach + 'px');
let pointer, frame, tap;

function schedulePaint() {
  if (!frame) frame = requestAnimationFrame(paint);
}
function paint() {
  frame = 0;
  for (const rule of rules) {
    if (!pointer || viewer.open) {
      rule.classList.remove('lit');
      continue;
    }
    const box = rule.getBoundingClientRect();
    const x = pointer.x - box.left, y = pointer.y - box.top;
    const dx = Math.max(-x, 0, x - box.width);
    const near = box.width > 0 && dx * dx + y * y < reach * reach;
    rule.classList.toggle('lit', near);
    if (near) {
      rule.style.setProperty('--x', Math.round(x) + 'px');
      rule.style.setProperty('--y', Math.round(y) + 'px');
    }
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
