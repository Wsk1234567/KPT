/* The moving parts: page openings, the day drive, the service panels, the view inside the ambulance, the district map, the eight points. */
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
const live = new Set(); // elements on screen now
const watch = new IntersectionObserver(list => list.forEach(e => e.isIntersecting ? live.add(e.target) : live.delete(e.target)), { rootMargin: '60px' });
function fit(c) {
  const d = Math.min(devicePixelRatio || 1, 1.5), w = c.clientWidth, h = c.clientHeight;
  if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
  const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); return [x, w, h];
}
const unit = h => Math.max(.52, Math.min(1.15, h / 800));
function roll(amb, px, night) {
  amb.style.setProperty('--rot', px / (amb.clientWidth * .072) + 'rad');
  const n = night.toFixed(2); if (amb.dataset.n !== n) { amb.dataset.n = n; amb.style.setProperty('--night', n); }
}

/* Page openings: each page has its own place and time of day */
const rides = $$('.ride').map(el => {
  const [cam, hour] = el.dataset.scene.split(',').map(Number);
  el.classList.toggle('day', KPTScene.light(hour).night < .2); watch.observe(el);
  return { el, cam, hour, page: el.closest('[data-view=services],[data-view=about],[data-view=members]') ? '' : getComputedStyle(el.closest('main')).getPropertyValue('--page').trim(), start: cam, c: $('canvas', el), amb: $('.amb', el) };
});
function drawRide(r, dt, t) {
  const [x, w, h] = fit(r.c); if (!w) return;
  if (!calm) r.cam += dt * 190;
  const L = KPTScene.paint(x, w, h, r.cam, r.hour, t, r.page); roll(r.amb, (r.cam - r.start) * unit(h), L.night);
}

/* The drive: the ambulance goes round the day by itself, or to the stop that was pressed. Scrolling stays free. */
const drive = $('#drive'), pin = $('.drive__pin'), dCanvas = $('canvas', pin), dAmb = $('.amb', pin);
const boards = $$('.board', pin), words = $$('.words article', pin), stopsUI = $$('.hud__stops button', pin);
const CAMS = [90, 2700, 4250, 6180], HOURS = [2, 6.4, 19, 20.5], STAY = 5.5;
let stop = 0, trip = null, camNow = CAMS[0], hourNow = HOURS[0], stayed = 0, picked = false, active = -1;
watch.observe(drive);
const go = i => { if (i === stop && !trip) return; trip = { cam: camNow, hour: hourNow, t: 0, len: 1.5 + Math.abs(CAMS[i] - camNow) / 1900 }; stop = i; stayed = 0; };
function drawDrive(dt, t) {
  if (trip) {
    trip.t = calm ? 1 : Math.min(1, trip.t + dt / trip.len);
    const k = ease(trip.t); camNow = mix(trip.cam, CAMS[stop], k); hourNow = mix(trip.hour, HOURS[stop], k);
    if (trip.t === 1) trip = null;
  } else if (!picked && !calm && stop < 3) { stayed += dt; if (stayed > STAY) go(stop + 1); }
  const [x, w, h] = fit(dCanvas), u = unit(h), L = KPTScene.paint(x, w, h, camNow, hourNow, t, '#252928');
  boards.forEach((b, i) => { const off = (CAMS[i] - camNow) * u, on = Math.abs(off) < w * 1.5; b.style.visibility = on ? '' : 'hidden'; if (on) b.style.transform = `translate3d(${off}px,0,0)`; });
  roll(dAmb, (camNow - CAMS[0]) * u, L.night);
  const m = Math.round(hourNow * 60 / 5) * 5; $('#clock').textContent = String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const now = !trip || trip.t > .8 ? stop : -1;
  if (now !== active) { active = now; words.forEach((e, i) => { e.classList.toggle('on', i === now); e.inert = i !== now; }); }
  stopsUI.forEach((b, i) => b.setAttribute('aria-current', i === stop));
}
stopsUI.forEach((b, i) => b.addEventListener('click', () => { picked = true; go(i); }));

/* Sound: only ever starts from a press */
let audio, sirenOn = null;
const ac = () => { try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch {} return audio; };
const sirenBtn = $('#siren');
function siren(on) {
  if (sirenOn) { clearInterval(sirenOn.timer); try { sirenOn.o.stop(); } catch {} sirenOn = null; }
  const a = on && ac();
  if (a) { const o = a.createOscillator(), g = a.createGain(); o.type = 'triangle'; g.gain.value = .045; o.connect(g).connect(a.destination); let hi = false; const flip = () => { hi = !hi; o.frequency.setTargetAtTime(hi ? 920 : 680, a.currentTime, .02); }; flip(); o.start(); sirenOn = { o, timer: setInterval(flip, 520) }; }
  sirenBtn.setAttribute('aria-pressed', !!on); sirenBtn.textContent = on ? 'Siren on' : 'Siren off'; pin.classList.toggle('siren', !!on);
}
sirenBtn.addEventListener('click', () => siren(!pin.classList.contains('siren')));

/* Services: the chosen panel opens wide */
const pans = $$('#pans .pan');
const openPan = p => pans.forEach(x => { x.classList.toggle('on', x === p); $('button', x).setAttribute('aria-expanded', x === p); });
pans.forEach(p => { $('button', p).addEventListener('click', () => openPan(p)); p.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') openPan(p); }); });
const showPan = ({ name, sub }) => { const p = name === 'services' && pans.find(x => x.dataset.k === sub); if (p) { openPan(p); scrollTo(0, $('#pans').offsetTop - 64); } };
addEventListener('kpt:view', e => showPan(e.detail)); { const [name, sub] = location.hash.slice(1).split('-'); showPan({ name, sub }); }

/* Inside the ambulance */
const inside = $('#inside'), door = $('.inside__door'), hots = $$('.hot', inside); let looked = false; watch.observe(inside);
const want = { x: 0, y: 0 }, eye = { x: 0, y: 0 }, shell = $('.amb', inside); // the round window follows the pointer but never leaves the ambulance
const openDoor = on => { inside.classList.toggle('open', on); door.textContent = on ? 'Close the door' : 'Open the door'; if (!on) hots.forEach(h => { h.classList.remove('on'); h.textContent = h.dataset.a; }); };
inside.addEventListener('pointermove', e => { if (inside.classList.contains('open')) return; looked = true; const r = inside.getBoundingClientRect(); want.x = e.clientX - r.left; want.y = e.clientY - r.top; });
inside.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') looked = false; });
inside.addEventListener('click', e => {
  if (e.target === door) return openDoor(!inside.classList.contains('open'));
  const h = e.target.closest('.hot'); if (h) hots.forEach(b => { const on = b === h && !b.classList.contains('on'); b.classList.toggle('on', on); b.textContent = on ? b.dataset.b : b.dataset.a; });
  else if (!inside.classList.contains('open')) openDoor(true);
});
function drawInside(t) {
  const w = inside.clientWidth, h = inside.clientHeight, r = clamp(w * .11, 84, 160), a = shell.getBoundingClientRect(), o = inside.getBoundingClientRect();
  if (!looked) { want.x = w * (.47 + (calm ? 0 : Math.sin(t * .8) * .17)); want.y = h * .56; }
  const fit = (v, lo, hi) => lo > hi ? (lo + hi) / 2 : clamp(v, lo, hi), L = Math.max(0, a.left - o.left), Rt = Math.min(w, a.right - o.left), T = a.top - o.top, B = a.bottom - o.top;
  const x = fit(want.x, L + r + 8, Rt - r - 8), y = fit(want.y, T + r, B - r - 8), k = calm || !eye.x ? 1 : .22;
  eye.x += (x - eye.x) * k; eye.y += (y - eye.y) * k;
  inside.style.setProperty('--r', r + 'px'); inside.style.setProperty('--x', eye.x + 'px'); inside.style.setProperty('--y', eye.y + 'px');
}

/* Unit map: six sample places, joined for illustration */
const TOWNS = [['Sample 1', 102.45, 3.27], ['Sample 2', 102.42, 3.45], ['Sample 3', 102.77, 3.58], ['Sample 4', 102.36, 3.94], ['Sample 5', 103.33, 3.81], ['Sample 6', 103.39, 3.49]].map(([n, lon, lat]) => ({ n, x: (lon - 102.36) * 700, y: 400 - (lat - 3.27) * 600 }));
const ROADS = [[0, 1], [1, 2], [1, 3], [2, 4], [4, 5], [2, 5]], map = $('#map'); watch.observe(map);
const bend = ([a, b]) => { const A = TOWNS[a], B = TOWNS[b]; return `M${A.x} ${A.y}Q${(A.x + B.x) / 2 + (B.y - A.y) * .16} ${(A.y + B.y) / 2 - (B.x - A.x) * .1} ${B.x} ${B.y}`; };
map.innerHTML = '<g fill="none" stroke="#ffffff12" stroke-width="2">' + Array.from({ length: 26 }, (_, i) => `<path d="M-900 ${i * 62 - 600}Q-300 ${i * 62 - 700 + i * 5} 340 ${i * 62 - 570}T1700 ${i * 62 - 610}"/>`).join('') + '</g>'
  + ROADS.map((r, i) => `<path d="${bend(r)}" fill="none" stroke="#07221b" stroke-width="22" stroke-linecap="round"/><path id="road${i}" d="${bend(r)}" fill="none" stroke="#f4d94a" stroke-width="3" stroke-dasharray="14 12"/>`).join('')
  + '<circle id="pulse" fill="none" stroke="#ffe500" stroke-width="4"/>'
  + TOWNS.map((t, i) => `<g class="town" data-i="${i}" tabindex="0" role="button" aria-label="${t.n}"><circle cx="${t.x}" cy="${t.y}" r="48" fill="transparent"/>${[0, 1, 3].includes(i) ? `<rect x="${t.x}" y="${t.y - 26}" width="150" height="70" fill="transparent"/>` : ''}<circle class="dot" cx="${t.x}" cy="${t.y}" r="15"/><text x="${t.x + (i > 3 || i === 2 ? 0 : 30)}" y="${t.y + (i === 5 ? 52 : i === 2 || i === 4 ? -30 : i ? 9 : 26)}" text-anchor="${i > 3 || i === 2 ? 'middle' : 'start'}">${t.n}</text></g>`).join('')
  + '<g id="car"><image href="assets/amb.webp" x="-62" y="-64" width="124" height="61"/></g>';
const car = $('#car'); let at = 0, queue = [], leg = null, face = 1, view = null, chosen = -1;
const spot = (x, y) => car.setAttribute('transform', `translate(${x} ${y}) scale(${face} 1)`); spot(TOWNS[0].x, TOWNS[0].y);
function wayTo(from, to) {
  const prev = { [from]: null }, line = [from];
  while (line.length) { const c = line.shift(); if (c === to) break; ROADS.forEach(([a, b], k) => { for (const [u, v, back] of [[a, b, false], [b, a, true]]) if (u === c && !(v in prev)) { prev[v] = { c, k, back }; line.push(v); } }); }
  const out = []; for (let c = to; prev[c]; c = prev[c].c) out.unshift({ k: prev[c].k, back: prev[c].back, to: c }); return out;
}
const pickTown = i => dispatchEvent(new CustomEvent('kpt:pick', { detail: TOWNS[i].n }));
map.addEventListener('click', e => { const g = e.target.closest('.town'); if (g) pickTown(+g.dataset.i); });
map.addEventListener('keydown', e => { const g = e.target.closest('.town'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pickTown(+g.dataset.i); } });
addEventListener('kpt:district', e => { chosen = TOWNS.findIndex(t => t.n === e.detail); $$('.town', map).forEach((g, i) => g.classList.toggle('on', i === chosen)); if (chosen >= 0) queue = wayTo(leg ? leg.to : at, chosen); });
function drawMap(dt, t) {
  const w = map.clientWidth, h = map.clientHeight, edge = w > 860 ? Math.max(20, w / 2 - 620) : 0, side = edge && Math.min(460, w * .4) + 40, free = w - side - edge * 2, mid = edge + free / 2; if (!w) return;
  // the part of the map left of the side panel is what the visitor sees, so centre on that
  const c = chosen < 0 ? { x: 360, y: 205, s: Math.min(free / (edge ? 940 : 1060), h / 620) } : { ...TOWNS[chosen], s: Math.min(free / 480, h / 400) };
  const goal = { x: c.x - mid / c.s, y: c.y - h / 2 / c.s, s: c.s }, k = calm || !view ? 1 : Math.min(1, dt * 2.6);
  view = view ? { x: mix(view.x, goal.x, k), y: mix(view.y, goal.y, k), s: mix(view.s, goal.s, k) } : goal;
  map.setAttribute('viewBox', `${view.x} ${view.y} ${w / view.s} ${h / view.s}`);
  map.style.setProperty('--t', 20 / view.s + 'px');
  if (!leg && queue.length) { leg = { ...queue.shift(), d: 0 }; leg.p = $('#road' + leg.k); leg.len = leg.p.getTotalLength(); }
  if (leg) {
    leg.d = calm ? leg.len : Math.min(leg.len, leg.d + dt * 360); const on = s => leg.p.getPointAtLength(leg.back ? leg.len - s : s), p = on(leg.d), q = on(Math.max(0, leg.d - 3));
    if (Math.abs(p.x - q.x) > .4) face = p.x > q.x ? 1 : -1; spot(p.x, p.y); if (leg.d >= leg.len) { at = leg.to; leg = null; }
  }
  const ring = $('#pulse'), town = TOWNS[chosen], f = calm ? .3 : t % 1.6 / 1.6; ring.setAttribute('opacity', town ? 1 - f : 0); if (town) { ring.setAttribute('cx', town.x); ring.setAttribute('cy', town.y); ring.setAttribute('r', 16 + f * 40); }
}

/* Photos ease in as they arrive; nothing holds the scroll */
if (!calm) {
  const rise = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { e.target.classList.remove('wait'); rise.unobserve(e.target); } }), { threshold: .12 });
  $$('.tile, .photo, .full > img, .people > div, .save li').forEach(el => { el.classList.add('rise', 'wait'); rise.observe(el); });
}

/* Eight points */
const pips = $$('#pips button'), arms = $$('#cross polygon'); let pk = 0, touched = false;
function point(k) { pk = k; $('#pName').textContent = pips[k].textContent; $('#pLine').textContent = pips[k].dataset.line; pips.forEach((b, i) => b.setAttribute('aria-pressed', i === k)); arms.forEach((a, i) => a.classList.toggle('on', i === k)); }
const choose = e => { const b = e.target.closest('[data-k]'); if (b) { touched = true; point(+b.dataset.k); } };
for (const id of ['#pips', '#cross']) { $(id).addEventListener('click', choose); $(id).addEventListener('pointerover', e => { if (e.pointerType === 'mouse') choose(e); }); }
point(0); const points = $('.points'); watch.observe(points);
if (!calm) setInterval(() => { if (!touched && live.has(points)) point((pk + 1) % 8); }, 1900);

const quiet = () => siren(false);
addEventListener('kpt:view', quiet); document.addEventListener('visibilitychange', () => { if (document.hidden) quiet(); });
let last = performance.now();
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000), t = now / 1000; last = now;
  for (const r of rides) if (live.has(r.el)) drawRide(r, dt, t);
  if (live.has(drive)) drawDrive(dt, t); else if (sirenOn) siren(false);
  if (live.has(inside)) drawInside(t);
  if (live.has(map)) drawMap(dt, t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

/* Help cards: the first time they come into view they open by themselves, then close, so people know there is a photo to hover */
if (!calm) {
  const grid = $('.help-grid'), cards = $$('.help-card', grid), wide = matchMedia('(min-width:1000px)').matches;
  const top = c => c.getBoundingClientRect(), order = [...cards].sort((a, b) => top(a).top - top(b).top || top(a).left - top(b).left);
  const close = card => {
    if (card.getAttribute('aria-expanded') !== 'true') card.classList.remove('is-expanded');
    setTimeout(() => card.classList.remove('peek'), 700);
  };
  const peek = (card, wait) => setTimeout(() => {
    if (card.matches('.is-expanded')) return;
    card.classList.add('is-expanded', 'peek');
    setTimeout(close, 1900, card);
  }, wait);
  const first = new IntersectionObserver(l => l.forEach(e => {
    if (!e.isIntersecting) return;
    first.unobserve(e.target);
    if (wide) order.forEach((c, i) => peek(c, 250 + i * 130)); else peek($('.help-card', e.target), 200);
  }), { threshold: wide ? .55 : .8 });
  (wide ? [grid] : $$('.help-slot', grid)).forEach(el => first.observe(el));
}
}
