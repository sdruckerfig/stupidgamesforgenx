"""Validate the static catalogue without a browser or third-party libraries."""
from datetime import date
from html.parser import HTMLParser
from pathlib import Path
import json
import re

root = Path(__file__).resolve().parent
domain = 'stupidgamesforgenx.com'
home = f'https://{domain}/'
app_store = 'https://apps.apple.com/us/app/horny-alien-attack-mobile/id6849818632'
launches = {
    'Monstrous Destruction': 'https://sdruckerfig.github.io/monstrousdestruction/',
    'The Joy of Ex': 'https://the-joy-of-ex.sdruckerfig2.chatgpt.site/',
    'ECHO SIX': 'https://sdruckerfig.github.io/HelicopterEchoSix/',
    '50 Worst Dates': 'https://fifty-worst-dates.sdruckerfig2.chatgpt.site/',
    'Horny Alien Attack!': 'https://sdruckerfig.github.io/HornyAlienAttack/play/',
    'Desperate Battles': 'https://sdruckerfig.github.io/desperatebattles/play/',
    'Rapid Disassembly': 'https://rapid-disassembly.pages.dev/',
}
previews = {'Nuke ’Em Till They Glow', 'Let’s Play Global Thermonuclear War'}
# Every other game is an Alpha.
statuses = {
    'Horny Alien Attack!': 'Featured · Release 1.0',
    'Let’s Play Global Thermonuclear War': 'Coming soon',
}
# Scripts without a clip yet. Their cards have no data-intro and show no Listen button.
unrecorded = {'Monstrous Destruction': 'monstrous', 'Let’s Play Global Thermonuclear War': 'thermonuclear'}
scripts = json.loads((root / 'intros.json').read_text())


def spoken_words(text):
    text = re.sub(r'\[[^\]]+\]', '', text.lower())
    for digits, words in [('1987', 'nineteen eighty-seven'), ('50', 'fifty'), ('16', 'sixteen'), ('13', 'thirteen'), ('12', 'twelve')]:
        text = text.replace(digits, words)
    return re.sub('[^a-z0-9]', '', text)


def asset(path):
    assert (root / path).is_file() and (root / path).stat().st_size, path


class Catalog(HTMLParser):
    def __init__(self):
        super().__init__()
        self.card = None
        self.field = None
        self.games = set()
        self.intros = set()
        self.intro = None
        self.heading = ''
        self.links = set()
        self.canonical = []
        self.social = {}

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'link' and a.get('rel') == 'canonical':
            self.canonical.append(a['href'])
            return
        if tag == 'meta' and a.get('property') in ('og:url', 'og:image'):
            self.social[a['property']] = a['content']
        for name in ('href', 'src', 'data-next', 'data-intro'):
            path = a.get(name, '')
            if path.startswith('https:'):
                self.links.add(path)
            elif path and not path.startswith('#'):
                asset(path.split('?')[0])
        if tag == 'article':
            self.card = {}
            self.copy = ''
        if tag == 'img' and self.field == 'h1':
            self.heading = a['alt']
        if 'data-intro' in a:
            path = a['data-intro']
            self.intro = Path(path).stem
            assert path == f'assets/intros/{self.intro}.mp3', path
            assert self.intro in scripts and self.intro not in self.intros, path
            assert (root / path).stat().st_size > 10000, path
            self.intros.add(self.intro)
            self.copy = ''
        if tag in ('h1', 'h3', 'time', 'p'):
            self.field = tag
        if self.card is None:
            return
        if a.get('class') == 'status':
            self.field = 'status'
        if tag == 'time':
            self.card['when'] = date.fromisoformat(a['datetime'])
        if tag == 'a':
            self.card[a['class'].split()[-1]] = a['href']
            if 'data-next' in a:
                assert a['data-caption']
                self.card['next'] = a['data-next']
        if tag == 'img':
            assert a['alt']
            self.card.setdefault('thumbnail', a['src'])

    def handle_data(self, value):
        if self.field == 'p' and (self.intro or self.card):
            self.copy += value
        elif self.field in ('h3', 'time', 'status'):
            self.card[self.field] = value

    def handle_endtag(self, tag):
        if tag == 'p' and self.intro:
            title = self.card['h3'] if self.card else self.heading
            script = scripts[self.intro]['text']
            assert spoken_words(title + self.copy) == spoken_words(script), f'Check narration for {title}'
            self.intro = None
        if tag == self.field or (self.field == 'status' and tag == 'span'):
            self.field = None
        if tag != 'article':
            return
        card = self.card
        self.card = None
        title = card['h3']
        assert title not in self.games
        self.games.add(title)
        assert card['status'] == statuses.get(title, 'Alpha'), title
        assert card.get('store') == (app_store if title == 'Horny Alien Attack!' else None), title
        if title in unrecorded:
            script = scripts[unrecorded[title]]['text']
            assert spoken_words(title + self.copy) == spoken_words(script), f'Check narration for {title}'
        assert card['time'] == card['when'].strftime('Updated %b %d, %Y'), title
        paths = {card['screen'], card['next'], card['thumbnail']}
        assert len(paths) == 3 and all(p.startswith('assets/screens/') for p in paths)
        if title in previews:
            assert 'launch' not in card and card['preview'] == card['screen'], title
        else:
            assert card['launch'] == launches[title] and 'preview' not in card, title


catalog = Catalog()
catalog.feed((root / 'index.html').read_text())
assert (root / 'CNAME').read_text().strip() == domain, 'Unexpected Pages domain'
assert catalog.canonical == [home], 'Expected exactly one canonical URL'
assert catalog.social == {'og:url': home, 'og:image': home + 'assets/share.jpg'}
assert catalog.games == set(launches) | previews
assert not catalog.intros & set(unrecorded.values())
assert catalog.intros | set(unrecorded.values()) == set(scripts) and len(scripts) == len(catalog.games) + 1
assert catalog.links == {app_store, *launches.values()}
for path in re.findall(r'url\(([^)]+)\)', (root / 'style.css').read_text()):
    asset(path)
asset('assets/share.jpg')
print(f'Verified domain, social metadata, {len(catalog.games)} games, {len(launches)} public links, '
      f'{len(previews)} previews, {len(catalog.intros)} narrated intros, {len(unrecorded)} scripts to record, '
      'release labels, dates and local assets.')
