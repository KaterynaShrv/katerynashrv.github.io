const canvas = document.getElementById('archive-canvas');
const toggle = document.getElementById('archive-toggle');
const items = document.getElementById('archive-items');
const hint = document.getElementById('archive-hint');
const archiveItems = [...document.querySelectorAll('.archive-item')];
const archiveData = archiveItems.map(item => ({ title: item.dataset.title, image: item.querySelector('img').getAttribute('src') }));
const archiveDesktop = window.matchMedia('(min-width: 641px)');
const archivePositions = new Map();
const moveKeys = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
let activeDrag = null;
let movedCard = null;

function setArchiveOpen(open) {
  canvas.classList.toggle('is-open', open);
  toggle.setAttribute('aria-expanded', String(open));
  items.inert = !open;
  items.setAttribute('aria-hidden', String(!open));
  if (!open) {
    hint.textContent = 'A few more things I’ve made. Click to explore.';
  } else {
    hint.textContent = archiveDesktop.matches ? 'Click to view · Drag to rearrange' : 'Tap a preview to enlarge it.';
    fitArchiveCards();
  }
}
toggle.addEventListener('click', () => setArchiveOpen(toggle.getAttribute('aria-expanded') !== 'true'));

function moveArchiveCard(card, x, y) {
  const left = card.offsetLeft - card.offsetWidth / 2;
  const top = card.offsetTop - card.offsetHeight / 2;
  const margin = 12;
  const nextX = Math.max(margin - left, Math.min(x, items.clientWidth - left - card.offsetWidth - margin));
  const nextY = Math.max(margin - top, Math.min(y, items.clientHeight - top - card.offsetHeight - margin));
  archivePositions.set(card, { x: nextX, y: nextY });
  card.style.setProperty('--drag-x', `${nextX}px`);
  card.style.setProperty('--drag-y', `${nextY}px`);
}

function finishArchiveDrag(event) {
  if (!activeDrag || activeDrag.pointerId !== event.pointerId) return;
  const { card, moved } = activeDrag;
  activeDrag = null;
  card.classList.remove('is-dragging');
  movedCard = event.type === 'pointerup' && moved ? card : null;
}

canvas.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !canvas.classList.contains('is-open')) return;
  event.preventDefault();
  toggle.focus();
  setArchiveOpen(false);
});

function fitArchiveCards() {
  if (!archiveDesktop.matches || !canvas.classList.contains('is-open')) return;
  for (const [card, position] of archivePositions) moveArchiveCard(card, position.x, position.y);
}
window.addEventListener('resize', fitArchiveCards);
archiveDesktop.addEventListener('change', () => setArchiveOpen(canvas.classList.contains('is-open')));

const gallery = document.getElementById('gallery-dialog');
let currentImage = 0;
let returnFocus;
function showImage(index) {
  currentImage = (index + archiveData.length) % archiveData.length;
  const item = archiveData[currentImage];
  document.getElementById('gallery-image').src = item.image;
  document.getElementById('gallery-image').alt = item.title;
  document.getElementById('gallery-title').textContent = item.title;
  document.getElementById('gallery-position').textContent = `${currentImage + 1} / ${archiveData.length}`;
}
function openGallery(index, trigger) {
  showImage(index); returnFocus = trigger; gallery.showModal(); document.body.classList.add('has-dialog');
}
document.getElementById('gallery-previous').addEventListener('click', () => showImage(currentImage - 1));
document.getElementById('gallery-next').addEventListener('click', () => showImage(currentImage + 1));
gallery.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') { event.preventDefault(); showImage(currentImage - 1); }
  if (event.key === 'ArrowRight') { event.preventDefault(); showImage(currentImage + 1); }
});

archiveItems.forEach(item => {
  item.addEventListener('pointerdown', event => {
    movedCard = null;
    if (!archiveDesktop.matches || activeDrag || event.pointerType === 'touch' || event.button !== 0) return;
    const position = archivePositions.get(item) ?? { x: 0, y: 0 };
    activeDrag = { card: item, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, position, moved: false };
    item.setPointerCapture(event.pointerId);
  });
  item.addEventListener('pointermove', event => {
    if (activeDrag?.card !== item || activeDrag.pointerId !== event.pointerId) return;
    const dx = event.clientX - activeDrag.startX;
    const dy = event.clientY - activeDrag.startY;
    if (!activeDrag.moved && Math.hypot(dx, dy) < 6) return;
    activeDrag.moved = true;
    item.classList.add('is-dragging');
    moveArchiveCard(item, activeDrag.position.x + dx, activeDrag.position.y + dy);
  });
  item.addEventListener('pointerup', finishArchiveDrag);
  item.addEventListener('pointercancel', finishArchiveDrag);
  item.addEventListener('lostpointercapture', finishArchiveDrag);
  item.addEventListener('keydown', event => {
    if (!archiveDesktop.matches) return;
    if (event.key === 'Home') {
      event.preventDefault();
      archivePositions.delete(item);
      item.style.removeProperty('--drag-x');
      item.style.removeProperty('--drag-y');
      return;
    }
    const direction = moveKeys[event.key];
    if (!Array.isArray(direction)) return;
    event.preventDefault();
    const position = archivePositions.get(item) ?? { x: 0, y: 0 };
    const step = event.shiftKey ? 40 : 12;
    moveArchiveCard(item, position.x + direction[0] * step, position.y + direction[1] * step);
  });
  item.addEventListener('click', event => {
    if (event.detail && movedCard === item) {
      movedCard = null;
      return;
    }
    openGallery(Number(item.dataset.gallery), item);
  });
});

document.querySelectorAll('dialog').forEach(dialog => {
  dialog.querySelectorAll('[data-close-dialog]').forEach(button => button.addEventListener('click', () => dialog.close()));
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => { document.body.classList.remove('has-dialog'); returnFocus?.focus({ preventScroll: true }); });
});

const navLinks = document.querySelectorAll('[data-section]');
const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    navLinks.forEach(link => {
      const active = link.dataset.section === entry.target.id;
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'location'); else link.removeAttribute('aria-current');
    });
  });
}, { rootMargin: '-10% 0px -65% 0px', threshold: 0 });
document.querySelectorAll('#work, #contact').forEach(section => observer.observe(section));

// Recede the previous cases as the next card slides into its sticky position.
const projectStack = document.getElementById('project-stack');
const projectCards = [...projectStack.querySelectorAll('.project-card')];
const stackMedia = window.matchMedia('(min-width: 901px) and (min-height: 700px)');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let stackFrame = 0;

function updateStack() {
  stackFrame = 0;
  if (!stackMedia.matches || reducedMotion.matches) {
    projectCards.forEach(card => card.style.removeProperty('--recede'));
    return;
  }
  const rects = projectCards.map(card => card.getBoundingClientRect());
  const heights = projectCards.map(card => card.offsetHeight);
  projectCards.forEach((card, index) => {
    const top = 24 + index * 12;
    let depth = 0;
    for (let next = index + 1; next < projectCards.length; next++) {
      depth += Math.max(0, Math.min(1, (top + heights[index] - rects[next].top) / heights[index]));
    }
    card.style.setProperty('--recede', Math.min(3, depth).toFixed(3));
  });
}
function scheduleStack() {
  if (!stackFrame) stackFrame = requestAnimationFrame(updateStack);
}
window.addEventListener('scroll', scheduleStack, { passive: true });
window.addEventListener('resize', scheduleStack, { passive: true });
stackMedia.addEventListener('change', scheduleStack);
reducedMotion.addEventListener('change', scheduleStack);
scheduleStack();
