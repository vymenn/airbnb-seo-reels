"""SilentGuest - light synthesized SFX (no music), timed from src/silentguest/{words,timing}.json.
Run from the project root:  python3 scripts/silent_sfx.py   ->  public/silentguest/sfx.wav"""
import json, wave
import numpy as np

exec(open('scripts/police_sfx.py', encoding='utf-8').read().split("W = json.load")[0])  # imports + SR
W = json.load(open('src/silentguest/words.json', encoding='utf-8'))
T = json.load(open('src/silentguest/timing.json'))
gw = lambda take, i: next(x['s'] for x in W if x['take'] == take and x['i'] == i)
O = T['offsets']
rng = np.random.default_rng(31)
buf = np.zeros(int((T['total'] + 1) * SR))
# same synth helpers as PoliceNight
src = open('scripts/police_sfx.py', encoding='utf-8').read()
exec(src[src.index('def add('):src.index('# soft knocks')])


def bell(t):
    chime(t, (988, 784), 0.16)


ring(0.0, 0.05); ring(1.4, 0.035)
pop(O[1], 420); pop(gw(1, 1), 560); pop(gw(1, 3), 620); pop(gw(1, 5), 680); pop(gw(1, 7) - 0.05, 340)
whoosh(O[2] - 0.15, 0.4); pop(gw(2, 2) - 0.05, 520)
whoosh(gw(3, 1) - 0.1, 0.35); pop(gw(3, 2) - 0.05, 500); chime(gw(3, 4) - 0.05, (988, 1318), 0.09)
bell(O[4] - 0.72); click(O[4] - 0.35); pop(gw(4, 4) - 0.05, 300)
pop(gw(5, 4) - 0.05, 520); pop(gw(5, 6) - 0.1, 640)
pop(gw(6, 0) - 0.05, 420); pop(gw(6, 3) - 0.05, 600)
click(O[7]); chime(O[7] + 0.3, (660, 880), 0.07); pop(gw(7, 4) - 0.05, 460)
whoosh(O[8] - 0.25, 0.4)
for i in (6, 8):
    pop(gw(8, i) - 0.05, 520 + 20 * i); click(gw(8, i) + 0.35)
whoosh(gw(8, 13) - 0.15, 0.35)
for i in (17, 19, 21):
    pop(gw(8, i) - 0.05, 400 + 14 * i); click(gw(8, i) + 0.35)
whoosh(gw(8, 25) - 0.1, 0.6)
for i in range(3):
    pop(gw(8, 28) + i * 0.2, 560 + 80 * i)
chime(gw(8, 30), (988, 1318), 0.11)
pop(gw(8, 34) - 0.05, 640); chime(gw(8, 34) + 0.1)

buf = np.clip(buf, -1, 1)
with wave.open('public/silentguest/sfx.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((buf * 32767).astype(np.int16).tobytes())
print('sfx ok')
