let ctx, E, base = {}, cam = { s: 1.9, x: 540, y: 750 }; const TAU = Math.PI * 2, F = 'Archivo Black', OY = 420, FIT = .86;
async function setup(e) {
  E = e; ctx = document.getElementById('c').getContext('2d'); await document.fonts.load(`40px "${F}"`);
  for (const k of ['train', 'test']) {
    const S = 2, c = document.createElement('canvas'); c.width = 1080 * S; c.height = 1500 * S; const x = c.getContext('2d'), P = E.tracks[k]; x.scale(S, S); x.lineJoin = 'round';
    const line = (w, col, dash) => { x.beginPath(); P.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.lineWidth = w; x.strokeStyle = col; x.setLineDash(dash || []); x.stroke(); };
    const col = k === 'train' ? ['rgba(76,201,240,.16)', '#4cc9f0'] : ['rgba(255,159,67,.16)', '#ff9f43'];
    line(E.half * 2 + 34, col[0]); line(E.half * 2 + 10, col[1]); line(E.half * 2, '#161a2e'); line(3, 'rgba(255,255,255,.16)', [18, 22]);
    const [a, b] = P[0], h = Math.atan2(P[4][1] - b, P[4][0] - a); x.setLineDash([]); x.save(); x.translate(a, b); x.rotate(h);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#fff' : '#222'; x.fillRect(-14 + i * 14, -E.half + j * E.half / 4, 14, E.half / 4); } x.restore(); base[k] = c;
  }
}
function text(s, x, y, size, col, max, stroke) {
  ctx.font = `${size}px "${F}"`; const w = ctx.measureText(s).width; if (max && w > max) ctx.font = `${size * max / w}px "${F}"`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; if (stroke) { ctx.lineWidth = stroke; ctx.lineJoin = 'round'; ctx.strokeStyle = '#05060f'; ctx.strokeText(s, x, y); } ctx.fillStyle = col; ctx.fillText(s, x, y);
}
function car([x, y, h, st], i, lead) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(h); const z = lead ? 1.8 : 1.3; ctx.scale(z, z);
  if (st === 1) { ctx.globalAlpha = .5; ctx.strokeStyle = '#ff4d6d'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-7, -7); ctx.lineTo(7, 7); ctx.moveTo(7, -7); ctx.lineTo(-7, 7); ctx.stroke(); ctx.restore(); return; }
  ctx.fillStyle = lead ? '#ffd23f' : `hsl(${i * 37 % 360} 75% 64%)`; ctx.beginPath(); ctx.roundRect(-12, -6.5, 24, 13, 4); ctx.fill(); ctx.fillStyle = 'rgba(5,6,15,.75)'; ctx.fillRect(1, -5, 6, 10); ctx.restore();
}
// q: run name, simulation frame, lead car, camera, texts
function frame(q) {
  const cars = E.runs[q.run][q.f], tk = q.run === 'test' ? 'test' : 'train', L = cars[q.lead];
  const tx = q.cam > 1 ? L[0] : 540, ty = q.cam > 1 ? L[1] : 750, k = q.cut ? 1 : .06; cam.s += (q.cam - cam.s) * k; cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k;
  ctx.fillStyle = '#0a0c1a'; ctx.fillRect(0, 0, 1080, 1920);
  ctx.save(); ctx.translate(540, OY + 750 * FIT); ctx.scale(FIT * cam.s, FIT * cam.s); ctx.translate(-cam.x, -cam.y);
  ctx.drawImage(base[tk], 0, 0, 1080, 1500);
  cars.forEach((c, i) => { if (c[3] === 1) car(c, i); }); cars.forEach((c, i) => { if (c[3] !== 1 && i !== q.lead) car(c, i); }); 
  const tr = []; for (let g = Math.max(0, q.f - 45); g <= q.f; g += 3) tr.push(E.runs[q.run][g][q.lead]);
  if (L[3] !== 1) { ctx.lineCap = 'round'; for (let i = 1; i < tr.length; i++) { ctx.globalAlpha = i / tr.length * .6; ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(tr[i - 1][0], tr[i - 1][1]); ctx.lineTo(tr[i][0], tr[i][1]); ctx.stroke(); } ctx.globalAlpha = 1; }
  car(L, q.lead, true); ctx.restore();
  const g = ctx.createLinearGradient(0, 0, 0, 470); g.addColorStop(0, '#0a0c1a'); g.addColorStop(.84, '#0a0c1a'); g.addColorStop(1, 'rgba(10,12,26,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, 1080, 470);
  text(q.head, 540, 215, 92 * (1 + .25 * q.pop), q.head === '0 OF 100' ? '#ff4d6d' : '#ffd23f', 960);
  text(q.cap, 540, 345, 64, '#fff', 980, 10);
  const alive = cars.filter(c => !c[3]).length, fin = cars.filter(c => c[3] === 2).length;
  text(`DRIVING ${alive}    OUT ${100 - alive - fin}    FINISHED ${fin}${Math.abs(q.speed - 1) > .05 ? `    ${q.speed.toFixed(1)}× SPEED` : ''}`, 540, 1740, 34, '#aab4e8', 960, 8);
  text('UNSUPERVISED  •  ' + E.label, 540, 130, 30, '#6f7bb8');
}
