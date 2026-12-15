# Ion Rush

[Play on Skapi](https://ionrush.skapi.com/) · [Watch the 24-second trailer](https://ionrush.skapi.com/trailer.mp4)

![Ion Rush racing on Orbital Drift](ion-rush-og.jpg)

A browser racer using Three.js, WebGL 2 and Skapi. The server only serves files in dist. All live services use the public Skapi project ID in src/main.js. The app needs sign-up, anonymous login, and enough realtime capacity for up to ten position messages per second per racer. The Seoul project is configured for 1,200 messages per user per minute.

## Development

Use Node.js 22 or later. Install with `npm ci`, run `npm test` and rebuild the bundle with `npm run bundle`. Serve dist on localhost or over HTTPS. The artwork, CSS and HTML in dist are source assets, so keep them in place when rebuilding. The bundle command writes the game code into the `<script type="module" data-bundle>` block of `dist/index.html` and leaves the rest of the page unchanged. Fonts are served with the game. Skapi and Three.js load from the jsDelivr CDN and are not copied into the page, so the version in the Skapi script tag of `index.html` should match package.json. License notices are in dist/licenses.txt.

## Play

The ship cruises automatically. Hold W or Up for acceleration, A/D or Left/Right to steer, S or Down to brake, and tap Space to jump. Gold chevrons mark jumps. Cyan chevrons boost speed. Avoid red barriers. Touch mode uses automatic acceleration with dedicated steering, jump and brake buttons.

For multiplayer, use different guest sessions or accounts. The host creates a room and starts once two to four pilots have all readied up. Multiplayer continues when the race menu is open. The race has a five-minute cutoff. A session that closes before finishing can appear as DNF. Solo personal bests are saved on the device.

## Architecture

The lobby uses Skapi Realtime group presence, private requests to each host and host-published rosters. Each race switches to its own group. The host schedules a start against a clock offset estimated from private round trips. Clients simulate at 120 Hz, send snapshots at roughly 9 Hz, and smooth remote poses between messages. Results use client finish times and are intended for casual play. There is no server-authoritative anti-cheat system.

The course and physics are in src/track.js. The default renderer in src/graphics.js builds geometry, materials and vehicle models in Three.js. When no WebGL 2 context can be created, src/software.js projects the track and rasterizes the same vehicle meshes using Canvas 2D.

## Hosting

The checked-in `dist/` directory contains the playable build, including the trailer and social preview. `index.html` holds all of the game's own HTML, CSS and JavaScript; only the fonts, images and trailer are separate files. Upload its contents to the root of a static HTTPS host. To preview locally, use `python3 -m http.server 8080 --directory dist` and visit [localhost](http://localhost:8080).

For a separate deployment, create your own Skapi project, enable account sign-up and anonymous login, and replace the public project ID in `src/main.js` before rebuilding. Update the canonical URL and social metadata in `dist/index.html`. The included client connects to the live Ion Rush service by default. No account credentials, user records or backend exports are needed to run this project.

## Artwork and trailer

- `artwork/` contains the full-resolution menu, sky background and share artwork.
- `promo/Ion-Rush.mp4` is the higher-quality trailer. The smaller version in `dist/` plays from the main menu.
- `promo/` includes the offline renderer, a snapshot of the course and vehicle code, logo, fonts and soundtrack generator. The trailer uses a scripted rival replay. The online game uses live player positions.

To render a new trailer, use Bash, Node.js, Python 3 and FFmpeg with libx264 and AAC. The following commands replace both video files. A full rendering pass is optional when running the game.

```sh
cd promo
npm ci
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install -r requirements.txt
bash render.sh
```

Run `node film.mjs --test` from the same directory to generate still frames. If you change the game URL, also edit the end card in `promo/film.mjs`. Third-party font and game license notices are in [licenses.txt](licenses.txt).
