/* ============================================================
 * Otter Grind — procedural sprite engine.
 * Draws every game asset on canvas with thick outlines,
 * gradients and detail (SF3-inspired gritty cartoon look).
 * If AI-generated images exist at assets/sprites/*.{webp,png} the boot
 * loader prefers them; these canvas drawings are the fallback.
 * ============================================================ */

const Sprites = (() => {
  function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return [c, c.getContext('2d')];
  }

  function rng(seed) {
    let s = seed >>> 0;
    return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  }

  const INK = '#20100a';
  function ink(ctx, w = 7) {
    ctx.lineWidth = w;
    ctx.strokeStyle = INK;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  function vGrad(ctx, x, y0, y1, stops) {
    const g = ctx.createLinearGradient(x, y0, x, y1);
    for (const [o, c] of stops) g.addColorStop(o, c);
    return g;
  }

  /* ---------------- OTTER ---------------- */

  function drawBoard(ctx) {
    // deck
    ctx.beginPath();
    ctx.moveTo(118, 470);
    ctx.quadraticCurveTo(100, 452, 122, 448);      // kicked tail
    ctx.lineTo(440, 448);
    ctx.quadraticCurveTo(478, 446, 466, 470);      // kicked nose
    ctx.closePath();
    ctx.fillStyle = vGrad(ctx, 0, 440, 480, [[0, '#3a3a44'], [1, '#17171d']]);
    ctx.fill(); ink(ctx, 7);
    // red stripe on deck
    ctx.beginPath();
    ctx.moveTo(130, 456); ctx.lineTo(452, 456);
    ctx.lineWidth = 6; ctx.strokeStyle = '#c8332b'; ctx.stroke();
    // trucks
    ctx.fillStyle = '#8b8f9c';
    ctx.fillRect(168, 470, 26, 14); ctx.fillRect(386, 470, 26, 14);
    ink(ctx, 4);
    // wheels
    for (const wx of [181, 399]) {
      ctx.beginPath(); ctx.arc(wx, 498, 19, 0, Math.PI * 2);
      ctx.fillStyle = vGrad(ctx, 0, 480, 516, [[0, '#e04a3a'], [1, '#8f1f16']]);
      ctx.fill(); ink(ctx, 6);
      ctx.beginPath(); ctx.arc(wx - 5, 492, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#ffd9d0'; ctx.fill();
    }
  }

  function drawOtterBase(ctx, o = {}) {
    const arms = o.arms || 'trail';   // 'trail' | 'spread' | 'flail' | 'raise'
    const eyes = o.eyes || 'normal';  // 'normal' | 'x'
    const tuck = o.tuck || 0;         // 0..1 leg tuck

    const FUR_T = '#9a6a3d', FUR_B = '#6b4423', FUR_D = '#4e3016';
    const CREAM = '#efd9ae', CREAM_D = '#d9bd85';

    // ---- tail (behind everything) ----
    ctx.beginPath();
    ctx.moveTo(190, 400);
    ctx.quadraticCurveTo(90, 420, 52, 486);
    ctx.quadraticCurveTo(110, 470, 150, 452);
    ctx.quadraticCurveTo(196, 436, 214, 420);
    ctx.closePath();
    ctx.fillStyle = vGrad(ctx, 0, 390, 490, [[0, FUR_T], [1, FUR_D]]);
    ctx.fill(); ink(ctx, 7);

    // ---- back arm (trailing) ----
    ctx.beginPath();
    if (arms === 'spread') { ctx.moveTo(268, 330); ctx.quadraticCurveTo(190, 280, 138, 236); }
    else if (arms === 'flail') { ctx.moveTo(268, 330); ctx.quadraticCurveTo(200, 250, 170, 180); }
    else if (arms === 'raise') { ctx.moveTo(268, 330); ctx.quadraticCurveTo(212, 206, 196, 88); }
    else { ctx.moveTo(262, 336); ctx.quadraticCurveTo(196, 322, 152, 292); }
    ctx.lineWidth = 34; ctx.strokeStyle = FUR_B; ctx.lineCap = 'round'; ctx.stroke();
    ctx.lineWidth = 40; ctx.strokeStyle = INK; ctx.globalAlpha = 0.0; ctx.stroke(); ctx.globalAlpha = 1;
    // back glove
    const bgx = arms === 'spread' ? 138 : arms === 'flail' ? 170 : arms === 'raise' ? 196 : 152;
    const bgy = arms === 'spread' ? 236 : arms === 'flail' ? 180 : arms === 'raise' ? 88 : 292;
    ctx.beginPath(); ctx.arc(bgx, bgy, 21, 0, Math.PI * 2);
    ctx.fillStyle = '#3c2a1a'; ctx.fill(); ink(ctx, 5);

    // ---- legs on the board ----
    const footY = 448 - tuck * 46;
    for (const [hx, fx] of [[224, 206], [268, 300]]) {
      ctx.beginPath();
      ctx.moveTo(hx, 420);
      ctx.quadraticCurveTo(hx + 26, 436 - tuck * 20, fx, footY);
      ctx.lineWidth = 30; ctx.strokeStyle = FUR_B; ctx.stroke();
      // foot
      ctx.beginPath(); ctx.ellipse(fx + 6, footY - 4, 24, 13, 0, 0, Math.PI * 2);
      ctx.fillStyle = FUR_D; ctx.fill(); ink(ctx, 5);
    }

    // ---- body ----
    ctx.beginPath();
    ctx.ellipse(272, 366, 108, 88, -0.24, 0, Math.PI * 2);
    ctx.fillStyle = vGrad(ctx, 0, 270, 460, [[0, FUR_T], [0.75, FUR_B], [1, FUR_D]]);
    ctx.fill(); ink(ctx, 8);
    // fur tufts along the back
    ctx.fillStyle = FUR_T;
    for (const [tx, ty] of [[208, 300], [246, 282], [292, 278]]) {
      ctx.beginPath();
      ctx.moveTo(tx, ty + 14); ctx.lineTo(tx - 8, ty - 10); ctx.lineTo(tx + 12, ty + 2);
      ctx.closePath(); ctx.fill();
    }
    // belly
    ctx.beginPath();
    ctx.ellipse(298, 396, 66, 54, -0.2, 0, Math.PI * 2);
    ctx.fillStyle = vGrad(ctx, 0, 340, 450, [[0, CREAM], [1, CREAM_D]]);
    ctx.fill();

    // ---- head ----
    ctx.beginPath(); ctx.arc(382, 238, 80, 0, Math.PI * 2);
    ctx.fillStyle = vGrad(ctx, 0, 160, 320, [[0, FUR_T], [1, FUR_B]]);
    ctx.fill(); ink(ctx, 8);
    // ear
    ctx.beginPath(); ctx.arc(330, 172, 21, 0, Math.PI * 2);
    ctx.fillStyle = FUR_D; ctx.fill(); ink(ctx, 6);
    ctx.beginPath(); ctx.arc(330, 172, 10, 0, Math.PI * 2);
    ctx.fillStyle = '#2c1a0e'; ctx.fill();

    // muzzle
    ctx.beginPath(); ctx.ellipse(428, 262, 56, 42, 0.1, 0, Math.PI * 2);
    ctx.fillStyle = vGrad(ctx, 0, 220, 305, [[0, CREAM], [1, CREAM_D]]);
    ctx.fill(); ink(ctx, 6);
    // nose
    ctx.beginPath();
    ctx.moveTo(452, 244);
    ctx.quadraticCurveTo(478, 244, 474, 260);
    ctx.quadraticCurveTo(468, 274, 452, 266);
    ctx.closePath();
    ctx.fillStyle = '#241209'; ctx.fill();
    // mouth
    ctx.beginPath();
    ctx.moveTo(462, 272); ctx.quadraticCurveTo(446, 292, 424, 286);
    ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
    // whiskers
    ctx.lineWidth = 3; ctx.strokeStyle = '#fff8ec';
    for (const [wy, bend] of [[252, -6], [264, 0], [276, 6]]) {
      ctx.beginPath();
      ctx.moveTo(446, wy);
      ctx.quadraticCurveTo(486, wy + bend, 512, wy + bend * 2);
      ctx.stroke();
    }

    // eyes
    if (eyes === 'x') {
      ctx.lineWidth = 6; ctx.strokeStyle = INK;
      ctx.beginPath();
      ctx.moveTo(382, 214); ctx.lineTo(410, 242);
      ctx.moveTo(410, 214); ctx.lineTo(382, 242);
      ctx.stroke();
    } else {
      ctx.beginPath(); ctx.ellipse(398, 226, 17, 20, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#fffdf6'; ctx.fill(); ink(ctx, 4);
      ctx.beginPath(); ctx.arc(404, 228, 9, 0, Math.PI * 2);
      ctx.fillStyle = '#1c0f06'; ctx.fill();
      ctx.beginPath(); ctx.arc(407, 224, 3.5, 0, Math.PI * 2);
      ctx.fillStyle = '#fff'; ctx.fill();
      // determined brow
      ctx.beginPath();
      ctx.moveTo(376, 202); ctx.lineTo(416, 210);
      ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.stroke();
    }

    // ---- bandana ----
    ctx.beginPath();
    ctx.moveTo(318, 296);
    ctx.quadraticCurveTo(376, 330, 428, 300);
    ctx.quadraticCurveTo(420, 344, 366, 352);
    ctx.quadraticCurveTo(322, 344, 310, 316);
    ctx.closePath();
    ctx.fillStyle = vGrad(ctx, 0, 290, 355, [[0, '#d84031'], [1, '#8f1f16']]);
    ctx.fill(); ink(ctx, 6);
    // fluttering tails
    ctx.beginPath();
    ctx.moveTo(316, 310);
    ctx.quadraticCurveTo(250, 330, 216, 306);
    ctx.quadraticCurveTo(248, 352, 312, 336);
    ctx.closePath();
    ctx.fillStyle = '#b32b20'; ctx.fill(); ink(ctx, 5);
    ctx.beginPath();
    ctx.moveTo(318, 326);
    ctx.quadraticCurveTo(262, 366, 226, 356);
    ctx.quadraticCurveTo(268, 388, 322, 348);
    ctx.closePath();
    ctx.fillStyle = '#d84031'; ctx.fill(); ink(ctx, 5);

    // ---- front arm ----
    ctx.beginPath();
    if (arms === 'spread') { ctx.moveTo(336, 330); ctx.quadraticCurveTo(420, 300, 478, 268); }
    else if (arms === 'flail') { ctx.moveTo(336, 330); ctx.quadraticCurveTo(400, 250, 430, 190); }
    else if (arms === 'raise') { ctx.moveTo(336, 330); ctx.quadraticCurveTo(452, 206, 452, 88); }
    else { ctx.moveTo(336, 344); ctx.quadraticCurveTo(404, 366, 448, 392); }
    ctx.lineWidth = 34; ctx.strokeStyle = FUR_T; ctx.stroke();
    const fgx = arms === 'spread' ? 478 : arms === 'flail' ? 430 : arms === 'raise' ? 452 : 448;
    const fgy = arms === 'spread' ? 268 : arms === 'flail' ? 190 : arms === 'raise' ? 88 : 392;
    ctx.beginPath(); ctx.arc(fgx, fgy, 21, 0, Math.PI * 2);
    ctx.fillStyle = '#3c2a1a'; ctx.fill(); ink(ctx, 5);

    // ---- goggles pushed up on forehead ----
    ctx.beginPath();
    ctx.moveTo(312, 196); ctx.quadraticCurveTo(382, 150, 448, 186);
    ctx.lineWidth = 12; ctx.strokeStyle = '#2c1a0e'; ctx.stroke();
    for (const [gx, gy] of [[344, 176], [398, 162]]) {
      ctx.beginPath(); ctx.arc(gx, gy, 26, 0, Math.PI * 2);
      ctx.fillStyle = '#c9963c'; ctx.fill(); ink(ctx, 5);
      ctx.beginPath(); ctx.arc(gx, gy, 17, 0, Math.PI * 2);
      ctx.fillStyle = vGrad(ctx, 0, gy - 17, gy + 17, [[0, '#9fd8e8'], [1, '#3f7d96']]);
      ctx.fill();
      ctx.beginPath(); ctx.arc(gx - 6, gy - 6, 5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fill();
    }

    // rim light on top of head/body
    ctx.beginPath();
    ctx.arc(382, 238, 74, -2.4, -0.7);
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(255,226,170,0.55)'; ctx.stroke();
  }

  function otterCanvas(pose) {
    const [c, ctx] = canvas(560, 560);
    if (pose === 'ride') {
      drawBoard(ctx);
      drawOtterBase(ctx, { arms: 'trail' });
    } else if (pose === 'jump') {
      ctx.save();
      ctx.translate(280, 400); ctx.rotate(-0.30); ctx.translate(-280, -400);
      drawBoard(ctx);
      drawOtterBase(ctx, { arms: 'spread', tuck: 0.8 });
      ctx.restore();
    } else if (pose === 'duck') {
      ctx.save();
      ctx.translate(0, 480); ctx.scale(1, 0.58); ctx.translate(0, -480);
      drawBoard(ctx);
      drawOtterBase(ctx, { arms: 'trail', tuck: 0.3 });
      ctx.restore();
      // speed lines
      ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      for (const [y0, y1] of [[300, 296], [340, 338], [380, 380]]) {
        ctx.beginPath(); ctx.moveTo(20, y0); ctx.lineTo(120, y1); ctx.stroke();
      }
    } else if (pose === 'hit') {
      // tumbling otter
      ctx.save();
      ctx.translate(280, 300); ctx.rotate(2.6); ctx.translate(-280, -300);
      drawOtterBase(ctx, { arms: 'flail', eyes: 'x', tuck: 0.6 });
      ctx.restore();
      // board flying away above
      ctx.save();
      ctx.translate(430, 120); ctx.rotate(0.9); ctx.translate(-290, -470); ctx.scale(0.8, 0.8);
      drawBoard(ctx);
      ctx.restore();
    } else if (pose === 'victory') {
      // standing tall, board hoisted overhead (drawn first: hands grip it on top)
      ctx.save();
      ctx.translate(0, -380);
      drawBoard(ctx);
      ctx.restore();
      drawOtterBase(ctx, { arms: 'raise' });
    }
    return c;
  }

  /* ---------------- OBSTACLES ---------------- */

  function drawCrate() {
    const [c, ctx] = canvas(260, 240);
    ctx.fillStyle = vGrad(ctx, 0, 0, 240, [[0, '#a5713d'], [1, '#6e4520']]);
    ctx.fillRect(10, 10, 240, 220);
    ink(ctx, 9);
    // planks
    ctx.lineWidth = 5; ctx.strokeStyle = '#54331a';
    for (const y of [64, 118, 172]) {
      ctx.beginPath(); ctx.moveTo(12, y); ctx.lineTo(248, y); ctx.stroke();
    }
    // diagonal brace
    ctx.beginPath(); ctx.moveTo(16, 224); ctx.lineTo(244, 16);
    ctx.lineWidth = 22; ctx.strokeStyle = '#8a5a2e'; ctx.stroke();
    ctx.lineWidth = 4; ctx.strokeStyle = '#54331a'; ctx.stroke();
    // metal bands
    ctx.fillStyle = '#4a4f5a';
    ctx.fillRect(38, 10, 18, 220); ctx.fillRect(204, 10, 18, 220);
    ctx.fillStyle = '#6d7482';
    ctx.fillRect(42, 10, 6, 220); ctx.fillRect(208, 10, 6, 220);
    // nails
    ctx.fillStyle = '#2b2f38';
    for (const [nx, ny] of [[47, 30], [47, 210], [213, 30], [213, 210], [130, 40], [130, 200]]) {
      ctx.beginPath(); ctx.arc(nx, ny, 5, 0, Math.PI * 2); ctx.fill();
    }
    // top highlight
    ctx.fillStyle = 'rgba(255,230,180,0.25)';
    ctx.fillRect(10, 10, 240, 12);
    return c;
  }

  function drawBarrel() {
    const [c, ctx] = canvas(240, 280);
    // body
    ctx.beginPath();
    ctx.moveTo(30, 30);
    ctx.quadraticCurveTo(14, 140, 30, 250);
    ctx.lineTo(210, 250);
    ctx.quadraticCurveTo(226, 140, 210, 30);
    ctx.closePath();
    ctx.fillStyle = vGrad(ctx, 30, 0, 210, [[0, '#d84a35'], [0.5, '#a82818'], [1, '#7c1a0e']]);
    ctx.fill(); ink(ctx, 8);
    // lid
    ctx.beginPath(); ctx.ellipse(120, 30, 90, 20, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#c23a28'; ctx.fill(); ink(ctx, 7);
    ctx.beginPath(); ctx.ellipse(120, 30, 60, 12, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#8f2416'; ctx.fill();
    // ribs
    ctx.lineWidth = 10; ctx.strokeStyle = '#7c1a0e';
    for (const y of [95, 190]) {
      ctx.beginPath(); ctx.moveTo(24, y); ctx.quadraticCurveTo(120, y + 14, 216, y); ctx.stroke();
    }
    // warning stripe band
    ctx.save();
    ctx.beginPath(); ctx.rect(22, 126, 196, 34); ctx.clip();
    ctx.fillStyle = '#e8b52a'; ctx.fillRect(22, 126, 196, 34);
    ctx.fillStyle = '#241a10';
    for (let x = 0; x < 260; x += 40) {
      ctx.beginPath();
      ctx.moveTo(22 + x, 160); ctx.lineTo(42 + x, 126);
      ctx.lineTo(62 + x, 126); ctx.lineTo(42 + x, 160);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    ctx.lineWidth = 4; ctx.strokeStyle = INK;
    ctx.strokeRect(22, 126, 196, 34);
    // rust spots
    const r = rng(7);
    ctx.fillStyle = 'rgba(90,50,20,0.55)';
    for (let i = 0; i < 8; i++) {
      const x = 40 + r() * 160, y = 50 + r() * 190;
      ctx.beginPath(); ctx.ellipse(x, y, 6 + r() * 10, 4 + r() * 6, r() * 3, 0, Math.PI * 2); ctx.fill();
    }
    // highlight
    ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(255,200,170,0.35)';
    ctx.beginPath(); ctx.moveTo(48, 50); ctx.quadraticCurveTo(38, 140, 48, 230); ctx.stroke();
    return c;
  }

  function drawBranch() {
    const [c, ctx] = canvas(320, 520);
    // main branch hanging from top
    ctx.beginPath();
    ctx.moveTo(140, 0);
    ctx.quadraticCurveTo(180, 140, 150, 260);
    ctx.quadraticCurveTo(130, 360, 170, 440);
    ctx.lineTo(206, 452);
    ctx.quadraticCurveTo(170, 360, 188, 262);
    ctx.quadraticCurveTo(216, 140, 178, 0);
    ctx.closePath();
    ctx.fillStyle = vGrad(ctx, 0, 0, 460, [[0, '#6e4a26'], [1, '#4a2f14']]);
    ctx.fill(); ink(ctx, 7);
    // side twigs
    ctx.lineWidth = 12; ctx.strokeStyle = '#5a3a1c';
    ctx.beginPath(); ctx.moveTo(160, 200); ctx.quadraticCurveTo(230, 220, 268, 280); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(150, 330); ctx.quadraticCurveTo(90, 350, 66, 410); ctx.stroke();
    // leaf clusters
    const r = rng(11);
    const cluster = (cx, cy, s) => {
      for (let i = 0; i < 9; i++) {
        const a = r() * Math.PI * 2, d = r() * 46 * s;
        const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.8;
        ctx.beginPath(); ctx.ellipse(x, y, 30 * s, 15 * s, a, 0, Math.PI * 2);
        ctx.fillStyle = i % 2 ? '#2c5a2e' : '#1e4423';
        ctx.fill(); ink(ctx, 4);
      }
      ctx.beginPath(); ctx.ellipse(cx - 8 * s, cy - 10 * s, 22 * s, 10 * s, -0.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(150,220,130,0.35)'; ctx.fill();
    };
    cluster(250, 300, 1.0);
    cluster(70, 430, 0.9);
    cluster(180, 480, 1.1);
    cluster(120, 120, 0.8);
    return c;
  }

  function drawBarricade() {
    const [c, ctx] = canvas(340, 560);
    // steel posts
    ctx.fillStyle = '#5a606c';
    ctx.fillRect(40, 60, 26, 480); ctx.fillRect(274, 60, 26, 480);
    ink(ctx, 6);
    // cross braces
    ctx.lineWidth = 14; ctx.strokeStyle = '#454b56';
    ctx.beginPath(); ctx.moveTo(56, 140); ctx.lineTo(286, 300); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(286, 140); ctx.lineTo(56, 300); ctx.stroke();
    // concrete blocks
    const block = (x, y, w, h) => {
      ctx.beginPath(); ctx.roundRect(x, y, w, h, 10);
      ctx.fillStyle = vGrad(ctx, 0, y, y + h, [[0, '#b9bcc2'], [1, '#82868e']]);
      ctx.fill(); ink(ctx, 7);
      ctx.lineWidth = 3; ctx.strokeStyle = '#6a6e76';
      ctx.beginPath(); ctx.moveTo(x + 12, y + h * 0.4); ctx.lineTo(x + w - 18, y + h * 0.55); ctx.stroke();
    };
    block(20, 320, 140, 100);
    block(180, 320, 140, 100);
    block(60, 210, 220, 100);
    block(30, 430, 280, 110);
    // striped beam on top
    ctx.save();
    ctx.beginPath(); ctx.rect(16, 120, 308, 52); ctx.clip();
    ctx.fillStyle = '#e8e4da'; ctx.fillRect(16, 120, 308, 52);
    ctx.fillStyle = '#e07020';
    for (let x = -40; x < 340; x += 64) {
      ctx.beginPath();
      ctx.moveTo(16 + x, 172); ctx.lineTo(48 + x, 120);
      ctx.lineTo(80 + x, 120); ctx.lineTo(48 + x, 172);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.strokeRect(16, 120, 308, 52);
    // warning light
    ctx.beginPath(); ctx.arc(170, 96, 22, 0, Math.PI * 2);
    ctx.fillStyle = vGrad(ctx, 0, 74, 118, [[0, '#ffd23f'], [1, '#e07020']]);
    ctx.fill(); ink(ctx, 6);
    ctx.beginPath(); ctx.arc(163, 89, 7, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fill();
    return c;
  }

  /* ---------------- PLATFORMS ---------------- */

  function drawLog() {
    const [c, ctx] = canvas(560, 170);
    ctx.beginPath(); ctx.roundRect(8, 10, 544, 150, 74);
    ctx.fillStyle = vGrad(ctx, 0, 10, 160, [[0, '#a5764a'], [0.5, '#7c5330'], [1, '#54371c']]);
    ctx.fill(); ink(ctx, 8);
    // bark lines
    ctx.lineWidth = 4; ctx.strokeStyle = '#4a2f16';
    const r = rng(3);
    for (let i = 0; i < 7; i++) {
      const y = 30 + r() * 110;
      ctx.beginPath();
      ctx.moveTo(30 + r() * 60, y);
      ctx.quadraticCurveTo(280, y + (r() - 0.5) * 24, 520 - r() * 60, y);
      ctx.stroke();
    }
    // knots
    for (const [kx, ky] of [[150, 70], [400, 100]]) {
      ctx.beginPath(); ctx.ellipse(kx, ky, 22, 15, 0.3, 0, Math.PI * 2);
      ctx.fillStyle = '#5a3a1c'; ctx.fill(); ink(ctx, 4);
      ctx.beginPath(); ctx.ellipse(kx, ky, 10, 6, 0.3, 0, Math.PI * 2);
      ctx.fillStyle = '#3c2610'; ctx.fill();
    }
    // waterline stripe
    ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(90,140,110,0.6)';
    ctx.beginPath(); ctx.moveTo(20, 132); ctx.quadraticCurveTo(280, 142, 540, 132); ctx.stroke();
    // top rim light
    ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(255,230,180,0.4)';
    ctx.beginPath(); ctx.moveTo(40, 26); ctx.quadraticCurveTo(280, 14, 520, 26); ctx.stroke();
    // end rings
    ctx.beginPath(); ctx.ellipse(30, 85, 16, 58, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#c9a06a'; ctx.fill(); ink(ctx, 5);
    ctx.beginPath(); ctx.ellipse(30, 85, 7, 26, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#8a6238'; ctx.fill();
    return c;
  }

  function drawDock() {
    const [c, ctx] = canvas(500, 190);
    // support legs
    ctx.fillStyle = '#4a3018';
    ctx.fillRect(60, 110, 34, 76); ctx.fillRect(406, 110, 34, 76);
    ink(ctx, 6);
    // edge beam
    ctx.beginPath(); ctx.roundRect(6, 78, 488, 40, 8);
    ctx.fillStyle = vGrad(ctx, 0, 78, 118, [[0, '#7c5330'], [1, '#54371c']]);
    ctx.fill(); ink(ctx, 7);
    // planks
    for (let i = 0; i < 5; i++) {
      const x = 10 + i * 97;
      ctx.beginPath(); ctx.roundRect(x, 14, 92, 68, 6);
      ctx.fillStyle = vGrad(ctx, 0, 14, 82, [[0, i % 2 ? '#a5764a' : '#96683e'], [1, '#6e4520']]);
      ctx.fill(); ink(ctx, 6);
      // grain
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(60,38,18,0.7)';
      ctx.beginPath(); ctx.moveTo(x + 10, 36 + i * 4); ctx.quadraticCurveTo(x + 46, 44, x + 82, 34 + i * 5); ctx.stroke();
      // nails
      ctx.fillStyle = '#2b2f38';
      ctx.beginPath(); ctx.arc(x + 12, 24, 4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x + 80, 24, 4, 0, Math.PI * 2); ctx.fill();
    }
    return c;
  }

  /* ---------------- POWER-UPS ---------------- */

  function glow(ctx, color) {
    const g = ctx.createRadialGradient(100, 100, 10, 100, 100, 96);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 200, 200);
  }

  function drawShieldPU() {
    const [c, ctx] = canvas(200, 200);
    glow(ctx, 'rgba(255,210,63,0.55)');
    ctx.beginPath();
    ctx.moveTo(100, 22);
    ctx.quadraticCurveTo(160, 40, 168, 66);
    ctx.quadraticCurveTo(170, 130, 100, 178);
    ctx.quadraticCurveTo(30, 130, 32, 66);
    ctx.quadraticCurveTo(40, 40, 100, 22);
    ctx.closePath();
    ctx.fillStyle = vGrad(ctx, 0, 22, 178, [[0, '#ffe08a'], [0.5, '#f0b429'], [1, '#b07a12']]);
    ctx.fill(); ink(ctx, 8);
    ctx.beginPath();
    ctx.moveTo(100, 40);
    ctx.quadraticCurveTo(148, 54, 152, 74);
    ctx.quadraticCurveTo(154, 122, 100, 158);
    ctx.quadraticCurveTo(46, 122, 48, 74);
    ctx.quadraticCurveTo(52, 54, 100, 40);
    ctx.closePath();
    ctx.lineWidth = 5; ctx.strokeStyle = '#8a5c08'; ctx.stroke();
    // paw emblem
    ctx.fillStyle = '#6e4423';
    ctx.beginPath(); ctx.ellipse(100, 112, 26, 20, 0, 0, Math.PI * 2); ctx.fill();
    for (const [tx, ty] of [[72, 84], [92, 74], [112, 74], [130, 84]]) {
      ctx.beginPath(); ctx.ellipse(tx, ty, 10, 13, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath(); ctx.moveTo(56, 56); ctx.quadraticCurveTo(70, 40, 92, 34); ctx.stroke();
    return c;
  }

  function drawMagnetPU() {
    const [c, ctx] = canvas(200, 200);
    glow(ctx, 'rgba(255,80,60,0.5)');
    // horseshoe
    ctx.beginPath();
    ctx.arc(100, 92, 52, Math.PI, 0);
    ctx.lineTo(152, 150);
    ctx.lineTo(118, 150);
    ctx.lineTo(118, 92);
    ctx.arc(100, 92, 18, 0, Math.PI, true);
    ctx.lineTo(82, 150);
    ctx.lineTo(48, 150);
    ctx.closePath();
    ctx.fillStyle = vGrad(ctx, 0, 40, 150, [[0, '#e85545'], [1, '#a02418']]);
    ctx.fill(); ink(ctx, 7);
    // silver tips
    ctx.fillStyle = '#c9ccd4';
    ctx.fillRect(48, 138, 34, 26); ctx.fillRect(118, 138, 34, 26);
    ink(ctx, 5);
    // sparks
    ctx.lineWidth = 5; ctx.strokeStyle = '#ffe08a';
    for (const [sx, sy] of [[40, 120], [160, 120], [100, 30]]) {
      ctx.beginPath();
      ctx.moveTo(sx, sy); ctx.lineTo(sx + 8, sy - 10); ctx.lineTo(sx + 2, sy - 12); ctx.lineTo(sx + 12, sy - 24);
      ctx.stroke();
    }
    return c;
  }

  function drawClockPU() {
    const [c, ctx] = canvas(200, 200);
    glow(ctx, 'rgba(80,220,240,0.5)');
    // crown
    ctx.fillStyle = '#3fa8c8';
    ctx.fillRect(88, 12, 24, 18); ink(ctx, 5);
    ctx.beginPath(); ctx.arc(100, 10, 12, 0, Math.PI * 2);
    ctx.fillStyle = '#7fd8ee'; ctx.fill(); ink(ctx, 5);
    // face
    ctx.beginPath(); ctx.arc(100, 108, 66, 0, Math.PI * 2);
    ctx.fillStyle = vGrad(ctx, 0, 42, 174, [[0, '#eafcff'], [1, '#a8dce8']]);
    ctx.fill(); ink(ctx, 8);
    ctx.beginPath(); ctx.arc(100, 108, 66, 0, Math.PI * 2);
    ctx.lineWidth = 10; ctx.strokeStyle = '#2a8ba8'; ctx.stroke();
    // ticks
    ctx.lineWidth = 5; ctx.strokeStyle = '#2a6a80';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(100 + Math.cos(a) * 54, 108 + Math.sin(a) * 54);
      ctx.lineTo(100 + Math.cos(a) * 60, 108 + Math.sin(a) * 60);
      ctx.stroke();
    }
    // hands
    ctx.lineWidth = 7; ctx.strokeStyle = '#173c4a';
    ctx.beginPath(); ctx.moveTo(100, 108); ctx.lineTo(100, 66); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(100, 108); ctx.lineTo(134, 122); ctx.stroke();
    ctx.beginPath(); ctx.arc(100, 108, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#e05540'; ctx.fill();
    // slow-time motion arcs
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(127,216,238,0.8)';
    ctx.beginPath(); ctx.arc(100, 108, 82, 2.4, 3.6); ctx.stroke();
    ctx.beginPath(); ctx.arc(100, 108, 90, 2.5, 3.4); ctx.stroke();
    return c;
  }

  function drawX2PU() {
    const [c, ctx] = canvas(200, 200);
    glow(ctx, 'rgba(190,110,255,0.5)');
    // faceted gem
    ctx.beginPath();
    ctx.moveTo(100, 18); ctx.lineTo(168, 62); ctx.lineTo(152, 158);
    ctx.lineTo(100, 186); ctx.lineTo(48, 158); ctx.lineTo(32, 62);
    ctx.closePath();
    ctx.fillStyle = vGrad(ctx, 0, 18, 186, [[0, '#d98cff'], [0.5, '#9a3fe0'], [1, '#5f1da0']]);
    ctx.fill(); ink(ctx, 8);
    // facets
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.moveTo(100, 18); ctx.lineTo(100, 186);
    ctx.moveTo(32, 62); ctx.lineTo(152, 158);
    ctx.moveTo(168, 62); ctx.lineTo(48, 158);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath(); ctx.moveTo(100, 18); ctx.lineTo(168, 62); ctx.lineTo(100, 70); ctx.closePath(); ctx.fill();
    // x2
    ctx.font = '900 64px Anton, Impact, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 10; ctx.strokeStyle = INK;
    ctx.strokeText('x2', 100, 106);
    ctx.fillStyle = '#fff';
    ctx.fillText('x2', 100, 106);
    return c;
  }

  function drawGunPU() {
    const [c, ctx] = canvas(200, 200);
    glow(ctx, 'rgba(255,140,60,0.5)');
    // chrome blaster, side profile facing right
    ctx.beginPath();
    ctx.moveTo(30, 78); ctx.lineTo(150, 78); ctx.lineTo(172, 92); ctx.lineTo(172, 108);
    ctx.lineTo(120, 118); ctx.lineTo(104, 150); ctx.lineTo(76, 150); ctx.lineTo(84, 118);
    ctx.lineTo(30, 112); ctx.closePath();
    ctx.fillStyle = vGrad(ctx, 0, 78, 150, [[0, '#e8e8f0'], [0.5, '#9aa0b0'], [1, '#5a6070']]);
    ctx.fill(); ink(ctx, 8);
    // orange energy cell
    ctx.beginPath(); ctx.arc(110, 96, 16, 0, Math.PI * 2);
    ctx.fillStyle = '#ff8833'; ctx.fill(); ink(ctx, 5);
    ctx.beginPath(); ctx.arc(110, 96, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd23f'; ctx.fill();
    return c;
  }

  function drawFish() {
    const [c, ctx] = canvas(160, 120);
    glow(ctx, 'rgba(255,220,120,0.45)');
    // tail
    ctx.beginPath();
    ctx.moveTo(38, 60); ctx.lineTo(8, 34); ctx.quadraticCurveTo(2, 60, 8, 86);
    ctx.closePath();
    ctx.fillStyle = '#8fa3b8'; ctx.fill(); ink(ctx, 5);
    // body
    ctx.beginPath(); ctx.ellipse(84, 60, 52, 32, 0, 0, Math.PI * 2);
    ctx.fillStyle = vGrad(ctx, 0, 28, 92, [[0, '#e8eef4'], [0.6, '#aebdcd'], [1, '#71839a']]);
    ctx.fill(); ink(ctx, 6);
    // dorsal fin
    ctx.beginPath();
    ctx.moveTo(70, 32); ctx.quadraticCurveTo(88, 6, 108, 30);
    ctx.closePath();
    ctx.fillStyle = '#8fa3b8'; ctx.fill(); ink(ctx, 5);
    // scales
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(70,90,110,0.6)';
    for (const [sx, sy] of [[70, 52], [88, 62], [104, 50], [76, 72], [96, 78]]) {
      ctx.beginPath(); ctx.arc(sx, sy, 9, 0.4, 2.6); ctx.stroke();
    }
    // gill + eye
    ctx.lineWidth = 4; ctx.strokeStyle = '#5a6c82';
    ctx.beginPath(); ctx.arc(112, 60, 16, -1.1, 1.1); ctx.stroke();
    ctx.beginPath(); ctx.arc(122, 52, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#fff'; ctx.fill(); ink(ctx, 3);
    ctx.beginPath(); ctx.arc(124, 52, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = '#1c2430'; ctx.fill();
    return c;
  }

  /* ---------------- BOSSES (fallback art, strict side view, facing left) ---------------- */

  function drawBossEagle() {
    const [c, ctx] = canvas(340, 260);
    glow(ctx, 'rgba(255,210,63,0.25)');
    // far wing (behind body)
    ctx.beginPath();
    ctx.moveTo(190, 120); ctx.quadraticCurveTo(250, 30, 330, 46);
    ctx.quadraticCurveTo(280, 70, 262, 96); ctx.quadraticCurveTo(230, 130, 196, 142);
    ctx.closePath();
    ctx.fillStyle = '#4e3016'; ctx.fill(); ink(ctx, 6);
    // body
    ctx.beginPath(); ctx.ellipse(170, 150, 78, 48, -0.15, 0, Math.PI * 2);
    ctx.fillStyle = vGrad(ctx, 0, 100, 200, [[0, '#7a4a24'], [1, '#4e3016']]);
    ctx.fill(); ink(ctx, 7);
    // near wing (spread up-left)
    ctx.beginPath();
    ctx.moveTo(180, 130); ctx.quadraticCurveTo(140, 40, 40, 24);
    ctx.quadraticCurveTo(96, 66, 118, 92); ctx.quadraticCurveTo(150, 128, 178, 146);
    ctx.closePath();
    ctx.fillStyle = vGrad(ctx, 0, 24, 146, [[0, '#8a5528'], [1, '#5d3a1a']]);
    ctx.fill(); ink(ctx, 7);
    // feather lines on the near wing
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(32,16,10,0.55)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(170 - i * 6, 132 + i * 4);
      ctx.quadraticCurveTo(120 - i * 12, 80 - i * 8, 60 - i * 6, 34 + i * 4);
      ctx.stroke();
    }
    // white head
    ctx.beginPath(); ctx.ellipse(96, 118, 40, 32, 0.1, 0, Math.PI * 2);
    ctx.fillStyle = vGrad(ctx, 0, 86, 150, [[0, '#f4f0e6'], [1, '#cfc8b8']]);
    ctx.fill(); ink(ctx, 6);
    // hooked beak, open
    ctx.beginPath();
    ctx.moveTo(62, 112); ctx.quadraticCurveTo(30, 112, 26, 128);
    ctx.quadraticCurveTo(44, 126, 58, 124); ctx.closePath();
    ctx.fillStyle = '#f0b028'; ctx.fill(); ink(ctx, 5);
    ctx.beginPath();
    ctx.moveTo(60, 126); ctx.quadraticCurveTo(40, 138, 34, 148);
    ctx.quadraticCurveTo(52, 142, 64, 134); ctx.closePath();
    ctx.fillStyle = '#d89a1e'; ctx.fill(); ink(ctx, 4);
    // eye + brow
    ctx.beginPath(); ctx.arc(88, 108, 8, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd23f'; ctx.fill(); ink(ctx, 3);
    ctx.beginPath(); ctx.arc(86, 108, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = '#1c1208'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(70, 98); ctx.lineTo(104, 100);
    ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
    // tail feathers
    ctx.beginPath();
    ctx.moveTo(238, 158); ctx.lineTo(316, 176); ctx.lineTo(310, 200);
    ctx.quadraticCurveTo(268, 196, 240, 180); ctx.closePath();
    ctx.fillStyle = '#e8e2d4'; ctx.fill(); ink(ctx, 5);
    // talons reaching left
    ctx.lineWidth = 9; ctx.strokeStyle = '#f0b028'; ctx.lineCap = 'round';
    for (const [tx, ty] of [[110, 196], [134, 204]]) {
      ctx.beginPath(); ctx.moveTo(tx + 22, ty - 18); ctx.lineTo(tx, ty); ctx.stroke();
      ctx.lineWidth = 5;
      for (const a of [-0.5, 0.1, 0.7]) {
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.quadraticCurveTo(tx - 12, ty + 4 + a * 8, tx - 18, ty + 14 + a * 10);
        ctx.stroke();
      }
      ctx.lineWidth = 9;
    }
    return c;
  }

  function drawBossShark() {
    const [c, ctx] = canvas(360, 220);
    glow(ctx, 'rgba(65,217,255,0.22)');
    // tail (right)
    ctx.beginPath();
    ctx.moveTo(300, 110); ctx.quadraticCurveTo(340, 60, 352, 34);
    ctx.quadraticCurveTo(330, 96, 336, 112);
    ctx.quadraticCurveTo(330, 140, 348, 186);
    ctx.quadraticCurveTo(326, 160, 298, 128); ctx.closePath();
    ctx.fillStyle = '#5d7488'; ctx.fill(); ink(ctx, 6);
    // body
    ctx.beginPath();
    ctx.moveTo(20, 118);
    ctx.quadraticCurveTo(60, 52, 170, 62);
    ctx.quadraticCurveTo(280, 72, 306, 112);
    ctx.quadraticCurveTo(270, 158, 160, 162);
    ctx.quadraticCurveTo(60, 160, 20, 118);
    ctx.closePath();
    ctx.fillStyle = vGrad(ctx, 0, 60, 162, [[0, '#6d8498'], [0.62, '#8ba0b2'], [0.75, '#e9eef2'], [1, '#f4f6f7']]);
    ctx.fill(); ink(ctx, 7);
    // dorsal fin
    ctx.beginPath();
    ctx.moveTo(170, 64); ctx.quadraticCurveTo(196, 12, 232, 58);
    ctx.closePath();
    ctx.fillStyle = '#5d7488'; ctx.fill(); ink(ctx, 6);
    // pectoral fin
    ctx.beginPath();
    ctx.moveTo(150, 150); ctx.quadraticCurveTo(140, 196, 112, 206);
    ctx.quadraticCurveTo(150, 186, 172, 156); ctx.closePath();
    ctx.fillStyle = '#5d7488'; ctx.fill(); ink(ctx, 5);
    // open jaw: lower lobe + teeth
    ctx.beginPath();
    ctx.moveTo(24, 122); ctx.quadraticCurveTo(60, 160, 118, 158);
    ctx.quadraticCurveTo(80, 140, 60, 128); ctx.closePath();
    ctx.fillStyle = '#7c1f24'; ctx.fill(); ink(ctx, 5);
    ctx.fillStyle = '#f4f2ea';
    for (let i = 0; i < 6; i++) {
      const tx = 34 + i * 15;
      ctx.beginPath();
      ctx.moveTo(tx, 118); ctx.lineTo(tx + 7, 132); ctx.lineTo(tx + 14, 118);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(tx + 4, 150); ctx.lineTo(tx + 10, 138); ctx.lineTo(tx + 16, 150);
      ctx.closePath(); ctx.fill();
    }
    // eye + gills
    ctx.beginPath(); ctx.arc(84, 92, 8, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd23f'; ctx.fill(); ink(ctx, 3);
    ctx.beginPath(); ctx.arc(82, 92, 3.5, 0, Math.PI * 2);
    ctx.fillStyle = '#141a20'; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(50,64,78,0.7)';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.arc(128 + i * 14, 112, 20, -1.15, 1.15); ctx.stroke();
    }
    return c;
  }

  function drawBossWolf() {
    const [c, ctx] = canvas(360, 240);
    glow(ctx, 'rgba(192,123,255,0.2)');
    // tail (right, bushy, trailing)
    ctx.beginPath();
    ctx.moveTo(282, 118); ctx.quadraticCurveTo(340, 96, 352, 132);
    ctx.quadraticCurveTo(356, 168, 306, 162);
    ctx.quadraticCurveTo(288, 150, 280, 138); ctx.closePath();
    ctx.fillStyle = vGrad(ctx, 0, 96, 168, [[0, '#8d93a0'], [1, '#565c68']]);
    ctx.fill(); ink(ctx, 6);
    // body (lunging low)
    ctx.beginPath();
    ctx.moveTo(60, 130);
    ctx.quadraticCurveTo(120, 74, 210, 86);
    ctx.quadraticCurveTo(290, 96, 300, 132);
    ctx.quadraticCurveTo(280, 168, 190, 170);
    ctx.quadraticCurveTo(100, 168, 60, 130);
    ctx.closePath();
    ctx.fillStyle = vGrad(ctx, 0, 74, 170, [[0, '#7d8390'], [0.55, '#9aa0ac'], [1, '#5b616d']]);
    ctx.fill(); ink(ctx, 7);
    // darker saddle
    ctx.beginPath();
    ctx.moveTo(120, 92); ctx.quadraticCurveTo(200, 78, 270, 104);
    ctx.quadraticCurveTo(200, 96, 130, 104); ctx.closePath();
    ctx.fillStyle = 'rgba(40,44,52,0.55)'; ctx.fill();
    // hind leg (tucked)
    ctx.beginPath();
    ctx.moveTo(268, 140); ctx.quadraticCurveTo(300, 170, 288, 206);
    ctx.quadraticCurveTo(268, 214, 258, 200); ctx.quadraticCurveTo(262, 170, 250, 152);
    ctx.closePath();
    ctx.fillStyle = '#6a707c'; ctx.fill(); ink(ctx, 6);
    // front leg (reaching left)
    ctx.beginPath();
    ctx.moveTo(110, 140); ctx.quadraticCurveTo(84, 176, 62, 206);
    ctx.lineTo(84, 214); ctx.quadraticCurveTo(108, 184, 128, 156);
    ctx.closePath();
    ctx.fillStyle = '#6a707c'; ctx.fill(); ink(ctx, 6);
    // head
    ctx.beginPath(); ctx.ellipse(84, 108, 44, 34, 0.12, 0, Math.PI * 2);
    ctx.fillStyle = vGrad(ctx, 0, 74, 142, [[0, '#9aa0ac'], [1, '#666c78']]);
    ctx.fill(); ink(ctx, 6);
    // ears
    for (const [ex, flip] of [[64, 1], [96, 1]]) {
      ctx.beginPath();
      ctx.moveTo(ex, 82); ctx.lineTo(ex - 10 * flip, 52); ctx.lineTo(ex + 16 * flip, 68);
      ctx.closePath();
      ctx.fillStyle = '#565c68'; ctx.fill(); ink(ctx, 5);
    }
    // snout + open jaw
    ctx.beginPath();
    ctx.moveTo(52, 104); ctx.quadraticCurveTo(18, 106, 14, 118);
    ctx.quadraticCurveTo(34, 122, 52, 120); ctx.closePath();
    ctx.fillStyle = '#7d8390'; ctx.fill(); ink(ctx, 5);
    ctx.beginPath();
    ctx.moveTo(50, 122); ctx.quadraticCurveTo(28, 136, 22, 146);
    ctx.quadraticCurveTo(44, 140, 58, 130); ctx.closePath();
    ctx.fillStyle = '#6d3038'; ctx.fill(); ink(ctx, 4);
    ctx.fillStyle = '#f4f2ea';
    for (let i = 0; i < 4; i++) {
      const tx = 24 + i * 9;
      ctx.beginPath();
      ctx.moveTo(tx, 120); ctx.lineTo(tx + 4, 130); ctx.lineTo(tx + 8, 120);
      ctx.closePath(); ctx.fill();
    }
    // eye + brow
    ctx.beginPath(); ctx.arc(74, 98, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#ffb028'; ctx.fill(); ink(ctx, 3);
    ctx.beginPath(); ctx.arc(72, 98, 3, 0, Math.PI * 2);
    ctx.fillStyle = '#1c1208'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(58, 88); ctx.lineTo(88, 92);
    ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
    return c;
  }

  function drawBossOrca() {
    const [c, ctx] = canvas(360, 220);
    glow(ctx, 'rgba(111,140,255,0.22)');
    // tail (right)
    ctx.beginPath();
    ctx.moveTo(298, 108); ctx.quadraticCurveTo(338, 62, 350, 38);
    ctx.quadraticCurveTo(330, 96, 334, 112);
    ctx.quadraticCurveTo(330, 138, 346, 182);
    ctx.quadraticCurveTo(324, 158, 296, 126); ctx.closePath();
    ctx.fillStyle = '#14181f'; ctx.fill(); ink(ctx, 6);
    // body
    ctx.beginPath();
    ctx.moveTo(22, 112);
    ctx.quadraticCurveTo(70, 48, 180, 58);
    ctx.quadraticCurveTo(286, 68, 304, 110);
    ctx.quadraticCurveTo(268, 156, 160, 160);
    ctx.quadraticCurveTo(64, 158, 22, 112);
    ctx.closePath();
    ctx.fillStyle = vGrad(ctx, 0, 50, 160, [[0, '#232a36'], [0.7, '#12161d'], [1, '#0b0e13']]);
    ctx.fill(); ink(ctx, 7);
    // white belly patch
    ctx.beginPath();
    ctx.moveTo(40, 132); ctx.quadraticCurveTo(120, 162, 210, 150);
    ctx.quadraticCurveTo(140, 158, 60, 144); ctx.closePath();
    ctx.fillStyle = '#eef1f4'; ctx.fill();
    // dorsal fin
    ctx.beginPath();
    ctx.moveTo(168, 60); ctx.quadraticCurveTo(188, 4, 226, 54);
    ctx.closePath();
    ctx.fillStyle = '#14181f'; ctx.fill(); ink(ctx, 6);
    // pectoral fin
    ctx.beginPath();
    ctx.moveTo(150, 146); ctx.quadraticCurveTo(142, 192, 112, 204);
    ctx.quadraticCurveTo(152, 184, 174, 152); ctx.closePath();
    ctx.fillStyle = '#14181f'; ctx.fill(); ink(ctx, 5);
    // white eye patch
    ctx.beginPath(); ctx.ellipse(72, 88, 16, 10, -0.25, 0, Math.PI * 2);
    ctx.fillStyle = '#f2f4f6'; ctx.fill(); ink(ctx, 4);
    ctx.beginPath(); ctx.arc(70, 88, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#0b0e13'; ctx.fill();
    // mouth line + teeth
    ctx.beginPath();
    ctx.moveTo(24, 116); ctx.quadraticCurveTo(56, 132, 96, 134);
    ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = '#f4f2ea';
    for (let i = 0; i < 5; i++) {
      const tx = 30 + i * 13;
      ctx.beginPath();
      ctx.moveTo(tx, 120); ctx.lineTo(tx + 5, 130); ctx.lineTo(tx + 10, 121);
      ctx.closePath(); ctx.fill();
    }
    // saddle patch (grey, behind dorsal)
    ctx.beginPath();
    ctx.moveTo(238, 74); ctx.quadraticCurveTo(268, 84, 282, 102);
    ctx.quadraticCurveTo(258, 96, 236, 88); ctx.closePath();
    ctx.fillStyle = 'rgba(160,170,182,0.7)'; ctx.fill();
    return c;
  }

  /* ---------------- BACKDROPS ---------------- */

  function drawSkyline() {
    const [c, ctx] = canvas(1600, 320);
    const r = rng(42);
    let x = 0;
    while (x < 1600) {
      const w = 60 + r() * 110;
      const h = 90 + r() * 200;
      const y = 320 - h;
      const shade = 24 + Math.floor(r() * 14);
      ctx.fillStyle = `rgb(${shade},${shade + 6},${shade + 22})`;
      ctx.fillRect(x, y, w, h);
      // roof details
      if (r() > 0.6) {
        ctx.fillRect(x + w * 0.3, y - 18, w * 0.4, 18);
        if (r() > 0.5) ctx.fillRect(x + w * 0.45, y - 44, 6, 26); // antenna
      }
      // lit windows
      ctx.fillStyle = 'rgba(255,214,110,0.85)';
      for (let wy = y + 14; wy < 300; wy += 26) {
        for (let wx = x + 8; wx < x + w - 12; wx += 20) {
          if (r() > 0.72) ctx.fillRect(wx, wy, 8, 12);
        }
      }
      x += w + 4 + r() * 14;
    }
    return c;
  }

  function drawTrees() {
    const [c, ctx] = canvas(1600, 280);
    const r = rng(99);
    // rolling hills
    ctx.beginPath();
    ctx.moveTo(0, 280);
    ctx.lineTo(0, 200);
    for (let x = 0; x <= 1600; x += 100) {
      ctx.quadraticCurveTo(x + 50, 170 + r() * 60, x + 100, 200 + r() * 40);
    }
    ctx.lineTo(1600, 280);
    ctx.closePath();
    ctx.fillStyle = '#16301c';
    ctx.fill();
    // pines
    const pine = (px, s) => {
      const baseY = 230;
      ctx.fillStyle = '#3c2a16';
      ctx.fillRect(px - 5 * s, baseY - 10 * s, 10 * s, 26 * s);
      for (let i = 0; i < 3; i++) {
        const w = (60 - i * 14) * s, yTop = baseY - (70 + i * 42) * s;
        ctx.beginPath();
        ctx.moveTo(px, yTop);
        ctx.lineTo(px + w / 2, yTop + 56 * s);
        ctx.lineTo(px - w / 2, yTop + 56 * s);
        ctx.closePath();
        ctx.fillStyle = i % 2 ? '#1e4423' : '#25522b';
        ctx.fill();
        ctx.lineWidth = 4; ctx.strokeStyle = '#0f2413'; ctx.stroke();
      }
    };
    let x = 20;
    while (x < 1600) {
      pine(x, 0.7 + r() * 0.7);
      x += 70 + r() * 110;
    }
    return c;
  }

  function drawGround() {
    const [c, ctx] = canvas(800, 140);
    // dirt base
    ctx.fillStyle = vGrad(ctx, 0, 0, 140, [[0, '#5a3c1e'], [1, '#3a2410']]);
    ctx.fillRect(0, 0, 800, 140);
    // boardwalk planks (top 46px), seams every 40px -> tiles cleanly
    ctx.fillStyle = vGrad(ctx, 0, 0, 46, [[0, '#a5764a'], [1, '#7c5330']]);
    ctx.fillRect(0, 0, 800, 46);
    ctx.lineWidth = 4; ctx.strokeStyle = '#4a2f16';
    for (let x = 0; x <= 800; x += 40) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 46); ctx.stroke();
    }
    // grain
    const r = rng(5);
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(60,38,18,0.6)';
    for (let i = 0; i < 26; i++) {
      const y = 6 + r() * 34, x0 = r() * 800;
      ctx.beginPath(); ctx.moveTo(x0, y); ctx.quadraticCurveTo(x0 + 20, y + 3, x0 + 40, y); ctx.stroke();
    }
    // top highlight + dirt edge
    ctx.fillStyle = 'rgba(255,226,170,0.35)';
    ctx.fillRect(0, 0, 800, 6);
    ctx.fillStyle = '#2c1a0c';
    ctx.fillRect(0, 46, 800, 8);
    // pebbles in dirt
    ctx.fillStyle = 'rgba(150,120,80,0.5)';
    for (let i = 0; i < 40; i++) {
      const px = r() * 800, py = 60 + r() * 74;
      ctx.beginPath(); ctx.ellipse(px, py, 3 + r() * 5, 2 + r() * 3, 0, 0, Math.PI * 2); ctx.fill();
    }
    return c;
  }

  function drawTitleArt() {
    const [c, ctx] = canvas(1200, 675);
    // sunset sky
    ctx.fillStyle = vGrad(ctx, 0, 0, 675, [[0, '#241537'], [0.45, '#7a2d4e'], [0.75, '#d8622f'], [1, '#f0a04a']]);
    ctx.fillRect(0, 0, 1200, 675);
    // sun
    const sg = ctx.createRadialGradient(860, 430, 20, 860, 430, 190);
    sg.addColorStop(0, 'rgba(255,230,150,0.95)');
    sg.addColorStop(0.4, 'rgba(255,170,80,0.55)');
    sg.addColorStop(1, 'rgba(255,170,80,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(600, 180, 560, 500);
    ctx.beginPath(); ctx.arc(860, 430, 90, 0, Math.PI * 2);
    ctx.fillStyle = '#ffe6a0'; ctx.fill();
    // skyline silhouette
    const r = rng(42);
    let x = 0;
    ctx.fillStyle = '#1c2438';
    while (x < 1200) {
      const w = 60 + r() * 100, h = 60 + r() * 150;
      ctx.fillRect(x, 560 - h, w, h + 40);
      x += w + 6;
    }
    // water
    ctx.fillStyle = vGrad(ctx, 0, 560, 675, [[0, '#3a2440'], [1, '#1c1228']]);
    ctx.fillRect(0, 600, 1200, 75);
    ctx.fillStyle = 'rgba(255,200,110,0.5)';
    for (let i = 0; i < 14; i++) {
      const wy = 608 + r() * 60, wx = 760 + r() * 200;
      ctx.fillRect(wx, wy, 30 + r() * 60, 4);
    }
    // motion streaks
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    for (const [y0, len] of [[300, 180], [360, 240], [420, 150], [240, 120]]) {
      ctx.beginPath(); ctx.moveTo(60, y0); ctx.lineTo(60 + len, y0 - 20); ctx.stroke();
    }
    // hero otter, big jump pose
    ctx.save();
    ctx.translate(180, 60); ctx.scale(1.05, 1.05);
    const otterC = otterCanvas('jump');
    ctx.drawImage(otterC, 0, 0);
    ctx.restore();
    // vignette
    const vg = ctx.createRadialGradient(600, 337, 260, 600, 337, 700);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(10,4,16,0.55)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, 1200, 675);
    return c;
  }

  /* ---------------- PUBLIC API ---------------- */

  const DRAWERS = {
    otterRide: () => otterCanvas('ride'),
    otterJump: () => otterCanvas('jump'),
    otterDuck: () => otterCanvas('duck'),
    otterHit: () => otterCanvas('hit'),
    otterVictory: () => otterCanvas('victory'),
    // fallbacks: plain poses (the weapons themselves only exist in the AI art)
    otterGunRide: () => otterCanvas('ride'),
    otterGunJump: () => otterCanvas('jump'),
    otterGunDuck: () => otterCanvas('duck'),
    otterRocketRide: () => otterCanvas('ride'),
    otterRocketJump: () => otterCanvas('jump'),
    otterRocketDuck: () => otterCanvas('duck'),
    crate: drawCrate,
    barrel: drawBarrel,
    branch: drawBranch,
    barricade: drawBarricade,
    platLog: drawLog,
    platDock: drawDock,
    puShield: drawShieldPU,
    puMagnet: drawMagnetPU,
    puClock: drawClockPU,
    puX2: drawX2PU,
    puGun: drawGunPU,
    puRocket: drawGunPU,
    fish: drawFish,
    bossEagle: drawBossEagle,
    bossShark: drawBossShark,
    bossWolf: drawBossWolf,
    bossOrca: drawBossOrca,
    skyline: drawSkyline,
    trees: drawTrees,
    ground: drawGround,
    titleArt: drawTitleArt,
  };

  function makeAll(scene, keys) {
    for (const key of keys) {
      const draw = DRAWERS[key];
      if (!draw) continue;
      if (scene.textures.exists(key)) scene.textures.remove(key);
      scene.textures.addCanvas(key, draw());
    }
  }

  return { makeAll, DRAWERS, otterCanvas };
})();