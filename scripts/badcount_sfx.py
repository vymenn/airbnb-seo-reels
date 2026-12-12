"""BadCount - light synthesized SFX (no music), timed from src/badcount/{words,timing}.json.
Run from the project root:  python3 scripts/badcount_sfx.py   ->  public/badcount/sfx.wav"""
import json, wave
import numpy as np

exec(open('scripts/police_sfx.py', encoding='utf-8').read().split("W = json.load")[0])  # imports + SR
W = json.load(open('src/badcount/words.json', encoding='utf-8'))
T = json.load(open('src/badcount/timing.json'))
gw = lambda take, i: next(x['s'] for x in W if x['take'] == take and x['i'] == i)
O = T['offsets']
rng = np.random.default_rng(41)
buf = np.zeros(int((T['total'] + 1) * SR))
src = open('scripts/police_sfx.py', encoding='utf-8').read()
exec(src[src.index('def add('):src.index('# soft knocks')])

for k in (0.0, 0.24, 0.48): knock(k)
pop(gw(0, 6), 420)
whoosh(O[1] - 0.2, 0.4); pop(gw(1, 2) - 0.05, 460); pop(gw(1, 4) - 0.05, 540); pop(gw(1, 7) - 0.3, 620)
whoosh(O[2] - 0.3, 0.4); click(O[2] - 0.1)
for t in np.arange(O[2] + 0.4, O[2] + 2.0, 0.27): step(float(t))
pop(gw(2, 4) - 0.05, 500)
whoosh(O[3] - 0.2, 0.35)
for i in range(4): pop(gw(3, 1) + i * 0.14, 420 + 70 * i)
pop(gw(3, 2) - 0.05, 300)
whoosh(O[4] - 0.2, 0.35); pop(gw(4, 6) - 0.05, 380); pop(gw(4, 9) - 0.1, 340)
whoosh(O[5] - 0.2, 0.35); pop(gw(5, 2) - 0.1, 480); pop(gw(5, 3) - 0.05, 520); pop(gw(5, 5) - 0.05, 600)
whoosh(O[6] - 0.2, 0.35); chime(gw(6, 3) - 0.1, (784, 988), 0.08)
whoosh(O[7] - 0.2, 0.35); pop(O[7] + 0.5, 300)
whoosh(O[8] - 0.25, 0.4)
for i in (5, 9, 11):
    pop(gw(8, i) - 0.05, 520 + 20 * i); click(gw(8, i) + 0.35)
whoosh(gw(8, 13) - 0.15, 0.35)
for i in (16, 18, 20):
    pop(gw(8, i) - 0.05, 400 + 14 * i); click(gw(8, i) + 0.35)
whoosh(gw(8, 24) - 0.1, 0.6)
for i in range(3):
    pop(gw(8, 27) + i * 0.2, 560 + 80 * i)
chime(gw(8, 29), (988, 1318), 0.11)
pop(gw(8, 33) - 0.05, 640); chime(gw(8, 33) + 0.1)

buf = np.clip(buf, -1, 1)
with wave.open('public/badcount/sfx.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((buf * 32767).astype(np.int16).tobytes())
print('sfx ok')
