// Physics and tournament draw. Shared by Node (seed search, audio) and the browser (drawing).
(function (root) {
  const FPS = 60, SUB = 4, CX = 540, CY = 800, R = 455;
  const START_HOLD = 0.6, END_HOLD = 3.2;
  // All 193 UN members + 2 observers (Holy See, Palestine), roughly by population. Pots of 8.
  const CODES = ('in us id br pk ng bd cn ru mx jp et ph eg cd vn ir tr de th gb tz fr za it ke mm co kr ug es ' +
    'sd ar dz iq af pl ca ma sa ua uz pe ao my mz gh ye np ve mg cm ci kp au ne lk bf ml ro mw cl kz zm gt ec sy nl sn kh td so zw gn ' +
    'rw bj bi tn bo be ht cu jo do cz ss se pt gr az hn hu by tj ae il pg at ch sl tg la rs ly ni kg bg pa tm sv cg cf sg dk sk fi no lr ' +
    'ps lb nz cr ie mr om kw hr ge er uy mn ba py jm al am lt qa na gm bw ga ls si gw lv mk gq tt bh tl ee mu cy sz dj fj km gy bt sb lu me sr ' +
    'cv mv mt bn bz bs is vu bb st ws lc ki gd fm to sc vc ag ad dm mh kn mc li sm pw nr tv va md').split(' ').filter(c => !c.endsWith('_'));
  function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function draw() {
    const g = Array.from({ length: 8 }, () => []), r = rng(2027);
    for (let p = 0; p < CODES.length; p += 8) {
      const pot = CODES.slice(p, p + 8);
      if (p > 0 && pot.length === 8) for (let i = 7; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pot[i], pot[j]] = [pot[j], pot[i]]; }
      pot.forEach((c, i) => g[i].push(c));
    }
    return g;
  }
  class Sim {
    constructor(codes, seed) {
      const r = rng(seed); this.t = 0; this.out = []; this.events = []; this.n0 = codes.length; this.done = null;
      this.gapA = r() * 6.283; this.spin = 0.75;
      const order = codes.map((c, i) => [r(), c, i]).sort((a, b) => a[0] - b[0]);
      this.b = order.map(([, c], i) => {
        const inner = i < 8, k = inner ? i / 8 : (i - 8) / (order.length - 8), d = inner ? 145 : 315, a = k * 6.283 + 0.2, v = r() * 6.283;
        return { c, x: CX + Math.cos(a) * d, y: CY + Math.sin(a) * d, vx: Math.cos(v) * 420, vy: Math.sin(v) * 420, rot: 0, w: (r() - .5) * 3, alive: true, trail: [] };
      });
      this.rad = this.radT = this.radius(codes.length);
    }
    radius(n) { return Math.min(92, 40 + (24 - Math.min(24, n)) * 2.3); }
    get gap() { return Math.min(1.5, (this.rad * FC.GK) / R + Math.max(0, this.t - 14) * FC.GG); }
    alive() { return this.b.filter(b => b.alive); }
    step() {
      const dt = 1 / FPS / SUB;
      for (let s = 0; s < SUB; s++) {
        if (this.t < START_HOLD) { this.t += dt; continue; }
        this.t += dt; this.rad += (this.radT - this.rad) * dt * 2; this.gapA += this.spin * dt;
        const A = this.alive(), rad = this.rad;
        for (const b of this.b) {
          if (b.gone) continue;
          b.vy += 520 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.w * dt;
          if (!b.alive) { if (b.y > 2100) b.gone = true; continue; }
          const dx = b.x - CX, dy = b.y - CY, d = Math.hypot(dx, dy) || 1;
          if (d > R - rad && !this.done) {
            let da = Math.atan2(dy, dx) - this.gapA; da = Math.atan2(Math.sin(da), Math.cos(da));
            const half = this.gap / 2, edge = Math.asin(Math.min(1, rad * 0.8 / R));
            if (Math.abs(da) < half - edge) {
              if (d > R + rad * 0.2) {
                b.alive = false; this.out.push(b.c); b.place = this.n0 - this.out.length + 1; b.outAt = this.t;
                this.events.push({ t: this.t, k: 'out', n: this.n0 - this.out.length });
                this.radT = this.radius(this.n0 - this.out.length);
                if (this.n0 - this.out.length === 1) { this.done = this.t; this.events.push({ t: this.t, k: 'win' }); }
              }
              continue;
            }
          }
          if (d > R - rad) {
            const nx = dx / d, ny = dy / d, vn = b.vx * nx + b.vy * ny;
            b.x = CX + nx * (R - rad); b.y = CY + ny * (R - rad);
            if (vn > 0) {
              b.vx -= 2 * vn * nx; b.vy -= 2 * vn * ny; b.w = (b.vx * -ny + b.vy * nx) / rad * .5;
              const sp = Math.hypot(b.vx, b.vy), k = Math.max(560, Math.min(1000, sp)) / (sp || 1); b.vx *= k; b.vy *= k;
              if (vn > 90) this.events.push({ t: this.t, k: 'wall', v: vn, a: Math.atan2(ny, nx) });
              b.hit = this.t;
            }
          }
        }
        for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) {
          const a = A[i], b = A[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, o = 2 * rad - d;
          if (o > 0 && a.alive && b.alive) {
            const nx = dx / d, ny = dy / d; a.x -= nx * o / 2; a.y -= ny * o / 2; b.x += nx * o / 2; b.y += ny * o / 2;
            const v = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
            if (v > 0) { a.vx -= v * nx; a.vy -= v * ny; b.vx += v * nx; b.vy += v * ny; if (v > 260) this.events.push({ t: this.t, k: 'ball', v }); }
          }
        }
      }
      for (const b of this.b) { b.trail.push([b.x, b.y]); if (b.trail.length > 12) b.trail.shift(); }
    }
    get finished() { return this.done && this.t > this.done + END_HOLD; }
  }
  function pick(codes, base, lo, hi) { // First seed whose LENGTH fits. The winner is never looked at.
    for (let s = base; ; s++) { const m = new Sim(codes, s); while (!m.finished && m.t < hi + 1) m.step(); if (m.finished && m.t >= lo && m.t <= hi) return { seed: s, sim: m }; }
  }
  root.FC = { GK: 5, GG: 0.02, FPS, CX, CY, R, START_HOLD, CODES, draw, Sim, pick };
})(typeof window === 'undefined' ? globalThis : window);
