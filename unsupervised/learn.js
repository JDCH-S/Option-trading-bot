// Neuroevolution: 100 cars, each driven by a small neural network, learn a track from nothing but their crashes.
const FPS = 60, POP = 100, HALF = 58, W = 1080, H = 1500, NI = 7, NH = 8, NO = 2, NW = (NI + 1) * NH + (NH + 1) * NO;
const RAYS = [-1.3, -0.65, 0, 0.65, 1.3], REACH = 260, MAXT = 26;
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const TRACKS = {
  train: [[200, 1330], [160, 1050], [330, 900], [200, 700], [150, 420], [330, 200], [560, 330], [610, 560], [800, 480], [780, 220], [940, 160], [960, 480], [900, 760], [600, 800], [560, 1010], [820, 1040], [930, 1240], [780, 1390], [520, 1230], [370, 1380]],
  test: [[860, 1340], [930, 1080], [720, 960], [880, 780], [940, 500], [800, 240], [560, 180], [480, 400], [640, 600], [470, 780], [290, 600], [320, 330], [150, 210], [130, 560], [150, 900], [370, 1010], [180, 1200], [310, 1380], [560, 1200], [680, 1370]],
};
function makeTrack(P) {
  const c = [], n = P.length;
  for (let i = 0; i < n; i++) for (let k = 0; k < 40; k++) {
    const [a, b, d, e] = [-1, 0, 1, 2].map(o => P[(i + o + n) % n]), t = k / 40, f = j => .5 * (2 * b[j] + (d[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * t * t * t);
    c.push([f(0), f(1)]);
  }
  const D = new Float32Array(W * H).fill(1e9), I = new Int16Array(W * H).fill(-1);
  c.forEach(([x, y], i) => { const r = HALF + 14; for (let yy = Math.max(0, y - r | 0); yy < Math.min(H, y + r); yy++) for (let xx = Math.max(0, x - r | 0); xx < Math.min(W, x + r); xx++) { const d = Math.hypot(xx - x, yy - y), q = yy * W + xx; if (d < D[q]) { D[q] = d; I[q] = i; } } });
  return { c, D, I, at: (x, y) => x < 0 || y < 0 || x >= W || y >= H ? 1e9 : D[(y | 0) * W + (x | 0)] };
}
function run(tr, brains, rec) {
  const N = tr.c.length, h0 = Math.atan2(tr.c[4][1] - tr.c[0][1], tr.c[4][0] - tr.c[0][0]);
  const cars = brains.map(g => ({ g, x: tr.c[0][0], y: tr.c[0][1], h: h0, v: 120, p: 0, idx: 0, best: 0, stall: 0, dead: 0, fin: 0 })), frames = [];
  for (let f = 0; f < MAXT * FPS; f++) {
    let live = 0;
    for (const c of cars) {
      if (c.dead || c.fin) continue; live++;
      const inp = RAYS.map(a => { let d = 0; const cs = Math.cos(c.h + a), sn = Math.sin(c.h + a); while (d < REACH && tr.at(c.x + cs * d, c.y + sn * d) < HALF) d += 7; return d / REACH; });
      inp.push(c.v / 500, 1);
      let w = 0; const hid = [], out = [];
      for (let i = 0; i < NH; i++) { let s = c.g[w++]; for (let j = 0; j < NI; j++) s += c.g[w++] * inp[j]; hid.push(Math.tanh(s)); }
      for (let i = 0; i < NO; i++) { let s = c.g[w++]; for (let j = 0; j < NH; j++) s += c.g[w++] * hid[j]; out.push(Math.tanh(s)); }
      c.h += out[0] * 4.2 / FPS; c.v = Math.max(60, Math.min(500, c.v + out[1] * 420 / FPS)); c.x += Math.cos(c.h) * c.v / FPS; c.y += Math.sin(c.h) * c.v / FPS;
      if (tr.at(c.x, c.y) > HALF - 9) { c.dead = f / FPS; continue; }
      let d = tr.I[(c.y | 0) * W + (c.x | 0)] - c.idx; if (d > N / 2) d -= N; if (d < -N / 2) d += N; c.idx += d; c.idx = (c.idx + N) % N; c.p += d;
      if (c.p > c.best + 2) { c.best = c.p; c.stall = 0; } else if (++c.stall > FPS * 1.5) c.dead = f / FPS;
      if (c.p >= N) c.fin = f / FPS;
    }
    if (rec) frames.push(cars.map(c => [Math.round(c.x * 10) / 10, Math.round(c.y * 10) / 10, Math.round(c.h * 100) / 100, c.dead ? 1 : c.fin ? 2 : 0]));
    if (!live) break;
  }
  return { cars: cars.map(c => ({ p: Math.min(1, c.best / N), fin: c.fin, dead: c.dead })), frames };
}
function train(seed, gens) {
  const r = rng(seed), gs = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.2832 * r()), tr = makeTrack(TRACKS.train), log = [], pops = [];
  let pop = Array.from({ length: POP }, () => Array.from({ length: NW }, () => gs() * 1.0));
  for (let g = 1; g <= gens; g++) {
    const { cars } = run(tr, pop), rank = cars.map((c, i) => [c.p + (c.fin ? 1 + (MAXT - c.fin) / MAXT : 0), i]).sort((a, b) => b[0] - a[0]);
    pops.push(pop); const fins = cars.filter(c => c.fin);
    log.push({ g, best: Math.max(...cars.map(c => c.p)), median: cars.map(c => c.p).sort((a, b) => a - b)[50], fin: fins.length, time: fins.length ? Math.min(...fins.map(c => c.fin)) : 0, bestIdx: rank[0][1] });
    const el = rank.slice(0, 12).map(x => pop[x[1]]);
    pop = [...el.slice(0, 4), ...Array.from({ length: POP - 4 }, () => { const a = el[Math.floor(r() * r() * 12)], b = el[Math.floor(r() * 12)]; return a.map((v, i) => (r() < .8 ? v : b[i]) + (r() < .25 ? gs() * .35 : 0)); })];
  }
  return { log, pops };
}
module.exports = { FPS, POP, HALF, W, H, TRACKS, makeTrack, run, train };
if (require.main === module) {
  const seed = +process.argv[2], { log, pops } = train(seed, 40);
  console.log('seed', seed, log.filter(l => [1, 2, 3, 5, 8, 12, 16, 20, 25, 30, 40].includes(l.g)).map(l => `g${l.g}:${(l.best * 100).toFixed(0)}%/${l.fin}fin/${l.time.toFixed(1)}s`).join(' '));
  const t = run(makeTrack(TRACKS.test), pops[39]).cars; console.log('  unseen track after 40 gens:', t.filter(c => c.fin).length, 'finish, best', (Math.max(...t.map(c => c.p)) * 100).toFixed(0) + '%');
}
