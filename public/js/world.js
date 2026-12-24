/* ============================================================
 * Otter Grind — the world: obstacles, platforms, pickups,
 * power-ups and the pattern-based spawner with round tiers.
 *
 * NOTE: bodies are configured AFTER being added to a physics
 * group — PhysicsGroup.add() resets member body flags
 * (allowGravity / immovable) back to their defaults.
 * ============================================================ */

const WORLD = {
  mPerPx: 1 / 8,          // meters per scrolled pixel
  roundLenM: 1200,        // meters per round
  baseSpeed: 300,         // px/s at round 1, 0m
  speedPerM: 0.12,        // speed gained per meter (softened for progress)
  speedPerRound: 25,      // extra speed per round advanced
  maxSpeed: 760,          // cap, reached later now that gains are gentler
};

class World {
  constructor(scene) {
    this.scene = scene;
    this.obstacles = scene.physics.add.group();
    this.platforms = scene.physics.add.group();
    this.pickups = scene.physics.add.group();
    this.powerups = scene.physics.add.group();

    this.nextObstacleM = 100;   // first obstacle a little into the run
    this.nextFishM = 45;
    this.nextPowerM = 500 + Math.random() * 300;
  }

  /* ---------- entity factories ---------- */

  tex(key) {
    return this.scene.textures.get(key).getSourceImage();
  }

  mkObstacle(key, x, targetH) {
    // +6px: sink the base into the boardwalk so it reads as standing on it
    const s = this.scene.physics.add.sprite(x, PLAYER.groundY + 6, key);
    this.obstacles.add(s);
    s.setOrigin(0.5, 1);
    const t = this.tex(key);
    s.setScale(targetH / t.height);
    s.body.setAllowGravity(false);
    s.setImmovable(true);
    // hitbox with 5% grace per edge — visual grazing should not kill
    const bw = t.width * 0.82, bh = t.height * 0.88;
    s.body.setSize(bw * 0.9, bh * 0.9);
    s.body.setOffset(t.width * 0.09 + bw * 0.05, t.height * 0.12 + bh * 0.05);
    s.setDepth(8);
    return s;
  }

  /** branch hangs from the top of the screen; must duck under it */
  mkBranch(x) {
    const s = this.scene.physics.add.sprite(x, 0, 'branch');
    this.obstacles.add(s);
    s.setOrigin(0.5, 0);
    const t = this.tex('branch');
    // bottom tip lands 95px above the ground line -> forces a duck
    s.setScale((PLAYER.groundY - 95) / t.height);
    s.body.setAllowGravity(false);
    s.setImmovable(true);
    // only the visible tip cluster is lethal (measured from the art, with a
    // little inward grace) — the old full-width box killed on sparse leaves
    // the eye reads as safe. The bottom tip stays lethal right at the
    // visible tip: that is the duck test.
    s.body.setSize(t.width * 0.46, t.height);
    s.body.setOffset(t.width * 0.23, 0);
    s.setDepth(12);
    return s;
  }

  /** platform whose top (rideable) surface sits exactly at surfaceY */
  mkPlatform(key, x, surfaceY, targetH) {
    const s = this.scene.physics.add.sprite(x, surfaceY + targetH, key);
    this.platforms.add(s);
    s.setOrigin(0.5, 1);
    const t = this.tex(key);
    s.setScale(targetH / t.height);
    s.body.setAllowGravity(false);
    s.setImmovable(true);
    s.body.setSize(t.width * 0.92, t.height * 0.45);
    s.body.setOffset(t.width * 0.04, 0);
    s.setDepth(7);
    return s;
  }

  mkFish(x, y) {
    y = Math.min(y, PLAYER.groundY - 46); // never sink into the boardwalk
    const s = this.scene.physics.add.sprite(x, y, 'fish');
    this.pickups.add(s);
    const t = this.tex('fish');
    s.setScale(46 / t.height);
    s.body.setAllowGravity(false);
    s.body.setSize(t.width * 0.8, t.height * 0.8);
    s.body.setOffset(t.width * 0.1, t.height * 0.1);
    s.setDepth(9);
    return s;
  }

  mkPowerup(type, x, y) {
    const key = { shield: 'puShield', magnet: 'puMagnet', clock: 'puClock', x2: 'puX2', gun: 'puGun', rocket: 'puRocket' }[type];
    const s = this.scene.physics.add.sprite(x, y, key);
    this.powerups.add(s);
    const t = this.tex(key);
    s.setScale(66 / t.height);
    s.body.setAllowGravity(false);
    s.body.setSize(t.width * 0.85, t.height * 0.85);
    s.body.setOffset(t.width * 0.075, t.height * 0.075);
    s.setDepth(11);
    s.puType = type;
    // gentle hover bob
    this.scene.tweens.add({
      targets: s, y: y - 14, duration: 650, yoyo: true, repeat: -1, ease: 'Sine.easeInOut',
    });
    return s;
  }

  fishArc(cx, peakY, n = 6, spacing = 72) {
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0.5 : i / (n - 1);
      const x = cx + (i - (n - 1) / 2) * spacing;
      const y = peakY - Math.sin(t * Math.PI) * 70;
      this.mkFish(x, y);
    }
  }

  /* ---------- spawn patterns (round tiers) ---------- */

  patterns() {
    const g = PLAYER.groundY;
    const tier1 = [
      { w: 180, build: (w, x) => w.mkObstacle('crate', x, 95) },
      { w: 180, build: (w, x) => w.mkBranch(x) },
      { w: 260, build: (w, x) => { w.mkObstacle('crate', x, 95); w.fishArc(x + 20, g - 240, 5); } },
    ];
    const tier2 = [
      ...tier1,
      { w: 190, build: (w, x) => w.mkObstacle('barrel', x, 100) },
      // stairs over an impassable barricade: log -> dock -> drop
      {
        w: 820,
        build: (w, x) => {
          w.mkPlatform('platLog', x + 60, g - 150, 70);
          w.mkFish(x + 60, g - 210);
          w.mkObstacle('barricade', x + 330, 290);
          w.mkPlatform('platDock', x + 560, g - 310, 80);
          w.mkFish(x + 520, g - 380);
          w.mkFish(x + 600, g - 380);
        },
      },
    ];
    const tier3 = [
      ...tier2,
      // jump the crate, then immediately duck the branch
      { w: 640, build: (w, x) => { w.mkObstacle('crate', x, 95); w.mkBranch(x + 430); } },
      // floating platform chain with a barrel trap below
      {
        w: 640,
        build: (w, x) => {
          w.mkPlatform('platLog', x, g - 140, 70);
          w.mkObstacle('barrel', x + 170, 100);
          w.mkPlatform('platLog', x + 380, g - 260, 70);
          w.mkFish(x + 380, g - 330);
        },
      },
      // double barrel hop with a fish reward arc
      {
        w: 460,
        build: (w, x) => {
          w.mkObstacle('barrel', x, 100);
          w.mkObstacle('barrel', x + 220, 100);
          w.fishArc(x + 110, g - 260, 4, 66);
        },
      },
    ];
    return { 1: tier1, 2: tier2, 3: tier3 };
  }

  /** Is something already near spawnX? All entities scroll at the same speed,
   *  so any overlap is frozen in at spawn time — check before placing. */
  crowded(x, radius) {
    const near = (grp) => grp.getChildren().some((o) => Math.abs(o.x - x) < radius);
    return near(this.obstacles) || near(this.platforms) ||
           near(this.powerups) || near(this.pickups);
  }

  spawnPattern(distance, speed, round) {
    const tier = Math.min(3, round);
    const list = this.patterns()[tier];
    const p = Phaser.Utils.Array.GetRandom(list);
    const x = this.scene.scale.width + 140;
    if (this.crowded(x, 240)) { this.nextObstacleM = distance + 45; return; }
    p.build(this, x);
    // fairness: gaps shrink with rounds but never become impossible
    const fairness = Math.max(0.62, 1 - (round - 1) * 0.09);
    const gapPx = speed * (0.75 + Math.random() * 0.5) * fairness;
    this.nextObstacleM = distance + (p.w + gapPx) * WORLD.mPerPx;
  }

  spawnFishTrail() {
    const g = PLAYER.groundY;
    const style = Math.random();
    const n = 5 + Math.floor(Math.random() * 4);
    const x0 = this.scene.scale.width + 80;
    // keep the whole trail lane clear of obstacles/platforms/pickups
    for (let i = 0; i < n; i++) {
      if (this.crowded(x0 + i * 70, 140)) { this.nextFishM += 55; return; }
    }
    if (style < 0.4) {
      for (let i = 0; i < n; i++) this.mkFish(x0 + i * 70, g - 60);
    } else if (style < 0.75) {
      // wavy trail, biased upward so it never dips into the ground
      for (let i = 0; i < n; i++) this.mkFish(x0 + i * 70, g - 95 - (Math.sin(i * 0.9) * 0.5 + 0.5) * 75);
    } else {
      this.fishArc(x0 + n * 35, g - 160, n, 70);
    }
    this.nextFishM += 350 + Math.random() * 300;
  }

  spawnPowerup(round) {
    // weighted drop pool — weight = relative chance. The four utility
    // powerups each carry 1; the blaster (round 2+) and rocket launcher
    // (round 3+) carry extra weight so combat drops show up more often.
    // Odds: round 2 gun ~38% · round 3 gun ~31%, rocket ~19%.
    const pool = [['shield', 1], ['magnet', 1], ['clock', 1], ['x2', 1]];
    if (round >= 2) pool.push(['gun', 2.5]);
    if (round >= 3) pool.push(['rocket', 1.5]);
    const total = pool.reduce((sum, [, w]) => sum + w, 0);
    let roll = Math.random() * total;
    let type = pool[0][0];
    for (const [t, w] of pool) {
      roll -= w;
      if (roll < 0) { type = t; break; }
    }
    const g = PLAYER.groundY;
    const x = this.scene.scale.width + 80;
    if (this.crowded(x, 190)) { this.nextPowerM += 45; return; }
    const high = Math.random() < 0.45; // some baited up high, needing a jump
    this.mkPowerup(type, x, high ? g - 210 : g - 60);
    this.nextPowerM += 700 + Math.random() * 500;
  }

  /* ---------- per-frame ---------- */

  update(dt, speed, distance, round, dead) {
    if (dead) return; // freeze the world during the death animation

    const vx = -speed;
    const cull = (group, margin) => {
      for (const o of group.getChildren().slice()) {
        o.setVelocity(vx, 0); // also cancels leftover magnet drift (vy)
        if (o.x < -margin) o.destroy();
      }
    };
    cull(this.obstacles, 260);
    cull(this.platforms, 300);
    cull(this.pickups, 80);
    cull(this.powerups, 120);

    if (distance >= this.nextObstacleM) this.spawnPattern(distance, speed, round);
    if (distance >= this.nextFishM) this.spawnFishTrail();
    if (distance >= this.nextPowerM) this.spawnPowerup(round);
  }
}