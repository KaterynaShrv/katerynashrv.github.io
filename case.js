const lightbox = document.querySelector('.case-lightbox');
const fullImage = document.querySelector('#case-full-image');
const caption = document.querySelector('#case-image-caption');
let imageTrigger;
document.querySelectorAll('[data-image]').forEach(button => {
  button.addEventListener('click', () => {
    imageTrigger = button;
    fullImage.src = button.dataset.image;
    fullImage.alt = button.dataset.alt || button.querySelector('img')?.alt || button.dataset.caption;
    caption.textContent = button.dataset.caption;
    lightbox.showModal();
    document.body.classList.add('has-dialog');
  });
});
document.querySelector('.lightbox-close').addEventListener('click', () => lightbox.close());
lightbox.addEventListener('close', () => {
  document.body.classList.remove('has-dialog');
  imageTrigger?.focus({ preventScroll: true });
});
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
document.querySelectorAll('[data-flow]').forEach(gallery => {
  const track = gallery.querySelector('.flow-track');
  const screens = [...track.querySelectorAll('.flow-screen')];
  const controls = gallery.querySelector('.flow-controls');
  const previous = gallery.querySelector('.flow-previous');
  const next = gallery.querySelector('.flow-next');
  const position = gallery.querySelector('.flow-position');
  let frame = 0;

  function updateGallery() {
    frame = 0;
    const bounds = track.getBoundingClientRect();
    const visible = screens.map((screen, index) => {
      const rect = screen.getBoundingClientRect();
      const overlap = Math.min(bounds.right, rect.right) - Math.max(bounds.left, rect.left);
      return overlap > rect.width * .6 ? index : -1;
    }).filter(index => index !== -1);
    if (visible.length) {
      const first = visible[0] + 1;
      const last = visible[visible.length - 1] + 1;
      const text = first === last ? `${first} of ${screens.length}` : `${first}–${last} of ${screens.length}`;
      if (position.textContent !== text) position.textContent = text;
    }
    previous.disabled = track.scrollLeft <= 2;
    next.disabled = track.scrollWidth - track.clientWidth - track.scrollLeft <= 2;
  }
  function scheduleGallery() {
    if (!frame) frame = requestAnimationFrame(updateGallery);
  }
  function scrollGallery(direction, toEdge = false) {
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    const stride = screens[0].getBoundingClientRect().width + gap;
    const count = Math.max(1, Math.floor((track.clientWidth - 40) / stride));
    const left = toEdge ? (direction < 0 ? 0 : track.scrollWidth) : track.scrollLeft + direction * stride * count;
    track.scrollTo({ left, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
  }
  previous.addEventListener('click', () => scrollGallery(-1));
  next.addEventListener('click', () => scrollGallery(1));
  track.addEventListener('scroll', scheduleGallery, { passive: true });
  track.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault(); scrollGallery(event.key === 'ArrowLeft' ? -1 : 1);
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault(); scrollGallery(event.key === 'Home' ? -1 : 1, true);
    }
  });
  new ResizeObserver(scheduleGallery).observe(track);
  controls.hidden = false;
  updateGallery();
});

// Open mobile image strips at their midpoint without resetting a user's scroll.
document.querySelectorAll('.composition-scroll').forEach(strip => {
  const mobile = window.matchMedia('(max-width: 760px)');
  let userInteracted = false;
  const markInteraction = () => { userInteracted = true; };
  strip.addEventListener('pointerdown', markInteraction, { passive: true });
  strip.addEventListener('wheel', markInteraction, { passive: true });
  strip.addEventListener('keydown', markInteraction);
  function centerStrip() {
    if (mobile.matches && !userInteracted) {
      strip.scrollLeft = Math.max(0, (strip.scrollWidth - strip.clientWidth) / 2);
    }
  }
  new ResizeObserver(centerStrip).observe(strip);
  strip.querySelectorAll('img').forEach(img => {
    img.addEventListener('load', centerStrip, { once: true });
  });
  mobile.addEventListener('change', centerStrip);
  centerStrip();
});
