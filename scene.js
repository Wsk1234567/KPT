/* Draws the roadside world behind the ambulance on a canvas.
   KPTScene.paint(ctx, width, height, camera, hour) - camera is a distance along the road, hour is 0 to 24. */
const KPTScene = (() => {
  const LENGTH = 7600;
  const KEYS = [ // hour, sky top, sky bottom, light on objects
    [0, [5, 13, 18], [18, 51, 46], [.25, .36, .42]],
    [4.5, [8, 20, 34], [38, 66, 84], [.3, .4, .5]],
    [6.2, [46, 70, 112], [244, 156, 104], [.74, .62, .6]],
    [7.8, [98, 178, 206], [252, 232, 194], [1, .96, .88]],
    [12, [52, 146, 192], [206, 236, 230], [1, 1, 1]],
    [16.4, [84, 156, 184], [252, 224, 168], [1, .94, .82]],
    [18.6, [62, 46, 104], [246, 122, 72], [.8, .56, .54]],
    [20, [12, 20, 48], [58, 54, 92], [.34, .38, .52]],
    [24, [5, 13, 18], [18, 51, 46], [.25, .36, .42]]
  ];
  const mix = (a, b, t) => a + (b - a) * t, mix3 = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
  const css = (c, a = 1) => `rgba(${c.map(v => Math.round(v)).join()},${a})`;
  const rand = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  function light(hour) {
    const h = ((hour % 24) + 24) % 24; let i = 0;
    while (i < KEYS.length - 2 && KEYS[i + 1][0] <= h) i++;
    const a = KEYS[i], b = KEYS[i + 1], t = (h - a[0]) / (b[0] - a[0]);
    const amb = mix3(a[3], b[3], t);
    return { h, top: mix3(a[1], b[1], t), low: mix3(a[2], b[2], t), amb, night: Math.max(0, Math.min(1, (.82 - amb[1]) / .42)) };
  }

  /* World contents, placed once */
  const items = [], add = (x, kind, o = {}) => items.push({ x, kind, ...o });
  const r = rand(77);
  for (let x = 120; x < 1700; x += 430) add(x, 'house', { hue: ['#b9643c', '#3f7f78', '#c79a3e', '#7a5a8c'][(x / 430 | 0) % 4] });
  for (let x = 20; x < 1750; x += 150 + r() * 160) add(x, 'coco', { s: .8 + r() * .55, lean: r() - .5 });
  add(1960, 'bridge', { w: 760 });
  add(2900, 'school'); for (const x of [2790, 2860, 3560, 3730]) add(x, 'tree', { s: .75 + r() * .4 });
  for (let x = 3820; x < 4300; x += 92) add(x, 'oilpalm', { s: .85 + r() * .3 });
  add(4380, 'shops'); add(5120, 'clinic');
  for (let x = 5640; x < 6060; x += 100) add(x, 'oilpalm', { s: .8 + r() * .3 });
  add(6120, 'field'); for (let x = 7060; x < 7560; x += 190) add(x, 'tree', { s: .8 + r() * .5 });
  const order = { bridge: 0, school: 1, shops: 1, clinic: 1, house: 2, field: 2, tree: 3, oilpalm: 3, coco: 3 };
  items.sort((a, b) => order[a.kind] - order[b.kind]);
  const WIDTH = { house: 330, coco: 260, bridge: 780, school: 760, tree: 240, oilpalm: 220, shops: 640, clinic: 460, field: 900 };
  const stars = Array.from({ length: 110 }, () => [r(), r() * .62, .5 + r() * 1.3, r() * 6]);
  const clouds = Array.from({ length: 7 }, (_, i) => [i * 420 + r() * 200, .1 + r() * .24, .7 + r() * .8]);

  function paint(ctx, W, H, cam, hour, clock = 0, page = '') {
    const L = light(hour), n = L.night, u = Math.max(.52, Math.min(1.15, H / 800)), ground = H * .8;
    const memo = {};
    const c = (hex, a = 1) => {
      const k = hex + a; if (memo[k]) return memo[k];
      const v = [1, 3, 5].map((p, i) => parseInt(hex.slice(p, p + 2), 16) * L.amb[i]);
      return memo[k] = css(v, a);
    };
    const haze = (hex, t) => { const v = [1, 3, 5].map((p, i) => parseInt(hex.slice(p, p + 2), 16) * L.amb[i]); return css(mix3(v, L.low, t)); };
    const lamp = a => `rgba(255,206,120,${a})`;

    /* Sky */
    let g = ctx.createLinearGradient(0, 0, 0, ground);
    g.addColorStop(0, css(L.top)); g.addColorStop(1, css(L.low)); ctx.fillStyle = g; ctx.fillRect(0, 0, W, ground + 2);
    if (n > .05) for (const [x, y, s, p] of stars) { ctx.globalAlpha = n * (.45 + .4 * Math.sin(clock * 1.4 + p)); ctx.fillStyle = '#eef6f0'; ctx.fillRect(x * W, y * ground, s, s); }
    ctx.globalAlpha = 1;
    const sunT = (L.h - 6) / 13;
    if (sunT > 0 && sunT < 1) {
      const sx = W * (.12 + .78 * sunT), sy = ground * (.86 - .72 * Math.sin(sunT * Math.PI)), R = 44 * u, low = 1 - Math.sin(sunT * Math.PI);
      g = ctx.createRadialGradient(sx, sy, R * .5, sx, sy, R * 7); g.addColorStop(0, `rgba(255,${mix(244, 170, low) | 0},${mix(205, 90, low) | 0},.75)`); g.addColorStop(1, 'rgba(255,220,160,0)');
      ctx.fillStyle = g; ctx.fillRect(sx - R * 7, sy - R * 7, R * 14, R * 14);
      ctx.fillStyle = `rgb(255,${mix(250, 196, low) | 0},${mix(226, 120, low) | 0})`; ctx.beginPath(); ctx.arc(sx, sy, R, 0, 7); ctx.fill();
    } else {
      const mx = W * .8, my = ground * (W < 700 ? (H > 700 ? .4 : .57) : .2), R = 30 * u;
      g = ctx.createRadialGradient(mx, my, R, mx, my, R * 5); g.addColorStop(0, 'rgba(220,240,230,.22)'); g.addColorStop(1, 'rgba(220,240,230,0)');
      ctx.fillStyle = g; ctx.fillRect(mx - R * 5, my - R * 5, R * 10, R * 10);
      ctx.fillStyle = '#e9f1e6'; ctx.beginPath(); ctx.arc(mx, my, R, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(160,184,176,.5)'; for (const [dx, dy, q] of [[-9, -6, 7], [8, 5, 9], [4, -13, 4]]) { ctx.beginPath(); ctx.arc(mx + dx * u, my + dy * u, q * u, 0, 7); ctx.fill(); }
    }
    ctx.fillStyle = css(mix3([255, 255, 255].map((v, i) => v * L.amb[i]), L.low, .3), .62);
    for (const [x, y, s] of clouds) {
      const span = W + 500, px = (((x - cam * .03 - clock * 3) % span) + span) % span - 250, py = y * ground, q = s * u * 26;
      ctx.beginPath(); ctx.ellipse(px, py, q * 3.4, q * .62, 0, 0, 7); ctx.ellipse(px - q, py - q * .5, q * 1.3, q * .8, 0, 0, 7); ctx.ellipse(px + q * .9, py - q * .36, q * 1.1, q * .6, 0, 0, 7); ctx.fill();
    }

    /* Hills, far to near */
    const ridge = (par, base, amp, col, f, seed) => {
      ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, ground + 2);
      for (let x = 0; x <= W + 14; x += 14) { const k = (x / u + cam * par) * f + seed; ctx.lineTo(x, ground - u * (base + amp * (Math.sin(k) * .55 + Math.sin(k * 2.17 + 1) * .3 + Math.sin(k * 4.7 + 2) * .15))); }
      ctx.lineTo(W, ground + 2); ctx.fill();
    };
    ridge(.05, 210, 96, haze('#4e7f86', .55), .0042, 1); ridge(.11, 142, 70, haze('#35695f', .34), .0062, 5); ridge(.22, 84, 38, haze('#275443', .14), .011, 9);
    /* Forest edge */
    const step = 34, first = Math.floor((cam * .42) / step) - 1; ctx.fillStyle = c('#1f4a36'); ctx.beginPath();
    for (let k = first; k < first + W / u / step + 4; k++) { const x = (k * step - cam * .42) * u, q = (22 + 17 * Math.abs(Math.sin(k * 12.9898) * 43758.5 % 1)) * u; ctx.moveTo(x + q, ground - q * 1.1); ctx.arc(x, ground - q * 1.1, q, 0, 7); }
    ctx.fill(); ctx.fillRect(0, ground - 24 * u, W, 26 * u);
    ctx.fillStyle = c('#4f8a4a'); ctx.fillRect(0, ground - 14 * u, W, 16 * u);

    /* Roadside world */
    for (const it of items) for (let wrap = -1; wrap <= 1; wrap++) {
      const x = (it.x + wrap * LENGTH - (((cam % LENGTH) + LENGTH) % LENGTH)) * u;
      if (x > W + 200 * u || x + WIDTH[it.kind] * u < -120 * u) continue;
      ctx.save(); ctx.translate(x, ground); ctx.scale(u, u); draw[it.kind](ctx, c, n, lamp, it, clock); ctx.restore();
    }

    /* Road */
    ctx.fillStyle = c('#b9b7a4'); ctx.fillRect(0, ground, W, 7 * u);
    g = ctx.createLinearGradient(0, ground, 0, H); g.addColorStop(0, c('#3d4644')); g.addColorStop(1, c('#2b3331')); ctx.fillStyle = g; ctx.fillRect(0, ground + 7 * u, W, H);
    if (page) { const edge = H - 10 * u; ctx.fillStyle = c('#b9b7a4'); ctx.fillRect(0, edge - 7 * u, W, 7 * u); ctx.fillStyle = page; ctx.fillRect(0, edge, W, H); } // far kerb, then the page
    ctx.fillStyle = n > .5 ? '#e4b52c' : c('#f2c63a'); const ly = ground + (H - ground) * .66, off = ((cam % 150) + 150) % 150;
    for (let x = -off; x < W / u + 150; x += 150) ctx.fillRect(x * u, ly, 62 * u, 5 * u);
    /* Street lamps, passing a little closer than the buildings */
    const gap = 620, lampAt = Math.floor(cam * 1.12 / gap);
    for (let k = lampAt - 1; k < lampAt + W / u / gap + 2; k++) {
      const x = (k * gap + 300 - cam * 1.12) * u, top = ground - 250 * u;
      ctx.strokeStyle = c('#7f8b88'); ctx.lineWidth = 6 * u; ctx.beginPath(); ctx.moveTo(x, ground + 6 * u); ctx.lineTo(x, top + 20 * u); ctx.quadraticCurveTo(x, top, x + 26 * u, top); ctx.lineTo(x + 52 * u, top); ctx.stroke();
      if (n > .05) { g = ctx.createLinearGradient(0, top, 0, ground + 40 * u); g.addColorStop(0, lamp(.34 * n)); g.addColorStop(1, lamp(0)); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x + 36 * u, top); ctx.lineTo(x + 64 * u, top); ctx.lineTo(x + 170 * u, ground + 40 * u); ctx.lineTo(x - 70 * u, ground + 40 * u); ctx.fill(); }
      ctx.fillStyle = n > .3 ? '#ffe3a0' : c('#dfe5e0'); ctx.fillRect(x + 32 * u, top - 3 * u, 36 * u, 8 * u);
    }
    return L;
  }

  const box = (x, col, a, b, w, h) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  const poly = (x, col, ...p) => { x.fillStyle = col; x.beginPath(); for (let i = 0; i < p.length; i += 2) x.lineTo(p[i], p[i + 1]); x.fill(); };
  const glass = (x, c, n, lamp, a, b, w, h, on = true) => { box(x, c('#8fb6bd'), a, b, w, h); if (n > .05 && on) box(x, lamp(.9 * n), a, b, w, h); };
  const draw = {
    house(x, c, n, lamp, it) {
      for (const p of [14, 96, 178, 246]) box(x, c('#4b3a2c'), p, -46, 9, 46);
      box(x, c('#241c17', .7), 10, -46, 250, 14); box(x, c(it.hue), 0, -138, 262, 94); box(x, c('#000000', .16), 178, -138, 84, 94);
      for (let i = 1; i < 7; i++) box(x, c('#000000', .1), 0, -138 + i * 13, 262, 2);
      glass(x, c, n, lamp, 26, -118, 38, 44); glass(x, c, n, lamp, 84, -118, 38, 44, false); box(x, c('#5b3a26'), 142, -116, 30, 72); glass(x, c, n, lamp, 200, -118, 36, 44);
      poly(x, c('#7d3b2a'), -20, -134, 46, -204, 216, -204, 284, -134); poly(x, c('#a2543b'), -20, -134, 46, -204, 120, -204, 84, -134);
      for (let i = 0; i < 4; i++) box(x, c('#8a6f52'), 136 - i * 5, -44 + i * 11, 44 + i * 10, 9);
    },
    coco(x, c, n, lamp, it, t) {
      x.scale(it.s, it.s); const sway = Math.sin(t * .9 + it.x) * 5, hx = it.lean * 80 + sway;
      x.strokeStyle = c('#6d5a42'); x.lineWidth = 12; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(-it.lean * 30, -130, hx, -250); x.stroke();
      for (let i = 0; i < 9; i++) { const a = -Math.PI * (i / 8) * 1.24 + .38, l = 98; x.strokeStyle = c(i % 2 ? '#2f7a45' : '#46935a'); x.lineWidth = 11; x.lineCap = 'round'; x.beginPath(); x.moveTo(hx, -250); x.quadraticCurveTo(hx + Math.cos(a) * l * .6, -250 + Math.sin(a) * l * .8 - 16, hx + Math.cos(a) * l + sway, -250 + Math.sin(a) * l * .5 + 34); x.stroke(); }
      x.fillStyle = c('#7a4a2a'); for (const d of [-9, 5, 14]) { x.beginPath(); x.arc(hx + d, -240, 8, 0, 7); x.fill(); }
    },
    oilpalm(x, c, n, lamp, it, t) {
      x.scale(it.s, it.s); box(x, c('#54432f'), -13, -92, 26, 92); for (let i = 0; i < 6; i++) poly(x, c('#6f5a3e'), -17, -14 - i * 14, 0, -6 - i * 14, 17, -14 - i * 14, 0, -20 - i * 14);
      for (let i = 0; i < 13; i++) { const a = -Math.PI * (i / 12) * 1.3 + .48, s = Math.sin(t + it.x + i) * 2; x.strokeStyle = c(i % 2 ? '#236140' : '#3a7f4c'); x.lineWidth = 12; x.lineCap = 'round'; x.beginPath(); x.moveTo(0, -94); x.quadraticCurveTo(Math.cos(a) * 58, -94 + Math.sin(a) * 92, Math.cos(a) * 104 + s, -94 + Math.sin(a) * 58 + 30); x.stroke(); }
    },
    tree(x, c, n, lamp, it) {
      x.scale(it.s, it.s); box(x, c('#5a4633'), -9, -96, 18, 96); x.fillStyle = c('#2b6b43'); for (const [a, b, q] of [[-44, -128, 46], [42, -124, 50], [0, -170, 58]]) { x.beginPath(); x.arc(a, b, q, 0, 7); x.fill(); }
      x.fillStyle = c('#4a9058'); for (const [a, b, q] of [[-52, -142, 28], [-8, -190, 34], [34, -142, 24]]) { x.beginPath(); x.arc(a, b, q, 0, 7); x.fill(); }
    },
    bridge(x, c, n, lamp, it) {
      box(x, c('#4f93a4'), 0, -16, it.w, 26); for (let i = 0; i < 22; i++) box(x, c('#bfe3e4', .5), (i * 83) % (it.w - 60), -13 + (i % 4) * 5, 50, 2);
      x.strokeStyle = c('#c8d3cf'); x.lineWidth = 11; for (const s of [0, it.w / 2]) { x.beginPath(); x.moveTo(s + 6, -6); x.quadraticCurveTo(s + it.w / 4, -250, s + it.w / 2 - 6, -6); x.stroke(); }
      x.lineWidth = 4; for (const s of [0, it.w / 2]) for (let i = 1; i < 10; i++) { const t = i / 10, y = -6 - 4 * t * (1 - t) * 122; x.beginPath(); x.moveTo(s + t * it.w / 2, y); x.lineTo(s + t * it.w / 2, -4); x.stroke(); }
      box(x, c('#dfe6e2'), 0, -30, it.w, 7);
    },
    school(x, c, n, lamp) {
      box(x, c('#efe6cf'), 0, -216, 620, 216); box(x, c('#000000', .1), 470, -216, 150, 216);
      for (const y of [-196, -96]) { box(x, c('#51707a'), 14, y, 592, 76); for (let i = 0; i < 9; i++) { box(x, c('#f7f1e0'), 16 + i * 66, y, 9, 76); if (i < 9) glass(x, c, n, lamp, 34 + i * 66, y + 12, 34, 34, i % 3 === 0); } box(x, c('#2b7a58'), 0, y + 58, 620, 18); }
      poly(x, c('#a8452f'), -18, -212, 14, -252, 606, -252, 638, -212); poly(x, c('#c35f43'), -18, -212, 14, -252, 300, -252, 300, -212);
      
    },
    shops(x, c, n, lamp) {
      ['#d9a441', '#5e9e94', '#c96f4e', '#e5d3a8', '#7592b0'].forEach((h, i) => {
        const a = i * 124, t = 210 + (i % 2) * 26; box(x, c(h), a, -t, 122, t); box(x, c('#000000', .13), a + 100, -t, 22, t); box(x, c('#ffffff', .5), a, -t, 122, 9);
        for (const k of [12, 47, 82]) { box(x, c('#ffffff', .6), a + k - 3, -t + 26, 30, 56); glass(x, c, n, lamp, a + k, -t + 30, 24, 48, (i + k) % 2 === 0); }
        poly(x, c(['#8e2f26', '#23594f', '#33507a', '#8a5a20', '#5a2f4f'][i]), a - 5, -92, a + 127, -92, a + 134, -70, a - 12, -70); box(x, c('#2a3433'), a + 9, -70, 104, 70); if (n > .05) box(x, lamp(.8 * n), a + 9, -70, 104, 70); box(x, c('#dfe3da'), a + 14, -34, 40, 34); });
    },
    clinic(x, c, n, lamp) {
      box(x, c('#f3f5f0'), 0, -176, 420, 176); box(x, c('#d5dcd8'), 330, -176, 90, 176); box(x, c('#0f7a63'), 0, -176, 420, 20);
      for (let i = 0; i < 5; i++) glass(x, c, n, lamp, 24 + i * 60, -132, 42, 42); box(x, c('#38504e'), 150, -72, 96, 72); if (n > .05) box(x, lamp(.8 * n), 150, -72, 96, 72); box(x, c('#c9d2cd'), 120, -86, 156, 14);
      box(x, '#1c5fa8', 348, -142, 54, 54); box(x, '#ffffff', 360, -133, 8, 36); box(x, '#ffffff', 382, -133, 8, 36); box(x, '#ffffff', 364, -119, 22, 8);
    },
    field(x, c, n, lamp, it, t) {
      box(x, c('#69a857'), -40, -14, 940, 16);
      for (const p of [20, 860]) { box(x, c('#9aa5a1'), p, -330, 8, 330); box(x, n > .15 ? '#fff4cf' : c('#dfe6e2'), p - 26, -350, 60, 26); if (n > .08) { const g = x.createRadialGradient(p + 4, -336, 5, p + 4, -336, 150); g.addColorStop(0, lamp(.75 * n)); g.addColorStop(1, lamp(0)); x.fillStyle = g; x.fillRect(p - 150, -490, 310, 310); } }
      x.strokeStyle = c('#f6f2e6'); x.lineWidth = 2; x.beginPath(); x.moveTo(24, -230); x.quadraticCurveTo(440, -150, 864, -230); x.stroke();
      for (let i = 1; i < 24; i++) { const k = i / 24, px = 24 + 840 * k, py = -230 + 160 * k * (1 - k) + Math.sin(t * 3 + i) * 2; poly(x, c(['#ffe500', '#c62828', '#ffffff', '#1a8a6c'][i % 4]), px - 10, py, px + 10, py, px, py + 24); }
      [[110, '#ffffff', '#0f7a63'], [350, '#ffe500', '#ffffff'], [590, '#ffffff', '#c62828']].forEach(([a, p, q], k) => {
        for (const s of [0, 172]) box(x, c('#8c9693'), a + s, -96, 6, 96); for (let i = 0; i < 6; i++) { const w = 196 / 6; poly(x, c(i % 2 ? p : q), a - 9 + i * w, -92, a - 9 + (i + 1) * w, -92, a + 89, -160); }
        box(x, c('#d8d2bd'), a + 30, -38, 116, 9); box(x, c('#6e6a5c'), a + 38, -29, 6, 29); box(x, c('#6e6a5c'), a + 132, -29, 6, 29); });
      for (let i = 0; i < 12; i++) { const a = 60 + i * 68, b = Math.sin(t * 2 + i * 2) * 2; x.fillStyle = c('#c99a78'); x.beginPath(); x.arc(a, -58 + b, 8, 0, 7); x.fill(); box(x, c(['#1a8a6c', '#f1f1ea', '#c9573f', '#3c6fa0'][i % 4]), a - 9, -49 + b, 18, 28); box(x, c('#24302e'), a - 8, -21 + b, 6, 21); box(x, c('#24302e'), a + 2, -21 + b, 6, 21); }
    }
  };
  return { paint, light, LENGTH };
})();
