"""NeighborWindow - builds public/neighborwindow/voice.{wav,mp3} (7 takes, 4 voices) + src/neighborwindow/{words,timing}.json.
Run from the project root:  python3 scripts/neighborwindow_audio.py
Takes: public/neighborwindow/voice/l1.mp3 ... l7.mp3 (ElevenLabs flow r3OTej2cR6tbRzUPIezL, eleven_v4, one take each).
Voices: 0 = owner (Ghalia), 1 = guest (Ghizlane), 2 = presenter (Loubna), 3 = neighbour (Rima M).
Word times are the per-word timestamps ElevenLabs returned with each take (TIMES)."""
import json, os, subprocess, wave
import numpy as np

SR = 44100
LEAD = 0.1
TAKES = [
    (0, 0.3, 'شكون هداك اللي كيصور الدار ديالي من الشباك؟!'),
    (3, 0.3, 'آه! سمحي ليا! أنا جارتك. كنصور الإعلان ديالك، باش نفهم علاش ديما كيبان قبل ديالي فالبحث!'),
    (0, 0.3, 'واش جاية تاخدي ليا الضيوف؟!'),
    (3, 0.3, 'لا والله! أنا الإعلان ديالي عنوانو: شقة. والتصاور ظلام، والوصف… والو!'),
    (0, 0.3, 'أنا عندي عنوان واضح، تصاور مزيانين، ووصف مكتوب. ما خاصك لا شباك ولا كاميرا… خاصك غير إعلان واضح!'),
    (3, 0.7, 'يا سلام! دابا غادي نبدل العنوان والتصاور، وناخد الكاميرا لدار ديالي!'),
    (2, 0, 'والحل؟ Airbnb SEO: عنوان واضح، تصاور مزيانين، ووصف مكتوب، باش الإعلان ديالك يبان فالبحث ديال Airbnb. ملي كيكثرو الطلبات، نتي اللي كتختاري شكون تكري ليه. الرابط فالبيو.'),
]
TIMES = [
 [(.08,.32),(.4,.667),(.693,.8),(.88,1.2),(1.28,1.52),(1.6,1.84),(1.92,2),(2.027,2.8)],
 [(.208,.6),(.8,1.12),(1.2,1.64),(1.84,2),(2.12,2.72),(2.88,3.28),(3.36,3.68),(3.76,4.24),(4.32,4.44),(4.48,4.72),(4.8,5.04),(5.12,5.44),(5.48,5.76),(5.88,6),(6.08,6.32),(6.4,7.04)],
 [(.213,.32),(.48,.72),(.8,1.04),(1.12,1.253),(1.307,2.08)],
 [(.16,.32),(.4,1.08),(1.28,1.44),(1.52,1.84),(1.92,2.24),(2.36,3),(3.12,3.76),(4,4.56),(4.64,5.24),(5.36,6.16),(6.32,6.96)],
 [(.8,.96),(1.04,1.28),(1.36,1.68),(1.76,2.4),(2.48,2.8),(2.88,3.68),(3.76,4.08),(4.16,4.96),(5,5.04),(5.2,5.44),(5.52,5.6),(5.68,6.08),(6.2,6.32),(6.56,7.12),(7.28,7.52),(7.64,7.76),(7.84,8.24),(8.4,9.2)],
 [(.16,.32),(.4,1.24),(1.44,1.627),(1.653,1.84),(1.88,2.24),(2.28,2.72),(2.8,3.52),(3.6,3.92),(4,4.4),(4.48,4.8),(4.88,5.44)],
 [(0,.68),(.88,1.68),(2,3.04),(3.44,3.76),(3.84,4.32),(4.48,4.8),(4.88,5.6),(5.64,6),(6.04,6.8),(6.88,7.013),(7.067,7.36),(7.44,7.76),(7.84,8),(8.12,8.4),(8.48,8.64),(8.72,9.44),(9.84,10),(10.08,10.4),(10.44,11.2),(11.32,11.467),(11.493,11.6),(11.72,12.16),(12.2,12.4),(12.48,12.72),(12.8,13.28),(13.32,13.68),(13.76,14.4)],
]


def load(path):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(p.stdout, np.float32).copy()


chunks, offs, ends, t, end = [], [], [], LEAD, 0.0
for ti, (spk, pause, _) in enumerate(TAKES):
    x = load(f'public/neighborwindow/voice/l{ti + 1}.mp3')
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
with wave.open('public/neighborwindow/voice.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((buf * 32767).astype(np.int16).tobytes())
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', 'public/neighborwindow/voice.wav', '-b:a', '128k', 'public/neighborwindow/voice.mp3'], check=True)
os.makedirs('src/neighborwindow', exist_ok=True)
json.dump({'offsets': offs, 'ends': ends, 'voiceEnd': round(end, 2), 'total': round(end + 1.3, 2)}, open('src/neighborwindow/timing.json', 'w'), indent=1)
out = []
for ti, (spk, _, text) in enumerate(TAKES):
    toks = text.split()
    assert len(toks) == len(TIMES[ti]), (ti, len(toks), len(TIMES[ti]))
    for i, (w, (s, e)) in enumerate(zip(toks, TIMES[ti])):
        out.append({'w': w, 's': round(s + offs[ti], 3), 'e': round(e + offs[ti], 3), 'spk': spk, 'take': ti, 'i': i})
json.dump(out, open('src/neighborwindow/words.json', 'w'), ensure_ascii=False)
print('offsets', offs, 'voice', round(end, 2), 'total', round(end + 1.3, 2))
