"""AirbnbNoContract - builds public/airbnb/voice.mp3 (7 takes, 3 voices) + src/airbnb/{words,timing}.json.
Run from the project root:  python3 scripts/airbnb_audio.py
Takes live in public/airbnb/voice/*.mp3.  Voices (ElevenLabs eleven_v4):
  0 = house owner (Ghalia), 1 = client girl (Ghizlane), 2 = service presenter (Loubna)."""
import json, subprocess, wave
import numpy as np

SR = 44100
GAP = 0.3
# (file, speaker, [(word, start, end), ...]) - word times come from ElevenLabs Scribe, audio tags removed
TAKES = [
    ('air-l1.mp3', 0, [('الدار', .137, .4), ('خاوية', .48, .96), ('وأنا', 1.12, 1.36), ('كنتسنى', 1.4, 1.84), ('الكليان…', 1.88, 2.52), ('وفاش', 3.12, 3.36), ('سمعت', 3.44, 3.6), ('الباب', 3.68, 3.92), ('كيتدق،', 4.0, 4.56), ('قلت:', 4.64, 5.09), ('هاهوما', 5.33, 5.68), ('جاو!', 5.76, 6.4)]),
    ('air-l2c.mp3', 1, [('السلام', .137, .4), ('أختي،', .48, 1.12), ('بغينا', 1.2, 1.44), ('نكريو', 1.52, 1.81), ('الدار', 1.87, 2.08), ('ليلة.', 2.16, 2.56), ('ما', 4.61, 4.64), ('عندناش', 4.68, 5.04), ('عقد', 5.16, 5.28), ('الزواج،', 5.36, 6.04), ('ولكن', 6.44, 6.72), ('نوعدك', 6.88, 7.32), ('ما', 7.36, 7.44), ('غتشوفي', 7.48, 7.92), ('منا', 8.04, 8.24), ('غير', 8.32, 8.4), ('الخير', 8.48, 8.72), ('والأمان.', 8.8, 9.6)]),
    ('air-l3b.mp3', 0, [('بلا', .88, 1.04), ('عقد', 1.2, 1.36), ('الزواج…', 1.44, 2.64), ('نكري', 2.88, 3.2), ('ليهم', 3.28, 3.6), ('ولا', 3.68, 3.92), ('لا؟', 4.04, 4.48), ('وإلا', 4.93, 5.12), ('كريت', 5.2, 5.52), ('ليهم،', 5.64, 6.16), ('واش', 6.32, 6.48), ('غيرجعو', 6.64, 6.96), ('عندي', 7.04, 7.2), ('مرة', 7.28, 7.52), ('أخرى', 7.6, 7.76), ('ولا', 7.88, 8.0), ('كيفاش؟', 8.16, 8.96)]),
    ('air-l4.mp3', 1, [('وإلا', .14, .4), ('عجبتنا', .52, .88), ('الدار،', .92, 1.4), ('غنرجعو', 1.52, 2.0), ('ليك', 2.12, 2.24), ('كل', 2.36, 2.48), ('شهر!', 2.56, 3.04), ('وبلا', 3.2, 3.52), ('عقد،', 3.72, 4.0), ('بحال', 4.08, 4.4), ('اليوم.', 4.48, 5.04)]),
    ('air-l5c.mp3', 0, [('كل', .72, .96), ('شهر؟', 1.04, 1.68), ('بلا', 1.72, 1.92), ('عقد؟', 2.12, 2.56), ('أختي،', 2.64, 3.2), ('بلا', 3.28, 3.44), ('عقد', 3.56, 3.68), ('الزواج،', 3.76, 4.4), ('ما', 4.48, 4.56), ('كاين', 4.6, 4.8), ('دخول…', 5.0, 5.44), ('والباب', 5.56, 5.92), ('كيتسد', 6.0, 6.48), ('قبل', 6.6, 6.72), ('الوصول!', 6.76, 7.6)]),
    ('air-l6a.mp3', 0, [('هادي', .96, 1.2), ('حكايتي', 1.28, 1.76), ('كل', 1.92, 2.08), ('نهار…', 2.16, 2.84), ('كليان', 3.04, 3.36), ('ما', 3.44, 3.52), ('كيناسبوش،', 3.56, 4.56), ('وكيضيع', 4.6, 5.04), ('ليا', 5.12, 5.24), ('الوقت', 5.28, 5.68), ('والنهار.', 5.76, 6.56)]),
    ('air-l6b.mp3', 2, [('والحل؟', .08, .68), ('إلا', .88, 1.04), ('طلعتي', 1.12, 1.36), ('من', 1.4, 1.44), ('الأوائل', 1.52, 2.0), ('فـ', 2.04, 2.08), ('Airbnb،', 2.2, 2.92), ('كتجيك', 3.04, 3.36), ('الكليان', 3.4, 3.76), ('الصحاح،', 3.84, 4.52), ('وكتخدم', 4.64, 5.2), ('بلا', 5.28, 5.44), ('صداع.', 5.56, 6.12), ('كتختار', 6.53, 6.8), ('شكون', 6.88, 7.04), ('يدخل،', 7.12, 7.68), ('وماشي', 7.76, 8.0), ('كتقبل', 8.08, 8.4), ('أي', 8.44, 8.64), ('واحد.', 8.72, 9.36), ('الرابط', 9.44, 9.84), ('فالبيو.', 9.92, 10.64)]),
]


def load(path):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(p.stdout, np.float32).copy()


def main():
    chunks, offs, words, t = [], [], [], 0.0
    for ti, (fn, spk, ws) in enumerate(TAKES):
        x = load(f'public/airbnb/voice/{fn}')
        rms = np.sqrt(np.mean(x ** 2) + 1e-12)
        x = x * (0.11 / rms)  # same loudness for every voice
        f = int(SR * 0.004)
        x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f)
        o = round(t / 0.05) * 0.05
        offs.append(round(o, 2))
        chunks.append((o, x))
        for i, (w, s, e) in enumerate(ws):
            words.append({'w': w, 's': round(o + s, 3), 'e': round(o + e, 3), 'spk': spk, 'take': ti, 'i': i})
        t = o + len(x) / SR + GAP
    total = max(o + len(x) / SR for o, x in chunks)
    buf = np.zeros(int((total + 0.3) * SR), np.float32)
    for o, x in chunks:
        i = int(o * SR)
        buf[i:i + len(x)] += x
    buf = np.clip(buf, -1, 1)
    with wave.open('/tmp/airbnb_voice.wav', 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((buf * 32767).astype(np.int16).tobytes())
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', '/tmp/airbnb_voice.wav', '-b:a', '192k', 'public/airbnb/voice.mp3'], check=True)
    json.dump({'offsets': offs, 'voiceEnd': round(total, 2), 'total': round(total + 1.6, 2)}, open('src/airbnb/timing.json', 'w'), indent=1)
    json.dump(words, open('src/airbnb/words.json', 'w'), ensure_ascii=False)
    print('offsets', offs, 'voice', round(total, 2))


main()
