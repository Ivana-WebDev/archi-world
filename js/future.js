// The way past the last age: a white, undrawn place with four doors. A door opens onto its world in FUTURES (js/styles/index.js), and stays shut for as long as there is none.
const CLOSED = [
  'You lay your hand on it. The door is warm, as if someone on the other side had just done the same.',
  'There is no lock and no handle. Something behind it is humming, and it stops when you lean in to listen.',
  'There are footprints in the dust. All of them come out. None of them go in.',
  'Someone has counted the doors in chalk on the wall, and has stopped at three. The chalk is still fresh.',
];
// What an open door lets through. The world is named only once it has been touched.
const OPEN = { conformism: 'It opens at once, as doors in shops do. Warm air, a jingle, and a grey light that comes from nowhere. Someone has written on the frame: “Mind the bench.”', biotech: 'There is no handle, only a warm hollow where a hand fits. You smell rain, and hear bees and far away a flute. Then the door does not open. It unfolds.', planetarism: 'It opens before you touch it, as if it had been expecting you. Cool, clean air, and many voices, all of them calm. Far off an engine is being tested, and everyone has stopped to listen.', reconstructivism: 'It is heavy, and someone has mended it with a different wood. Behind it you hear hammers, a great many of them, and one voice counting. A little dust comes through, and then a smell of soup.' };
const NAMES = ['The first door', 'The second door', 'The third door', 'The fourth door'], WAIT = 'It gives a hand’s width, and no more. Not yet.';

// The pictures behind the doors are fetched on the way there, not with the menu.
export function future({ root, cover, worlds, here, onOpen, onClose, onEnter, onReturn }) {
  const doors = root.querySelector('#doors'), stay = root.querySelector('#stay'), whisper = root.querySelector('#whisper'), silent = whisper.innerHTML, span = textContent => Object.assign(document.createElement('span'), { textContent }); let from = null;
  doors.innerHTML = NAMES.map((n, i) => { const w = worlds[i]; return `<button class="door${w ? ' opens' : ''}" aria-pressed="false" data-i="${i}"><span class="frame"><i class="night${w ? ' world' : ''}"${w ? ` data-world="${w.id}"` : ''}></i><i class="leaf"></i></span><span class="name">${n}</span></button>`; }).join('');
  const load = () => { for (const n of doors.querySelectorAll('[data-world]')) n.style.backgroundImage ||= `url(thumbs/${n.dataset.world}.webp)`; };
  const touch = i => {
    [...doors.children].forEach((d, j) => { d.setAttribute('aria-pressed', i === j); d.lastElementChild.textContent = i === j && worlds[j] ? worlds[j].name : NAMES[j]; }); if (i < 0) { whisper.innerHTML = silent; return; }
    const w = worlds[i]; if (!w) return whisper.replaceChildren(span(CLOSED[i]), span(WAIT)); const go = Object.assign(document.createElement('button'), { textContent: 'Step through', id: 'through' }); go.onclick = () => { show(false); onEnter(w.id); }; whisper.replaceChildren(span(OPEN[w.id]), span(w.years), go); go.scrollIntoView({ block: 'nearest' });
  };
  doors.onclick = e => { const d = e.target.closest('.door'); if (d) touch(d.getAttribute('aria-pressed') === 'true' ? -1 : +d.dataset.i); };
  const show = on => { if (on === root.classList.contains('on')) return; root.classList.toggle('on', on); root.inert = !on; cover.inert = on; if (on) { load(); from = document.activeElement; const at = here(); stay.hidden = !at; stay.textContent = at ? 'Back to ' + at : ''; touch(-1); root.scrollTop = 0; onOpen(); root.querySelector('h2').focus({ preventScroll: true }); } else { onClose(); from?.focus?.({ preventScroll: true }); } };
  root.querySelector('#return').onclick = () => { show(false); onReturn(); }; stay.onclick = () => show(false); root.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') show(false); }); root.inert = true;
  return { show, load, get open() { return root.classList.contains('on'); } };
}
