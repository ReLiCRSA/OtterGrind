# OTTER GRIND

A Street Fighter III–style arcade scroller: an otter on a skateboard jumps over and
ducks under obstacles, rides floating platforms over impassable barricades, grabs
power-ups, and races a global top-3 hi-score table.

Built with **Phaser 3** (loaded from CDN, no build step) + a tiny **Express** server
for the global leaderboard.

## Run it

```sh
npm install
npm start
# open http://localhost:3003
```

## Controls

| Action | Keyboard | Touch |
|---|---|---|
| Jump / double jump (hold = higher) | ↑ / W / Space | tap upper half |
| Duck / fast-fall | ↓ / S | hold lower half |
| Fire weapon (blaster / rocket launcher) | F / X | FIRE button (bottom-left) |
| Pick hi-score initials | type letters | tap ▲▼ spinners above/below each slot |
| Pause | P | — |
| Mute | M | — |
| Confirm / submit | Enter | buttons |

## Gameplay

- Auto-scrolling run; speed ramps with distance and round.
- Every 1,200m you advance a **round** ("ROUND 2 — SKATE!"): faster speed, tighter
  obstacle spacing, new threat mixes.
- **Obstacles:** crates & barrels (jump), hanging branches (duck), tall barricades
  (impassable on the ground — ride the log → dock platform stairs over them).
- **Power-ups:** Shield (absorbs one hit), Fish Magnet (8s), Slow-Mo (6s), Score x2 (12s).
- **Blaster (round 2+):** a gun pickup gives the otter a chrome blaster with
  **3 shots** — fire with F/X (or the on-screen FIRE button) to blast **crates
  and oil drums** apart (+50 points each); concrete barricades stop the shot
  with a spark. The otter visibly swaps to gun-wielding poses while ammo lasts.
- **Rocket launcher (round 3+):** **3 rockets** per pickup — the only weapon
  that cracks the **concrete barricades** (+100). One weapon at a time:
  picking up a rocket launcher swaps out the blaster.
- **Blast danger:** barrel blasts and rocket blasts **hurt the otter if he's
  too close** (shield absorbs one) — blast from range or jump clear. Light
  crate blasts are safe at any distance.
- **Boss fights (every 10th round):** the skating **stops**, the arena clears
  and a boss slides in on the right — **EAGLE** (round 10), **SHARK** (20),
  **WOLF** (30), then the final **ORCA** (40). The otter gets an
  **infinite-ammo blaster**; dodge the boss's projectiles by lane —
  **high** shots catch you mid-air (stay down), **medium** shots must be
  ducked under, **low** shots must be jumped — while shooting the boss down
  (health bar up top, +25 per hit, big bonus on the kill). Beat the ORCA at
  round 40 and the city erupts in **fireworks** with a **VICTORY!** banner
  before the score screen.
- **Scoring:** distance × round bonus + fish pickups.
- On crash: slow-mo tumble, synthesized crash SFX, spoken **"GAME OVER"**, then
  3-letter initials entry into the global top-3 board. Your initials are
  **remembered across runs** (until the page is refreshed), and **SKIP**
  records the run as `---` if you'd rather not enter any.

## Global leaderboard

- `GET /api/scores` → top 3 `{ initials, score, distance, date }`
- `POST /api/scores` → submits a score (validated: 3 letters or `---` for a
  skipped entry, sane score caps, per-IP throttle). Server keeps only the
  top 3 in `data/scores.json`.
- If the server is unreachable the game falls back to a local board.

## Art assets

The game ships with a full **procedural sprite engine** (`public/js/sprites.js`) —
every sprite is drawn on canvas with thick outlines and gradients, so it plays
anywhere with zero assets.

It also supports **AI-generated sprites**: drop files into
`public/assets/sprites/` using these exact names (`.webp` or `.png`) and the
game will prefer them over the procedural drawings (green-screen backgrounds
`#00FF00` are keyed out automatically):

```
otter-ride  otter-jump  otter-duck  otter-hit
otter-gun-ride  otter-gun-jump  otter-gun-duck        (blaster poses, round 2+ pickup)
otter-rocket-ride  otter-rocket-jump  otter-rocket-duck  (rocket poses, round 3+ pickup)
otter-victory                                                   (board-aloft victory pose, after the final boss)
obstacle-crate  obstacle-barrel  obstacle-branch  obstacle-barricade
platform-log  platform-dock
powerup-shield  powerup-magnet  powerup-clock  powerup-x2  powerup-gun  powerup-rocket
pickup-fish  bg-skyline  bg-trees  ground  title-art
boss-eagle  boss-shark  boss-wolf  boss-orca                   (round 10/20/30/40 bosses)
```

## Deploy publicly

It's a single Node server — deploy to any free Node host:

- **Docker Compose (recommended for a VPS):** with Docker + the Compose plugin
  installed on the server, from this folder:

  ```sh
  docker compose up -d --build
  ```

  That builds the image, runs it on **port 3003**, and keeps the leaderboard in
  a named volume (`scores`) so scores survive restarts and redeploys. Check it
  with `docker compose ps` (health status) and `curl localhost:3003/api/health`.
  Open the firewall for 3003, then play at `http://<server-ip>:3003`.

- **Render / Railway / Fly.io:** create a new app from this folder, start command
  `npm start`, it listens on `$PORT` automatically. The leaderboard file is
  intentionally **not** committed (it holds live scores) — the server creates
  it on the first submission, so attach a small persistent disk if you want
  scores to survive deploys/restarts.
- No database required; the board is one JSON file.

## Project layout

```
server.js            Express: static game + leaderboard API
data/scores.json     global top-3 scores
public/
  index.html         loads Phaser 3 from CDN
  styles.css
  js/audio.js        Web Audio synth SFX + speech-synthesis announcer
  js/sprites.js      procedural sprite engine (fallback art)
  js/otter.js        player physics: jump/duck/coyote/buffer
  js/world.js        obstacle/platform/power-up spawner + round tiers
  js/boss.js         boss roster, slide-in, three-lane projectile patterns
  js/scenes.js       Boot / Title / Game / Score scenes + config
  assets/sprites/    optional AI-generated PNGs (auto-detected)
```