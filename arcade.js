import { setMusic } from './music.js';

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

function filterGames(filter) {
  for (const button of filters) button.setAttribute('aria-pressed', button.dataset.filter === filter);
  for (const card of cards) {
    const type = playable.includes(card) ? 'play' : 'preview';
    card.hidden = filter !== 'all' && type !== filter;
  }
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
  current = card;
  const launch = card.querySelector('.launch');
  gallery.style.setProperty('--accent', card.style.getPropertyValue('--accent'));
  const genre = card.querySelector('.genre');
  gallery.querySelector('.genre').textContent = launch ? genre.textContent : genre.firstChild.textContent;
  const title = card.querySelector('h3').textContent;
  gallery.querySelector('h2').textContent = title;
  play.hidden = !launch;
  play.removeAttribute('href');
  if (launch) {
    play.href = launch.href;
    play.setAttribute('aria-label', 'Play ' + title);
  }
  reroll.hidden = !random;
  gallery.querySelector('.preview-note').hidden = !!launch;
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
document.querySelector('#about-open').onclick = () => about.showModal();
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
    status.textContent = 'Audio unavailable. Check your sound settings and try again.';
    status.classList.add('error');
    setTimeout(() => status.classList.remove('error'), 4500);
  } finally {
    music.disabled = false;
  }
};
