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

const fibres = document.querySelector('.fibres');
for (let i = 1; i <= 16; i++) {
  const ellipse = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
  ellipse.setAttribute('cx', 260);
  ellipse.setAttribute('cy', 230);
  ellipse.setAttribute('rx', 250 - i * 4.65);
  ellipse.setAttribute('ry', 92 + i * 5.05);
  ellipse.setAttribute('transform', 'rotate(' + (-24 - i * 1.6) + ' 260 230)');
  ellipse.setAttribute('opacity', .7 - Math.sin(i * Math.PI / 17) * .48);
  fibres.append(ellipse);
}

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
