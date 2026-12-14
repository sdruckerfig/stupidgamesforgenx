"""Validate the static catalogue without a browser or third-party libraries."""
from datetime import date
from html.parser import HTMLParser
from pathlib import Path
import re

root = Path(__file__).resolve().parent
domain = 'stupidgamesforgenx.com'
home = f'https://{domain}/'
launches = {
    'The Joy of Ex': 'https://the-joy-of-ex.sdruckerfig2.chatgpt.site/',
    'ECHO SIX': 'https://sdruckerfig.github.io/HelicopterEchoSix/',
    '50 Worst Dates': 'https://fifty-worst-dates.sdruckerfig2.chatgpt.site/',
    'Dusk Vector': 'https://sdruckerfig.github.io/DuskVector/play/',
    'Desperate Battles': 'https://sdruckerfig.github.io/desperatebattles/play/',
    'Rapid Disassembly': 'https://rapid-disassembly.pages.dev/',
}
previews = {'Nuke ’Em Till They Glow'}


def asset(path):
    assert (root / path).is_file() and (root / path).stat().st_size, path


class Catalog(HTMLParser):
    def __init__(self):
        super().__init__()
        self.card = None
        self.field = None
        self.games = set()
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
        for name in ('href', 'src', 'data-next'):
            path = a.get(name, '')
            if path.startswith('https:'):
                self.links.add(path)
            elif path and not path.startswith('#'):
                asset(path)
        if tag == 'article':
            self.card = {}
        if self.card is None:
            return
        if tag == 'time':
            self.card['when'] = date.fromisoformat(a['datetime'])
        if tag in ('h3', 'time'):
            self.field = tag
        if tag == 'a':
            self.card[a['class'].split()[-1]] = a['href']
            if 'data-next' in a:
                assert a['data-caption']
                self.card['next'] = a['data-next']
        if tag == 'img':
            assert a['alt']
            self.card['thumbnail'] = a['src']

    def handle_data(self, value):
        if self.field:
            self.card[self.field] = value

    def handle_endtag(self, tag):
        if tag == self.field:
            self.field = None
        if tag != 'article':
            return
        card = self.card
        self.card = None
        title = card['h3']
        assert title not in self.games
        self.games.add(title)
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
assert catalog.links == set(launches.values())
for path in re.findall(r'url\(([^)]+)\)', (root / 'style.css').read_text()):
    asset(path)
asset('assets/share.jpg')
print(f'Verified domain, social metadata, {len(catalog.games)} games, {len(launches)} public links, '
      f'{len(previews)} preview, dates and local assets.')
