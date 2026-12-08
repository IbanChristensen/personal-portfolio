const menu = document.querySelector('.menu-toggle');
const nav = document.querySelector('#site-nav');
menu.hidden = false;
const closeMenu = () => menu.setAttribute('aria-expanded', 'false');
menu.addEventListener('click', () => menu.setAttribute('aria-expanded', String(menu.getAttribute('aria-expanded') !== 'true')));
nav.addEventListener('click', event => {
  if (event.target.closest('a')) closeMenu();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menu.focus();
  }
});

const filters = document.querySelector('.filters');
if (filters) {
  filters.hidden = false;
  const buttons = [...filters.querySelectorAll('button')];
  const cards = [...document.querySelectorAll('.project-card')];
  const status = document.querySelector('#filter-status');
  filters.addEventListener('click', event => {
    const selected = event.target.closest('button[data-filter]');
    if (!selected) return;
    buttons.forEach(button => button.setAttribute('aria-pressed', String(button === selected)));
    for (const card of cards) card.hidden = selected.dataset.filter !== 'all' && selected.dataset.filter !== card.dataset.category;
    status.textContent = `${cards.filter(card => !card.hidden).length} projects shown`;
  });
}

const progress = document.querySelector('.progress');
let scheduled = false;
const updateProgress = () => {
  const available = document.documentElement.scrollHeight - innerHeight;
  progress.style.transform = `scaleX(${available > 0 ? Math.min(1, scrollY / available) : 0})`;
  scheduled = false;
};
const scheduleProgress = () => {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(updateProgress);
};
addEventListener('scroll', scheduleProgress, { passive: true });
addEventListener('resize', scheduleProgress);
new ResizeObserver(scheduleProgress).observe(document.body);
updateProgress();

const motion = matchMedia('(prefers-reduced-motion: reduce)');
if ('IntersectionObserver' in window && !motion.matches) {
  const number = new Intl.NumberFormat('en-US');
  const counter = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const element = entry.target;
      counter.unobserve(element);
      const { count, prefix, suffix } = element.dataset;
      const target = Number(count);
      let start;
      const tick = now => {
        start ??= now;
        const progress = motion.matches ? 1 : Math.min((now - start) / 850, 1);
        const value = Math.round(target * (1 - (1 - progress) ** 3));
        element.textContent = prefix + number.format(value) + suffix;
        if (progress < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }
  }, { threshold: 0.45 });
  document.querySelectorAll('[data-count]').forEach(element => counter.observe(element));

  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      reveal.unobserve(entry.target);
      entry.target.animate(
        [{ transform: 'translateY(12px)' }, { transform: 'translateY(0)' }],
        { duration: 620, easing: 'cubic-bezier(.2,.75,.2,1)' }
      );
    }
  }, { threshold: 0.17 });
  document.querySelectorAll('.section-heading, .project-card, .case-rides').forEach(element => reveal.observe(element));
}

for (const history of document.querySelectorAll('[data-ride-history]')) {
  const control = history.querySelector('.ride-tabs');
  const buttons = [...control.querySelectorAll('button')];
  const panels = [...history.querySelectorAll('[data-ride]')];
  function select(year) {
    for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.year === year));
    for (const panel of panels) panel.hidden = panel.dataset.ride !== year;
  }
  control.hidden = false;
  select(buttons[0].dataset.year);
  control.addEventListener('click', event => {
    const button = event.target.closest('[data-year]');
    if (button) select(button.dataset.year);
  });
}

if (document.querySelector('[data-gallery]') && 'HTMLDialogElement' in window) {
  const dialog = document.createElement('dialog');
  dialog.className = 'photo-viewer';
  dialog.setAttribute('aria-label', 'Full-screen photo viewer');
  dialog.innerHTML = `<button type="button" class="viewer-close" autofocus>Close photo</button>
    <button type="button" class="viewer-previous" aria-label="Previous photo">‹</button>
    <figure><img alt=""><figcaption aria-live="polite"></figcaption></figure>
    <button type="button" class="viewer-next" aria-label="Next photo">›</button>`;
  document.body.append(dialog);
  const close = dialog.querySelector('.viewer-close');
  const previous = dialog.querySelector('.viewer-previous');
  const next = dialog.querySelector('.viewer-next');
  let activePhotos = [];
  let viewerIndex = 0;
  let opener;
  function showPhoto(index) {
    viewerIndex = (index + activePhotos.length) % activePhotos.length;
    const link = activePhotos[viewerIndex];
    const image = dialog.querySelector('img');
    image.src = link.href;
    image.alt = link.querySelector('img').alt;
    dialog.querySelector('figcaption').textContent = link.closest('figure').querySelector('figcaption')?.textContent ?? '';
    previous.hidden = next.hidden = activePhotos.length < 2;
  }
  close.addEventListener('click', () => dialog.close());
  previous.addEventListener('click', () => showPhoto(viewerIndex - 1));
  next.addEventListener('click', () => showPhoto(viewerIndex + 1));
  dialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      showPhoto(viewerIndex + (event.key === 'ArrowLeft' ? -1 : 1));
    }
  });
  dialog.addEventListener('close', () => opener?.focus({ preventScroll: true }));

  for (const gallery of document.querySelectorAll('[data-gallery]')) {
    const photos = [...gallery.querySelectorAll('.gallery-image')];
    const track = gallery.querySelector('.gallery-track');
    const slides = [...track.children];
    const controls = gallery.querySelector('.gallery-controls');
    for (const [index, link] of photos.entries()) {
      link.addEventListener('click', event => {
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault();
        opener = link;
        activePhotos = photos;
        showPhoto(index);
        dialog.showModal();
      });
    }
    if (!controls) continue;
    controls.hidden = false;
    const counter = controls.querySelector('output');
    let selected = 0;
    function update(index) {
      selected = index;
      counter.value = `${index + 1} / ${slides.length}`;
    }
    function move(step) {
      const index = (selected + step + slides.length) % slides.length;
      track.scrollTo({ left: index * track.clientWidth, behavior: motion.matches ? 'instant' : 'smooth' });
      update(index);
    }
    update(0);
    track.addEventListener('scrollend', () => {
      if (track.clientWidth) {
        const index = Math.max(0, Math.min(slides.length - 1, Math.round(track.scrollLeft / track.clientWidth)));
        update(index);
        for (const [slideIndex, slide] of slides.entries()) {
          if (slideIndex !== index) slide.querySelector('video')?.pause();
        }
      }
    });
    controls.addEventListener('click', event => {
      const button = event.target.closest('[data-step]');
      if (button) move(Number(button.dataset.step));
    });
    track.addEventListener('keydown', event => {
      if (event.target === track && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
        event.preventDefault();
        move(event.key === 'ArrowLeft' ? -1 : 1);
      }
    });
  }
}
