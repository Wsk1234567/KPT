/* Prototype behaviour: page switching, moving ambulance, request form and admin demo.
   Everything lives in this browser tab. Nothing is sent anywhere. */
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Sample data ---------- */
const units = [
  { id: 'u1', name: 'Sample 1', type: 'Cadets' },
  { id: 'u2', name: 'Sample 2', type: 'Cadets and Juniors' },
  { id: 'u3', name: 'Sample 3', type: 'Cadets' },
  { id: 'u4', name: 'Sample 4', type: 'Adult members' },
  { id: 'u5', name: 'Sample 5', type: 'Cadets' },
  { id: 'u6', name: 'Sample 6', type: 'Cadets' }
];
const unitName = id => units.find(u => u.id === id)?.name || 'Not assigned';
const fresh = () => ({
  next: 15,
  requests: [
    { id: 'KPT-014', type: 'First aid duty', name: 'Sample Organiser A', phone: '09-000 0001', date: '2027-01-16', venue: 'Sample school sports day', note: 'About 400 students, 8 am to 1 pm.', unit: '' },
    { id: 'KPT-013', type: 'Training course', name: 'Sample Company B', phone: '09-000 0002', date: '2027-01-23', venue: 'Sample factory training', note: '20 staff, CPR and AED.', unit: '' },
    { id: 'KPT-012', type: 'First aid duty', name: 'Sample Organiser C', phone: '09-000 0003', date: '2027-01-09', venue: 'Sample community run', note: '5 km route, 250 runners.', unit: 'u1' }
  ],
  members: Array.from({ length: 42 }, (_, i) => ({
    id: i, name: 'Sample Member ' + String(i + 1).padStart(3, '0'), unit: units[i % units.length].id,
    hours: 38 + (i * 17) % 47, dim: 11 + (i * 3) % 4, insp: i % 8 !== 3, exam: i % 9 !== 4
  }))
});
const KEY = 'kpt-proto-4';
let state = fresh();
try { state = JSON.parse(sessionStorage.getItem(KEY)) || state; } catch {}
const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(state)); } catch {} };
const day = s => { const [y, m, d] = String(s).split('-').map(Number); return y ? new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Date not set'; };

/* ---------- Page switching ---------- */
const views = $$('[data-view]').map(v => v.dataset.view);
const titles = { home: 'Home', services: 'Services', training: 'Training', join: 'Join', about: 'About', contact: 'Contact', members: 'Member system', admin: 'Admin demo' };
let tab = 'overview';
function show(first) {
  const hash = location.hash.slice(1).replace(/^units$/, 'about-units'), [head, sub] = hash.split('-');
  if (hash && !views.includes(head)) return;
  const name = hash ? head : 'home';
  $$('[data-view]').forEach(v => v.classList.toggle('on', v.dataset.view === name));
  document.body.classList.toggle('theme-night', name === 'home' || name === 'members');
  $$('[data-chrome]').forEach(e => { e.hidden = name === 'admin'; });
  $$('.nav a').forEach(a => { const on = a.hash === '#' + name; a.classList.toggle('is-active', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  document.title = titles[name] + ' · St. John Ambulans Malaysia, Kawasan Pahang Tengah';
  if (name === 'admin') { tab = ['requests', 'members'].includes(sub) ? sub : 'overview'; drawAdmin(); }
  if (!first || hash) scrollTo(0, 0);
  dispatchEvent(new CustomEvent('kpt:view', { detail: { name, sub } }));
}

/* ---------- Ambulance: page openings and routes ---------- */
$$('.amb').forEach(a => { a.innerHTML = '<span style="display:block;position:relative;height:100%"><img src="assets/amb.webp" width="900" height="442" alt=""><i></i><i></i><b></b></span>'; });
$$('.route').forEach(r => {
  const stops = $$('.route__stops button', r); let timer, tour = [];
  const go = i => {
    r.style.setProperty('--at', i); stops.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    r.classList.add('moving'); clearTimeout(timer); timer = setTimeout(() => r.classList.remove('moving'), 1300);
  };
  r.style.setProperty('--n', stops.length);
  const pick = i => { tour.forEach(clearTimeout); tour = []; go(i); };
  stops.forEach((b, i) => b.addEventListener('click', () => pick(i)));
  go(0);
  if (calm) return;
  const seen = new IntersectionObserver(e => {
    if (!e[0].isIntersecting) return;
    seen.disconnect();
    tour = stops.slice(1).map((_, i) => setTimeout(() => go(i + 1), 900 + i * 1900));
  }, { threshold: .4 });
  seen.observe($('.route__stops', r));
});

/* ---------- Public pages ---------- */


/* Numbers count up once when they come into view */
const nums = [[units.length, 'units'], [state.members.length, 'members'], [state.members.reduce((a, m) => a + m.hours, 0), 'duty hours a year']];
$('#nums').innerHTML = nums.map(([n, l]) => `<div><b data-n="${n}">${n.toLocaleString('en-US')}</b><span>${l}</span></div>`).join('');
if (!calm) new IntersectionObserver((e, o) => {
  if (!e[0].isIntersecting) return; o.disconnect(); const t0 = performance.now();
  const step = now => { const k = Math.min(1, (now - t0) / 1400), q = 1 - Math.pow(1 - k, 3); $$('#nums b').forEach(b => { b.textContent = Math.round(b.dataset.n * q).toLocaleString('en-US'); }); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step);
}, { threshold: .4 }).observe($('#nums'));

let district = 'All';
function drawUnits() {
  $('#district').innerHTML = ['All', ...units.map(u => u.name)].map(d => `<button type="button" aria-pressed="${d === district}" data-d="${d}">${d}</button>`).join('');
  const u = units.find(x => x.name === district);
  $('#where').textContent = u ? u.name : 'Six units.';
  $('#unitGrid').innerHTML = u
    ? `<article><b>${u.type}</b><span class="tag">Sample unit</span></article><p class="call"><b>+60 9-000 0000</b> <span class="tag">Sample</span></p><a class="btn btn--volt" href="#contact-join">Join here</a>`
    : units.map(x => `<button type="button" class="go" data-d="${x.name}"><b>${x.name}</b><span>${x.type}</span></button>`).join('');
  dispatchEvent(new CustomEvent('kpt:district', { detail: district }));
}
const setDistrict = d => { if (d === district) return; district = d; drawUnits(); };
$('.finder').addEventListener('click', e => { const b = e.target.closest('button[data-d]'); if (!b) return; setDistrict(b.dataset.d); $(`#district [data-d="${district}"]`).focus({ preventScroll: true }); });
addEventListener('kpt:pick', e => setDistrict(e.detail));

/* Contact: choose first, then only the questions that matter, with the slip filling in beside them */
const form = $('#request'), DRAFT = KEY + '-ask', kinds = $$('#kinds button');
const asks = { duty: ['venue', 'date', 'people'], transfer: [], training: ['course', 'date', 'people'], join: ['area'], donate: ['gift'] };
const said = { venue: 'Event', course: 'Course', area: 'Unit', gift: 'Help with', date: 'Date', people: 'People', name: 'Name', phone: 'Phone' };
let kind = '';
const value = k => { const v = form.elements[k].value.trim(); return k === 'date' && v ? day(v) : v; };
function drawSlip() {
  const keys = kind ? [...asks[kind], 'name', 'phone'] : [], left = keys.filter(k => !value(k)).length;
  $('#slip').innerHTML = kind ? `<h3>${esc(form.elements.type.value)}</h3><dl>${keys.map(k => `<div class="${value(k) ? 'full-in' : ''}"><dt>${said[k]}</dt><dd>${esc(value(k)) || '&nbsp;'}</dd></div>`).join('')}</dl><p>${left ? left + ' to go' : 'Ready to send'}</p>` : '<h3>Your request</h3><p>Choose what you need. It fills in here.</p>';
}
function setKind(k, focus) {
  const inApp = k === 'transfer'; // ambulances are booked in the Mana Ambulance app, not here
  $('#app').hidden = !inApp; $('#askBody').hidden = inApp;
  kind = k; const b = kinds.find(x => x.dataset.k === k);
  kinds.forEach(x => x.setAttribute('aria-pressed', x === b)); form.elements.type.value = b.dataset.type;
  $$('[data-for]', form).forEach(l => { const on = l.dataset.for.split(' ').includes(k), f = $('input,select', l); l.hidden = !on; f.disabled = !on; f.required = on; });
  form.elements.name.required = form.elements.phone.required = true;
  $('#sent').hidden = true; form.hidden = false; form.classList.remove('in'); void form.offsetWidth; form.classList.add('in');
  drawSlip(); if (focus && !inApp) $('label:not([hidden]) input, label:not([hidden]) select', form).focus({ preventScroll: true });
}
const keep = () => { try { sessionStorage.setItem(DRAFT, JSON.stringify({ kind, ...Object.fromEntries(new FormData(form)) })); } catch {} };
$('#kinds').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; setKind(b.dataset.k, true); keep(); const y = $(kind === 'transfer' ? '#app' : '#askBody').getBoundingClientRect().top; if (y > innerHeight * .6) scrollTo({ top: scrollY + y - 130, behavior: calm ? 'auto' : 'smooth' }); });
form.addEventListener('input', () => { drawSlip(); keep(); });
form.addEventListener('submit', e => {
  e.preventDefault();
  const id = 'KPT-' + String(state.next++).padStart(3, '0'), v = k => form.elements[k].value.trim();
  const venue = { duty: v('venue'), training: v('course'), join: 'New volunteer, ' + v('area'), donate: v('gift') }[kind];
  state.requests.unshift({ id, unit: '', type: v('type'), name: v('name'), phone: v('phone'), date: asks[kind].includes('date') ? v('date') : '', venue, note: asks[kind].includes('people') ? v('people') + ' people' : '' });
  save(); form.reset(); try { sessionStorage.removeItem(DRAFT); } catch {}
  $('#ref').textContent = id; form.hidden = true; $('#sent').hidden = false; $('#sent').focus({ preventScroll: true }); $('#slip').classList.add('stamped');
  $('#slip p').textContent = 'Sent as ' + id;
});
$('#again').addEventListener('click', () => { $('#slip').classList.remove('stamped'); setKind(kind, true); });
try { const d = JSON.parse(sessionStorage.getItem(DRAFT)); if (d && asks[d.kind]) { Object.entries(d).forEach(([k, v]) => { if (form.elements[k]) form.elements[k].value = v; }); setKind(d.kind); } } catch {}
drawSlip();
addEventListener('kpt:view', e => { const { name, sub } = e.detail; if (name === 'contact' && asks[sub]) { $('#slip').classList.remove('stamped'); setKind(sub); scrollTo(0, $('#ask').offsetTop - 60); } });

addEventListener('kpt:view', e => { if (e.detail.name === 'about' && e.detail.sub === 'units') scrollTo(0, $('.find').getBoundingClientRect().top + scrollY - 60); });

/* Training: keep only the courses that fit */
$('#who').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const w = b.dataset.w;
  $$('#who button').forEach(x => x.setAttribute('aria-pressed', x === b));
  $$('#courses li').forEach(l => { const out = w !== 'all' && !l.dataset.w.split(' ').includes(w); l.classList.toggle('out', out); l.inert = out; });
});

$('#shots').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  $$('#shots button').forEach(x => x.setAttribute('aria-pressed', x === b));
  $('#shot').src = `assets/tccd-${b.dataset.s}.webp`; $('#shot').alt = b.textContent.trim() + ' screen of the TCCD member system, showing made-up members';
});

/* ---------- Admin demo ---------- */
const checks = m => [['Duty hours', `${m.hours} of 60`, m.hours >= 60], ['Divisional meetings', `${m.dim} of 12`, m.dim >= 12], ['Annual inspection', m.insp ? 'Attended' : 'Missed', m.insp], ['First aid exam', m.exam ? 'Passed' : 'Not passed', m.exam]];
const ok = m => checks(m).every(c => c[2]);
const pill = m => `<span class="tag ${ok(m) ? 'ok' : 'no'}">${ok(m) ? 'Efficient' : 'Not yet'}</span>`;
const waiting = () => state.requests.filter(r => !r.unit).length;
let q = '', inUnit = '';
const requestCard = r => `<article class="rq"><div><h3>${esc(r.venue || 'Place not given')} <span class="tag ${r.unit ? 'ok' : 'new'}">${r.unit ? 'Confirmed' : 'New'}</span></h3><p>${esc(r.id)} · ${esc(r.type)} · ${esc(day(r.date))} · ${esc(r.name)}, ${esc(r.phone)}</p>${r.note ? `<p>${esc(r.note)}</p>` : ''}</div><div class="act">${r.unit ? `<p>${esc(unitName(r.unit))}</p><button class="btn btn--ghost" type="button" data-undo="${esc(r.id)}">Undo</button>` : `<select aria-label="Unit for ${esc(r.id)}" id="for-${esc(r.id)}">${units.map(u => `<option value="${u.id}">${u.name}</option>`).join('')}</select><button class="btn btn--volt" type="button" data-assign="${esc(r.id)}">Confirm</button>`}</div></article>`;
const rows = () => {
  const list = state.members.filter(m => (!inUnit || m.unit === inUnit) && m.name.toLowerCase().includes(q.toLowerCase()));
  return list.map(m => `<tr><td><button type="button" data-m="${m.id}">${m.name}</button></td><td class="hide-s">${unitName(m.unit)}</td><td>${m.hours}</td><td>${pill(m)}</td></tr>`).join('') || '<tr><td colspan="4">No member matches. Clear the search or choose another unit.</td></tr>';
};
const pages = {
  overview: () => `<h1>Area overview</h1><div class="figs"><div><b>${state.members.length}</b><span>members</span></div><div><b>${units.length}</b><span>units</span></div><div><b>${state.members.filter(ok).length}</b><span>Efficient this year</span></div><div><b>${waiting()}</b><span>requests waiting</span></div></div>
    <div class="cols"><section><h2>Efficient members in each unit</h2>${units.map(u => { const all = state.members.filter(m => m.unit === u.id), n = all.filter(ok).length; return `<div class="ub"><span>${u.name}</span><i style="--w:${n / all.length * 100}%"></i><span>${n} of ${all.length}</span></div>`; }).join('')}</section>
    <section><h2>Next to do</h2>${state.requests.filter(r => !r.unit).slice(0, 3).map(r => `<div class="ub" style="grid-template-columns:minmax(0,1fr) auto"><span>${esc(r.venue)}<br><span class="note">${esc(day(r.date))}</span></span><a class="btn btn--ghost" href="#admin-requests">Open</a></div>`).join('') || '<p>Every request has a unit.</p>'}</section></div>`,
  requests: () => `<h1>Requests from the website</h1>${state.requests.map(requestCard).join('')}`,
  members: () => `<h1>Members</h1><div class="tools"><input id="q" type="search" placeholder="Search by name" aria-label="Search by name" value="${esc(q)}"><select id="inUnit" aria-label="Unit"><option value="">All units</option>${units.map(u => `<option value="${u.id}" ${u.id === inUnit ? 'selected' : ''}>${u.name}</option>`).join('')}</select></div><table><thead><tr><th>Name</th><th class="hide-s">Unit</th><th>Duty hours</th><th>This year</th></tr></thead><tbody id="rows">${rows()}</tbody></table>`,
};
function drawAdmin() {
  $('#admNav').innerHTML = [['overview', 'Overview'], ['requests', 'Requests'], ['members', 'Members']].map(([k, t]) => `<button type="button" data-tab="${k}" ${k === tab ? 'aria-current="page"' : ''}>${t}${k === 'requests' && waiting() ? `<span class="tag new">${waiting()}</span>` : ''}</button>`).join('');
  $('#admPage').innerHTML = pages[tab]();
}
const dlg = $('#member');
function openMember(id) {
  const m = state.members[id];
  dlg.innerHTML = `<h2 style="font-size:1.4rem">${m.name} ${pill(m)}</h2><p class="note">${unitName(m.unit)}</p><ul class="crit">${checks(m).map(c => `<li><span>${c[0]}</span><b style="color:${c[2] ? '#075846' : '#8a2a14'}">${c[1]}</b></li>`).join('')}</ul><div class="tools"><button class="btn btn--volt" type="button" data-hours="${id}">Add 5 duty hours</button><button class="btn btn--ghost" type="button" data-close>Close</button></div>`;
  if (!dlg.open) dlg.showModal();
}
$('.adm').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) { if (e.target === dlg) dlg.close(); return; }
  const d = b.dataset;
  if (d.tab) location.hash = d.tab === 'overview' ? 'admin' : 'admin-' + d.tab;
  else if (d.assign) { state.requests.find(r => r.id === d.assign).unit = document.getElementById('for-' + d.assign).value; save(); drawAdmin(); }
  else if (d.undo) { state.requests.find(r => r.id === d.undo).unit = ''; save(); drawAdmin(); }
  else if (d.m) openMember(+d.m);
  else if (d.hours) { state.members[+d.hours].hours += 5; save(); openMember(+d.hours); $('#rows').innerHTML = rows(); $('[data-hours]', dlg).focus(); }
  else if ('close' in d) dlg.close();
  else if (b.id === 'reset') { state = fresh(); save(); q = inUnit = ''; drawAdmin(); }
});
$('.adm').addEventListener('input', e => { if (e.target.id === 'q') q = e.target.value; else if (e.target.id === 'inUnit') inUnit = e.target.value; else return; $('#rows').innerHTML = rows(); });

drawUnits();
/* Page change: a short fade; the ambulance on the new page drives in by itself */
let shown = 'home', crossing = null;
let growFrom = null, growing = null;
document.addEventListener('click', e => {
  const c = e.target.closest('.help-card'); if (!c || e.defaultPrevented || calm || e.ctrlKey || e.metaKey || e.shiftKey) return;
  const img = $('img', c), r = c.getBoundingClientRect(); growFrom = { src: img.getAttribute('src'), r: { left: r.left, top: r.top, width: r.width, height: r.height } };
});
const box = r => ({ left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
async function openPhoto({ src, r }) {
  const g = $('.grow'), run = growing = {}, full = { left: 0, top: 0, width: innerWidth, height: innerHeight };
  g.getAnimations().forEach(a => a.cancel()); g.style.backgroundImage = `url(${src})`; g.style.display = 'block';
  await g.animate([{ ...box(r), borderRadius: '18px' }, { ...box(full), borderRadius: '0px' }], { duration: 480, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'forwards' }).finished.catch(() => {});
  if (growing !== run) return;
  show(); const to = $('.on .pan.on') || $('.on .ride'), q = to.getBoundingClientRect();
  await g.animate([{ ...box(full), opacity: 1 }, { ...box(q), opacity: 1, offset: .7 }, { ...box(q), opacity: 0 }], { duration: 620, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).finished.catch(() => {});
  if (growing === run) { growing = null; g.getAnimations().forEach(a => a.cancel()); g.style.display = 'none'; }
}
addEventListener('hashchange', () => {
  const next = location.hash.slice(1).replace(/^units$/, 'about').split('-')[0] || 'home', root = document.documentElement, from = growFrom;
  const same = !views.includes(next) || next === shown;
  growFrom = null; if (!same) shown = next;
  if (growing) { growing = null; const g = $('.grow'); g.getAnimations().forEach(a => a.cancel()); g.style.display = 'none'; }
  if (from && !same && !calm) { openPhoto(from); return; }
  if (calm || same || !document.startViewTransition) { show(); return; }
  root.classList.add('crossing');
  const mine = crossing = document.startViewTransition(() => show());
  mine.ready.catch(() => {}); mine.updateCallbackDone.catch(() => {});
  mine.finished.catch(() => {}).finally(() => { if (crossing === mine) { crossing = null; root.classList.remove('crossing'); } });
});
show(true); shown = $('[data-view].on').dataset.view;
}
