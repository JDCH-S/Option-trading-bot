// node render.js A        renders group A      (--still 1,10,30 saves check frames only)
require('./sim.js');
const fs = require('fs'), path = require('path'), { spawn, execFileSync } = require('child_process'), { chromium } = require('playwright');
const LET = 'ABCDEFGH', id = process.argv[2] || 'A', gi = LET.indexOf(id), still = process.argv[3] === '--still' && process.argv[4].split(',').map(Number);
const codes = FC.draw()[gi], { seed, sim } = FC.pick(codes, 1000 * (gi + 1), 29, 38);
const dn = new Intl.DisplayNames(['en'], { type: 'region' }), SHORT = { cd: 'DR Congo', cg: 'Congo', mm: 'Myanmar', ps: 'Palestine', us: 'USA', gb: 'UK', ae: 'UAE', cf: 'C. African Rep.', ba: 'Bosnia', ci: 'Ivory Coast', tr: 'Turkey' };
const rec = { done: sim.done, order: sim.b.map(b => b.c), out: Object.fromEntries(sim.b.filter(b => b.outAt).map(b => [b.c, b.outAt])), frames: [] };
{ const m = new FC.Sim(codes, seed), q = v => Math.round(v * 1000) / 1000; while (!m.finished) { m.step(); rec.frames.push([m.t, q(m.gapA), q(m.gap), q(m.rad), m.b.map(b => [q(b.x), q(b.y), q(b.rot)])]); } }
const through = [sim.alive()[0].c, ...sim.out.slice(-2).reverse()];
const flags = {}, names = {};
for (const c of codes) { flags[c] = 'data:image/svg+xml;base64,' + fs.readFileSync(`node_modules/flag-icons/flags/1x1/${c}.svg`).toString('base64'); names[c] = SHORT[c] || dn.of(c.toUpperCase()); }
const cfg = { codes, rec, through, flags, names, title: 'WHO ENTERS 2027 FIRST?', sub: `GROUP ${id}  •  LAST 3 GO THROUGH`, win: `WINS GROUP ${id}!`, next: gi < 7 ? `NEXT: GROUP ${LET[gi + 1]}` : 'NEXT: SEMI FINALS' };
(async () => {
  fs.mkdirSync('out', { recursive: true });
  const o = `out/group-${id}`, final = through.map(c => names[c]);
  fs.writeFileSync(o + '.json', JSON.stringify({ id, seed, dur: sim.t, done: sim.done, n: codes.length, through: final, countries: codes.map(c => names[c]), events: sim.events }));
  const br = await chromium.launch(), p = await br.newPage(); p.on('pageerror', e => { console.error(e); process.exit(1); });
  const font = fs.readFileSync('node_modules/@fontsource/archivo-black/files/archivo-black-latin-400-normal.woff2').toString('base64');
  await p.setContent(`<style>@font-face{font-family:"Archivo Black";src:url(data:font/woff2;base64,${font})}</style><canvas id=c width=1080 height=1920></canvas>`);
  await p.evaluate(c => { window.FC = c; }, { CX: FC.CX, CY: FC.CY, R: FC.R }); await p.addScriptTag({ path: 'draw.js' }); await p.evaluate(c => setup(c), cfg);
  const total = rec.frames.length;
  if (still) {
    let f = 0; for (const s of still) { const to = Math.min(total, Math.round(s * 60)); const u = await p.evaluate(n => { while (n-- > 0) frame(); return document.getElementById('c').toDataURL('image/jpeg', .9); }, to - f); f = to; fs.writeFileSync(`${o}-${s}.jpg`, Buffer.from(u.split(',')[1], 'base64')); }
    console.log(id, 'seed', seed, 'dur', sim.t.toFixed(1), 'through', final.join(', ')); return br.close();
  }
  execFileSync('python3', ['audio.py', o + '.json', o + '.wav']);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '60', '-c:v', 'mjpeg', '-i', '-', '-i', o + '.wav', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', o + '.mp4'], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = 0; f < total; f += 10) {
    const a = await p.evaluate(n => { const r = []; while (n-- > 0) { frame(); r.push(document.getElementById('c').toDataURL('image/jpeg', .93).split(',')[1]); } return r; }, Math.min(10, total - f));
    for (const u of a) if (!ff.stdin.write(Buffer.from(u, 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await br.close(); console.log(id, 'seed', seed, 'dur', sim.t.toFixed(1), 'through', final.join(', '));
})();
