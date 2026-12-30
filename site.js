(() => {
  const nav = document.querySelector('nav');
  const toggle = nav.querySelector('.menu');
  const open = () => toggle.getAttribute('aria-expanded') === 'true';
  const setMenu = visible => toggle.setAttribute('aria-expanded', String(visible));

  toggle.addEventListener('click', () => setMenu(!open()));
  document.addEventListener('click', event => {
    if (open() && (!nav.contains(event.target) || event.target.closest('a'))) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && open()) {
      setMenu(false);
      toggle.focus();
    }
  });
  nav.addEventListener('focusout', event => {
    if (event.relatedTarget && !nav.contains(event.relatedTarget)) setMenu(false);
  });
  window.matchMedia('(max-width: 720px)').addEventListener('change', () => setMenu(false));
  window.addEventListener('pageshow', () => setMenu(false));
  document.querySelector('[data-year]').textContent = new Date().getFullYear();

  // Elements remain visible when scripts or motion effects are disabled.
  if (!window.IntersectionObserver || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const enter = new IntersectionObserver((entries, observer) => {
    for (const {target, isIntersecting} of entries) {
      if (isIntersecting) {
        observer.unobserve(target);
        target.classList.add('entering');
      }
    }
  }, {threshold: .12});
  document.querySelectorAll('[data-reveal]').forEach(el => enter.observe(el));
})();
