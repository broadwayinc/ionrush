# Ion Rush

[Play on Skapi](https://ionrush.skapi.com/) · [Watch the 24-second trailer](https://ionrush.skapi.com/trailer.mp4)

![Ion Rush racing on Orbital Drift](ion-rush-og.jpg)

A browser racer using Three.js, WebGL 2 and Skapi. The server only serves the files in this folder. All live services use the public Skapi project ID in `index.html`. The app needs sign-up, anonymous login, and enough realtime capacity for up to ten position messages per second per racer. The Seoul project is configured for 1,200 messages per user per minute.

## Development

There is no build step. All of the game's own HTML, CSS and JavaScript is in `index.html`: edit it and reload the page. Serve the folder on localhost or over HTTPS. Fonts and images are separate files next to it. Skapi and Three.js load from the jsDelivr CDN; their versions are in the script tag and the import line of `index.html`. License notices are in licenses.txt.

## Play

Choose a track for solo races or pick one when hosting a multiplayer room. Best times are saved per track.

| Track | Distance | Manual jumps | Tunnels | Highlights |
| --- | --- | --- | --- | --- |
| Orbital Drift | 3.2 km | 10 | 0 | Fast open road |
| Nova Spiral | 5.3 km | 8 | 8 | Paired jumps, four launch ramps, three loops and a barrel roll |
| Ember Divide | 3.7 km | 10 | 5 | Two forks and fire jets |
| Skyfall Rapids | 3.9 km | 10 | 6 | Waterfalls and three springs to higher roads |
| Glacier Plunge | 4.8 km | 14 | 10 | Ice spirals and three jumps on a 52° descent |
| Midnight Carnival | 10.3 km | 19 | 14 | Two forks, three loops, two barrel rolls, four ramps and two springs |

Midnight Carnival ends the series with 30 blockers and 60 boost pads. Race under the Ferris wheels, dodge through Fire Alley, ride the springs to Splash Parade and take the Ice Carousel into a 54° dive. The last double loop leads to the Grand Finale.

Choose **Settings → Graphics → Extreme** for higher resolution, bloom, sky reflections on the road and ship, and twin engine trails on all six tracks. Extreme requires WebGL 2. High remains the default. Performance lowers the resolution on high-density screens.

After a solo race a pilot can submit the time to the public ranking. It asks for sign-in or a new account first (a guest session is not enough), then saves one record per pilot in a public table named `ranking_<track id>`, with the time in seconds as the `time` index. A slower time never replaces a faster one. Anyone can see the ranking without signing in. Times come from the player's browser and are not checked by the server.

The ship cruises automatically. Hold W or Up for acceleration, A/D or Left/Right to steer, S or Down to brake, and tap Space to jump. Gold chevrons mark jumps. Gold ramps launch the ship by themselves. Cyan chevrons boost speed for 2.2 seconds. Steer before a fork to choose a side. Fire and waterfalls are safe to cross. On ice, start turning and straightening out early. Avoid red barriers. Touch mode uses automatic acceleration with dedicated steering, jump and brake buttons.

For multiplayer, use different guest sessions or accounts. The host creates a room and starts once two to four pilots have all readied up. Multiplayer continues when the race menu is open. The race has a five-minute cutoff. A session that closes before finishing can appear as DNF. Solo personal bests are saved on the device.

## Architecture

The lobby uses Skapi Realtime group presence, private requests to each host and host-published rosters. Each race switches to its own group. The host schedules a start against a clock offset estimated from private round trips. Clients simulate at 120 Hz. Results use client finish times and are intended for casual play. There is no server-authoritative anti-cheat system.

During a race the pilots connect browser to browser with `connectRTC()` and its `gaming` data channel, and send their ship 30 times a second. A pair that cannot connect, or loses its channel, uses Skapi messages 10 times a second instead: a private message when there is one such rival, a group message when there are more. Pings on the same path measure the difference between the two clocks, so each page knows where a rival is now, not where it was: `predictRival` carries the last packet forward with the ship's own steering, speed and gravity, and fades out any error when the next one arrives.

Each page moves only its own ship. When two ships touch, `touchRivals` applies that page's half of the bump and repeats a short hit notice in the next packets, so the other page applies its half exactly once. Contacts are worked out in track coordinates, which is why they work in loops. Ships pass through each other for the first 1.5 seconds, for 1.8 seconds after a reset, and whenever the connection between the two is too slow (over 260 ms there and back) or quiet.

The tracks and the physics are in the track section of `index.html`. Nova Spiral is described by the `NOVA_PIECES` list: each piece sets its length, turn, slope, twist or loop, and the ramps, gaps, barriers and boosts on it. The default renderer builds geometry, materials and vehicle models in Three.js. When no WebGL 2 context can be created, a second renderer projects the track and rasterizes the same vehicle meshes using Canvas 2D.

## Hosting

Upload `index.html`, the `.woff2` fonts, the images, `trailer.mp4` and `licenses.txt` to the root of a static HTTPS host. To preview locally, use `python3 -m http.server 8080` and visit [localhost](http://localhost:8080).

For a separate deployment, create your own Skapi project, enable account sign-up and anonymous login, and replace the public project ID in `index.html` (`new Skapi(...)`). Update the canonical URL and social metadata in the same file. The included client connects to the live Ion Rush service by default. No account credentials, user records or backend exports are needed to run this project.

## Artwork and trailer

- `artwork/` contains the full-resolution menu, sky background and share artwork.
- `promo/Ion-Rush.mp4` is the higher-quality trailer. The smaller `trailer.mp4` plays from the main menu.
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
