// node make.js ep1.json [--still 1,5,9]
const L = require('./learn.js'), fs = require('fs'), { spawn, execFileSync } = require('child_process'), { chromium } = require('playwright');
const ep = JSON.parse(fs.readFileSync(process.argv[2])), o = `out/${ep.id}`, still = process.argv[3] === '--still' && process.argv[4].split(',').map(Number);
const { pops } = L.train(ep.seed, 40), T = { train: L.makeTrack(L.TRACKS.train), test: L.makeTrack(L.TRACKS.test) }, R = {};
for (const [k, g, t] of [['g1', 1, 'train'], ['g2', 2, 'train'], ['g40', 40, 'train'], ['test', 40, 'test']]) {
  const r = L.run(T[t], pops[g - 1], true), fin = r.cars.map((c, i) => [c.fin || 1e9, i]).sort((a, b) => a[0] - b[0])[0];
  R[k] = { ...r, lead: fin[0] < 1e9 ? fin[1] : r.cars.map((c, i) => [c.p, i]).sort((a, b) => b[0] - a[0])[0][1], finAt: fin[0] < 1e9 ? fin[0] : 0, nfin: r.cars.filter(c => c.fin).length };
}
// The narration states these numbers; stop if the run ever disagrees.
if (R.g1.nfin !== 0 || R.g2.nfin !== 1 || !(R.g40.finAt < 10) || R.test.nfin !== 0) throw new Error('narration does not match the run');
const durs = JSON.parse(fs.readFileSync(o + '-durs.json')), Q = [], edl = { id: ep.id, starts: [], cuts: [], crash: [], finish: [], twist: 0 }; let t = 0, sim = 0, prev = '';
ep.lines.forEach((l, i) => {
  const r = R[l.run], d = durs[i] + (l.hold || (l.until ? .75 : i === ep.lines.length - 1 ? .9 : .28)), cut = l.run !== prev, n = Math.round(d * 60); if (cut) { sim = 0; if (i) edl.cuts.push(t); }
  if (l.run === 'test' && cut) edl.twist = t; edl.starts.push(t + .06);
  const speed = l.until === 'end' ? r.frames.length / 60 / (d - .15) : l.until ? r.finAt / (d - .6) : l.speed || 1, words = l.say.split(' '), chunks = []; let cur = [];
  for (const w of words) { cur.push(w); if (cur.join(' ').length > 15 || /[.,?]$/.test(w)) { chunks.push(cur.join(' ')); cur = []; } } if (cur.length) chunks.push(cur.join(' '));
  const tot = chunks.join('').length; let acc = 0; const ends = chunks.map(c => (acc += c.length) / tot * durs[i] + .1);
  for (let k = 0; k < n; k++) {
    const f = Math.min(r.frames.length - 1, Math.floor(sim)), c = Math.max(0, ends.findIndex(e => k / 60 < e)), pf = Math.min(r.frames.length - 1, Math.floor(Math.max(0, sim - speed)));
    if (f > pf) r.frames[f].forEach((q, j) => { if (q[3] && !r.frames[pf][j][3]) (q[3] === 1 ? edl.crash : edl.finish).push(t + k / 60); });
    const headNew = !i || ep.lines[i - 1].head !== l.head;
    Q.push({ run: l.run, f, lead: r.lead, cam: l.cam, cut: cut && k === 0, head: l.head, pop: headNew ? Math.max(0, 1 - k / 12) : 0, cap: chunks[k / 60 > ends[ends.length - 1] ? chunks.length - 1 : c].toUpperCase(), speed }); sim += speed;
  }
  t += n / 60; prev = l.run;
});
edl.dur = t; edl.finish = edl.finish.slice(0, 40).filter((x, i, a) => !i || x - a[i - 1] > .15); fs.writeFileSync(o + '-edl.json', JSON.stringify(edl));
(async () => {
  const br = await chromium.launch(), p = await br.newPage(); p.on('pageerror', e => { console.error(e); process.exit(1); });
  const font = fs.readFileSync('../flag-cup/node_modules/@fontsource/archivo-black/files/archivo-black-latin-400-normal.woff2').toString('base64');
  await p.setContent(`<style>@font-face{font-family:"Archivo Black";src:url(data:font/woff2;base64,${font})}</style><canvas id=c width=1080 height=1920></canvas>`); await p.addScriptTag({ path: 'draw.js' });
  await p.evaluate(e => setup(e), { half: L.HALF, label: ep.label, tracks: { train: T.train.c, test: T.test.c }, runs: Object.fromEntries(Object.entries(R).map(([k, r]) => [k, r.frames])) });
  const shot = a => p.evaluate(a => a.map(q => { frame(q); return document.getElementById('c').toDataURL('image/jpeg', .92).split(',')[1]; }), a);
  if (still) { for (const s of still) { const i = Math.min(Q.length - 1, Math.round(s * 60)), a = await shot(Q.slice(Math.max(0, i - 40), i + 1)); fs.writeFileSync(`${o}-${s}.jpg`, Buffer.from(a.pop(), 'base64')); } console.log('dur', t.toFixed(1), 'starts', edl.starts.map(x => x.toFixed(1)).join(' ')); return br.close(); }
  execFileSync('models/venv/bin/python', ['mix.py', o + '-edl.json', o + '.wav']);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', '60', '-c:v', 'mjpeg', '-i', '-', '-i', o + '.wav', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', o + '.mp4'], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = 0; i < Q.length; i += 10) for (const u of await shot(Q.slice(i, i + 10))) if (!ff.stdin.write(Buffer.from(u, 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await br.close(); console.log('done', t.toFixed(1) + 's');
})();
