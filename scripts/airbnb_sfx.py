"""AirbnbNoContract - light synthesized SFX (no music), timed from src/airbnb/words.json + timing.json.
Run from the project root:  python3 scripts/airbnb_sfx.py   ->  public/airbnb/sfx.wav"""
import json, wave
import numpy as np

SR = 44100
W = json.load(open('src/airbnb/words.json', encoding='utf-8'))
T = json.load(open('src/airbnb/timing.json'))
gw = lambda take, i: next(x['s'] for x in W if x['take'] == take and x['i'] == i)
O = T['offsets']
rng = np.random.default_rng(7)
buf = np.zeros(int((T['total'] + 1) * SR))


def add(t, sig, vol=0.2):
    i = int(t * SR)
    if 0 <= i < len(buf):
        e = min(len(buf), i + len(sig))
        buf[i:e] += sig[:e - i] * vol


def tt(d): return np.arange(int(d * SR)) / SR
def env(x, a=0.002, d=0.1): return np.minimum(1, x / a) * np.exp(-np.maximum(0, x - a) / d)


def knock(t):
    x = tt(0.18); add(t, (np.sin(2 * np.pi * 95 * x) * env(x, 0.001, 0.04) + rng.standard_normal(len(x)) * env(x, 0.0005, 0.01) * 0.3), 0.5)


def pop(t, f=520):
    x = tt(0.14); add(t, np.sin(2 * np.pi * (f * x + 1800 * x * x)) * (1 - x / 0.14) ** 2, 0.22)


def whoosh(t, d=0.5, vol=0.14):
    x = tt(d); n = rng.standard_normal(len(x)); k = np.ones(40) / 40
    add(t, np.convolve(n, k, 'same') * np.sin(np.pi * x / d) ** 2 * 2.4, vol)


def thud(t, vol=0.6):
    x = tt(0.5); add(t, (np.sin(2 * np.pi * 62 * x) + 0.4 * rng.standard_normal(len(x)) * np.exp(-x * 40)) * env(x, 0.001, 0.12), vol)


def chime(t, notes=(784, 988, 1175, 1568), vol=0.16):
    for i, f in enumerate(notes):
        x = tt(0.7); add(t + i * 0.07, (np.sin(2 * np.pi * f * x) + 0.25 * np.sin(4 * np.pi * f * x)) * np.exp(-6 * x) * np.minimum(1, x * 400), vol)


def buzz(t):
    x = tt(0.3); add(t, np.sign(np.sin(2 * np.pi * 120 * x)) * env(x, 0.005, 0.12), 0.1)


def tick(t):
    x = tt(0.05); add(t, rng.standard_normal(len(x)) * env(x, 0.0003, 0.006) + np.sin(2 * np.pi * 1800 * x) * env(x, 0.0005, 0.01), 0.12)


def creak(t):
    x = tt(0.7); f = 180 + 60 * np.sin(2 * np.pi * 7 * x) + 120 * x
    add(t, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * x / 0.7) * 0.5, 0.12)


for k in (3.8, 4.15, 4.5): knock(k)
t_open = gw(0, 10) - 0.2
creak(t_open); whoosh(t_open + 0.5, 0.4)
pop(gw(2, 3) - 0.2, 560); pop(gw(2, 10) - 0.2, 700)
pop(gw(3, 5) - 0.1, 620); whoosh(gw(3, 5) - 0.2, 0.3, 0.08)
pop(gw(4, 5) - 0.1, 480); pop(gw(4, 10) - 0.05, 380)
SH = O[3] - 23.9
whoosh(35.16 + SH, 0.5, 0.12); thud(35.86 + SH)
def step(t):
    x = tt(0.09); add(t, np.sin(2 * np.pi * 140 * x) * env(x, 0.001, 0.022) + rng.standard_normal(len(x)) * env(x, 0.0005, 0.01) * 0.2, 0.28)
for a, b in ((2.75, 3.7), (2.95, 4.0), (4.5, 5.0), (5.4, 6.35), (5.65, 6.6), (34.45 + SH, 35.7 + SH), (34.65 + SH, 36.0 + SH)):
    for t in np.arange(a, b, 0.37): step(float(t))
for i in range(3): pop(gw(5, 4) + i * 0.22, 420 + 60 * i)
for k in range(int((O[6] - gw(5, 9)) / 0.5)): tick(gw(5, 9) + k * 0.5)
for j, d in enumerate((0.1, 0.25, 0.4)): pop(O[6] + d, 600 + 40 * j)
whoosh(gw(6, 4) - 0.1, 0.6)
chime(gw(6, 9) - 0.05, (988, 1318), 0.12)
chime(gw(6, 14) + 1.0, (784, 988, 1175), 0.12); buzz(gw(6, 16))
pop(gw(6, 20) - 0.05, 640); chime(gw(6, 20) + 0.1)

buf = np.clip(buf, -1, 1)
with wave.open('public/airbnb/sfx.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((buf * 32767).astype(np.int16).tobytes())
print('sfx ok')
