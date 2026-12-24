/* ============================================================
 * Otter Grind — scenes: Boot, Title, Game, Score + game config.
 * ============================================================ */

const FONT = 'Anton, Impact, "Arial Black", sans-serif';

/* AI-generated sprite manifest. If these images exist they are used
 * (green-screen keyed); otherwise sprites.js draws them procedurally. */
const ASSETS = {
  otterRide: 'otter-ride.webp',
  otterJump: 'otter-jump.webp',
  otterDuck: 'otter-duck.webp',
  otterHit: 'otter-hit.webp',
  otterGunRide: 'otter-gun-ride.webp',
  otterGunJump: 'otter-gun-jump.webp',
  otterGunDuck: 'otter-gun-duck.webp',
  otterRocketRide: 'otter-rocket-ride.webp',
  otterRocketJump: 'otter-rocket-jump.webp',
  otterRocketDuck: 'otter-rocket-duck.webp',
  otterVictory: 'otter-victory.webp',
  crate: 'obstacle-crate.webp',
  barrel: 'obstacle-barrel.webp',
  branch: 'obstacle-branch.webp',
  barricade: 'obstacle-barricade.webp',
  platLog: 'platform-log.webp',
  platDock: 'platform-dock.webp',
  puShield: 'powerup-shield.webp',
  puMagnet: 'powerup-magnet.webp',
  puClock: 'powerup-clock.webp',
  puX2: 'powerup-x2.webp',
  puGun: 'powerup-gun.webp',
  puRocket: 'powerup-rocket.webp',
  fish: 'pickup-fish.webp',
  bossEagle: 'boss-eagle.webp',
  bossShark: 'boss-shark.webp',
  bossWolf: 'boss-wolf.webp',
  bossOrca: 'boss-orca.webp',
  skyline: 'bg-skyline.webp',
  trees: 'bg-trees.webp',
  ground: 'ground.webp',
  titleArt: 'title-art.webp',
};
const KEYED = Object.keys(ASSETS).filter((k) => k !== 'ground' && k !== 'titleArt');

/* ---------- green-screen keying + auto-crop (for AI PNGs) ---------- */
function keyAndCrop(scene, key) {
  const tex = scene.textures.get(key);
  const src = tex.getSourceImage();
  const w = src.width, h = src.height;
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(src, 0, 0);
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  let minX = w, minY = h, maxX = -1, maxY = -1;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    const mx = Math.max(r, b);
    // bright saturated green background -> transparent. AI backgrounds sit at
    // green-dominance ~0.7-0.95; leaf/plant greens stay below ~0.45, safe.
    if (g > 140 && g > mx * 1.4) {
      const dom = (g - mx) / 255;
      let alpha = 1;
      if (dom >= 0.62) alpha = 0;
      else if (dom <= 0.45) alpha = 1;
      else alpha = (0.62 - dom) / 0.17;
      if (alpha === 0) { d[i + 3] = 0; continue; }
      if (alpha < 1) {
        d[i + 3] = Math.round(d[i + 3] * alpha);
        d[i + 1] = Math.round(mx + (g - mx) * 0.2); // despill edge green
      }
    }
    if (d[i + 3] > 10) {
      const idx = i / 4, px = idx % w, py = (idx / w) | 0;
      if (px < minX) minX = px;
      if (px > maxX) maxX = px;
      if (py < minY) minY = py;
      if (py > maxY) maxY = py;
    }
  }
  // Edge despill: opaque pixels touching a keyed (transparent) region that
  // still carry a green tint get their green pulled toward the weaker channel.
  // Only border pixels are touched, so leaf interiors keep their color.
  const alphaMap = new Uint8Array(w * h);
  for (let p = 0; p < w * h; p++) alphaMap[p] = d[p * 4 + 3];
  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) {
      const p = py * w + px;
      if (alphaMap[p] === 0) continue;
      let nearHole = false;
      for (let oy = -1; oy <= 1 && !nearHole; oy++) {
        for (let ox = -1; ox <= 1; ox++) {
          const nx = px + ox, ny = py + oy;
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
          if (alphaMap[ny * w + nx] === 0) { nearHole = true; break; }
        }
      }
      if (!nearHole) continue;
      const i = p * 4;
      const r = d[i], g = d[i + 1], b = d[i + 2];
      const mx = Math.max(r, b);
      if (g > 120 && g > mx * 1.25) d[i + 1] = Math.round(mx + (g - mx) * 0.25);
    }
  }
  // write the keyed/despilled pixels back — without this the crop keeps green
  ctx.putImageData(img, 0, 0);
  if (maxX < 0) return; // everything keyed out — leave untouched
  const cw = maxX - minX + 1, ch = maxY - minY + 1;
  const out = document.createElement('canvas');
  out.width = cw; out.height = ch;
  out.getContext('2d').drawImage(canvas, minX, minY, cw, ch, 0, 0, cw, ch);
  scene.textures.remove(key);
  scene.textures.addCanvas(key, out);
}

function makeCircle(scene, key, color, r) {
  if (scene.textures.exists(key)) return;
  const g = scene.make.graphics({ add: false });
  g.fillStyle(color, 1);
  g.fillCircle(r, r, r);
  g.generateTexture(key, r * 2, r * 2);
  g.destroy();
}

/* ---------- blaster fx (procedural — always available, no AI asset) ---------- */
function makeBolt(scene, key) {
  if (scene.textures.exists(key)) return;
  const c = document.createElement('canvas');
  c.width = 34; c.height = 14;
  const x = c.getContext('2d');
  // orange glow trail fading to the tail
  const grad = x.createLinearGradient(0, 0, 34, 0);
  grad.addColorStop(0, 'rgba(255,120,40,0)');
  grad.addColorStop(0.55, 'rgba(255,150,60,0.85)');
  grad.addColorStop(1, 'rgba(255,220,120,1)');
  x.fillStyle = grad;
  x.beginPath();
  x.ellipse(17, 7, 17, 6, 0, 0, Math.PI * 2);
  x.fill();
  // white-hot head
  x.fillStyle = '#fff6e0';
  x.beginPath();
  x.ellipse(25, 7, 8, 3.4, 0, 0, Math.PI * 2);
  x.fill();
  scene.textures.addCanvas(key, c);
}

function makeFlash(scene, key) {
  if (scene.textures.exists(key)) return;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  const grad = x.createRadialGradient(32, 32, 2, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,230,1)');
  grad.addColorStop(0.35, 'rgba(255,190,80,0.9)');
  grad.addColorStop(1, 'rgba(255,110,30,0)');
  x.fillStyle = grad;
  x.fillRect(0, 0, 64, 64);
  scene.textures.addCanvas(key, c);
}

/* rocket projectile: olive tube, red nose, fin, exhaust flare */
function makeRocket(scene, key) {
  if (scene.textures.exists(key)) return;
  const c = document.createElement('canvas');
  c.width = 44; c.height = 18;
  const x = c.getContext('2d');
  // exhaust flare trailing left
  const grad = x.createLinearGradient(0, 0, 16, 0);
  grad.addColorStop(0, 'rgba(255,120,40,0)');
  grad.addColorStop(1, 'rgba(255,200,80,0.95)');
  x.fillStyle = grad;
  x.beginPath(); x.ellipse(8, 9, 9, 5, 0, 0, Math.PI * 2); x.fill();
  // body
  x.fillStyle = '#8a93a5';
  x.beginPath();
  x.moveTo(12, 4); x.lineTo(32, 4);
  x.quadraticCurveTo(42, 9, 32, 14); x.lineTo(12, 14);
  x.closePath(); x.fill();
  // red warhead nose
  x.fillStyle = '#ff5533';
  x.beginPath();
  x.moveTo(30, 4); x.quadraticCurveTo(43, 9, 30, 14);
  x.closePath(); x.fill();
  // fins
  x.fillStyle = '#5a6070';
  x.beginPath(); x.moveTo(12, 4); x.lineTo(18, 0); x.lineTo(22, 4); x.closePath(); x.fill();
  x.beginPath(); x.moveTo(12, 14); x.lineTo(18, 18); x.lineTo(22, 14); x.closePath(); x.fill();
  scene.textures.addCanvas(key, c);
}

/* ---------- leaderboard client ---------- */
// initials from the last submission this page session — prefilled into the
// next run so they need not be re-entered until the page is refreshed
let savedInitials = null;

const LocalBoard = {
  KEY: 'otter-grind-scores',
  get() {
    try { return JSON.parse(localStorage.getItem(this.KEY)) || []; } catch { return []; }
  },
  add(entry) {
    const list = [...this.get(), entry]
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);
    try { localStorage.setItem(this.KEY, JSON.stringify(list)); } catch { /* ignore */ }
    return list;
  },
};

async function fetchGlobalScores() {
  const r = await fetch('/api/scores');
  if (!r.ok) throw new Error('scores fetch failed');
  return r.json();
}

async function submitGlobalScore(entry) {
  const r = await fetch('/api/scores', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(entry),
  });
  if (!r.ok) throw new Error('score submit failed');
  return r.json();
}

/* ---------- shared helpers ---------- */
function makeBackdrop(scene) {
  const { width: W, height: H } = scene.scale;
  const gY = PLAYER.groundY;
  const g = scene.add.graphics().setDepth(0);
  g.fillGradientStyle(0x241537, 0x241537, 0x7a2d4e, 0x7a2d4e, 1);
  g.fillRect(0, 0, W, gY * 0.55);
  g.fillGradientStyle(0x7a2d4e, 0x7a2d4e, 0xd8622f, 0xd8622f, 1);
  g.fillRect(0, gY * 0.55, W, gY - gY * 0.55);
  // sun with glow
  const sunX = W * 0.78, sunY = gY * 0.62;
  scene.add.circle(sunX, sunY, 110, 0xffb050, 0.25).setDepth(1);
  scene.add.circle(sunX, sunY, 62, 0xffe6a0).setDepth(1);
  // parallax silhouettes: rolling hills farthest, city skyline rising in front
  const trees = scene.add.tileSprite(W / 2, gY - 80, W, 160, 'trees').setDepth(2);
  const skyline = scene.add.tileSprite(W / 2, gY - 130, W, 260, 'skyline').setDepth(3);
  const ground = scene.add.tileSprite(W / 2, gY + (H - gY) / 2, W, H - gY, 'ground').setDepth(4);
  return { skyline, trees, ground };
}

function makeButton(scene, x, y, label, cb) {
  const t = scene.add.text(x, y, label, {
    fontFamily: FONT, fontSize: '30px', color: '#ffffff',
    stroke: '#000', strokeThickness: 6, fontStyle: 'italic', padding: 30,
  }).setOrigin(0.5).setInteractive({ useHandCursor: true }).setDepth(60);
  t.on('pointerover', () => t.setColor('#ffd23f'));
  t.on('pointerout', () => t.setColor('#ffffff'));
  t.on('pointerdown', () => { sfx.ensure(); sfx.uiSelect(); cb(); });
  return t;
}

function boardRows(scene, x, y, list, highlight) {
  const ranks = ['1ST', '2ND', '3RD'];
  if (!list || list.length === 0) {
    scene.add.text(x, y, 'NO SCORES YET — BE FIRST!', {
      fontFamily: FONT, fontSize: '22px', color: '#9a92b0',
      stroke: '#000', strokeThickness: 4,
    }).setOrigin(0.5, 0).setDepth(40);
    return;
  }
  list.slice(0, 3).forEach((e, i) => {
    const mine = highlight && e.initials === highlight.initials && e.score === highlight.score;
    const row = scene.add.text(
      x, y + i * 44,
      `${ranks[i]}   ${e.initials}   ${String(e.score).padStart(7, '0')}   ${e.distance}m`,
      {
        fontFamily: FONT, fontSize: '26px',
        color: mine ? '#7cfc9b' : '#e8e2f4',
        stroke: '#000', strokeThickness: 5,
      }
    ).setOrigin(0.5, 0).setDepth(40);
  });
}

/* ============================================================
 * BOOT — loads AI PNGs when present, falls back to procedural art
 * ============================================================ */
class BootScene extends Phaser.Scene {
  constructor() { super('boot'); }

  preload() {
    this.missing = new Set();
    this.load.on('loaderror', (file) => this.missing.add(file.key));
    for (const [key, file] of Object.entries(ASSETS)) {
      this.load.image(key, `assets/sprites/${file}`);
    }
  }

  create() {
    // procedural fallback for anything missing
    Sprites.makeAll(this, Array.from(this.missing));
    // green-screen keying for AI images that did load
    for (const key of KEYED) {
      if (!this.missing.has(key) && this.textures.exists(key)) keyAndCrop(this, key);
    }
    // resample parallax strips to the exact band heights makeBackdrop uses,
    // so the tileSprites never tile them vertically (duplicated skyline rows)
    const fitBand = (key, targetH) => {
      const src = this.textures.get(key).getSourceImage();
      if (src.height === targetH) return;
      const c = document.createElement('canvas');
      c.width = src.width; c.height = targetH;
      c.getContext('2d').drawImage(src, 0, 0, src.width, src.height, 0, 0, src.width, targetH);
      this.textures.remove(key);
      this.textures.addCanvas(key, c);
    };
    fitBand('skyline', 260);
    fitBand('trees', 160);
    makeCircle(this, 'spark', 0xffffff, 8);
    makeCircle(this, 'dust', 0xc9a06a, 10);
    makeBolt(this, 'bolt');
    makeFlash(this, 'flash');
    makeRocket(this, 'rocket');
    // boss projectile orb — white core, tinted per boss at spawn
    makeCircle(this, 'bossShot', 0xffffff, 13);
    this.scene.start('title');
  }
}

/* ============================================================
 * TITLE — attract screen + global hi-score table
 * ============================================================ */
class TitleScene extends Phaser.Scene {
  constructor() { super('title'); }

  create() {
    const { width: W, height: H } = this.scale;
    this.bg = makeBackdrop(this);
    this.started = false;

    // hero art — a framed card instead of a bare rectangle: rounded corners
    // (geometry mask), gold frame in the same language as the hi-score panel,
    // soft drop shadow. Sized/placed inside the clear zone: below the
    // subtitle, above the controls row, clear of the score panel.
    const art = this.add.image(0, 0, 'titleArt').setDepth(5);
    const t = this.textures.get('titleArt').getSourceImage();
    const ax = 283, ay = 292, r = 16;
    const s = Math.min(500 / t.width, 320 / t.height);
    art.setScale(s).setPosition(ax, ay);
    const aw = t.width * s, ah = t.height * s;
    const shadow = this.add.graphics().setDepth(4);
    shadow.fillStyle(0x000000, 0.35);
    shadow.fillRoundedRect(ax - aw / 2 - 3, ay - ah / 2 + 7, aw + 6, ah + 5, r + 3);
    const mask = this.make.graphics({ x: 0, y: 0 });
    mask.fillStyle(0xffffff);
    mask.fillRoundedRect(ax - aw / 2, ay - ah / 2, aw, ah, r);
    art.setMask(mask.createGeometryMask());
    const frame = this.add.graphics().setDepth(6);
    frame.lineStyle(6, 0x000000, 0.6);
    frame.strokeRoundedRect(ax - aw / 2, ay - ah / 2, aw, ah, r);
    frame.lineStyle(2, 0xffd23f, 0.85);
    frame.strokeRoundedRect(ax - aw / 2, ay - ah / 2, aw, ah, r);

    // title
    this.add.text(W / 2, 56, 'OTTER GRIND', {
      fontFamily: FONT, fontSize: '76px', color: '#ffd23f',
      stroke: '#000', strokeThickness: 12, fontStyle: 'italic', padding: 30,
    }).setOrigin(0.5).setDepth(20);
    this.add.text(W / 2, 108, 'SKATE OR DIE — A STREET FIGHTER-STYLE ARCADE SCROLLER', {
      fontFamily: FONT, fontSize: '18px', color: '#e8e2f4',
      stroke: '#000', strokeThickness: 4,
    }).setOrigin(0.5).setDepth(20);

    // hi-score panel
    const px = W - 210;
    const panel = this.add.graphics().setDepth(15);
    panel.fillStyle(0x120a20, 0.82);
    panel.fillRoundedRect(px - 190, 150, 380, 260, 14);
    panel.lineStyle(3, 0xffd23f, 0.8);
    panel.strokeRoundedRect(px - 190, 150, 380, 260, 14);
    this.add.text(px, 168, 'H I - S C O R E', {
      fontFamily: FONT, fontSize: '30px', color: '#ffd23f',
      stroke: '#000', strokeThickness: 6,
    }).setOrigin(0.5, 0).setDepth(20);
    this.boardLabel = this.add.text(px, 208, 'LOADING…', {
      fontFamily: FONT, fontSize: '16px', color: '#9a92b0', stroke: '#000', strokeThickness: 3,
    }).setOrigin(0.5, 0).setDepth(20);
    this.boardText = this.add.text(px, 236, '', {
      fontFamily: FONT, fontSize: '24px', color: '#e8e2f4',
      stroke: '#000', strokeThickness: 5, lineSpacing: 10,
    }).setOrigin(0.5, 0).setDepth(20);
    this.loadBoard();

    // controls + press start — touch devices get the tap scheme up front
    // instead of the keyboard row (phones have no keys)
    const touch = (navigator.maxTouchPoints || 0) > 0 ||
      'ontouchstart' in window ||
      window.matchMedia('(pointer: coarse)').matches;
    if (touch) {
      this.add.text(W / 2, 463, 'TAP TOP HALF — JUMP (HOLD = HIGHER)  ·  HOLD BOTTOM — DUCK', {
        fontFamily: FONT, fontSize: '17px', color: '#e8e2f4',
        stroke: '#000', strokeThickness: 4,
      }).setOrigin(0.5).setDepth(20);
      this.add.text(W / 2, 487, 'TAP FIRE (BOTTOM-LEFT) — SHOOT  ·  TAP THE ARROWS TO PICK INITIALS', {
        fontFamily: FONT, fontSize: '17px', color: '#e8e2f4',
        stroke: '#000', strokeThickness: 4,
      }).setOrigin(0.5).setDepth(20);
    } else {
      this.add.text(W / 2, H - 66, '↑ / SPACE — JUMP      ↓ — DUCK      F — FIRE      P — PAUSE      M — MUTE', {
        fontFamily: FONT, fontSize: '18px', color: '#e8e2f4',
        stroke: '#000', strokeThickness: 4,
      }).setOrigin(0.5).setDepth(20);
      this.add.text(12, H - 12, 'touch: tap upper half = jump · hold lower half = duck', {
        fontFamily: FONT, fontSize: '13px', color: '#9a92b0',
      }).setOrigin(0, 1).setDepth(20).setAlpha(0.8);
    }
    const press = this.add.text(W / 2, H - 30, touch ? 'TAP TO RIDE' : 'PRESS ENTER OR TAP TO RIDE', {
      fontFamily: FONT, fontSize: '26px', color: '#7cfc9b',
      stroke: '#000', strokeThickness: 6,
    }).setOrigin(0.5).setDepth(20);
    this.tweens.add({ targets: press, alpha: 0.15, duration: 550, yoyo: true, repeat: -1 });

    const start = () => {
      if (this.started) return;
      this.started = true;
      sfx.ensure();
      sfx.uiSelect();
      this.scene.start('game');
    };
    this.input.keyboard.once('keydown-ENTER', start);
    this.input.once('pointerdown', start);
  }

  loadBoard() {
    fetchGlobalScores()
      .then((list) => {
        this.boardLabel.setText('GLOBAL');
        this.renderBoard(list, null);
      })
      .catch(() => {
        this.boardLabel.setText('LOCAL (OFFLINE)');
        this.renderBoard(LocalBoard.get(), null);
      });
  }

  renderBoard(list) {
    this.boardText.setText('');
    // remove old rows
    this.children.list
      .filter((o) => o.boardRow)
      .forEach((o) => o.destroy());
    const ranks = ['1ST', '2ND', '3RD'];
    const px = this.scale.width - 210;
    if (!list || list.length === 0) {
      const t = this.add.text(px, 240, 'NO SCORES YET\nBE FIRST!', {
        fontFamily: FONT, fontSize: '22px', color: '#9a92b0',
        stroke: '#000', strokeThickness: 4, align: 'center',
      }).setOrigin(0.5, 0).setDepth(20);
      t.boardRow = true;
      return;
    }
    list.slice(0, 3).forEach((e, i) => {
      const t = this.add.text(px, 240 + i * 46, `${ranks[i]}  ${e.initials}  ${String(e.score).padStart(7, '0')}`, {
        fontFamily: FONT, fontSize: '26px', color: i === 0 ? '#ffd23f' : '#e8e2f4',
        stroke: '#000', strokeThickness: 5,
      }).setOrigin(0.5, 0).setDepth(20);
      t.boardRow = true;
    });
  }

  update(time, delta) {
    const dt = delta / 1000;
    // gentle attract-mode parallax drift
    this.bg.skyline.tilePositionX += 26 * dt;
    this.bg.trees.tilePositionX += 12 * dt;
    this.bg.ground.tilePositionX += 60 * dt;
  }
}

/* ============================================================
 * GAME — the run itself
 * ============================================================ */
class GameScene extends Phaser.Scene {
  constructor() { super('game'); }

  create() {
    const { width: W, height: H } = this.scale;
    this.W = W; this.H = H;
    this.state = {
      speed: WORLD.baseSpeed,
      round: 1,
      distance: 0,
      score: 0,
      dead: false,
      slowmo: 1, slowTarget: 1, slowT: 0,
      scoreMult: 1, x2T: 0,
      magnetT: 0,
      shield: false,
      gunAmmo: 0,
      rocketAmmo: 0,
      // boss fight state: bossMode freezes the ride, bossIndex counts
      // defeated bosses (0-based slot = BOSSES[bossIndex] is next up)
      boss: null,
      bossMode: false,
      bossIndex: 0,
      victory: false,
    };
    this.paused = false;
    this.dustTimer = 0;
    this.pointerDuck = false;
    this.activePointer = null;

    this.bg = makeBackdrop(this);

    // static ground body
    const gz = this.add.zone(W / 2, PLAYER.groundY + 60, W * 3, 120);
    this.physics.add.existing(gz, true);

    this.player = new Player(this);
    this.world = new World(this);

    // particles
    this.dust = this.add.particles(0, 0, 'dust', {
      speed: { min: 40, max: 150 },
      // spray back-and-up: the board drags its dust behind it as it rolls
      angle: { min: 175, max: 275 },
      lifespan: 420,
      scale: { start: 0.9, end: 0 },
      alpha: { start: 0.7, end: 0 },
      gravityY: 400,
      emitting: false,
      // above the otter (depth 10) so the trail stays visible while ducked —
      // the low, wide duck sprite would otherwise cover it completely
    }).setDepth(11);
    this.sparkles = this.add.particles(0, 0, 'spark', {
      speed: { min: 120, max: 280 },
      lifespan: 350,
      scale: { start: 0.7, end: 0 },
      emitting: false,
    }).setDepth(20);

    this.buildHUD();
    this.bindInput();

    // collisions
    const p = this.player.sprite;
    this.physics.add.collider(p, gz); // the ground itself
    this.physics.add.collider(p, this.world.platforms);
    this.physics.add.overlap(p, this.world.obstacles, (pl, ob) => this.onHit(ob));
    this.physics.add.overlap(p, this.world.pickups, (pl, f) => this.onFish(f));
    this.physics.add.overlap(p, this.world.powerups, (pl, pu) => this.onPowerup(pu));

    // blaster: bolt group + explosion emitter (gun pickup, round 2+)
    this.bullets = this.physics.add.group();
    this.physics.add.overlap(this.bullets, this.world.obstacles, (b, ob) => this.onBulletHit(b, ob));
    this.boom = this.add.particles(0, 0, 'spark', {
      speed: { min: 140, max: 430 },
      lifespan: 520,
      scale: { start: 1.5, end: 0 },
      alpha: { start: 1, end: 0 },
      tint: [0xffd23f, 0xff7733, 0xff3322],
      gravityY: 320,
      emitting: false,
    }).setDepth(13);

    // boss fight: boss sprite + its projectile lanes live in persistent
    // groups so the overlaps can be registered once, up front
    this.bossGroup = this.physics.add.group();
    this.bossShots = this.physics.add.group();
    this.physics.add.overlap(this.bullets, this.bossGroup, (b, bs) => this.onBulletBoss(b, bs));
    this.physics.add.overlap(p, this.bossShots, (pl, s) => this.onBossShot(s));

    this.roundFlash(1);
  }

  /* ---------- HUD ---------- */
  buildHUD() {
    const { width: W, height: H } = this.scale;
    const style = {
      fontFamily: FONT, fontSize: '34px', color: '#ffffff',
      stroke: '#000', strokeThickness: 6, fontStyle: 'italic', padding: 30,
    };
    // padding:30 (italic-shear fix) insets glyphs 30px from every box edge —
    // compensate the anchors so the HUD sits where it visually belongs and
    // ROUND never lands on the status line below it
    this.hudScore = this.add.text(-14, -20, '0000000', style).setDepth(50);
    this.hudRound = this.add.text(W + 14, -20, 'ROUND 1', { ...style, color: '#ffd23f' })
      .setOrigin(1, 0).setDepth(50);
    this.hudStatus = this.add.text(W - 16, 60, '', {
      fontFamily: FONT, fontSize: '20px', color: '#9fe8ff',
      stroke: '#000', strokeThickness: 4,
    }).setOrigin(1, 0).setDepth(50);
    this.add.text(W - 16, H - 12, '↑/SPACE JUMP   ↓ DUCK   F FIRE   P PAUSE   M MUTE', {
      fontFamily: FONT, fontSize: '15px', color: '#ffffff',
    }).setOrigin(1, 1).setDepth(50).setAlpha(0.6);
    this.shieldGlow = this.add.graphics().setDepth(9);
    // touch FIRE button — bottom-left: the right thumb owns the duck-hold
    // zone, so the button lives under the left thumb. Only shown while a
    // weapon is loaded. (Keyboard hint moved bottom-right to make room.)
    this.fireBtn = this.add.container(76, H - 76).setDepth(60).setVisible(false);
    const fbBg = this.add.circle(0, 0, 46, 0x120a20, 0.78).setStrokeStyle(3, 0xff5533, 0.9);
    const fbLbl = this.add.text(0, 2, 'FIRE', {
      fontFamily: FONT, fontSize: '20px', color: '#ff8866',
    }).setOrigin(0.5);
    this.fireBtn.add([fbBg, fbLbl]);
    this.fireBtn.setInteractive({
      hitArea: new Phaser.Geom.Rectangle(-50, -50, 100, 100),
      hitAreaCallback: Phaser.Geom.Rectangle.Contains,
      cursor: 'pointer',
    });
    this.pauseText = this.add.text(W / 2, H - 110, 'PAUSED', {
      fontFamily: FONT, fontSize: '64px', color: '#ffd23f',
      stroke: '#000', strokeThickness: 10, fontStyle: 'italic', padding: 30,
    }).setOrigin(0.5).setDepth(80).setVisible(false);

    // boss health bar + name — top center, shown only during a boss fight
    this.bossName = this.add.text(W / 2, 12, '', {
      fontFamily: FONT, fontSize: '22px', color: '#ff5533',
      stroke: '#000', strokeThickness: 5,
    }).setOrigin(0.5, 0).setDepth(50).setVisible(false);
    this.bossBar = this.add.graphics().setDepth(50).setVisible(false);
  }

  drawBossBar() {
    const b = this.state.boss;
    if (!b || !b.active) {
      this.bossBar.setVisible(false);
      this.bossName.setVisible(false);
      return;
    }
    this.bossBar.setVisible(true);
    this.bossName.setVisible(true);
    this.bossName.setText(b.cfg.name);
    const x = this.W / 2 - 190, y = 44, w = 380, h = 14;
    const g = this.bossBar;
    g.clear();
    g.fillStyle(0x120a20, 0.85);
    g.fillRoundedRect(x - 4, y - 4, w + 8, h + 8, 7);
    g.fillStyle(0x4a0f0f, 1);
    g.fillRoundedRect(x, y, w, h, 4);
    const frac = Math.max(0, b.hp / b.maxHp);
    if (frac > 0) {
      g.fillStyle(0xff3322, 1);
      g.fillRoundedRect(x, y, Math.max(8, w * frac), h, 4);
    }
    g.lineStyle(2, 0xffd23f, 0.9);
    g.strokeRoundedRect(x - 4, y - 4, w + 8, h + 8, 7);
  }

  updateHUD() {
    this.hudScore.setText(String(Math.round(this.state.score)).padStart(7, '0'));
    this.hudRound.setText(`ROUND ${this.state.round}`);
    const parts = [];
    if (this.state.shield) parts.push('SHIELD');
    if (this.state.magnetT > 0) parts.push(`MAGNET ${Math.ceil(this.state.magnetT)}s`);
    if (this.state.slowT > 0) parts.push(`SLOW ${Math.ceil(this.state.slowT)}s`);
    if (this.state.x2T > 0) parts.push(`x2 ${Math.ceil(this.state.x2T)}s`);
    if (this.state.bossMode) {
      parts.push('AMMO ∞'); // boss fight: the blaster never runs dry
    } else {
      if (this.state.gunAmmo > 0) parts.push(`GUN ${this.state.gunAmmo}`);
      if (this.state.rocketAmmo > 0) parts.push(`ROCKET ${this.state.rocketAmmo}`);
    }
    this.hudStatus.setText(parts.join('  ·  '));
    this.fireBtn.setVisible(
      (this.state.bossMode || this.state.gunAmmo > 0 || this.state.rocketAmmo > 0) &&
      !this.state.dead);
    this.drawBossBar();
  }

  /* ---------- input ---------- */
  bindInput() {
    this.inputState = { jumpPressed: false, jumpHeld: false, down: false };
    this.keyDown = false;
    const kb = this.input.keyboard;

    const pressJump = (e) => {
      if (e && e.repeat) return; // ignore OS key auto-repeat while held
      sfx.ensure();
      this.inputState.jumpPressed = true;
      this.inputState.jumpHeld = true;
    };
    kb.on('keydown-SPACE', pressJump);
    kb.on('keydown-UP', pressJump);
    kb.on('keydown-W', pressJump);
    kb.on('keyup-SPACE', () => { this.inputState.jumpHeld = false; });
    kb.on('keyup-UP', () => { this.inputState.jumpHeld = false; });
    kb.on('keyup-W', () => { this.inputState.jumpHeld = false; });

    kb.on('keydown-DOWN', () => { this.keyDown = true; });
    kb.on('keyup-DOWN', () => { this.keyDown = false; });
    kb.on('keydown-S', () => { this.keyDown = true; });
    kb.on('keyup-S', () => { this.keyDown = false; });

    kb.on('keydown-P', () => this.togglePause());
    kb.on('keydown-M', () => {
      sfx.muted = !sfx.muted;
      this.toast(sfx.muted ? 'MUTED' : 'SOUND ON');
    });
    kb.on('keydown-F', () => this.tryFire());
    kb.on('keydown-X', () => this.tryFire());

    this.input.on('pointerdown', (p) => {
      sfx.ensure();
      if (this.state.dead || this.paused) return;
      // taps on the FIRE button shoot instead of jumping/ducking (geometric
      // check — independent of game-object vs scene event ordering)
      if (this.fireBtn.visible &&
          Phaser.Math.Distance.Between(p.x, p.y, this.fireBtn.x, this.fireBtn.y) < 56) {
        this.tryFire();
        return;
      }
      this.activePointer = p.id;
      if (p.y < this.scale.height * 0.55) pressJump();
      else this.pointerDuck = true;
    });
    this.input.on('pointerup', (p) => {
      if (p.id === this.activePointer) {
        this.inputState.jumpHeld = false;
        this.pointerDuck = false;
        this.activePointer = null;
      }
    });
  }

  togglePause() {
    if (this.state.dead) return;
    this.paused = !this.paused;
    if (this.paused) {
      this.physics.pause();
      this.pauseText.setVisible(true);
    } else {
      this.physics.resume();
      this.pauseText.setVisible(false);
    }
  }

  /* ---------- effects ---------- */
  dustBurst(x, y, n) {
    this.dust.emitParticleAt(x, y - 4, n);
  }

  toast(text) {
    // clamp: even a mid-air pickup must not float the toast into the HUD
    const ty = Math.max(this.player.sprite.y - 190, 120);
    const t = this.add.text(this.player.sprite.x, ty, text, {
      fontFamily: FONT, fontSize: '26px', color: '#7cfc9b',
      stroke: '#000', strokeThickness: 6,
    }).setOrigin(0.5).setDepth(70);
    this.tweens.add({
      targets: t, y: ty - 40, alpha: 0, duration: 900,
      onComplete: () => t.destroy(),
    });
  }

  roundFlash(n) {
    const { width: W, height: H } = this.scale;
    if (n > 1) { sfx.round(); sfx.roundVoice(n); }
    const t1 = this.add.text(W / 2, H / 2 - 70, `ROUND ${n}`, {
      fontFamily: FONT, fontSize: '64px', color: '#ffffff',
      stroke: '#000', strokeThickness: 10, fontStyle: 'italic', padding: 30,
    }).setOrigin(0.5).setDepth(80).setAlpha(0).setScale(0.6);
    const t2 = this.add.text(W / 2, H / 2 + 14, 'SKATE!', {
      fontFamily: FONT, fontSize: '88px', color: '#ff5533',
      stroke: '#000', strokeThickness: 12, fontStyle: 'italic', padding: 30,
    }).setOrigin(0.5).setDepth(80).setAlpha(0).setScale(3);
    this.tweens.add({ targets: t1, alpha: 1, scale: 1, duration: 300, ease: 'Back.easeOut' });
    this.time.delayedCall(750, () => {
      this.tweens.add({ targets: t1, alpha: 0, duration: 200 });
      // Cubic (no undershoot below scale 1 — Back would thin out glyph strokes)
      this.tweens.add({ targets: t2, alpha: 1, scale: 1, duration: 300, ease: 'Cubic.easeOut' });
      this.time.delayedCall(750, () => {
        this.tweens.add({ targets: t2, alpha: 0, duration: 250, onComplete: () => { t1.destroy(); t2.destroy(); } });
      });
    });
  }

  /* ---------- collisions ---------- */
  onHit(ob) {
    if (this.state.dead || this.player.invulnerable()) return;
    if (this.state.shield) ob.destroy();
    this.hurt();
  }

  onFish(f) {
    if (this.state.dead) return;
    f.destroy();
    this.sparkles.emitParticleAt(f.x, f.y, 10);
    this.state.score += 20 * this.state.scoreMult;
    sfx.pickup();
  }

  onPowerup(pu) {
    if (this.state.dead) return;
    const type = pu.puType;
    pu.destroy();
    sfx.powerup();
    this.sparkles.emitParticleAt(pu.x, pu.y, 14);
    switch (type) {
      case 'shield':
        this.state.shield = true;
        this.toast('SHIELD!');
        break;
      case 'magnet':
        this.state.magnetT = 8;
        this.toast('FISH MAGNET!');
        break;
      case 'clock':
        this.state.slowTarget = 0.6;
        this.state.slowT = 6;
        this.toast('SLOW-MO!');
        break;
      case 'x2':
        this.state.scoreMult = 2;
        this.state.x2T = 12;
        this.toast('SCORE x2!');
        break;
      case 'gun':
        this.state.gunAmmo = 3; // three shots per pickup, then it's gone
        this.state.rocketAmmo = 0; // one heavy-weapon slot at a time
        this.player.retexture();
        this.toast('BLASTER! 3 SHOTS');
        break;
      case 'rocket':
        this.state.rocketAmmo = 3;
        this.state.gunAmmo = 0;
        this.player.retexture();
        this.toast('ROCKET LAUNCHER! 3');
        break;
    }
  }

  /* ---------- explosives ---------- */

  /** damage entry point shared by obstacle collisions and blast radius:
   *  shield absorbs one hit, otherwise the run ends */
  hurt() {
    if (this.state.dead || this.player.invulnerable()) return;
    if (this.state.shield) {
      this.state.shield = false;
      this.shieldGlow.setVisible(false);
      sfx.shieldBreak();
      this.cameras.main.flash(180, 255, 220, 80);
      this.player.blink(900);
      this.toast('SHIELD DOWN!');
    } else {
      this.die();
    }
  }

  /** explosion fx + optional blast damage: anything (otter included)
   *  inside the radius gets hit */
  explosion(x, y, { big = false, hurts = true } = {}) {
    this.boom.emitParticleAt(x, y, big ? 42 : 26);
    const f = this.add.image(x, y, 'flash').setDepth(13)
      .setScale(big ? 1.6 : 0.9).setAlpha(1);
    this.tweens.add({
      targets: f, scale: big ? 3.4 : 1.9, alpha: 0,
      duration: big ? 260 : 180, onComplete: () => f.destroy(),
    });
    sfx.explode();
    this.cameras.main.shake(big ? 220 : 130, big ? 0.012 : 0.007);
    if (hurts && !this.state.dead) {
      const p = this.player.sprite;
      const d = Phaser.Math.Distance.Between(x, y, p.x, p.y - p.displayHeight * 0.5);
      if (d < (big ? 130 : 110)) this.hurt();
    }
  }

  /* ---------- weapons ---------- */
  tryFire() {
    const st = this.state;
    if (st.dead || this.paused) return;
    // during a boss fight the blaster is infinite and always the gun —
    // no ammo is consumed and the heavy-weapon slot is ignored
    const bossFight = st.bossMode;
    const rocket = !bossFight && st.rocketAmmo > 0;
    if (!rocket && st.gunAmmo <= 0) return;
    if (!bossFight) {
      if (rocket) st.rocketAmmo--; else st.gunAmmo--;
    }
    if (rocket) sfx.rocket(); else sfx.shoot();
    const p = this.player.sprite;
    // muzzle: just past the otter's chest, at weapon height
    const mx = p.x + p.displayWidth * 0.42;
    const my = p.y - p.displayHeight * 0.55;
    const f = this.add.image(mx + 8, my, 'flash').setDepth(13)
      .setScale(rocket ? 0.8 : 0.55).setAlpha(0.95);
    this.tweens.add({ targets: f, scale: rocket ? 1.7 : 1.25, alpha: 0, duration: 140, onComplete: () => f.destroy() });
    const b = this.bullets.create(mx, my, rocket ? 'rocket' : 'bolt');
    b.isRocket = rocket;
    b.body.setAllowGravity(false);
    // world-relative: outruns the scroll (rockets are heavier, a touch slower)
    b.setVelocityX(st.speed * st.slowmo + (rocket ? 700 : 950));
    b.setDepth(9);
    this.cameras.main.shake(70, 0.004);
    this.updateHUD();
    if (!bossFight && (rocket ? st.rocketAmmo : st.gunAmmo) === 0) {
      this.player.retexture(); // weapon holstered — back to plain poses
      this.fireBtn.setVisible(false);
    }
  }

  onBulletHit(b, ob) {
    if (!b.active || !ob.active) return;
    const rocket = !!b.isRocket;
    const key = ob.texture.key;
    // rockets crack concrete; the little blaster does not
    const breaks = key === 'crate' || key === 'barrel' || (rocket && key === 'barricade');
    if (breaks) {
      const ex = ob.x, ey = ob.y - ob.displayHeight * 0.5;
      ob.destroy();
      b.destroy();
      // barrel blasts and rocket blasts hurt the otter if he's too close;
      // a light wooden crate blast is safe at any range
      this.explosion(ex, ey, { big: rocket, hurts: rocket || key === 'barrel' });
      this.state.score += (key === 'barricade' ? 100 : 50) * this.state.scoreMult;
    } else {
      // concrete (blaster) or foliage stops the shot — sparks, no kill
      this.sparkles.emitParticleAt(b.x, b.y, 8);
      sfx.ping();
      b.destroy();
    }
  }

  /* ---------- boss fights ---------- */

  /** the ride halts: clear the arena, hand out the infinite blaster,
   *  slide the boss in and announce it */
  startBoss() {
    const st = this.state;
    const idx = st.bossIndex;          // 0-based slot into BOSSES
    st.bossIndex++;
    st.bossMode = true;

    // sweep the boardwalk clean — nothing to dodge but the boss's fire
    for (const grp of [this.world.obstacles, this.world.platforms, this.world.pickups, this.world.powerups]) {
      for (const o of grp.getChildren().slice()) o.destroy();
    }
    // fresh spawn meters so the ride restarts cleanly after the fight
    this.world.nextObstacleM = st.distance + 90;
    this.world.nextFishM = st.distance + 160;
    this.world.nextPowerM = st.distance + 260;
    // no slow-mo lingering into the duel
    st.slowT = 0; st.slowTarget = 1;

    // the otter's reward: an infinite-ammo blaster (gunAmmo doubles as the
    // pose anchor for applyTexture; the HUD shows ∞ and tryFire never spends it)
    st.gunAmmo = 99;
    st.rocketAmmo = 0;
    this.player.retexture();

    st.boss = new Boss(this, idx);
    sfx.bossIntro();
    sfx.bossVoice(BOSSES[idx].name);
    this.cameras.main.shake(350, 0.01);

    // SF3-style name banner while the boss slides in
    const t = this.add.text(this.W / 2, this.H / 2 - 40, `${BOSSES[idx].name}!`, {
      fontFamily: FONT, fontSize: '88px', color: '#ff5533',
      stroke: '#000', strokeThickness: 12, fontStyle: 'italic', padding: 30,
    }).setOrigin(0.5).setDepth(80).setAlpha(0).setScale(3);
    this.tweens.add({ targets: t, alpha: 1, scale: 1, duration: 300, ease: 'Cubic.easeOut' });
    this.time.delayedCall(1500, () => {
      this.tweens.add({ targets: t, alpha: 0, duration: 250, onComplete: () => t.destroy() });
    });
    this.updateHUD();
  }

  onBulletBoss(b, bs) {
    if (!b.active || !bs.active || !this.state.bossMode) return;
    b.destroy();
    this.sparkles.emitParticleAt(b.x, b.y, 6);
    sfx.bossHit();
    this.state.score += 25 * this.state.scoreMult;
    if (this.state.boss.hit()) this.bossDefeated();
  }

  onBossShot(s) {
    if (!s.active) return;
    s.destroy();
    this.sparkles.emitParticleAt(s.x, s.y, 8);
    this.hurt(); // shield eats one projectile, otherwise the run ends
  }

  bossDefeated() {
    const st = this.state;
    if (st.dead) return;
    const b = st.boss;
    const bx = b.sprite.x, by = b.sprite.y;
    st.boss = null;
    st.bossMode = false;
    st.gunAmmo = 0;
    st.rocketAmmo = 0;
    this.player.retexture();
    for (const s of this.bossShots.getChildren().slice()) s.destroy();
    this.explosion(bx, by, { big: true, hurts: false });
    st.score += 1000 * (b.index + 1) * st.scoreMult;
    this.tweens.killTweensOf(b.sprite); // may be mid-leap
    b.sprite.destroy();
    if (b.index >= BOSSES.length - 1) {
      this.victorySequence();
    } else {
      this.toast('BOSS DOWN!');
      sfx.bossDownVoice();
    }
    this.updateHUD();
  }

  /** final boss down: fireworks over the city + VICTORY! banner,
   *  then the score screen (flagged so it celebrates instead of mourning) */
  victorySequence() {
    const st = this.state;
    st.victory = true;
    sfx.victoryVoice();

    // clear any incoming fire, then strike the victory pose — board aloft —
    // with one small celebratory hop
    for (const s of this.bossShots.getChildren().slice()) s.destroy();
    this.player.retexture();
    this.player.sprite.setVelocityY(-280);

    const fw = this.add.particles(0, 0, 'spark', {
      speed: { min: 90, max: 330 },
      lifespan: 1000,
      scale: { start: 1.1, end: 0 },
      alpha: { start: 1, end: 0.15 },
      gravityY: 240,
      tint: [0xffd23f, 0xff5533, 0x41d9ff, 0xc07bff, 0x7cfc9b, 0xffffff],
      emitting: false,
    }).setDepth(30);
    // bursts across the sky above the skyline (band tops out ~210)
    this.time.addEvent({
      delay: 300, repeat: 13,
      callback: () => {
        fw.emitParticleAt(80 + Math.random() * (this.W - 160), 70 + Math.random() * 180, 26);
        sfx.firework();
      },
    });

    const v = this.add.text(this.W / 2, this.H / 2 - 60, 'VICTORY!', {
      fontFamily: FONT, fontSize: '96px', color: '#ffd23f',
      stroke: '#000', strokeThickness: 12, fontStyle: 'italic', padding: 30,
    }).setOrigin(0.5).setDepth(80).setScale(2.6).setAlpha(0);
    this.tweens.add({ targets: v, scale: 1, alpha: 1, duration: 450, ease: 'Back.easeOut' });

    this.time.delayedCall(4200, () => {
      this.scene.stop();
      this.scene.start('score', {
        score: Math.round(st.score),
        distance: Math.round(st.distance),
        round: st.round,
        victory: true,
      });
    });
  }

  /* ---------- death ---------- */
  die() {
    if (this.state.dead) return;
    this.state.dead = true;
    this.fireBtn.setVisible(false);

    // freeze the world for the dramatic fall
    for (const grp of [this.world.obstacles, this.world.platforms, this.world.pickups, this.world.powerups]) {
      for (const o of grp.getChildren()) o.setVelocityX(0);
    }
    // a boss duel ended by a crash: clear incoming fire, boss freezes in place
    for (const s of this.bossShots.getChildren().slice()) s.destroy();
    this.state.slowTarget = 0.25;
    sfx.crash();
    sfx.gameOverVoice();
    this.cameras.main.shake(450, 0.025);
    this.cameras.main.flash(250, 255, 60, 60);

    const p = this.player;
    p.setState('hit');
    p.sprite.body.setAllowGravity(true);
    p.sprite.setVelocity(-340, -820);
    this.tweens.add({ targets: p.sprite, angle: -540, duration: 1500, ease: 'Quad.easeOut' });

    const go = this.add.text(this.W / 2, this.H / 2 - 30, 'GAME OVER', {
      fontFamily: FONT, fontSize: '96px', color: '#ffd23f',
      stroke: '#000', strokeThickness: 12, fontStyle: 'italic', padding: 30,
    }).setOrigin(0.5).setDepth(80).setScale(2.6).setAlpha(0);
    this.tweens.add({ targets: go, scale: 1, alpha: 1, duration: 450, ease: 'Back.easeOut' });

    this.time.delayedCall(2000, () => {
      this.scene.stop();
      this.scene.start('score', {
        score: Math.round(this.state.score),
        distance: Math.round(this.state.distance),
        round: this.state.round,
      });
    });
  }

  /* ---------- main loop ---------- */
  update(time, delta) {
    if (this.paused) return;
    const dt = Math.min(delta, 50) / 1000;
    const st = this.state;

    // slow-mo easing
    st.slowmo += (st.slowTarget - st.slowmo) * Math.min(1, dt * 5);
    // boss fights and the victory celebration freeze the ride: nothing
    // scrolls, nothing scores, the otter skates in place
    const frozen = st.bossMode || st.victory;
    const eff = frozen ? 0 : st.speed * st.slowmo;

    // difficulty curve: faster with distance and rounds
    st.speed = Math.min(
      WORLD.maxSpeed,
      WORLD.baseSpeed + st.distance * WORLD.speedPerM + (st.round - 1) * WORLD.speedPerRound
    );
    this.physics.world.gravity.y = PLAYER.gravity * st.slowmo;

    // power-up timers
    if (st.slowT > 0) { st.slowT -= dt; if (st.slowT <= 0) st.slowTarget = 1; }
    if (st.magnetT > 0) st.magnetT = Math.max(0, st.magnetT - dt);
    if (st.x2T > 0) { st.x2T = Math.max(0, st.x2T - dt); if (st.x2T === 0) st.scoreMult = 1; }

    if (!frozen) this.world.update(dt, eff, st.distance, st.round, st.dead);

    // bolts that fly past the screen expire
    for (const b of this.bullets.getChildren().slice()) {
      if (b.x > this.W + 60) b.destroy();
    }

    // boss fight: hover/attack cadence + projectiles sailing past expire
    if (frozen) {
      for (const s of this.bossShots.getChildren().slice()) {
        if (s.x < -40) s.destroy();
      }
      if (st.boss && !st.dead && !st.victory) st.boss.update(dt);
    }

    if (!st.dead) {
      this.inputState.down = this.keyDown || this.pointerDuck;
      this.player.update(this.inputState, st.slowmo);

      const p = this.player.sprite;
      p.setVelocityX(0);
      if (Math.abs(p.x - PLAYER.x) > 2) p.x += (PLAYER.x - p.x) * Math.min(1, dt * 12);

      // rolling dust while skating — kicked up behind the rear wheel, in
      // both the ride and the duck pose (the old code only emitted in
      // 'run', so the trail vanished the moment you ducked)
      this.dustTimer -= dt;
      if (this.player.grounded() && (this.player.state === 'run' || this.player.state === 'duck') && this.dustTimer <= 0) {
        this.dustBurst(p.x - p.displayWidth * 0.42, p.y, 2);
        this.dustTimer = 0.16;
      }

      // fish magnet
      if (st.magnetT > 0) {
        for (const f of this.world.pickups.getChildren()) {
          const d = Phaser.Math.Distance.Between(f.x, f.y, p.x, p.y - 60);
          if (d < 300) {
            const a = Phaser.Math.Angle.Between(f.x, f.y, p.x, p.y - 60);
            f.setVelocity(Math.cos(a) * 950, Math.sin(a) * 950);
          }
        }
      }

      // scoring
      st.distance += eff * dt * WORLD.mPerPx;
      st.score += eff * dt * 0.012 * st.scoreMult * (1 + (st.round - 1) * 0.15);

      // boss gate: every 10th round completed the ride halts for a duel.
      // Checked BEFORE round progression so the SKATE! fanfare yields the
      // boundary frame to the boss banner.
      const bossGate = !st.bossMode && !st.victory &&
        st.bossIndex < BOSSES.length &&
        st.distance >= (st.bossIndex + 1) * 10 * WORLD.roundLenM;
      if (bossGate) this.startBoss();

      // round progression
      while (st.distance >= st.round * WORLD.roundLenM) {
        st.round++;
        if (!bossGate) this.roundFlash(st.round);
      }
      this.updateHUD();
    }

    // parallax
    this.bg.skyline.tilePositionX += eff * 0.22 * dt;
    this.bg.trees.tilePositionX += eff * 0.10 * dt;
    this.bg.ground.tilePositionX += eff * dt;

    // shield glow follows the otter
    this.shieldGlow.clear();
    if (st.shield && !st.dead) {
      const p = this.player.sprite;
      const cx = p.x, cy = p.y - 75;
      const r = 88 + Math.sin(time / 120) * 5;
      this.shieldGlow.lineStyle(10, 0xffd23f, 0.15);
      this.shieldGlow.strokeCircle(cx, cy, r);
      this.shieldGlow.lineStyle(4, 0xffd23f, 0.8);
      this.shieldGlow.strokeCircle(cx, cy, r);
    }
  }
}

/* ============================================================
 * SCORE — GAME OVER + 3-letter initials + global board
 * ============================================================ */
class ScoreScene extends Phaser.Scene {
  constructor() { super('score'); }

  init(data) {
    this.result = data || { score: 0, distance: 0, round: 1 };
    // prefill the last submitted initials — no re-entry until refresh
    this.chars = savedInitials ? savedInitials.split('') : ['', '', ''];
    this.slot = 0;
    this.submitted = false;
  }

  create() {
    const { width: W, height: H } = this.scale;

    // moody backdrop
    const g = this.add.graphics().setDepth(0);
    g.fillGradientStyle(0x160d24, 0x160d24, 0x241537, 0x241537, 1);
    g.fillRect(0, 0, W, H);
    this.add.tileSprite(W / 2, H - 90, W, 180, 'skyline').setDepth(1).setAlpha(0.5);

    this.add.text(W / 2, 60, this.result.victory ? 'VICTORY!' : 'GAME OVER', {
      fontFamily: FONT, fontSize: '80px', color: '#ffd23f',
      stroke: '#000', strokeThickness: 12, fontStyle: 'italic', padding: 30,
    }).setOrigin(0.5).setDepth(20);

    this.add.text(W / 2, 128, `SCORE ${this.result.score}    ·    ${this.result.distance}m    ·    ROUND ${this.result.round}`, {
      fontFamily: FONT, fontSize: '26px', color: '#e8e2f4',
      stroke: '#000', strokeThickness: 5,
    }).setOrigin(0.5).setDepth(20);

    this.buildEntryUI();
    this.boardUI = this.add.container(0, 0).setDepth(20).setVisible(false);

    const kb = this.input.keyboard;
    kb.on('keydown', (e) => {
      if (this.submitted) {
        if (e.key === 'Enter') this.playAgain();
        return;
      }
      if (/^[a-zA-Z]$/.test(e.key)) {
        this.chars[this.slot] = e.key.toUpperCase();
        this.slot = Math.min(2, this.slot + 1);
        sfx.uiSelect();
        this.refreshSlots();
      } else if (e.key === 'Backspace') {
        if (this.chars[this.slot]) this.chars[this.slot] = '';
        else this.slot = Math.max(0, this.slot - 1);
        this.chars[this.slot] = '';
        this.refreshSlots();
      } else if (e.key === 'ArrowLeft') {
        this.slot = Math.max(0, this.slot - 1);
        this.refreshSlots();
      } else if (e.key === 'ArrowRight') {
        this.slot = Math.min(2, this.slot + 1);
        this.refreshSlots();
      } else if (e.key === 'Enter') {
        this.submit();
      }
    });

    // safety net: a pointer released anywhere ends any hold-repeat
    this.input.on('pointerup', () => this.clearHold());
  }

  buildEntryUI() {
    const { width: W } = this.scale;
    this.entryUI = this.add.container(0, 0).setDepth(20);

    const title = this.add.text(W / 2, 166, 'ENTER YOUR INITIALS', {
      fontFamily: FONT, fontSize: '28px', color: '#ffffff',
      stroke: '#000', strokeThickness: 6,
    }).setOrigin(0.5);
    this.entryUI.add(title);

    this.slotTexts = [];
    for (let i = 0; i < 3; i++) {
      const x = W / 2 + (i - 1) * 150;
      const t = this.add.text(x, 280, '?', {
        fontFamily: FONT, fontSize: '84px', color: '#8f86a8',
        stroke: '#000', strokeThickness: 10,
      }).setOrigin(0.5);
      this.slotTexts.push(t);
      this.entryUI.add(t);
      // tapping a letter makes it the active slot (the pulse follows)
      t.setInteractive({ useHandCursor: true });
      t.on('pointerdown', () => { sfx.ensure(); this.pickSlot(i); });
      // spinners above and below the slot cycle its letter — the touch
      // input path for phones, where there is no keyboard
      this.entryUI.add(this.mkSpinner(x, 212, true, i));
      this.entryUI.add(this.mkSpinner(x, 348, false, i));
    }

    this.hint = this.add.text(W / 2, 384, 'TAP THE ARROWS TO PICK LETTERS  ·  ENTER SUBMITS', {
      fontFamily: FONT, fontSize: '18px', color: '#9a92b0',
      stroke: '#000', strokeThickness: 4,
    }).setOrigin(0.5);
    this.entryUI.add(this.hint);

    // submitting needs a tap target too — Enter is keyboard-only;
    // SKIP records the run as '---' for players who skip the ceremony
    this.btnSubmit = makeButton(this, W / 2 - 105, 442, 'SUBMIT', () => this.submit());
    this.btnSkip = makeButton(this, W / 2 + 105, 442, 'SKIP', () => this.submit('---'));
    this.entryUI.add([this.btnSubmit, this.btnSkip]);

    this.refreshSlots();
  }

  /** up/down letter stepper for one slot: tap cycles one letter,
   *  holding it keeps cycling. Drawn as graphics — the Anton webfont
   *  has no arrow glyphs. */
  mkSpinner(x, y, up, slotIdx) {
    const c = this.add.container(x, y);
    const g = this.add.graphics();
    g.fillStyle(0xffd23f, 1);
    g.lineStyle(4, 0x000000, 1);
    if (up) {
      g.fillTriangle(-20, 12, 20, 12, 0, -16);
      g.strokeTriangle(-20, 12, 20, 12, 0, -16);
    } else {
      g.fillTriangle(-20, -12, 20, -12, 0, 16);
      g.strokeTriangle(-20, -12, 20, -12, 0, 16);
    }
    c.add(g);
    c.setSize(60, 44);
    c.setInteractive({ useHandCursor: true });
    c.on('pointerdown', () => {
      sfx.ensure();
      this.cycleLetter(slotIdx, up ? 1 : -1);
      this.clearHold();
      this.holdTimer = this.time.delayedCall(340, () => {
        this.holdTimer = this.time.addEvent({
          delay: 110, loop: true, callback: () => this.cycleLetter(slotIdx, up ? 1 : -1),
        });
      });
    });
    c.on('pointerup', () => this.clearHold());
    c.on('pointerout', () => this.clearHold());
    return c;
  }

  clearHold() {
    if (this.holdTimer) { this.holdTimer.remove(false); this.holdTimer = null; }
  }

  /** wrap a slot's letter one step forward (+1) or back (-1) */
  cycleLetter(i, dir) {
    if (this.submitted) return;
    const cur = this.chars[i];
    // only a real A–Z cycles; empty slots and the '---' skip placeholder
    // start fresh at A (up) / Z (down) instead of wrapping from '-'
    const isLetter = cur && cur >= 'A' && cur <= 'Z';
    this.chars[i] = isLetter
      ? String.fromCharCode(65 + ((cur.charCodeAt(0) - 65 + dir + 26) % 26))
      : (dir > 0 ? 'A' : 'Z');
    this.slot = i;
    sfx.uiSelect();
    this.refreshSlots();
  }

  pickSlot(i) {
    if (this.submitted) return;
    this.slot = i;
    sfx.uiSelect();
    this.refreshSlots();
  }

  refreshSlots() {
    if (this.pulse) { this.pulse.stop(); this.pulse = null; }
    for (let i = 0; i < 3; i++) {
      // gray '?' marks an empty slot, gold shows a picked letter —
      // the old '_' placeholder was a hairline in Anton and read as blank
      this.slotTexts[i].setText(this.chars[i] || '?');
      this.slotTexts[i].setColor(this.chars[i] ? '#ffd23f' : '#8f86a8');
      this.slotTexts[i].setScale(1);
    }
    // active slot pulses gently — the only selection cue
    if (!this.submitted) {
      this.pulse = this.tweens.add({
        targets: this.slotTexts[this.slot], scale: 1.18,
        duration: 420, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
      });
    }
  }

  submit(override) {
    if (this.submitted) return;
    const initials = override || this.chars.join('');
    if (!override && (initials.length < 3 || this.chars.some((c) => !c))) {
      this.hint.setColor('#ff5533');
      this.hint.setText('ENTER ALL 3 LETTERS!');
      return;
    }
    this.submitted = true;
    savedInitials = initials; // remembered for subsequent runs
    const entry = {
      initials,
      score: this.result.score,
      distance: this.result.distance,
      date: new Date().toISOString().slice(0, 10),
    };
    submitGlobalScore(entry)
      .then((list) => this.showBoard(list, entry, false))
      .catch(() => this.showBoard(LocalBoard.add(entry), entry, true));
  }

  showBoard(list, entry, offline) {
    this.entryUI.setVisible(false);
    const { width: W } = this.scale;

    const made = list.some((e) => e.initials === entry.initials && e.score === entry.score);
    if (made) {
      const badge = this.add.text(W / 2, 170, '★ NEW RECORD! ★', {
        fontFamily: FONT, fontSize: '32px', color: '#7cfc9b',
        stroke: '#000', strokeThickness: 6,
      }).setOrigin(0.5);
      this.boardUI.add(badge);
    }

    const head = this.add.text(W / 2, 220, offline ? 'LOCAL HI-SCORE (OFFLINE)' : 'GLOBAL HI-SCORE', {
      fontFamily: FONT, fontSize: '26px', color: '#ffd23f',
      stroke: '#000', strokeThickness: 6,
    }).setOrigin(0.5);
    this.boardUI.add(head);

    const ranks = ['1ST', '2ND', '3RD'];
    list.slice(0, 3).forEach((e, i) => {
      const mine = e.initials === entry.initials && e.score === entry.score;
      const row = this.add.text(W / 2, 268 + i * 44, `${ranks[i]}   ${e.initials}   ${String(e.score).padStart(7, '0')}   ${e.distance}m`, {
        fontFamily: FONT, fontSize: '26px',
        color: mine ? '#7cfc9b' : '#e8e2f4',
        stroke: '#000', strokeThickness: 5,
      }).setOrigin(0.5);
      this.boardUI.add(row);
    });
    if (list.length === 0) {
      const none = this.add.text(W / 2, 268, 'NO SCORES STORED', {
        fontFamily: FONT, fontSize: '22px', color: '#9a92b0', stroke: '#000', strokeThickness: 4,
      }).setOrigin(0.5);
      this.boardUI.add(none);
    }

    this.boardUI.setVisible(true);
    this.btnAgain = makeButton(this, W / 2 - 130, 460, 'PLAY AGAIN', () => this.playAgain());
    this.btnTitle = makeButton(this, W / 2 + 130, 460, 'TITLE', () => this.scene.start('title'));
    this.boardUI.add([this.btnAgain, this.btnTitle]);
  }

  playAgain() {
    this.scene.start('game');
  }
}

/* ============================================================
 * GAME CONFIG
 * ============================================================ */
const config = {
  type: Phaser.AUTO,
  parent: 'game',
  width: 960,
  height: 540,
  backgroundColor: '#160d24',
  physics: {
    default: 'arcade',
    arcade: { gravity: { y: 0 }, debug: false },
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [BootScene, TitleScene, GameScene, ScoreScene],
};

window.addEventListener('load', () => {
  window.otterGame = new Phaser.Game(config);
});