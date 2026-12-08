/* The on-image divider controls the entire five-screen comparison. */
document.querySelectorAll('[data-comparison]').forEach(comparison => {
  const stage = comparison.querySelector('.evolution-stage');
  const dragger = comparison.querySelector('.evolution-dragger');
  const revealDescription = comparison.dataset.revealDescription || 'redesigned funnel';
  let dragging = false;
  let position = 50;

  function reveal(value) {
    position = Math.max(0, Math.min(100, Number(value)));
    stage.style.setProperty('--reveal', `${position}%`);
    dragger.setAttribute('aria-valuenow', position);
    dragger.setAttribute('aria-valuetext', `${Math.round(position)}% of the ${revealDescription} revealed`);
  }
  function updateFromPointer(event) {
    const bounds = stage.getBoundingClientRect();
    reveal(100 - Math.round((event.clientX - bounds.left) / bounds.width * 100));
  }
  dragger.addEventListener('keydown', event => {
    const steps = { ArrowRight: -1, ArrowUp: 1, ArrowLeft: 1, ArrowDown: -1, PageUp: 10, PageDown: -10 };
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      reveal(event.key === 'Home' ? 0 : 100);
    } else if (Object.hasOwn(steps, event.key)) {
      event.preventDefault();
      reveal(position + steps[event.key]);
    }
  });
  dragger.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    event.preventDefault();
    dragger.focus({ preventScroll: true });
    dragging = true;
    dragger.setPointerCapture(event.pointerId);
    updateFromPointer(event);
  });
  dragger.addEventListener('pointermove', event => { if (dragging) updateFromPointer(event); });
  function stopDragging() { dragging = false; }
  dragger.addEventListener('pointerup', stopDragging);
  dragger.addEventListener('pointercancel', stopDragging);
  dragger.addEventListener('lostpointercapture', stopDragging);
  reveal(position);
  const viewport = comparison.querySelector('.evolution-viewport');
  viewport.scrollLeft = Math.max(0, (stage.scrollWidth - viewport.clientWidth) / 2);
});
