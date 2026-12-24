/* ============================================================
 * Otter Grind — the player: states, hitboxes, jump/duck feel.
 * ============================================================ */

const PLAYER = {
  x: 200,
  groundY: 470,
  heights: { run: 150, jump: 150, duck: 92, hit: 130 },
  gravity: 1800,
  jumpV: 950,
  jumpCut: 380,      // early release cuts rise to this speed
  fastFall: 780,     // ducking in mid-air slams down
  airJumps: 1,       // extra mid-air boosts allowed per landing (double jump)
  coyoteMs: 90,
  bufferMs: 140,
};

class Player {
  constructor(scene) {
    this.scene = scene;
    this.sprite = scene.physics.add.sprite(PLAYER.x, PLAYER.groundY, 'otterRide');
    this.sprite.setOrigin(0.5, 1);
    this.sprite.setDepth(10);
    this.state = 'run';
    this.lastGrounded = 0;
    this.wasGrounded = true;
    this.bufferUntil = 0;
    this.airJumps = 0;
    this.invulnUntil = 0;
    this.fitBody();
  }

  setState(state) {
    if (this.state === state) return;
    this.state = state;
    this.applyTexture();
    this.fitBody();
  }

  /** pose texture, weapon-aware: rocket poses take priority, then the
   *  blaster, then plain; the hit tumble always uses the plain sprite */
  applyTexture() {
    const st = this.scene.state;
    // victory celebration outranks every pose: board aloft, arms up
    if (st && st.victory) {
      this.sprite.setTexture('otterVictory');
      return;
    }
    let map;
    if (st && st.rocketAmmo > 0) {
      map = { run: 'otterRocketRide', jump: 'otterRocketJump', duck: 'otterRocketDuck', hit: 'otterHit' };
    } else if (st && st.gunAmmo > 0) {
      map = { run: 'otterGunRide', jump: 'otterGunJump', duck: 'otterGunDuck', hit: 'otterHit' };
    } else {
      map = { run: 'otterRide', jump: 'otterJump', duck: 'otterDuck', hit: 'otterHit' };
    }
    this.sprite.setTexture(map[this.state]);
  }

  /** force-refresh the pose texture (gun picked up / ran dry) in place */
  retexture() {
    this.applyTexture();
    this.fitBody();
  }

  fitBody() {
    const tex = this.scene.textures.get(this.sprite.texture.key).getSourceImage();
    const st = this.scene.state;
    // the victory sprite carries the board overhead — scale it a bit taller
    const targetH = st && st.victory ? 185 : (PLAYER.heights[this.state] || PLAYER.heights.run);
    const s = targetH / tex.height;
    this.sprite.setScale(s);
    // hitbox hugs the otter's torso with grace on every edge — grazing the
    // art should not kill. The back edge is pulled well forward of the
    // sprite's centre: the skateboard tail behind the rider is thin air and
    // must never catch a hanging branch or clip a crate.
    this.sprite.body.setSize(tex.width * 0.367, tex.height * 0.666);
    this.sprite.body.setOffset(tex.width * 0.34, tex.height * 0.297);
  }

  grounded() {
    const b = this.sprite.body;
    return b.blocked.down || b.touching.down;
  }

  /** input: { jumpPressed, jumpHeld, down }. In slow-mo gravity is scaled by
   *  s and scroll by s, so jump power scales by √s — the apex height stays
   *  identical (v²s/2gs = v²/2g) while hang time stretches, keeping crates
   *  clearable at any slow factor. */  update(input, slowmo) {
    const b = this.sprite.body;
    const now = this.scene.time.now;
    const grounded = this.grounded();
    if (grounded) { this.lastGrounded = now; this.airJumps = 0; }
    const landed = !this.wasGrounded && grounded && this.state !== 'hit';
    this.wasGrounded = grounded;

    // jump: a fresh press in mid-air spends the one air jump (double jump);
    // grounded presses are buffered instead, so a press made just before
    // landing never eats the air jump
    if (input.jumpPressed) {
      input.jumpPressed = false;
      const inCoyote = now - this.lastGrounded < PLAYER.coyoteMs;
      if (!grounded && !inCoyote && this.airJumps < PLAYER.airJumps) {
        b.setVelocityY(-PLAYER.jumpV * Math.sqrt(slowmo));
        this.airJumps++;
        this.setState('jump');
        sfx.jump();
        this.scene.dustBurst(this.sprite.x, this.sprite.y, 8);
      } else {
        this.bufferUntil = now + PLAYER.bufferMs;
      }
    }
    if (this.bufferUntil > now && (grounded || now - this.lastGrounded < PLAYER.coyoteMs)) {
      b.setVelocityY(-PLAYER.jumpV * Math.sqrt(slowmo));
      this.bufferUntil = 0;
      // coyote time is for walking off a ledge, NOT for re-boosting off a
      // jump: once airborne the only way back up is the air jump or landing
      this.lastGrounded = -Infinity;
      this.setState('jump');
      sfx.jump();
      this.scene.dustBurst(this.sprite.x, this.sprite.y, 10);
    }

    // variable jump height: release early = shorter hop
    if (!input.jumpHeld && b.velocity.y < -PLAYER.jumpCut) {
      b.setVelocityY(-PLAYER.jumpCut);
    }

    // ducking in mid-air = fast fall
    if (input.down && !grounded && this.state !== 'hit') {
      b.setVelocityY(Math.max(b.velocity.y, PLAYER.fastFall * slowmo));
    }

    // resolve visual state
    let st;
    if (this.state === 'hit') st = 'hit';
    else if (grounded) st = input.down ? 'duck' : 'run';
    else st = input.down ? 'duck' : 'jump';
    if (st !== this.state) {
      if (st === 'duck') sfx.duck();
      this.setState(st);
    }

    if (landed) {
      sfx.land();
      this.scene.dustBurst(this.sprite.x, this.sprite.y, 12);
    }
  }

  blink(duration = 1000) {
    this.invulnUntil = this.scene.time.now + duration;
    this.scene.tweens.add({
      targets: this.sprite,
      alpha: 0.25,
      duration: 90,
      yoyo: true,
      repeat: Math.floor(duration / 180),
      onComplete: () => this.sprite.setAlpha(1),
    });
  }

  invulnerable() {
    return this.scene.time.now < this.invulnUntil;
  }
}