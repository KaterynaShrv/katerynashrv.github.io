// The current page and its local contact footer share one navigation state.
(() => {
  const nav = document.querySelector('.main-nav');
  if (!nav) return;
  const links = [...nav.querySelectorAll('[data-nav]')];
  const pageLink = links.find(link => link.classList.contains('is-active'));
  const contactLink = links.find(link => link.dataset.nav === 'contact');
  const contact = document.getElementById('contact');
  const select = selected => {
    links.forEach(link => {
      const active = link === selected;
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', link.dataset.nav === 'about' ? 'page' : 'location');
      else link.removeAttribute('aria-current');
    });
  };
  links.forEach(link => link.addEventListener('click', event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (link.getAttribute('href').startsWith('#')) select(link);
    // Native anchors retain smooth scrolling, hash links and reduced-motion support.
  }));
  if (contact && contactLink && 'IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      const entry = entries.find(item => item.target === contact);
      if (entry) select(entry.isIntersecting ? contactLink : pageLink);
    }, { rootMargin: '-15% 0px -15% 0px', threshold: 0 }).observe(contact);
  }
})();
