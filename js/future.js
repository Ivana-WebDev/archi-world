// The way past the last age: a white, undrawn place with three closed doors. The worlds behind them are not built yet.
const WHISPERS = [
  'You lay your hand on it. The door is warm, as if someone on the other side had just done the same.',
  'There is no lock and no handle. Something behind it is humming, and it stops when you lean in to listen.',
  'There are footprints in the dust. All of them come out. None of them go in.',
];
const NAMES = ['The first door', 'The second door', 'The third door'], WAIT = 'It gives a hand’s width, and no more. Not yet.';

export function future({ root, cover, onOpen, onClose }) {
  const doors = root.querySelector('#doors'), whisper = root.querySelector('#whisper'), silent = whisper.innerHTML; let from = null;
  doors.innerHTML = NAMES.map((n, i) => `<button class="door" aria-pressed="false" data-i="${i}"><span class="frame"><i class="night"></i><i class="leaf"></i></span><span class="name">${n}</span></button>`).join('');
  const touch = i => { [...doors.children].forEach((d, j) => d.setAttribute('aria-pressed', i === j)); if (i < 0) { whisper.innerHTML = silent; return; } whisper.replaceChildren(...[WHISPERS[i], WAIT].map(s => Object.assign(document.createElement('span'), { textContent: s }))); };
  doors.onclick = e => { const d = e.target.closest('.door'); if (d) touch(d.getAttribute('aria-pressed') === 'true' ? -1 : +d.dataset.i); };
  const show = on => { if (on === root.classList.contains('on')) return; root.classList.toggle('on', on); root.inert = !on; cover.inert = on; if (on) { from = document.activeElement; touch(-1); root.scrollTop = 0; onOpen(); root.querySelector('h2').focus({ preventScroll: true }); } else { onClose(); from?.focus?.({ preventScroll: true }); } };
  root.querySelector('#return').onclick = () => show(false); root.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') show(false); }); root.inert = true;
  return { show, get open() { return root.classList.contains('on'); } };
}
