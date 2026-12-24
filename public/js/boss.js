/* ============================================================
 * Otter Grind — boss fights. Every 10th round the skating stops
 * and a boss slides in on the right: the otter gets an
 * infinite-ammo blaster and must dodge three projectile lanes
 * (high / medium / low) while shooting back.
 *   round 10 -> EAGLE · round 20 -> SHARK · round 30 -> WOLF
 *   round 40 -> ORCA (final) — defeating it wins the game.
 * ============================================================ */

const BOSSES = [
  { tex: 'bossEagle', name: 'EAGLE', hp: 22, tint: 0xffd23f, hoverY: 280, move: 'fly',  shotSpeed: 430, interval: 1.60, triple: 0.15 },
  { tex: 'bossShark', name: 'SHARK', hp: 30, tint: 0x41d9ff, hoverY: 330, move: 'jump', shotSpeed: 470, interval: 1.45, triple: 0.30 },
  { tex: 'bossWolf',  name: 'WOLF',  hp: 38, tint: 0xc07bff, hoverY: 320, move: 'jump', shotSpeed: 510, interval: 1.30, triple: 0.45 },
  { tex: 'bossOrca',  name: 'ORCA',  hp: 48, tint: 0x6f8cff, hoverY: 325, move: 'jump', shotSpeed: 560, interval: 1.15, triple: 0.60 },
];

/* Projectile lanes, in game Y (ground = 470). Tuned against the otter's
 * torso-hugging hitbox (stand: ~365-465, duck: ~405-466, jump apex ~220):
 *   HIGH  (255) only catches a jumping otter  -> don't jump
 *   MEDIUM (382) catches standing/jumping     -> duck under it
 *   LOW  (447) catches standing/ducking       -> jump it */
const BOSS_LANES = [255, 382, 447];

class Boss {
  constructor(scene, index) {
    this.scene = scene;
    this.index = index;
    this.cfg = BOSSES[index];
    this.hp = this.cfg.hp;
    this.maxHp = this.cfg.hp;
    this.active = true;    // false once killed — stops attacks/updates
    this.entered = false;  // attacks begin only after the slide-in lands
    this.jumping = false;  // hop-style bosses: true while a leap tween owns y
    this.cool = 0.6;       // grace period after entry before first volley
    // fly-mode roaming state (eagle)
    this.retarget = 0.6;
    this.targetY = this.cfg.hoverY;

    const W = scene.scale.width;
    this.sprite = scene.physics.add.sprite(W + 240, this.cfg.hoverY, this.cfg.tex);
    scene.bossGroup.add(this.sprite);
    // PhysicsGroup.add() resets body flags — configure AFTER adding
    this.sprite.body.setAllowGravity(false);
    this.sprite.setImmovable(true);
    const t = scene.textures.get(this.cfg.tex).getSourceImage();
    this.sprite.setScale(300 / t.width); // big, looming ~300px-wide presence
    // generous hitbox spanning nearly the whole beast — and low enough that
    // the otter's muzzle line (y≈388) always crosses it
    this.sprite.body.setSize(t.width * 0.84, t.height * 0.9);
    this.sprite.body.setOffset(t.width * 0.08, t.height * 0.05);
    this.sprite.setDepth(11);

    // dramatic slide-in from off-screen right
    scene.tweens.add({
      targets: this.sprite, x: 730, duration: 900, ease: 'Cubic.easeOut',
      onComplete: () => { this.entered = true; },
    });
  }

  /** per-frame movement + attack cadence (skipped while paused/dead) */
  update(dt) {
    if (!this.active || !this.entered) return;
    if (this.cfg.move === 'fly') {
      // the eagle truly flies: every couple of seconds it picks a new
      // altitude and glides there, so it can hold ANY level — including
      // swooping down into the otter's muzzle line, then climbing away
      this.retarget -= dt;
      if (this.retarget <= 0) {
        this.targetY = 210 + Math.random() * 120; // 210..330
        this.retarget = 1.8 + Math.random() * 1.4;
      }
      this.sprite.y += (this.targetY - this.sprite.y) * Math.min(1, dt * 1.7);
    } else if (!this.jumping) {
      // hop-style bosses rest at their baseline with a lazy bob
      this.sprite.y = this.cfg.hoverY + Math.sin(this.scene.time.now / 480) * 10;
    }
    if (!this.jumping) {
      this.cool -= dt;
      if (this.cool <= 0) {
        this.attack();
        this.cool = this.cfg.interval * (0.85 + Math.random() * 0.3);
      }
    }
  }

  attack() {
    const lanes = Phaser.Utils.Array.Shuffle(BOSS_LANES.slice());
    const roll = Math.random();
    let pick;
    if (roll < this.cfg.triple) pick = lanes;                    // all three lanes
    else if (roll < this.cfg.triple + 0.35) pick = lanes.slice(0, 2); // two lanes
    else pick = [lanes[0]];                                      // single lane
    // hop-style bosses must LEAP to reach the high lane: spring up toward
    // it, fire the volley from up there, then drop back to the baseline
    if (this.cfg.move === 'jump' && pick.includes(BOSS_LANES[0])) {
      this.jumping = true;
      const scene = this.scene;
      scene.tweens.add({
        targets: this.sprite, y: BOSS_LANES[0] - 15, duration: 260, ease: 'Quad.easeOut',
        onComplete: () => {
          this.runVolley(pick);
          scene.time.delayedCall(pick.length * 230 + 300, () => {
            scene.tweens.add({
              targets: this.sprite, y: this.cfg.hoverY, duration: 460, ease: 'Quad.easeIn',
              onComplete: () => { this.jumping = false; },
            });
          });
        },
      });
      return;
    }
    this.runVolley(pick);
  }

  runVolley(pick) {
    pick.forEach((y, i) => {
      this.scene.time.delayedCall(i * 230, () => this.shoot(y));
    });
  }

  shoot(laneY) {
    if (!this.active) return;
    const scene = this.scene;
    const s = scene.physics.add.sprite(
      this.sprite.x - this.sprite.displayWidth * 0.42, laneY, 'bossShot');
    scene.bossShots.add(s);
    // group add resets body flags — configure after
    s.body.setAllowGravity(false);
    s.setTint(this.cfg.tint);
    s.setBlendMode(Phaser.BlendModes.ADD);
    s.setVelocityX(-this.cfg.shotSpeed);
    s.setDepth(12);
    // muzzle pop at the boss's front edge
    const f = scene.add.image(this.sprite.x - this.sprite.displayWidth * 0.45, laneY, 'flash')
      .setDepth(12).setScale(0.5).setAlpha(0.9).setTint(this.cfg.tint);
    scene.tweens.add({ targets: f, scale: 1.1, alpha: 0, duration: 130, onComplete: () => f.destroy() });
    sfx.bossShot();
  }

  /** returns true when this blow kills the boss */
  hit() {
    this.hp--;
    this.sprite.setTintFill(0xffffff);
    this.scene.time.delayedCall(70, () => {
      if (this.active) this.sprite.clearTint();
    });
    return this.hp <= 0;
  }
}