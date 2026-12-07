"""Heater3am - light synthesized SFX (no music), timed from src/heater3am/{words,timing}.json.
Run from the project root:  python3 scripts/heater_sfx.py   ->  public/heater3am/sfx.wav"""
import json, wave
import numpy as np

SR = 44100
W = json.load(open('src/heater3am/words.json', encoding='utf-8'))
T = json.load(open('src/heater3am/timing.json'))
gw = lambda take, i: next(x['s'] for x in W if x['take'] == take and x['i'] == i)
O = T['offsets']
rng = np.random.default_rng(11)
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


# phone rings under the hook, then again before the call is answered
ring(0.0, 0.14); ring(1.55, 0.05); ring(O[1] - 0.45, 0.07)
whoosh(O[2] - 0.2, 0.4)
for t in np.arange(O[2], O[3] - 0.8, 0.27): step(float(t))
pop(gw(2, 1) - 0.05, 420); pop(gw(2, 4) - 0.05, 520); pop(gw(2, 7) - 0.05, 640)
whoosh(O[3] - 0.7, 0.4)
pop(gw(3, 7) - 0.05, 460)
pop(gw(4, 3) - 0.05, 560); pop(gw(4, 6) - 0.05, 700)
click(gw(4, 6) + 0.75); chime(gw(4, 6) + 0.85, (988, 1318), 0.1)
pop(gw(5, 7) - 0.05, 760)
for k in range(2): click(O[6] - 0.75 + k * 0.35)  # awkward silence
for i in range(3): pop(gw(6, 2) + i * 0.3, 420 + 60 * i)
pop(gw(7, 1) - 0.05, 600); click(gw(7, 3)); click(gw(7, 4))
whoosh(gw(7, 10) - 0.1, 0.6)
for i in range(3): pop(gw(7, 15) + i * 0.2, 560 + 80 * i)
chime(gw(7, 17), (988, 1318), 0.11)
pop(gw(7, 21) - 0.05, 640); chime(gw(7, 21) + 0.1)

buf = np.clip(buf, -1, 1)
with wave.open('public/heater3am/sfx.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((buf * 32767).astype(np.int16).tobytes())
print('sfx ok')
