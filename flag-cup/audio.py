"""Synthesises the soundtrack from the physics events. Usage: audio.py events.json out.wav"""
import json, sys, wave
import numpy as np
SR = 44100
d = json.load(open(sys.argv[1])); N = int(d["dur"] * SR); mix = np.zeros((N, 2)); rs = np.random.RandomState(1)
SCALE = [0, 3, 5, 7, 10]; note = lambda i: 220 * 2 ** ((12 * (i // 5) + SCALE[i % 5]) / 12)
def add(t, s, g=1.0, pan=0.0):
    i = int(t * SR); s = s[:max(0, N - i)] * g
    mix[i:i + len(s), 0] += s * (1 - max(0, pan)); mix[i:i + len(s), 1] += s * (1 + min(0, pan))
def tone(f, dur, dec, harm=(1, .35, .12)):
    t = np.arange(int(dur * SR)) / SR
    return sum(h * np.sin(2 * np.pi * f * (k + 1) * t) for k, h in enumerate(harm)) * np.exp(-t * dec) * np.minimum(1, t * 400)
def sweep(f0, f1, dur, dec):
    t = np.arange(int(dur * SR)) / SR; f = f1 + (f0 - f1) * np.exp(-t * 14)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * dec)
out = 0; lastwall = lastball = -1; done = d["done"]
for e in d["events"]:
    t = e["t"]
    if e["k"] == "wall" and t - lastwall > .035 and t < done:
        lastwall = t; add(t, tone(note(4 + out // 2 % 12 + int(e["v"]) % 3), .45, 9), .11 * min(1, e["v"] / 800), .5 * np.cos(e["a"]))
    elif e["k"] == "ball" and t - lastball > .05 and t < done:
        lastball = t; add(t, tone(note(12 + int(e["v"]) % 4), .12, 38, (1, .2)), .045)
    elif e["k"] == "out":
        out += 1; add(t, sweep(700, 90, .4, 9), .34); n = rs.randn(int(.18 * SR)); add(t, n * np.exp(-np.arange(len(n)) / SR * 30), .07)
    elif e["k"] == "win":
        for i, s in enumerate([0, 4, 7, 12, 16]): add(t + .09 * i, tone(261.6 * 2 ** (s / 12), 2.6, 1.6, (1, .5, .25, .12)), .17)
        add(t, sweep(160, 45, .9, 4), .6)
b = .5; t = .1; i = 0
while t < done:   # beat, tightening as the field thins
    add(t, sweep(150, 48, .28, 13), .42)
    n = rs.randn(int(.05 * SR)); add(t + b / 2, n * np.exp(-np.arange(len(n)) / SR * 90), .06)
    add(t, tone([55, 55, 65.4, 49][i // 4 % 4], .42, 5, (1, .5, .3)), .16)
    left = d["n"] - 1 - sum(1 for e in d["events"] if e["k"] == "out" and e["t"] < t); b = .5 if left > 9 else .42 if left > 3 else .34
    t += b; i += 1
mix = np.tanh(mix * 1.5); mix *= .89 / np.abs(mix).max(); f = int(.25 * SR); mix[-f:] *= np.linspace(1, 0, f)[:, None]
w = wave.open(sys.argv[2], "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype("<i2").tobytes())
