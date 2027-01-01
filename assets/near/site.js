const nav = document.getElementById('menu');
const toggle = document.querySelector('.toggle');
const theme = document.querySelector('.theme');
const root = document.documentElement;
theme.setAttribute('aria-pressed', root.dataset.theme === 'dark');
theme.addEventListener('click', () => {
  const dark = root.dataset.theme !== 'dark';
  root.dataset.theme = dark ? 'dark' : 'light';
  theme.setAttribute('aria-pressed', dark);
  try { localStorage.setItem('near-theme', root.dataset.theme); } catch {}
});

function showMenu(open) {
  toggle.setAttribute('aria-expanded', open);
  nav.classList.toggle('open', open);
  if (open) nav.querySelector('a').focus();
}
toggle.addEventListener('click', () => showMenu(!nav.classList.contains('open')));
document.addEventListener('click', event => {
  if (!toggle.contains(event.target)) showMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    showMenu(false);
    toggle.focus();
  }
});

if (document.getElementById('home')) {
  const sections = [...document.querySelectorAll('main > section[id]')];
  const anchors = [...nav.querySelectorAll('a')];
  let previous;
  function trackSection() {
    const atBottom = window.innerHeight + window.scrollY >= root.scrollHeight - 2;
    const requested = sections.find(section => location.hash === '#' + section.id);
    const current = atBottom && requested && requested.getBoundingClientRect().top >= 60
      ? requested : atBottom ? sections.at(-1) :
      sections.filter(item => item.getBoundingClientRect().top <= 105).at(-1);
    if (!current || previous === current) return;
    previous = current;
    for (const link of anchors) {
      if (link.hash === '#' + current.id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }
  window.addEventListener('scroll', trackSection, {passive:true});
  window.addEventListener('resize', trackSection);
  window.addEventListener('hashchange', trackSection);
  trackSection();
}

// Each topic owns a full-width panel. Keep the selection exclusive and keyboard accessible.
const topicButtons = [...document.querySelectorAll('.topic-toggle')];
function panelFor(button) {
  return document.getElementById(button.getAttribute('aria-controls'));
}
function selectTopic(active) {
  for (const button of topicButtons) {
    button.setAttribute('aria-expanded', button === active);
    panelFor(button).hidden = button !== active;
  }
}
for (const button of topicButtons) {
  const panel = panelFor(button);
  const close = panel.querySelector('.close-projects');
  button.hidden = close.hidden = false;
  button.addEventListener('click', () => {
    selectTopic(panel.hidden ? button : null);
    // Closing a previous row on a small screen can move this topic above the header.
    if (button.getBoundingClientRect().top < document.querySelector('.mast').offsetHeight) {
      button.scrollIntoView({block:'start'});
    }
  });
  close.addEventListener('click', () => {
    selectTopic(null);
    button.focus({preventScroll:true});
    button.scrollIntoView({block:'nearest'});
  });
}
if (topicButtons.length) {
  function revealProject() {
    const target = document.getElementById(location.hash.slice(1));
    const active = topicButtons.find(button => panelFor(button).contains(target));
    if (!active) return;
    selectTopic(active);
    target.scrollIntoView({block:'start'});
  }
  selectTopic(null);
  revealProject();
  window.addEventListener('hashchange', revealProject);
  document.querySelectorAll('a[href="#airpulse"]').forEach(link => {
    link.addEventListener('click', () => {
      if (link.hash === location.hash) revealProject();
    });
  });
}

const viewer = document.querySelector('#viewer');
const title = viewer.querySelector('h2');
const media = viewer.querySelector('.media');
const controls = viewer.querySelector('.viewer-tools');
const picker = document.querySelector('.month-picker');
const gallery = [...document.querySelectorAll('.photos a')];
let photos = gallery;
if (picker) {
  const range = picker.querySelector('input');
  const months = [...picker.querySelectorAll('[data-month]')];
  const years = [...picker.querySelectorAll('[data-year]')];
  picker.hidden = false;
  function selectPeriod(period) {
    const isYear = !!period.dataset.year;
    const key = period.dataset.year || period.dataset.month;
    for (const label of [...years, ...months]) {
      label.setAttribute('aria-pressed', label === period);
    }
    if (isYear) {
      const last = months.filter(month => month.dataset.month.startsWith(key)).at(-1);
      range.value = months.indexOf(last);
      range.setAttribute('aria-valuetext', 'All photos from ' + key);
    } else {
      range.value = months.indexOf(period);
      range.setAttribute('aria-valuetext', period.getAttribute('aria-label'));
    }
    photos = gallery.filter(photo => {
      photo.hidden = !photo.dataset.month.startsWith(key);
      return !photo.hidden;
    });
    document.getElementById('gallery-photos').dataset.count = photos.length;
    const x = period.getBoundingClientRect().left - picker.getBoundingClientRect().left;
    if (x < 0 || x + period.offsetWidth > picker.clientWidth) {
      picker.scrollLeft += x + (period.offsetWidth - picker.clientWidth) / 2;
    }
  }
  for (const label of [...years, ...months]) {
    label.addEventListener('click', () => selectPeriod(label));
  }
  // A click on the current slider stop also switches from the full year to that month.
  const pickMonth = () => selectPeriod(months[range.valueAsNumber]);
  range.addEventListener('input', pickMonth);
  range.addEventListener('click', pickMonth);
  selectPeriod(years.at(-1));
}

let index = 0;
function showPhoto(number) {
  index = (number + photos.length) % photos.length;
  const img = photos[index].querySelector('img').cloneNode();
  title.textContent = photos[index].classList.contains('milestone')
    ? photos[index].querySelector('figcaption').textContent.trim()
    : img.alt + ' · ' + photos[index].querySelector('time').textContent;
  media.replaceChildren(img);
  controls.hidden = photos.length < 2;
  if (!controls.querySelector('button')) {
    controls.innerHTML = '<button aria-label="Previous photo">←</button><span aria-live="polite"></span><button aria-label="Next photo">→</button>';
    controls.firstElementChild.onclick = () => showPhoto(index - 1);
    controls.lastElementChild.onclick = () => showPhoto(index + 1);
  }
  controls.querySelector('span').textContent = (index + 1) + ' / ' + photos.length;
}
gallery.forEach(photo => photo.addEventListener('click', event => {
  event.preventDefault();
  showPhoto(photos.indexOf(photo));
  viewer.showModal();
}));
viewer.addEventListener('keydown', event => {
  if (!media.querySelector('img')) return;
  if (event.key === 'ArrowRight') showPhoto(index + 1);
  if (event.key === 'ArrowLeft') showPhoto(index - 1);
});
document.querySelectorAll('[data-video]').forEach(link => link.addEventListener('click', event => {
  event.preventDefault();
  const frame = document.createElement('iframe');
  frame.title = title.textContent = link.dataset.title;
  frame.src = 'https://drive.google.com/file/d/' + link.dataset.video + '/preview';
  frame.allowFullscreen = true;
  frame.allow = 'autoplay';
  const external = document.createElement('a');
  external.href = link.href;
  external.textContent = 'Open in Google Drive ↗';
  external.target = '_blank';
  external.rel = 'noopener';
  media.replaceChildren(frame);
  controls.hidden = false;
  controls.replaceChildren(external);
  viewer.showModal();
}));
viewer.querySelector('.close').onclick = () => viewer.close();
viewer.addEventListener('click', event => {
  if (event.target === viewer) viewer.close();
});
viewer.addEventListener('close', () => media.replaceChildren());

// GitHub Actions can refresh the data without rebuilding the static Pages site.
async function refreshCitations(badge) {
  const stamp = badge.querySelector('time');
  const today = new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
  if (stamp.dateTime >= today || location.protocol === 'file:') return;
  try {
    const response = await fetch(badge.dataset.source, {
      headers: {Accept:'application/vnd.github.raw+json'},
      referrerPolicy:'no-referrer'
    });
    if (!response.ok) return;
    const data = await response.text();
    const date = data.match(/^checked_at: "(\d{4}-\d{2}-\d{2})"$/m)?.[1];
    const count = data.match(/^citations: (\d+)$/m)?.[1];
    if (!date || !count || date <= stamp.dateTime || date > today) return;
    badge.querySelector('strong').textContent = count + ' citations';
    stamp.dateTime = stamp.textContent = date;
  } catch {
    // Offline or unavailable data leaves the dated, built-in snapshot intact.
  }
}
const badge = document.querySelector('.pi-citation-badge');
if (badge) {
  function checkVisibleCount() {
    if (!document.hidden) refreshCitations(badge);
  }
  document.addEventListener('visibilitychange', checkVisibleCount);
  checkVisibleCount();
}
