const photos = document.querySelector('.polaroids');
const track = photos.querySelector('.polaroid-track');
const group = track.querySelector('.polaroid-group');
const clone = group.cloneNode(true);
clone.dataset.clone = '';
clone.setAttribute('aria-hidden', 'true');
clone.querySelectorAll('button').forEach(button => { button.tabIndex = -1; });
clone.querySelectorAll('[id]').forEach(element => element.removeAttribute('id'));
clone.querySelectorAll('[aria-describedby]').forEach(element => element.removeAttribute('aria-describedby'));
track.append(clone);

track.querySelectorAll('.polaroid').forEach(card => {
  card.addEventListener('click', () => {
    const open = card.classList.toggle('is-revealed');
    card.setAttribute('aria-expanded', String(open));
  });
});
