"""Narrates an episode. Usage: tts.py ep1.json"""
import json, sys, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
ep = json.load(open(sys.argv[1])); k = Kokoro("models/kokoro-v1.0.int8.onnx", "models/voices-v1.0.bin"); durs = []
for i, l in enumerate(ep["lines"]):
    s, sr = k.create(l["say"], voice="am_michael", speed=1.12, lang="en-us"); on = np.where(np.abs(s) > .01)[0]; s = s[on[0]:on[-1] + int(.05 * sr)]
    sf.write(f"out/{ep['id']}-{i}.wav", s, sr); durs.append(len(s) / sr)
json.dump(durs, open(f"out/{ep['id']}-durs.json", "w")); print([round(d, 1) for d in durs], round(sum(durs), 1))
