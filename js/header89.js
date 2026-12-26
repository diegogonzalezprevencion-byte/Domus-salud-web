(() => {
  const access = document.getElementById('accessMenu');
  const summary = access?.querySelector('summary');
  const nav = document.getElementById('mainMenu');
  const toggle = document.querySelector('.nav-toggle');
  if (!access || !summary) return;
  const close = (returnFocus = false) => {
    if (!access.open) return;
    access.open = false;
    if (returnFocus) summary.focus();
  };
  document.addEventListener('click', event => {
    if (!access.contains(event.target)) close();
  });
  document.addEventListener('focusin', event => {
    if (!access.contains(event.target)) close();
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (access.open) {
      event.preventDefault();
      close(true);
    } else if (nav?.classList.contains('open') && toggle) {
      event.preventDefault();
      nav.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.focus();
    }
  });
  access.querySelectorAll('a').forEach(link => link.addEventListener('click', () => close()));
  toggle?.addEventListener('click', () => close());
  const desktop = window.matchMedia('(min-width: 1101px)');
  desktop.addEventListener?.('change', () => {
    close();
    nav?.classList.remove('open');
    toggle?.setAttribute('aria-expanded', 'false');
  });
})();
