# Super Hell

[**Play Super Hell in your browser**](https://fyi.sh/)

The pager went off. Again. It’s day 61 of an incident, and someone just said “we have a WAF for that.”

[![Super Hell title screen with Neo surrounded by security excuses](card.png)](https://fyi.sh/)

Super Hell is a side-scrolling platformer about incident response. Pick Neo or Trinity, jump on bad security advice, and collect logs. Every 15 logs fires a detection that can take out nearby threats. Coffee lets you take a hit. Approved PTO makes you untouchable for ten seconds.

World 1 takes you from **Day 61** through **Red Team**, **The Subnet**, and **The Cloud** to **Production**, where it’s Friday at 16:58 and someone just deployed.

**World 2 starts with 2-1, Wrong Channel.** Follow three leads through a Windows IRC client. Read the highlighted chat, jump onto the matching pipe, and press down. A wrong lead sends you back to #help with your evidence intact. Pipe labels shuffle each time you start a new case.

| Level | What to watch for |
| --- | --- |
| 2-2 · Dial-Up Disaster | Green platforms turn orange when the phone rings. Reach solid ground before the connection drops. |
| 2-3 · Reply All | Stomp envelopes to delete them. A side collision sends two copies out and then back at you. |
| 2-4 · Windows Update | Reach the uplink in 40 seconds. The progress bar hangs at 99%, but the clock keeps ticking. |
| 2-5 · End Task | Land three stomps or six EDR hits on AutoSave to unlock End Task. Cross the bridge and press the switch. |

## Controls

| Action | Keyboard |
| --- | --- |
| Move | ← / → or A / D |
| Jump | Space, ↑ or W · hold to jump higher |
| Run | Shift or X |
| Throw an isolation packet with EDR | X |
| Enter a tunnel | ↓ or S |
| Pause or resume | P or Esc |
| Mute or unmute | M |

On a phone, drag with your left thumb to move. Drag farther to run or down to enter a tunnel. Tap with your right thumb to jump, or hold for more height. The Throw button appears when you pick up EDR.

## High scores

Open **Scores** on the title screen for the global top ten. After a level or a game over, choose **Post score** to claim a public ID of one to four letters. Each ID keeps its highest cumulative score, character and level. Case doesn’t matter.

The browser remembers a private recovery code. Open **Scores → Show recovery code** and save a copy. On another device, post with the same ID and enter the code when prompted. Anyone with this code or access to that browser profile can use your ID. Use **Forget on device** before leaving a shared computer. There’s no email reset.

The server checks ID ownership and validates submissions. Scores come from the game client, so the board is for friendly competition.

## Run locally

Open `index.html` in a WebGL-capable browser. There’s no build step or package install. You can also serve the directory with Python 3.

```sh
python3 -m http.server 8341 --bind 127.0.0.1
```

Open [127.0.0.1:8341](http://127.0.0.1:8341/). The game works offline with fallback fonts. When online, it loads Jersey 10 and VT323 from Google Fonts.

For the optional score service, use Wrangler with a local D1 database. Run these commands from the project root and open the local URL Wrangler prints.

```sh
wrangler d1 execute super-hell-scores --local --file schema.sql
wrangler pages dev . --ip 127.0.0.1
```

The map and API tests use Node.js 22.13 or later. Run `node --test tests/*.test.mjs`.

## Change the game

| File | What lives there |
| --- | --- |
| [index.html](index.html) | Menus, HUD, field guide, and touch controls |
| [js/level.js](js/level.js) | Level layouts, enemy quotes, billboards, and incident logs |
| [js/scores.js](js/scores.js) | Score dialog and ID recovery |
| [functions/api/scores.js](functions/api/scores.js) | Cloudflare Pages Function for the leaderboard and ID claims |
| [js/art.js](js/art.js) | ASCII pixel art and voxel meshes for both responders, enemies, and items |
| [js/audio.js](js/audio.js) | Original music and sound effects synthesized with Web Audio |
| [js/game.js](js/game.js) | Movement, collisions, power-ups, camera, and boss encounters |

## Deployment

The Pages Function uses the `SCORES` D1 binding in `wrangler.toml`. For a separate deployment, create your own database, update the project and database settings, and initialize it with [schema.sql](schema.sql).

Run `./deploy.sh --dry-run` to check the packaged script paths locally. The script hashes JavaScript filenames to keep cached copies in sync with the HTML.

Running `./deploy.sh` without the flag publishes to the production Cloudflare Pages project for [fyi.sh](https://fyi.sh/). It requires Wrangler and access to that project.

## License

Super Hell is licensed under the [Apache License 2.0](LICENSE).

The bundled [Three.js r159](https://github.com/mrdoob/three.js/tree/r159) renderer is covered by its [MIT license](vendor/three.LICENSE).
