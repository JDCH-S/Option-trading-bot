// Draws one frame of a round on a 1080x1920 canvas.
let ctx, img = {}, S, cfg, bg, conf = [];
// Plays back the simulation recorded in Node, so picture, sound and results always agree.
class Replay {
  constructor(r) { this.r = r; this.i = -1; this.done = 0; this.b = r.order.map(c => ({ c, trail: [], alive: true })); }
  step() {
    const f = this.r.frames[++this.i]; [this.t, this.gapA, this.gap, this.rad] = f; this.done = this.r.done <= this.t ? this.r.done : 0;
    this.b.forEach((b, k) => {
      [b.x, b.y, b.rot] = f[4][k]; const o = this.r.out[b.c]; b.outAt = o && o <= this.t ? o : 0; b.alive = !b.outAt; b.gone = b.y > 2100;
      b.trail.push([b.x, b.y]); if (b.trail.length > 12) b.trail.shift();
    });
  }
  alive() { return this.b.filter(b => b.alive); }
}
const TAU = Math.PI * 2, F = 'Archivo Black';
const ease = x => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);
async function setup(c) {
  cfg = c; ctx = document.getElementById('c').getContext('2d');
  await document.fonts.load(`40px "${F}"`);
  await Promise.all(c.codes.map(async k => {
    const im = new Image(); im.src = c.flags[k]; await im.decode();
    const o = document.createElement('canvas'); o.width = o.height = 320; const x = o.getContext('2d');
    x.beginPath(); x.arc(160, 160, 158, 0, TAU); x.clip(); x.drawImage(im, 0, 0, 320, 320); img[k] = o;
  }));
  bg = document.createElement('canvas'); bg.width = 1080; bg.height = 1920; const b = bg.getContext('2d');
  b.fillStyle = '#070a1c'; b.fillRect(0, 0, 1080, 1920);
  const g = b.createRadialGradient(540, 800, 80, 540, 800, 1150); g.addColorStop(0, '#26348f'); g.addColorStop(.45, '#121a52'); g.addColorStop(1, '#070a1c');
  b.fillStyle = g; b.fillRect(0, 0, 1080, 1920);
  S = new Replay(c.rec);
  for (let i = 0; i < 150; i++) conf.push([Math.random() * 1080, -Math.random() * 1300, 200 + Math.random() * 500, Math.random() * 6, ['#ffd23f', '#ff4d6d', '#3ddc97', '#4cc9f0', '#fff'][i % 5]]);
}
function text(s, x, y, size, col, max, stroke) {
  ctx.font = `${size}px "${F}"`; const w = ctx.measureText(s).width; if (max && w > max) ctx.font = `${size * max / w}px "${F}"`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (stroke) { ctx.lineWidth = stroke; ctx.lineJoin = 'round'; ctx.strokeStyle = '#070a1c'; ctx.strokeText(s, x, y); }
  ctx.fillStyle = col; ctx.fillText(s, x, y);
}
function marble(k, x, y, r, rot) {
  ctx.save(); ctx.translate(x, y); ctx.save(); ctx.rotate(rot); ctx.drawImage(img[k], -r, -r, 2 * r, 2 * r); ctx.restore();
  const g = ctx.createRadialGradient(-r * .35, -r * .45, r * .05, 0, 0, r); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(.35, 'rgba(255,255,255,0)'); g.addColorStop(.75, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.42)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); ctx.lineWidth = Math.max(2, r * .06); ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.restore();
}
function frame() {
  S.step(); const t = S.t, alive = S.alive(), n = alive.length, { CX, CY, R } = FC, won = S.done ? t - S.done : -1;
  ctx.drawImage(bg, 0, 0);
  text(cfg.title, 540, 205, 78, '#fff', 960); text(cfg.sub, 540, 285, 44, '#ffd23f', 960);
  const last = S.b.filter(b => b.outAt).sort((a, b) => b.outAt - a.outAt)[0], pop = last ? 1 + .3 * (1 - ease((t - last.outAt) * 4)) : 1;
  if (won < 0) { ctx.globalAlpha = .16; text(String(n), CX, CY + 10, 400 * pop, '#fff'); ctx.globalAlpha = 1; }
  // ring
  const h = S.gap / 2, a0 = S.gapA + h, a1 = S.gapA - h + TAU, fade = won < 0 ? 1 : 1 - ease(won * 2);
  if (fade > 0) {
    ctx.globalAlpha = fade; ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(76,201,240,.22)'; ctx.lineWidth = 34; ctx.beginPath(); ctx.arc(CX, CY, R + 9, a0, a1); ctx.stroke();
    ctx.strokeStyle = n <= 3 ? '#ff4d6d' : '#9be7ff'; ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(CX, CY, R + 9, a0, a1); ctx.stroke(); ctx.globalAlpha = 1;
  }
  // trails and marbles
  for (const b of S.b) if (!b.gone && !(won >= 0 && b.alive)) {
    b.trail.forEach(([x, y], i) => { ctx.globalAlpha = i / 12 * .16; ctx.fillStyle = '#cfe6ff'; ctx.beginPath(); ctx.arc(x, y, S.rad * (.35 + .6 * i / 12), 0, TAU); ctx.fill(); });
    ctx.globalAlpha = 1; marble(b.c, b.x, b.y, S.rad, b.rot);
  }
  // names while the field is small
  if (won < 0 && n <= 5) for (const b of alive) text(cfg.names[b.c].toUpperCase(), b.x, b.y + S.rad + 24, 30, '#fff', 280, 8);
  // entrants board
  const cols = 9, sz = 72, gap = 92, y0 = 1345, rows = Math.ceil(cfg.codes.length / cols);
  cfg.codes.forEach((k, i) => {
    const row = Math.floor(i / cols), inRow = row === rows - 1 ? cfg.codes.length - row * cols : cols;
    const x = 540 + (i % cols - (inRow - 1) / 2) * gap, y = y0 + row * gap, b = S.b.find(q => q.c === k), thru = won >= 0 && cfg.through.includes(k), out = b.outAt && !thru;
    ctx.globalAlpha = out ? .2 : 1; ctx.drawImage(img[k], x - sz / 2, y - sz / 2, sz, sz); ctx.globalAlpha = 1;
    if (thru) { ctx.strokeStyle = '#3ddc97'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(x, y, sz / 2 + 3, 0, TAU); ctx.stroke(); }
    if (out) { const s = 20 * ease((t - b.outAt) * 5); ctx.strokeStyle = '#ff4d6d'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - s, y - s); ctx.lineTo(x + s, y + s); ctx.moveTo(x + s, y - s); ctx.lineTo(x - s, y + s); ctx.stroke(); }
  });
  if (last && won < 0 && t - last.outAt < 1.3) text(cfg.names[last.c].toUpperCase() + ' IS OUT', 540, 1640, 54 * Math.min(pop, 1.15), '#ff6b85', 900, 10);
  if (won >= 0) {
    const w = alive[0], p = ease(won * 1.8), x = w.x + (CX - w.x) * p, y = w.y + (CY - 60 - w.y) * p, gl = ctx.createRadialGradient(CX, CY - 60, 100, CX, CY - 60, 620);
    gl.addColorStop(0, 'rgba(255,210,63,.55)'); gl.addColorStop(1, 'rgba(255,210,63,0)'); ctx.globalAlpha = p; ctx.fillStyle = gl; ctx.fillRect(0, 100, 1080, 1250); ctx.globalAlpha = 1;
    marble(w.c, x, y, S.rad + (255 - S.rad) * p, w.rot * (1 - p));
    for (const q of conf) { ctx.save(); ctx.translate(q[0] + Math.sin(won * 3 + q[3]) * 30, q[1] + q[2] * won + 500 * p); ctx.rotate(q[3] + won * 4); ctx.fillStyle = q[4]; ctx.fillRect(-9, -14, 18, 28); ctx.restore(); }
    text(cfg.names[w.c].toUpperCase(), 540, 1105, 120 * p + 1, '#fff', 960, 16); text(cfg.win, 540, 1205, 58 * p + 1, '#ffd23f', 960, 12);
    ctx.globalAlpha = p; text('ALSO THROUGH: ' + cfg.through.slice(1).map(k => cfg.names[k].toUpperCase()).join(' + '), 540, 1272, 34, '#7df0bd', 940, 10); ctx.globalAlpha = 1;
    text(cfg.next, 540, 1640, 46, '#fff', 900, 10);
  }
}
