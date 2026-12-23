"""Bed, crash hits and narration from the edit list. Usage: mix.py out/ep1-edl.json out/ep1.wav"""
import json, sys, numpy as np, soundfile as sf
SR = 44100; e = json.load(open(sys.argv[1])); N = int(e["dur"] * SR); bed = np.zeros(N); vox = np.zeros(N); rs = np.random.RandomState(3)
def add(b, t, s, g=1.0):
    i = int(t * SR); s = s[:max(0, N - i)]; b[i:i + len(s)] += s * g
def sweep(a, z, d, k):
    t = np.arange(int(d * SR)) / SR; return np.sin(2 * np.pi * np.cumsum(z + (a - z) * np.exp(-t * 14)) / SR) * np.exp(-t * k)
def saw(f, d, k):
    t = np.arange(int(d * SR)) / SR; return sum(np.sin(2 * np.pi * f * h * t) / h for h in (1, 2, 3, 4)) * np.exp(-t * k) * np.minimum(1, t * 200)
ROOT = [55, 55, 43.65, 49]
for i in range(int(e["dur"] / .25)):
    t = i * .25; r = ROOT[int(t / 4) % 4]; quiet = e["twist"] <= t < e["twist"] + 2.2
    if not quiet and i % 2 == 0: add(bed, t, sweep(140, 46, .26, 14), .5)
    if not quiet: add(bed, t, saw(r * (2 if i % 4 == 3 else 1), .22, 9), .16)
    if not quiet and i % 2: n = rs.randn(int(.04 * SR)); add(bed, t, n * np.exp(-np.arange(len(n)) / SR * 110), .07)
last = -1
for t in e["crash"]:
    if t - last > .05: last = t; n = rs.randn(int(.12 * SR)); add(bed, t, n * np.exp(-np.arange(len(n)) / SR * 45), .12); add(bed, t, sweep(300, 70, .16, 20), .16)
for t in e["finish"]:
    for j, s in enumerate((0, 7, 12)): add(bed, t + j * .07, saw(523 * 2 ** (s / 12), .7, 5), .11)
for t in e["cuts"]: add(bed, t, sweep(90, 38, .8, 5), .6)
for i, t in enumerate(e["starts"]):
    s, sr = sf.read(f"out/{e['id']}-{i}.wav"); s = np.interp(np.arange(int(len(s) * SR / sr)) * sr / SR, np.arange(len(s)), s); add(vox, t, s / np.abs(s).max(), .85)
w = int(.12 * SR); env = np.convolve((np.abs(vox) > .02).astype(float), np.ones(w) / w, "same"); mix = np.tanh(bed * (.55 - .33 * np.clip(env * 1.5, 0, 1)) + vox); mix *= .9 / np.abs(mix).max(); mix[-4000:] *= np.linspace(1, 0, 4000)
sf.write(sys.argv[2], np.stack([mix, mix], 1), SR)
