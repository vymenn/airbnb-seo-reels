"""WrongDoor - light synthesized SFX (no music), timed from src/wrongdoor/{words,timing}.json.
Run from the project root:  python3 scripts/wrongdoor_sfx.py   ->  public/wrongdoor/sfx.wav"""
import json, wave
import numpy as np

exec(open('scripts/police_sfx.py', encoding='utf-8').read().split("W = json.load")[0])  # imports + SR
W = json.load(open('src/wrongdoor/words.json', encoding='utf-8'))
T = json.load(open('src/wrongdoor/timing.json'))
gw = lambda take, i: next(x['s'] for x in W if x['take'] == take and x['i'] == i)
O = T['offsets']
rng = np.random.default_rng(41)
buf = np.zeros(int((T['total'] + 1) * SR))
src = open('scripts/police_sfx.py', encoding='utf-8').read()
exec(src[src.index('def add('):src.index('# soft knocks')])

for k in (0.0, 0.24, 0.48): knock(k)
whoosh(O[1] - 0.2, 0.35); pop(gw(1, 5) - 0.05, 460)
whoosh(O[2] - 0.2, 0.35); pop(gw(2, 0) - 0.05, 300); chime(gw(2, 8) - 0.05, (784, 988), 0.08)
whoosh(O[3] - 0.2, 0.35); pop(gw(3, 3) - 0.05, 380); pop(gw(3, 7) - 0.05, 340)
whoosh(O[4] - 0.2, 0.35); ring(O[4] - 0.9, 0.05); pop(gw(4, 4), 420)
whoosh(O[5] - 0.2, 0.35)
for i in range(3): pop(gw(5, 3) + i * 0.3, 420 + 60 * i)
whoosh(O[6] - 0.2, 0.35); pop(gw(6, 5) - 0.05, 340); pop(gw(6, 6) - 0.05, 320)
whoosh(O[7] - 0.2, 0.35)
for t in np.arange(O[7] + 0.4, O[7] + 2.0, 0.27): step(float(t))
chime(gw(7, 7), (784, 988), 0.1)
whoosh(O[8] - 0.25, 0.4)
for i in (3, 6, 9):
    pop(gw(8, i) - 0.05, 520 + 20 * i); click(gw(8, i) + 0.35)
whoosh(gw(8, 13) - 0.15, 0.35)
for i in (15, 17, 19):
    pop(gw(8, i) - 0.05, 400 + 14 * i); click(gw(8, i) + 0.35)
whoosh(gw(8, 24) - 0.1, 0.6)
for i in range(3):
    pop(gw(8, 27) + i * 0.2, 560 + 80 * i)
chime(gw(8, 29), (988, 1318), 0.11)
pop(gw(8, 33) - 0.05, 640); chime(gw(8, 33) + 0.1)

buf = np.clip(buf, -1, 1)
with wave.open('public/wrongdoor/sfx.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((buf * 32767).astype(np.int16).tobytes())
print('sfx ok')
