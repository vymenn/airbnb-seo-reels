"""PoliceNight - light synthesized SFX (no music), timed from src/policenight/{words,timing}.json.
Run from the project root:  python3 scripts/police_sfx.py   ->  public/policenight/sfx.wav"""
import json, wave
import numpy as np

SR = 44100
W = json.load(open('src/policenight/words.json', encoding='utf-8'))
T = json.load(open('src/policenight/timing.json'))
gw = lambda take, i: next(x['s'] for x in W if x['take'] == take and x['i'] == i)
O = T['offsets']
rng = np.random.default_rng(23)
buf = np.zeros(int((T['total'] + 1) * SR))


def add(t, sig, vol=0.2):
    i = max(0, int(t * SR))
    if i < len(buf):
        e = min(len(buf), i + len(sig))
        buf[i:e] += sig[:e - i] * vol


def tt(d): return np.arange(int(d * SR)) / SR
def env(x, a=0.002, d=0.1): return np.minimum(1, x / a) * np.exp(-np.maximum(0, x - a) / d)


def ring(t, vol=0.09):
    x = tt(0.55)
    add(t, np.sin(2 * np.pi * 950 * x) * (np.sin(2 * np.pi * 22 * x) > 0) * np.minimum(1, np.minimum(x, 0.55 - x) * 60), vol)


def pop(t, f=520):
    x = tt(0.14); add(t, np.sin(2 * np.pi * (f * x + 1800 * x * x)) * (1 - x / 0.14) ** 2, 0.2)


def whoosh(t, d=0.5, vol=0.13):
    x = tt(d); n = rng.standard_normal(len(x)); k = np.ones(40) / 40
    add(t, np.convolve(n, k, 'same') * np.sin(np.pi * x / d) ** 2 * 2.4, vol)


def step(t):
    x = tt(0.09); add(t, np.sin(2 * np.pi * 140 * x) * env(x, 0.001, 0.022) + rng.standard_normal(len(x)) * env(x, 0.0005, 0.01) * 0.2, 0.22)


def click(t):
    x = tt(0.07); add(t, rng.standard_normal(len(x)) * env(x, 0.0003, 0.006) + np.sin(2 * np.pi * 1500 * x) * env(x, 0.0005, 0.012), 0.3)


def chime(t, notes=(784, 988, 1175, 1568), vol=0.13):
    for i, f in enumerate(notes):
        x = tt(0.7); add(t + i * 0.07, (np.sin(2 * np.pi * f * x) + 0.25 * np.sin(4 * np.pi * f * x)) * np.exp(-6 * x) * np.minimum(1, x * 400), vol)


def knock(t):
    x = tt(0.16); add(t, np.sin(2 * np.pi * 95 * x) * env(x, 0.001, 0.04) + rng.standard_normal(len(x)) * env(x, 0.0005, 0.01) * 0.3, 0.28)


# soft knocks + phone ring under the hook (no siren)
for k in (0.0, 0.24, 0.48): knock(k)
ring(1.7, 0.04)
pop(gw(1, 0), 420); pop(gw(1, 3) - 0.05, 520)
for k in range(3): click(gw(2, 3) + k * 0.12)
for i in range(3): pop(gw(2, 7) + i * 0.18, 560 + 80 * i)
whoosh(O[3] - 0.2, 0.4)
for t in np.arange(O[3], O[4] - 0.6, 0.27): step(float(t))
pop(gw(3, 3) - 0.05, 460)
pop(gw(4, 4) - 0.05, 520)
chime(gw(5, 4), (988, 1318), 0.1); pop(gw(5, 5) - 0.05, 600); whoosh(gw(5, 6) - 0.05, 0.4)
pop(gw(6, 3) - 0.1, 420); pop(gw(6, 6) - 0.05, 640)
pop(O[7], 500); click(gw(7, 3)); click(gw(7, 3) + 0.2)
pop(gw(8, 2) - 0.05, 460); pop(gw(8, 3) - 0.05, 560)
whoosh(O[9] - 0.2, 0.4); whoosh(gw(9, 6) - 0.05, 0.6)
for i in (10, 12, 14): pop(gw(9, i) - 0.05, 520 + 20 * i); click(gw(9, i) + 0.35)
for i in range(3): pop(gw(9, 18) + i * 0.2, 560 + 80 * i)
chime(gw(9, 20), (988, 1318), 0.11)
pop(gw(9, 24) - 0.05, 640); chime(gw(9, 24) + 0.1)

buf = np.clip(buf, -1, 1)
with wave.open('public/policenight/sfx.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((buf * 32767).astype(np.int16).tobytes())
print('sfx ok')
