"""WrongDoor - builds public/wrongdoor/voice.{wav,mp3} (9 takes, 4 voices) + src/wrongdoor/{words,timing}.json.
Run from the project root:  python3 scripts/wrongdoor_audio.py
Takes: public/wrongdoor/voice/l1.mp3 ... l9.mp3 (ElevenLabs flow viStDKfwm6D1uq3B1qXr, eleven_v4, one take each).
Voices: 0 = owner (Ghalia), 1 = guest (Ghizlane), 2 = presenter (Loubna), 3 = neighbour (Rima M).
Word times are the per-word timestamps ElevenLabs returned with each take (TIMES)."""
import json, os, subprocess, wave
import numpy as np

SR = 44100
LEAD = 0.1
TAKES = [
    (3, 0.25, 'شكون كيدق على بابي فهاد الوقت؟!'),
    (1, 0.25, 'سمحي ليا! جيت للدار ديال Airbnb، واش هادي هي؟'),
    (3, 0.3, 'لا! هادي دار ديالي! الدار اللي كتقلبي عليها هي اللي حدايا.'),
    (1, 0.3, 'الإعلان ما كيقولش فين بالضبط، والعنوان ما كانش واضح!'),
    (0, 0.3, 'ألو؟ فين نتي؟ أنا كنتسناك قدام الباب، وما بانليش حد!'),
    (3, 0.3, 'آه، هادي ماشي أول مرة! ديما كيدقو عليا بغلط!'),
    (0, 0.3, 'يا ويلي! أنا اللي ما كتبتش العنوان مزيان فالإعلان!'),
    (1, 0.7, 'المهم لقيتك! واخّا، غادي نمشي للباب اللي صحيح.'),
    (2, 0, 'والحل؟ فالإعلان كتبي العنوان والموقع بوضوح، وصف مكتوب للطريق، وتصاورة ديال المدخل. وبعدا، Airbnb SEO: عنوان واضح، تصاور مزيانين، ووصف مكتوب، باش الإعلان يبان فالبحث. ملي كيكثرو الطلبات، كتختاري شكون تكري ليه. الرابط فالبيو.'),
]
TIMES = [
 [(0,.32),(.36,.72),(.84,.96),(1.04,1.2),(1.24,1.36),(1.44,2.16)],
 [(0,.4),(.52,.96),(1.12,1.36),(1.44,1.68),(1.76,1.92),(2,2.96),(3.08,3.28),(3.32,3.52),(3.6,4.24)],
 [(0,.56),(.64,.88),(1,1.12),(1.24,1.92),(2,2.24),(2.293,2.4),(2.52,2.88),(3,3.28),(3.44,3.68),(3.707,3.76),(3.88,4.48)],
 [(0,.48),(.56,.64),(.76,1.12),(1.2,1.44),(1.56,2.24),(2.36,2.88),(2.96,3.04),(3.16,3.36),(3.48,4.16)],
 [(0,.56),(.64,.88),(.96,1.44),(1.48,1.6),(1.68,2.24),(2.36,2.64),(2.72,3.2),(3.28,3.44),(3.52,3.84),(4,4.48)],
 [(0,.56),(.64,.88),(.96,1.12),(1.2,1.44),(1.64,2.08),(2.16,2.56),(2.6,2.96),(3.08,3.28),(3.32,4.08)],
 [(0,.18),(.24,.88),(1.2,1.44),(1.467,1.52),(1.6,1.68),(1.8,2.08),(2.12,2.48),(2.56,2.88),(3,3.84)],
 [(0,.56),(.8,1.56),(1.68,2.4),(2.48,2.72),(2.76,3.04),(3.16,3.44),(3.48,3.6),(3.68,4.32)],
 [(0,.48),(.68,1.36),(1.44,1.88),(1.92,2.48),(2.52,3.04),(3.08,3.92),(4.08,4.24),(4.32,4.64),(4.76,5.36),(5.44,5.92),(5.96,6.08),(6.16,6.88),(6.96,7.68),(7.76,8.56),(8.8,9.92),(10.04,10.32),(10.4,11.04),(11.12,11.44),(11.48,12.24),(12.32,12.64),(12.72,13.44),(13.48,13.6),(13.68,14.08),(14.16,14.4),(14.52,15.28),(15.32,15.44),(15.52,15.92),(15.96,16.72),(16.84,17.28),(17.32,17.52),(17.64,17.84),(17.92,18.4),(18.48,18.88),(18.96,19.6)],
]


def load(path):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(p.stdout, np.float32).copy()


chunks, offs, ends, t, end = [], [], [], LEAD, 0.0
for ti, (spk, pause, _) in enumerate(TAKES):
    x = load(f'public/wrongdoor/voice/l{ti + 1}.mp3')
    dur = len(x) / SR
    x = x * (0.11 / np.sqrt(np.mean(x ** 2) + 1e-12))
    f = int(SR * 0.004)
    x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f)
    o = round(t / 0.05) * 0.05
    offs.append(round(o, 2)); ends.append(round(o + dur, 3))
    chunks.append((o, x))
    end = o + dur
    t = end + pause
buf = np.zeros(int((end + 0.3) * SR), np.float32)
for o, x in chunks:
    i = int(o * SR)
    buf[i:i + len(x)] += x
buf = np.clip(buf, -1, 1)
with wave.open('public/wrongdoor/voice.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((buf * 32767).astype(np.int16).tobytes())
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', 'public/wrongdoor/voice.wav', '-b:a', '128k', 'public/wrongdoor/voice.mp3'], check=True)
os.makedirs('src/wrongdoor', exist_ok=True)
json.dump({'offsets': offs, 'ends': ends, 'voiceEnd': round(end, 2), 'total': round(end + 1.3, 2)}, open('src/wrongdoor/timing.json', 'w'), indent=1)
out = []
for ti, (spk, _, text) in enumerate(TAKES):
    toks = text.split()
    assert len(toks) == len(TIMES[ti]), (ti, len(toks), len(TIMES[ti]))
    for i, (w, (s, e)) in enumerate(zip(toks, TIMES[ti])):
        out.append({'w': w, 's': round(s + offs[ti], 3), 'e': round(e + offs[ti], 3), 'spk': spk, 'take': ti, 'i': i})
json.dump(out, open('src/wrongdoor/words.json', 'w'), ensure_ascii=False)
print('offsets', offs, 'voice', round(end, 2), 'total', round(end + 1.3, 2))
