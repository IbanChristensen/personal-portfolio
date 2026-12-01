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
        [{ transform: 'translateY(16px)', opacity: 0.64 }, { transform: 'translateY(0)', opacity: 1 }],
        { duration: 620, easing: 'cubic-bezier(.2,.75,.2,1)' }
      );
    }
  }, { threshold: 0.17 });
  document.querySelectorAll('.section-heading, .project-card, .case-rides').forEach(element => reveal.observe(element));
}
