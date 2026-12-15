"""NeighborWindow - light synthesized SFX (no music), timed from src/neighborwindow/{words,timing}.json.
Run from the project root:  python3 scripts/neighborwindow_sfx.py   ->  public/neighborwindow/sfx.wav"""
import json, wave
import numpy as np

exec(open('scripts/police_sfx.py', encoding='utf-8').read().split("W = json.load")[0])  # imports + SR
W = json.load(open('src/neighborwindow/words.json', encoding='utf-8'))
T = json.load(open('src/neighborwindow/timing.json'))
gw = lambda take, i: next(x['s'] for x in W if x['take'] == take and x['i'] == i)
O = T['offsets']
rng = np.random.default_rng(61)
buf = np.zeros(int((T['total'] + 1) * SR))
src = open('scripts/police_sfx.py', encoding='utf-8').read()
exec(src[src.index('def add('):src.index('# soft knocks')])

for k in (0.0, 0.3, 0.6): click(k)  # camera shutter under the hook
whoosh(O[1] - 0.2, 0.35); pop(gw(1, 11), 460)
whoosh(O[2] - 0.2, 0.35)
for i in range(3): pop(gw(2, 3) + i * 0.15, 400 + 60 * i)
pop(gw(2, 4), 300)
whoosh(O[3] - 0.2, 0.35)
for i in (6, 8, 10): pop(gw(3, i) - 0.05, 340 - 8 * i)
whoosh(O[4] - 0.2, 0.35)
for i in (3, 5, 7): pop(gw(4, i) - 0.05, 520 + 20 * i); click(gw(4, i) + 0.35)
pop(gw(4, 11), 420); pop(gw(4, 13), 300)
whoosh(O[5] - 0.2, 0.35); chime(gw(5, 1), (784, 988), 0.1)
pop(gw(5, 4), 520)
whoosh(O[6] - 0.25, 0.4)
for i in (3, 5, 7): pop(gw(6, i) - 0.05, 520 + 20 * i); click(gw(6, i) + 0.35)
whoosh(gw(6, 9) - 0.15, 0.4)
whoosh(gw(6, 12) - 0.1, 0.6)
for i in range(3): pop(gw(6, 17) + i * 0.2, 560 + 80 * i)
chime(gw(6, 21), (988, 1318), 0.11)
pop(gw(6, 25) - 0.05, 640); chime(gw(6, 25) + 0.1)

buf = np.clip(buf, -1, 1)
with wave.open('public/neighborwindow/sfx.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((buf * 32767).astype(np.int16).tobytes())
print('sfx ok')
