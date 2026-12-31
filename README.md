# Stupid Games for GenX

[Visit the arcade](https://stupidgamesforgenx.com/)

A static promotional site for nine games by Drucker Dataworks, Inc. Horny Alien Attack! is the first featured game, with a link to [the iPhone and iPad app](https://apps.apple.com/app/horny-alien-attack-mobile/id6849818632). Angry Monsters on a High Protein Diet is the second. Its browser version is for desktop, and [the iPhone and iPad app](https://apps.apple.com/app/monsters-on-a-protein-diet/id6853283871) is sold as Monsters on a Protein Diet. Both games are at Release 1.0, and both apps are sold in the United States and Canada. The seven Play buttons open the public games directly, including [50 Worst Dates](https://fifty-worst-dates.sdruckerfig2.chatgpt.site/). Nuke ’Em Till They Glow and Let’s Play Global Thermonuclear War are screenshot previews only. The repo contains no game builds.

## Local preview

Run `python3 -m http.server 8080 --bind 127.0.0.1` in the repo root, then visit http://127.0.0.1:8080/ in the OpenAI Browser plugin. No packages, API keys or build step are required. GitHub Pages serves the root of `main`.

## Updating a game

Each `article` in [index.html](index.html) contains the description, accent color, date and links for one game. Use the latest project update in US Eastern time. Dates are editorial snapshots based on the last project commit or published build.

1. Update the visible date and the ISO value in the same `time` element.
2. Set the screenshot link and its thumbnail, then set `data-next` for the second shot. Describe the images in the thumbnail alt text and `data-caption`. Use real game screenshots.
3. A public game has a `.launch` link. A preview has a `.preview` link to its first screenshot. Never include private build URLs, credentials or unpublished binaries. The filter and random picker derive eligibility from the launch links.
4. Set the `.status` label. Every game is an Alpha except the two featured games and anything marked Coming soon. List those exceptions in `statuses` in [check.py](check.py).
5. An `.app` panel describes the version that is live on the App Store. Check its name, city count, features and price against the listing after each app release. List its link in `stores` in [check.py](check.py).
6. Run `python3 check.py`, `node --check arcade.js` and `node --check music.js`. Exercise the galleries with arrow keys and Escape at phone and desktop widths before pushing.

[arcade.js](arcade.js) controls the dialogs, filters, random selection, narration and music switch. [music.js](music.js) synthesizes an original tune, “Past Curfew,” after the listener opts in. [style.css](style.css) includes the responsive layouts, motion preferences and local font faces.

## Narrated intros

Press the speaker beside the tagline or **Listen** beside a game title. The arcade loads one local MP3 on demand and lowers the music until the intro finishes. Playback never calls ElevenLabs.

Daniel and Lily read the [scripts](intros.json) in ElevenLabs v4. Keep the script and visible copy in sync, including the title. Bracketed directions mark pauses and deadpan delivery.

1. Preview a script for free with `python3 record.py dates`. Run `python3 record.py --help` for the other names.
2. To replace that clip, install FFmpeg and provide `ELEVENLABS_API_KEY` through the shell environment. Keep credentials outside the site directory. Run `python3 record.py dates --record` to spend ElevenLabs credits for that one clip.
3. Review the new MP3, run `python3 check.py` and test Listen, Stop and the music switch before publishing.

The Horny Alien Attack! clip was trimmed from a longer recording to match its script.

## Credits

Game screenshots come from the nine projects. The Joy of Ex suite, ECHO SIX title screen and Rapid Disassembly mission selector were captured with the OpenAI Browser plugin. The arcade illustration and lettering were generated with the built-in OpenAI image generator. See [art direction](ART.md) for the prompts. Font licenses for Jersey 10, Press Start 2P, Space Grotesk and Space Mono are included in [assets/fonts](assets/fonts).

© 2026 Drucker Dataworks, Inc.
