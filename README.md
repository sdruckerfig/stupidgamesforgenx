# Stupid Games for GenX

[Visit the arcade](https://stupidgamesforgenx.com/)

A static promotional site for seven games by Lazy Dad Partners LLC. The five Play buttons open the public games directly. Nuke ’Em Till They Glow and Dating Simulator are screenshot previews only. The repo contains no game builds.

## Local preview

Run `python3 -m http.server 8080 --bind 127.0.0.1` in the repo root, then visit http://127.0.0.1:8080/ in the OpenAI Browser plugin. No packages, API keys or build step are required. GitHub Pages serves the root of `main`.

## Updating a game

Each `article` in [index.html](index.html) contains the description, accent color, date and links for one game. Use the latest project update in US Eastern time. Dates are editorial snapshots, based on the last project commit or, for Dating Simulator, the latest packaged build. They do not claim a deployment date.

1. Update the visible date and the ISO value in the same `time` element.
2. Set the screenshot link and its thumbnail, then set `data-next` for the second shot. Describe the images in the thumbnail alt text and `data-caption`. Use real game screenshots.
3. A public game has a `.launch` link. A preview has a `.preview` link to its first screenshot. Never include private build URLs, credentials or unpublished binaries. The filter and random picker derive eligibility from the launch links.
4. Run `python3 check.py`, `node --check arcade.js` and `node --check music.js`. Exercise the galleries with arrow keys and Escape at phone and desktop widths before pushing.

[arcade.js](arcade.js) controls the dialogs, filters, random selection and music switch. [music.js](music.js) synthesizes an original tune, “Past Curfew,” after the listener opts in. [style.css](style.css) includes the responsive layouts, motion preferences and local font faces.

## Credits

Game screenshots come from the seven projects. The Joy of Ex suite, ECHO SIX title screen and Rapid Disassembly mission selector were captured with the OpenAI Browser plugin. The arcade illustration and lettering were generated with the built-in OpenAI image generator. See [art direction](ART.md) for the prompts. Font licenses for Jersey 10, Press Start 2P, Space Grotesk and Space Mono are included in [assets/fonts](assets/fonts).

© 2026 Lazy Dad Partners LLC
