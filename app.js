{
/* ===== Links and research interests: edit here ===== */
const LINKS = [
  ['GitHub', 'https://github.com/anik1809008', 'M8 6 2 12l6 6M16 6l6 6-6 6'],
  ['CV', 'assets/Anik_Kumar_Debnath_CV.pdf', 'M6 2h9l4 4v16H6zM9 11h7M9 15h7'],
  ['Google Scholar', 'https://scholar.google.com/citations?user=RHwtKWwAAAAJ&hl=en', 'M2 9l10-5 10 5-10 5zM6 11v5c3 3 9 3 12 0v-5'],
  ['LinkedIn', 'https://www.linkedin.com/in/anik-debnath008/', 'M3 5h18v14H3zM8 11a2 2 0 100-.1M5 16c1-3 5-3 6 0M14 10h4M14 14h4'],
  ['ResearchGate', 'https://www.researchgate.net/profile/Anik-Debnath', 'M9 3h6M10 3v6L4 20h16L14 9V3M7 15h10']];
const TOPICS = [
  {n: 'Multi-robot systems', c: '#1f4bff', t: '#fff', d: 'Simulated fleets of up to 32 warehouse robots that share one floor without colliding.', go: 'twin', l: 'Delay-resilient fleet'},
  {n: 'Human-robot interaction', c: '#ff4b33', t: '#000', d: 'Robots that share space with people. In this scene they give way to the worker. My first hands-on work was with a UR3 cobot.', go: 'lab', l: 'Robotics lab'},
  {n: 'Digital twins', c: '#00b39a', t: '#000', d: 'A live copy that works out where a silent robot could be, or when a production cell will fall behind.', go: 'cell', l: 'Production cell twin'},
  {n: 'Safe robot learning', c: '#ffc400', t: '#000', d: 'Policies trained with MAPPO and QMIX, with a shield that blocks unsafe moves.', go: 'twin', l: 'Safety shield'},
  {n: 'ROS 2 and automation', c: '#8247ff', t: '#fff', d: 'Trained policies running through ROS 2 into CoppeliaSim and Gazebo.', go: 'qmix', l: 'QMIX warehouse'},
  {n: 'Large language models', c: '#ff85c8', t: '#000', d: 'An interest that began with a study of BERT-based models for Bengali text.', go: '', l: 'IEEE paper', u: 'https://ieeexplore.ieee.org/abstract/document/11159869'}];

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
$$('[data-l]').forEach(e => e.innerHTML = LINKS.map(([n, u, d]) => `<a href="${u}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>${n}</a>`).join(''));

/* ===== Drawing helpers ===== */
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r) };
/* One mobile robot, seen from above. s = body size, a = heading */
const bot = (g, x, y, s, a, c, load) => {
  g.save(); g.translate(x, y);
  g.fillStyle = 'rgba(0,0,0,.12)'; rr(g, -s * .5 + s * .06, -s * .5 + s * .1, s, s, s * .22); g.fill();
  g.rotate(a);
  g.fillStyle = '#6b6b6b'; for (const k of [-1, 1]) for (const q of [-.28, .28]) { rr(g, q * s - s * .13, k * s * .47 - s * .08, s * .26, s * .16, s * .05); g.fill() }
  g.fillStyle = '#000'; rr(g, -s * .5, -s * .44, s, s * .88, s * .2); g.fill();
  g.fillStyle = '#fff'; rr(g, s * .36, -s * .24, s * .07, s * .48, s * .03); g.fill();
  if (load) { g.fillStyle = c; rr(g, -s * .36, -s * .32, s * .64, s * .64, s * .06); g.fill(); g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = s * .05; g.beginPath(); g.moveTo(-s * .04, -s * .32); g.lineTo(-s * .04, s * .32); g.stroke() }
  else { g.fillStyle = c; g.beginPath(); g.arc(-s * .05, 0, s * .27, 0, 7); g.fill() }
  g.restore();
};
const worker = (g, x, y, s, a, t, moving) => {
  g.save(); g.translate(x, y); g.fillStyle = 'rgba(0,0,0,.14)'; g.beginPath(); g.ellipse(s * .06, s * .08, s * .42, s * .42, 0, 0, 7); g.fill(); g.rotate(a);
  const q = moving ? Math.sin(t * 9) * s * .2 : 0;
  g.fillStyle = '#222'; for (const k of [-1, 1]) { rr(g, k * q - s * .12, k * s * .14 - s * .08, s * .28, s * .16, s * .07); g.fill() }
  g.fillStyle = '#ff4b33'; rr(g, -s * .17, -s * .43, s * .34, s * .86, s * .17); g.fill();
  g.fillStyle = '#fff'; g.fillRect(-s * .17, -s * .29, s * .34, s * .06); g.fillRect(-s * .17, s * .23, s * .34, s * .06);
  g.fillStyle = '#ffc400'; g.beginPath(); g.arc(s * .02, 0, s * .22, 0, 7); g.fill(); g.strokeStyle = '#000'; g.lineWidth = s * .04; g.stroke();
  g.fillStyle = '#ffc400'; g.beginPath(); g.ellipse(s * .19, 0, s * .1, s * .17, 0, 0, 7); g.fill(); g.stroke(); g.restore();
};
const mixA = (a, b, k) => { let d = (b - a) % 6.28319; if (d > Math.PI) d -= 6.28319; if (d < -Math.PI) d += 6.28319; return a + d * k };
const ease = k => k * k * (3 - 2 * k), clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ===== Home: a live warehouse =====
   Robots plan with PIBT (priority inheritance with backtracking), so no two ever
   use the same cell or swap places. Cells around the worker are off limits. */
class Warehouse {
  constructor(cols, rows, block, stations, n) {
    Object.assign(this, {C: cols, R: rows, st: stations, k: 0, focus: -1, hold: 0});
    this.wall = new Uint8Array(cols * rows); const b = r => { for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) if (x >= 0 && y >= 0 && x < cols && y < rows) this.wall[y * cols + x] = 1 };
    block.forEach(b); stations.forEach(b); this.fields = new Map();
    /* keep the largest connected area only */
    let best = [], seen = new Uint8Array(cols * rows);
    for (let i = 0; i < seen.length; i++) if (!this.wall[i] && !seen[i]) { const q = [i]; seen[i] = 1; for (let h = 0; h < q.length; h++) for (const v of this.nb(q[h])) if (!seen[v]) { seen[v] = 1; q.push(v) } if (q.length > best.length) best = q }
    this.free = best; const ok = new Set(best); for (let i = 0; i < seen.length; i++) if (!ok.has(i)) this.wall[i] = 1;
    stations.forEach(s => { s.dock = []; for (let y = s.y - 1; y <= s.y + s.h; y++) for (let x = s.x - 1; x <= s.x + s.w; x++) { const edge = (x < s.x || x >= s.x + s.w) !== (y < s.y || y >= s.y + s.h); if (edge && x >= 0 && y >= 0 && x < cols && y < rows && ok.has(y * cols + x)) s.dock.push(y * cols + x) } });
    const pool = best.slice().sort(() => Math.random() - .5);
    const h = pool.pop(); this.hu = {cur: h, nxt: h, goal: pool[0], wait: 0, a: 0, stop: 0};
    const far = pool.filter(c => this.gap(c, h) > 2);
    this.bots = far.slice(0, n).map((c, i) => ({i, cur: c, nxt: c, a: 0, pr: i / 100, to: i % stations.length, goal: c, rest: 0, yield: 0}));
    this.bots.forEach(r => this.aim(r));
  }
  nb(c) { const x = c % this.C, o = []; if (x) o.push(c - 1); if (x < this.C - 1) o.push(c + 1); if (c >= this.C) o.push(c - this.C); if (c + this.C < this.C * this.R) o.push(c + this.C); return o.filter(v => !this.wall[v]) }
  gap(a, b) { return Math.max(Math.abs(a % this.C - b % this.C), Math.abs((a / this.C | 0) - (b / this.C | 0))) }
  field(g) { let f = this.fields.get(g); if (!f) { f = new Int16Array(this.C * this.R).fill(9999); f[g] = 0; const q = [g]; for (let h = 0; h < q.length; h++) for (const v of this.nb(q[h])) if (f[v] === 9999) { f[v] = f[q[h]] + 1; q.push(v) } this.fields.set(g, f) } return f }
  aim(r) {
    const used = new Set(this.bots.filter(b => b !== r).map(b => b.goal));
    if (this.focus >= 0 && this.team.includes(r.i)) r.to = this.focus; else r.to = (r.to + 1 + Math.floor(Math.random() * (this.st.length - 1))) % this.st.length;
    const d = this.st[r.to].dock.filter(c => !used.has(c)); r.goal = d.length ? d[Math.floor(Math.random() * d.length)] : r.cur; r.pr = r.i / 100;
  }
  send(i) { this.focus = i; this.hold = 26; const c = this.st[i].dock[0]; if (c === undefined) return; const f = this.field(c); this.team = this.bots.slice().sort((a, b) => f[a.cur] - f[b.cur]).slice(0, Math.min(4, this.st[i].dock.length - 1)).map(b => b.i); this.team.forEach(j => { const r = this.bots[j]; r.rest = 0; this.aim(r); r.pr += 4 }) }
  plan(r, from) {
    const f = this.field(r.goal), hn = this.hu.nxt, now = this.gap(r.cur, hn);
    const opts = [...this.nb(r.cur), r.cur].map(v => [f[v] + (this.at[v] ? .3 : 0) + (now < 2 && this.gap(v, hn) < 2 ? 5 : 0) + Math.random() * .2, v]).sort((a, b) => a[0] - b[0]);
    for (const [, v] of opts) {
      if (this.occ[v] !== undefined || (from && v === from.cur)) continue;
      if (v !== r.cur && this.gap(v, hn) < 2 && now > 1) { r.yield = 3; continue }
      const k = this.at[v]; if (k && k !== r && k.set && k.nxt === r.cur) continue;
      this.occ[v] = r.i; r.nxt = v; r.set = true;
      if (k && k !== r && !k.set && !this.plan(k, r)) { if (this.occ[v] === r.i) delete this.occ[v]; continue }
      return true;
    }
    this.occ[r.cur] = r.i; r.nxt = r.cur; r.set = true; return false;
  }
  tick() {
    this.k++; const H = this.hu; this.bots.forEach(r => { r.cur = r.nxt; r.set = false; if (r.yield) r.yield-- }); H.cur = H.nxt;
    if (this.hold && !--this.hold) this.focus = -1;
    this.at = {}; this.occ = {}; this.bots.forEach(r => this.at[r.cur] = r);
    /* worker */
    if (H.stop) H.stop--; else { if (H.cur === H.goal || H.wait > 3) { H.goal = this.free[Math.floor(Math.random() * this.free.length)]; if (H.wait < 4) H.stop = 3; H.wait = 0 }
      if (this.k % 2 === 0) { const f = this.field(H.goal), o = this.nb(H.cur).sort((a, b) => f[a] - f[b]), v = o[0]; if (v !== undefined && f[v] < f[H.cur]) { if (!this.at[v]) { H.nxt = v; H.wait = 0 } else if (++H.wait > 1) this.detour() } } }
    this.occ[H.cur] = this.occ[H.nxt] = 'H';
    /* goals */
    for (const r of this.bots) if (r.cur === r.goal) { if (!r.rest) r.rest = 3; if (--r.rest <= 0) { r.rest = 0; this.aim(r) } } else if ((r.pr += 1) > 60) this.aim(r);
    this.bots.slice().sort((a, b) => b.pr - a.pr).forEach(r => { if (!r.set) this.plan(r) });
  }
  /* blocked: the worker picks a new place whose first step is clear */
  detour() { const H = this.hu; let best = -1, far = 0; for (let i = 0; i < 40; i++) { const c = this.free[Math.floor(Math.random() * this.free.length)], f = this.field(c), v = this.nb(H.cur).sort((a, b) => f[a] - f[b])[0]; if (v !== undefined && !this.at[v] && f[H.cur] > far) { far = f[H.cur]; best = c } } if (best >= 0) { H.goal = best; H.wait = 0 } }
}
let W = null, S = 48, sel = -1, tickAt = 0, paused = still; const T = 900;
const hero = $('#hero'), fl = $('#floor');
$('#sts').innerHTML = TOPICS.map((t, i) => `<button class="st" data-i="${i}" aria-pressed="false" style="--c:${t.c};--t:${t.t}">${t.n}</button>`).join('');
const layout = () => {
  const w = hero.clientWidth; if (!w) return; const wide = w > 760, stns = []; let cols, rows;
  if (wide) { cols = w > 1700 ? 32 : w > 1000 ? 28 : 20; S = w / cols; rows = 8; const sw = 4, gap = (cols - sw * 3) / 4; for (let i = 0; i < 6; i++) stns.push({x: Math.round(gap + (i % 3) * (sw + gap)), y: 1 + (i / 3 | 0) * 4, w: sw, h: 2}) }
  else { cols = w > 560 ? 14 : 10; S = w / cols; rows = 12; const gx = cols - 8; for (let i = 0; i < 6; i++) stns.push({x: 1 + (i % 2) * (3 + gx), y: 1 + (i / 2 | 0) * 4, w: 3, h: 2}) }
  hero.style.height = rows * S + 'px';
  $$('.st').forEach((b, i) => { const s = stns[i]; b.style.left = s.x * S + 'px'; b.style.top = s.y * S + 'px'; b.style.width = s.w * S + 'px'; b.style.height = s.h * S + 'px' });
  W = new Warehouse(cols, rows, [], stns, 4);
  if (still) for (let i = 0; i < 17; i++) W.tick(); if (sel >= 0) W.send(sel);
};
const scene = (g, w, h, t) => {
  if (!W) return; const now = performance.now(); if (!paused && now - tickAt > T) { tickAt = now - tickAt > T * 3 ? now : tickAt + T; W.tick() }
  const k = still ? 0 : paused ? pk : clamp((now - tickAt) / T, 0, 1); pk = k; const C = W.C, P = (a, b) => [((a % C) * (1 - k) + (b % C) * k + .5) * S, ((a / C | 0) * (1 - k) + (b / C | 0) * k + .5) * S], turn = (o, a) => { if (o.cur !== o.nxt) o.a = mixA(o.a, Math.atan2((o.nxt / C | 0) - (o.cur / C | 0), o.nxt % C - o.cur % C), a) };
  const H = W.hu, [hx, hy] = P(H.cur, H.nxt); turn(H, .12);
  g.fillStyle = 'rgba(255,75,51,.1)'; g.beginPath(); g.arc(hx, hy, S * 1.3, 0, 7); g.fill(); worker(g, hx, hy, S * .86, H.a, t, H.cur !== H.nxt);
  for (const r of W.bots) { const [x, y] = P(r.cur, r.nxt); turn(r, .14); bot(g, x, y, S * .66, r.a, TOPICS[r.to].c, false) }
};
let pk = 0;
$('#sts').onclick = e => { const b = e.target.closest('.st'); if (!b) return; const i = +b.dataset.i, t = TOPICS[i]; sel = i; $$('.st').forEach((x, j) => x.setAttribute('aria-pressed', j === i)); W.send(i);
  $('#tell').style.setProperty('--c', t.c); $('#tell').innerHTML = `<b>${t.n}.</b> ${t.d} <a href="${t.u || '#' + t.go}"${t.go ? ` data-go="${t.go}"` : ''}>${t.l}</a>` };
$('#pz').onclick = () => { paused = !paused; tickAt = performance.now() - pk * T; $('#pz').textContent = paused ? 'Play' : 'Pause' }; if (still) $('#pz').hidden = true;

/* ===== Certificates open larger ===== */
$('.certs').onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = $('#big'), i = d.querySelector('img'); i.src = b.firstElementChild.src; i.alt = b.getAttribute('aria-label').replace('Enlarge the ', ''); d.showModal() };
$('#big').onclick = e => { if (e.target.id === 'big') e.target.close() };

/* ===== Small project scenes ===== */
const Q = [{r0: [[4, 0], [4, 1], [4, 2], [4, 3], [4, 2], [3, 2], [2, 2], [2, 3], [2, 4]], r1: [[0, 4], [0, 3], [0, 4]], p: 3, tx: 'Here the pickup point is closer to Robot 0, so Robot 0 collects the box and delivers it. It keeps track of Robot 1 on the way.'}, {r1: [[0, 4], [0, 3], [0, 2], [0, 1], [0, 2], [1, 2], [2, 2], [2, 1], [2, 0]], r0: [[4, 0], [4, 1], [4, 0]], p: 3, tx: 'Here the pickup point is closer to Robot 1, so Robot 1 does the full job. The roles are not fixed: the task layout decides who goes.'}];
let qw = 0; const qmix = (g, w, h, t, m, big) => {
  const z = big ? qw : Math.floor(t / 8) % 2, d = Q[z], s = Math.min(w, h) * (big ? .92 : .9) / 5, ox = (w - s * 5) / 2, oy = (h - s * 5) / 2, u = still ? 4.4 : Math.min(8, (t % 8) * 1.25), at = (p, u) => { const i = Math.min(p.length - 1, u | 0), j = Math.min(p.length - 1, i + 1), f = ease(u - (u | 0)); return [ox + (p[i][1] * (1 - f) + p[j][1] * f + .5) * s, oy + (p[i][0] * (1 - f) + p[j][0] * f + .5) * s, Math.atan2(p[j][0] - p[i][0], p[j][1] - p[i][1]), i !== j] };
  for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) { g.fillStyle = '#fff'; g.fillRect(ox + x * s + 2, oy + y * s + 2, s - 4, s - 4); if (y % 2 && x !== 2) { g.fillStyle = '#bca585'; rr(g, ox + x * s + 6, oy + y * s + 6, s - 12, s - 12, 5); g.fill(); g.fillStyle = '#d3bf9f'; rr(g, ox + x * s + 6, oy + y * s + 6, s - 12, (s - 12) * .72, 5); g.fill() } }
  const main = z ? d.r1 : d.r0, P = main[d.p], D = main[main.length - 1], c = z ? '#ff4b33' : '#1f4bff';
  g.lineWidth = 4; g.strokeStyle = '#000'; g.setLineDash([6, 5]); rr(g, ox + D[1] * s + s * .16, oy + D[0] * s + s * .16, s * .68, s * .68, 8); g.stroke(); g.setLineDash([]);
  const box = (x, y) => { g.fillStyle = c; rr(g, x - s * .17, y - s * .17, s * .34, s * .34, 4); g.fill(); g.lineWidth = 2; g.strokeStyle = '#000'; g.stroke() }; if (u < d.p) box(ox + (P[1] + .5) * s, oy + (P[0] + .5) * s);
  [[d.r0, '#1f4bff', 0], [d.r1, '#ff4b33', 1]].forEach(([p, k, i]) => { const [x, y, a, mv] = at(p, i === z ? u : u / 4); bot(g, x, y, s * .62, mv ? a : 0, k, i === z && u >= d.p); if (big) { g.font = `700 ${s * .17}px Chakra,Arial`; g.textAlign = 'center'; g.fillStyle = '#000'; g.fillText('Robot ' + i, x, y + s * .47) } });
};
const cell = (g, w, h, t) => {
  const s = Math.min(w / 640, h / 360), P = 12, u = still ? 7.5 : t % P, risk = u < 3 ? 0 : u < 5 ? 1 : u < 9.5 ? 2 : 1; g.save(); g.translate((w - 640 * s) / 2, (h - 360 * s) / 2); g.scale(s, s);
  const tx = (q, x, y, z = 17, a = 'left', f = '#000') => { g.font = `700 ${z}px Chakra,Arial`; g.textAlign = a; g.fillStyle = f; g.fillText(q, x, y) };
  const slow = risk === 2, line = (y, name, sp, ghost, warn) => { const k = ghost ? 'rgba(255,255,255,.95)' : '#000'; g.lineWidth = 3; g.strokeStyle = k; if (ghost) { g.setLineDash([6, 5]); rr(g, 40, y, 390, 20, 10); g.stroke() } else { g.fillStyle = '#000'; rr(g, 40, y, 390, 20, 10); g.fill(); g.fillStyle = '#777'; for (let x = 52; x < 425; x += 22) { g.beginPath(); g.arc(x, y + 10, 4, 0, 7); g.fill() } }
    for (let i = 0; i < 4; i++) { const x = 46 + ((t * sp + i * 92) % 355), done = x > 245; if (ghost) { g.strokeStyle = k; g.setLineDash([4, 3]); g.strokeRect(x, y - 26, 24, 24) } else { g.fillStyle = done ? '#fff' : '#ffc400'; g.fillRect(x, y - 26, 24, 24); g.strokeRect(x, y - 26, 24, 24) } } g.setLineDash([]);
    if (ghost) { g.setLineDash([6, 5]); g.fillStyle = '#00b39a'; g.fillRect(212, y - 62, 58, 62); g.strokeRect(212, y - 62, 58, 62); g.setLineDash([]) } else { g.fillStyle = warn ? '#ff4b33' : '#1f4bff'; g.fillRect(212, y - 62, 58, 62); g.strokeRect(212, y - 62, 58, 62); g.fillStyle = warn && Math.sin(t * 8) > 0 ? '#ffc400' : '#fff'; g.beginPath(); g.arc(241, y - 44, 7, 0, 7); g.fill() } tx(name, 40, y - 44, 17, 'left', '#000') };
  line(92, 'Cell A', slow ? 62 : 44, 0, 0); line(182, 'Cell B', slow ? 13 : 44, 0, slow); line(312, 'Twin of cell B', slow ? 13 : 44, 1, 0);
  g.strokeStyle = '#000'; g.lineWidth = 2; g.setLineDash([2, 6]); g.beginPath(); g.moveTo(241, 206); g.lineTo(241, 246); g.stroke(); g.setLineDash([]);
  if (slow) { const q = (u - 5) % 1.5 / 1.5; g.lineWidth = 5; g.strokeStyle = '#000'; g.beginPath(); g.moveTo(452, 172); g.bezierCurveTo(488, 160, 488, 104, 454, 92); g.stroke(); g.beginPath(); g.moveTo(466, 84); g.lineTo(451, 91); g.lineTo(459, 105); g.stroke(); g.fillStyle = '#ffc400'; g.lineWidth = 3; const bx = 452 + Math.sin(q * 3.14) * 27, by = 172 - q * 80; g.fillRect(bx - 11, by - 11, 22, 22); g.strokeRect(bx - 11, by - 11, 22, 22) }
  tx('Delay risk', 510, 216, 17); ['Low', 'Medium', 'High'].forEach((n, i) => { g.fillStyle = i === risk ? ['#fff', '#ffc400', '#ff4b33'][i] : 'rgba(255,255,255,.25)'; g.fillRect(510, 300 - i * 34, 100, 29); tx(n, 520, 320 - i * 34, 16) }); g.restore();
};
const arm = (g, w, h, t) => {
  const s = Math.min(w / 320, h / 240), R = [[186, 78], [276, 78], [276, 158], [186, 158]], u = still ? 2.6 : (t * .45) % 5; g.save(); g.translate((w - 320 * s) / 2, (h - 240 * s) / 2); g.scale(s, s);
  g.fillStyle = '#fff'; g.fillRect(166, 54, 134, 128); const q = Math.min(4, u), at = q => { const i = Math.floor(q) % 4, f = q - Math.floor(q), a = R[i], b = R[(i + 1) % 4]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f] }, [px, py] = at(Math.min(3.999, q));
  g.strokeStyle = '#1f4bff'; g.lineWidth = 6; g.lineJoin = g.lineCap = 'round'; g.beginPath(); g.moveTo(...R[0]); for (let i = 1; i <= Math.floor(q); i++) g.lineTo(...R[i % 4]); g.lineTo(px, py); g.stroke();
  const bx = 52, by = 190, A = 142, B = 138, dx = px - bx, dy = py - by, D = Math.min(A + B - 1, Math.hypot(dx, dy)), a = Math.atan2(dy, dx) - Math.acos((A * A + D * D - B * B) / (2 * A * D)), ex = bx + A * Math.cos(a), ey = by + A * Math.sin(a);
  const seg = (x, y, X, Y, W) => { g.strokeStyle = '#000'; g.lineWidth = W + 5; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); g.strokeStyle = '#d9dde0'; g.lineWidth = W; g.stroke() }, jt = (x, y, r) => { g.fillStyle = '#000'; g.beginPath(); g.arc(x, y, r + 2.5, 0, 7); g.fill(); g.fillStyle = '#49a5dd'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() };
  g.fillStyle = '#000'; rr(g, 24, 206, 56, 20, 4); g.fill(); seg(bx, by, ex, ey, 21); seg(ex, ey, px, py, 14); jt(bx, by, 18); jt(ex, ey, 14); jt(px, py, 8); g.fillStyle = '#ff4b33'; g.beginPath(); g.arc(px, py, 4.5, 0, 7); g.fill(); g.restore();
};
const lidar = (g, w, h, t) => {
  const s = Math.min(w / 320, h / 240), a0 = (still ? 1 : t) * .5, rx = 160 + Math.cos(a0) * 78, ry = 122 + Math.sin(a0) * 58, B = [[134, 96, 52, 50], [22, 20, 44, 34], [252, 176, 48, 44], [20, 18, 280, 0], [20, 222, 280, 0], [20, 18, 0, 204], [300, 18, 0, 204]];
  g.save(); g.translate((w - 320 * s) / 2, (h - 240 * s) / 2); g.scale(s, s); g.fillStyle = 'rgba(255,255,255,.13)'; g.fillRect(20, 18, 280, 204);
  const sw = (still ? 4 : t * 2.4) % 6.283; for (let i = 0; i < 120; i++) { const a = i / 120 * 6.283, cx = Math.cos(a), cy = Math.sin(a); let d = 400; for (const [x, y, W, H] of B) { for (const X of [x, x + W]) { const k = (X - rx) / cx, Y = ry + k * cy; if (k > 0 && k < d && Y >= y && Y <= y + H) d = k } for (const Y of [y, y + H]) { const k = (Y - ry) / cy, X = rx + k * cx; if (k > 0 && k < d && X >= x && X <= x + W) d = k } }
    const age = ((sw - a) % 6.283 + 6.283) % 6.283, al = Math.max(.12, 1 - age / 5); g.strokeStyle = `rgba(255,196,0,${al * .4})`; g.lineWidth = 1; g.beginPath(); g.moveTo(rx, ry); g.lineTo(rx + cx * d, ry + cy * d); g.stroke(); g.fillStyle = `rgba(255,255,255,${Math.max(.45, al)})`; g.beginPath(); g.arc(rx + cx * d, ry + cy * d, 2.8, 0, 7); g.fill() }
  g.fillStyle = '#000'; g.beginPath(); g.arc(rx, ry, 17, 0, 7); g.fill(); g.fillStyle = '#ffc400'; g.beginPath(); g.arc(rx, ry, 8, 0, 7); g.fill(); g.restore();
};
const plc = (g, w, h, t) => {
  const s = Math.min(w / 320, h / 240), u = still ? 1 : t; g.save(); g.translate((w - 320 * s) / 2, (h - 240 * s) / 2); g.scale(s, s); g.lineWidth = 5; g.strokeStyle = '#000'; g.lineCap = 'butt'; g.beginPath(); g.moveTo(28, 24); g.lineTo(28, 216); g.moveTo(292, 24); g.lineTo(292, 216); g.stroke();
  [0, 1, 2].forEach(i => { const y = 56 + i * 64, a = Math.sin(u * 1.3 + i * 2) > -.3, b = Math.sin(u * .9 + i) > -.4, on = a && b, wire = (x, X, k) => { g.strokeStyle = k ? '#ff4b33' : '#000'; g.lineWidth = k ? 6 : 4; g.beginPath(); g.moveTo(x, y); g.lineTo(X, y); g.stroke() }; wire(28, 74, 1); wire(92, 148, a); wire(166, 222, on); wire(262, 292, on);
    [[74, a], [148, b]].forEach(([x, k]) => { if (k) { g.fillStyle = '#ff4b33'; g.fillRect(x, y - 17, 18, 34) } g.strokeStyle = '#000'; g.lineWidth = 5; g.beginPath(); g.moveTo(x, y - 20); g.lineTo(x, y + 20); g.moveTo(x + 18, y - 20); g.lineTo(x + 18, y + 20); g.stroke() });
    g.fillStyle = on ? '#1f4bff' : '#fff'; g.beginPath(); g.arc(242, y, 20, 0, 7); g.fill(); g.lineWidth = 5; g.strokeStyle = '#000'; g.stroke(); if (on) { g.fillStyle = '#fff'; g.beginPath(); g.arc(242, y, 7, 0, 7); g.fill() } }); g.restore();
};
const FN = {qmix, qbig: (g, w, h, t) => qmix(g, w, h, t - q0, 0, 1), cell, arm, lidar, plc}; let q0 = 0;
const setQ = i => { qw = i; q0 = performance.now() / 1000; $('#qt').textContent = Q[i].tx; $$('#who button').forEach((b, j) => b.setAttribute('aria-pressed', i === j)); once() };

/* ===== One loop draws whatever is on screen ===== */
const list = [[fl, scene], ...$$('canvas[data-s]').map(c => [c, FN[c.dataset.s]])];
const paint = () => { for (const [c, f] of list) { const b = c.getBoundingClientRect(); if (!b.width || b.bottom < 0 || b.top > innerHeight) continue; const d = Math.min(2, devicePixelRatio || 1), w = Math.round(b.width * d), h = Math.round(b.height * d); if (c.width !== w || c.height !== h) { c.width = w; c.height = h } const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, b.width, b.height); f(g, b.width, b.height, performance.now() / 1000) } };
const loop = () => { paint(); requestAnimationFrame(loop) }, once = () => { if (still) requestAnimationFrame(paint) };
$('#who').onclick = e => { const b = e.target.closest('button'); if (b) setQ(+b.dataset.r) };

/* ===== Pages ===== */
const PG = ['home', 'projects', 'about'], PJ = ['twin', 'qmix', 'cell', 'lab']; let lw = 0;
const show = first => {
  const id = location.hash.slice(1), pj = PJ.includes(id), pg = pj ? 'projects' : PG.includes(id) ? id : 'home', was = $('main>section:not([hidden])').id;
  $$('main>section').forEach(s => s.hidden = s.id !== 'p-' + pg); $$('video').forEach(v => v.pause());
  $$('nav a').forEach(a => { const on = a.hash === '#' + pg; on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); if (on) $('#nb').style.transform = `translateX(${a.offsetLeft + a.offsetWidth / 2 - 15}px)` });
  document.title = (pg === 'home' ? '' : pg === 'about' ? 'About me, ' : 'Projects, ') + 'Anik Kumar Debnath';
  if (pj) $('#' + id).scrollIntoView(); else if (!first || was !== 'p-' + pg) scrollTo(0, 0); if (!first && !pj) $(`#p-${pg} h1`).focus({preventScroll: true});
  if (pg === 'home' && !W) layout(); once();
};
document.addEventListener('click', e => { const j = e.target.closest('[data-j]'), a = e.target.closest('[data-go]'); if (j) $('#' + j.dataset.j).scrollIntoView({behavior: still ? 'auto' : 'smooth'}); if (a && location.hash === '#' + a.dataset.go) { e.preventDefault(); show() } });
addEventListener('hashchange', () => show());
addEventListener('scroll', once, {passive: true});
new ResizeObserver(() => { const w = hero.clientWidth; if (w && w !== lw) { lw = w; layout() } once() }).observe(hero);
new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && !still) e.target.play().catch(() => {}); else e.target.pause() }), {threshold: .5}).observe($('[data-auto]'));
setQ(0); show(true); document.fonts?.ready.then(() => { layout(); show(true) });
if (still) once(); else requestAnimationFrame(loop);
}
