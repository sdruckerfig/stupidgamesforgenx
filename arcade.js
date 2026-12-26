import { duckMusic, setMusic } from './music.js?v=release1';

const cards = [...document.querySelectorAll('article')];
const playable = cards.filter(card => card.querySelector('.launch'));
const status = document.querySelector('#result');
const filters = document.querySelectorAll('[data-filter]');
const gallery = document.querySelector('#gallery');
const about = document.querySelector('#about');
const picture = gallery.querySelector('figure img');
const caption = gallery.querySelector('figcaption');
const counter = gallery.querySelector('.counter');
const reroll = gallery.querySelector('.reroll');
const play = gallery.querySelector('.launch');
const music = document.querySelector('#music');

function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const use = document.createElementNS(svg.namespaceURI, 'use');
  use.setAttribute('href', '#' + name);
  svg.setAttribute('aria-hidden', 'true');
  svg.append(use);
  return svg;
}

let errorTimer;
function audioError(message) {
  clearTimeout(errorTimer);
  status.textContent = message;
  status.classList.add('error');
  errorTimer = setTimeout(() => status.classList.remove('error'), 4500);
}

let narration;

function showPlayback(button, active) {
  const title = button.parentElement.querySelector('h3')?.textContent ?? 'the arcade';
  const label = (active ? 'Stop ' : 'Listen to ') + title + ' intro';
  button.setAttribute('aria-label', label);
  button.title = label;
  button.classList.toggle('reading', active);
  button.style.removeProperty('--progress');
  const text = document.createElement('span');
  text.textContent = active ? 'Stop' : 'Listen';
  button.replaceChildren(icon(active ? 'stop' : 'speaker'), text);
}

function stopIntro() {
  if (!narration) return;
  const { audio, button } = narration;
  narration = undefined;
  audio.pause();
  audio.removeAttribute('src');
  audio.load();
  showPlayback(button, false);
  duckMusic(false);
}

function toggleIntro(button, src) {
  const stopping = narration?.button === button;
  stopIntro();
  if (stopping) return;

  // Each playback owns its events. An interrupted request may reject after
  // the listener has already started a different intro.
  const audio = new Audio();
  narration = { button, audio };
  status.classList.remove('error');
  showPlayback(button, true);
  duckMusic(true);
  const fail = () => {
    if (narration?.audio !== audio) return;
    stopIntro();
    audioError('Couldn’t play this intro. Tap the speaker to retry.');
  };
  audio.onerror = fail;
  audio.onended = () => {
    if (narration?.audio === audio) stopIntro();
  };
  audio.ontimeupdate = () => {
    if (narration?.audio === audio && audio.duration) {
      button.style.setProperty('--progress', audio.currentTime / audio.duration);
    }
  };
  audio.src = src;
  audio.play().catch(fail);
}

for (const intro of document.querySelectorAll('[data-intro]')) {
  const button = document.createElement('button');
  button.className = 'listen';
  intro.append(button);
  showPlayback(button, false);
  button.onclick = () => toggleIntro(button, intro.dataset.intro);
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopIntro();
});
window.addEventListener('pagehide', stopIntro);

function filterGames(filter) {
  for (const button of filters) button.setAttribute('aria-pressed', button.dataset.filter === filter);
  for (const card of cards) {
    const type = playable.includes(card) ? 'play' : 'preview';
    card.hidden = filter !== 'all' && type !== filter;
  }
  if (narration?.button.closest('article[hidden]')) stopIntro();
  status.classList.remove('error');
  const count = cards.filter(card => !card.hidden).length;
  status.textContent = count + (count === 1 ? ' game shown' : ' games shown');
}

for (const button of filters) button.onclick = () => filterGames(button.dataset.filter);
for (const link of document.querySelectorAll('a[href="#games"]')) link.onclick = () => filterGames('all');

let current;
let index;

function showFrame(frame) {
  const screen = current.querySelector('.screen');
  const first = [screen.href, screen.querySelector('img').alt];
  const second = [screen.dataset.next, screen.dataset.caption];
  const frames = [first, second];
  index = (frame + frames.length) % frames.length;
  const [src, description] = frames[index];
  picture.parentElement.classList.add('busy');
  caption.textContent = description;
  picture.src = src;
  counter.textContent = (index + 1) + ' / ' + frames.length;
}

picture.onload = () => picture.parentElement.classList.remove('busy');
picture.onerror = () => {
  picture.parentElement.classList.remove('busy');
  caption.textContent = 'This picture didn’t load. Try the other screenshot.';
};

function openGallery(card, random = false) {
  stopIntro();
  current = card;
  const launch = card.querySelector('.launch');
  gallery.style.setProperty('--accent', card.style.getPropertyValue('--accent'));
  const genre = card.querySelector('.genre');
  const release = card.querySelector('.status').textContent;
  gallery.querySelector('.genre').textContent = release + ' · ' + genre.textContent;
  const title = card.querySelector('h3').textContent;
  gallery.querySelector('h2').textContent = title;
  play.hidden = !launch;
  play.removeAttribute('href');
  if (launch) {
    play.href = launch.href;
    play.setAttribute('aria-label', 'Play ' + title);
  }
  reroll.hidden = !random;
  const note = gallery.querySelector('.preview-note');
  note.hidden = !!launch;
  note.textContent = release === 'Coming soon' ? release : 'Preview only';
  showFrame(0);
  if (!gallery.open) gallery.showModal();
}

for (const card of cards) {
  card.querySelector('.screen').append(icon('expand'));
  for (const link of card.querySelectorAll('.screen, .preview')) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.onclick = event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      openGallery(card);
    };
  }
}
for (const link of document.querySelectorAll('.launch')) link.prepend(icon('play'));

function surprise() {
  const choices = playable.filter(card => card !== current);
  openGallery(choices[Math.floor(Math.random() * choices.length)], true);
}
reroll.onclick = surprise;
document.querySelector('#random').onclick = surprise;
gallery.querySelector('.prev').onclick = () => showFrame(index - 1);
gallery.querySelector('.next').onclick = () => showFrame(index + 1);
gallery.onkeydown = event => {
  if (event.key === 'ArrowLeft') showFrame(index - 1);
  if (event.key === 'ArrowRight') showFrame(index + 1);
};
document.querySelector('#about-open').onclick = () => {
  stopIntro();
  about.showModal();
};
for (const dialog of [gallery, about]) {
  for (const button of dialog.querySelectorAll('.close, .close-about')) button.onclick = () => dialog.close();
  dialog.onclick = event => {
    if (event.target !== dialog) return;
    const box = dialog.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) dialog.close();
  };
}

music.onclick = async () => {
  const enabled = music.getAttribute('aria-pressed') !== 'true';
  music.disabled = true;
  try {
    await setMusic(enabled);
    music.setAttribute('aria-pressed', enabled);
    music.querySelector('b').textContent = enabled ? 'On' : 'Off';
  } catch {
    audioError('Audio unavailable. Check your sound settings and try again.');
  } finally {
    music.disabled = false;
  }
};
