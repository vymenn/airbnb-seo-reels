"""PoliceNight - builds public/policenight/voice.mp3 (10 takes, 4 voices) + src/policenight/{words,timing}.json.
Run from the project root:  python3 scripts/police_audio.py
Takes: public/policenight/voice/l1.mp3 ... l10.mp3 (ElevenLabs flow 1pretSj2h8SM70OlXBLd, eleven_v4, one take each).
Voices: 0 = owner (Ghalia), 1 = guest (Ghizlane), 2 = presenter (Loubna),
        3 = neighbour (Rima M, GLRyn2pNxpZ4FAjmlY3z - Tunisian accent)."""
import json, subprocess, wave
import numpy as np

SR = 44100
LEAD = 0.1
# (speaker, pause after, [(word, start, end), ...]) - times from the ElevenLabs alignment, audio tags removed
TAKES = [
    (3, 0.2, [('ألو!', 0.08, 0.44), ('نوضي!', 0.56, 1.08), ('البوليس', 1.2, 1.52), ('حدا', 1.6, 1.76), ('باب', 1.84, 1.92), ('دارك!', 2.08, 2.56)]),
    (0, 0.2, [('البوليس؟!', 0.206, 1.013), ('فهاد', 1.12, 1.36), ('الليل؟', 1.44, 1.96), ('شنو', 2.16, 2.4), ('دارو', 2.48, 2.64), ('هاد', 2.693, 2.8), ('الضيوف؟', 2.84, 3.52)]),
    (3, 0.2, [('ما', 0.08, 0.16), ('عرفتش…', 0.36, 0.96), ('ولكن', 1.12, 1.52), ('صورت', 1.68, 2.0), ('كلشي', 2.16, 2.4), ('من', 2.48, 2.56), ('الشرجم،', 2.6, 3.16), ('وصيفطتو', 3.28, 3.76), ('للحومة!', 3.84, 4.56)]),
    (0, 0.55, [('للحومة؟!', 0.08, 1.12), ('ويلي', 1.24, 1.413), ('على', 1.467, 1.52), ('سمعتي!', 1.6, 2.32), ('أنا', 2.36, 2.56), ('جاية!', 2.68, 3.36)]),
    (0, 0.25, [('سلام…', 0.24, 1.0), ('أنا', 1.28, 1.44), ('مولات', 1.52, 1.76), ('الدار.', 1.84, 2.48), ('والله', 2.72, 3.04), ('ما', 3.12, 3.2), ('فخباري', 3.24, 3.6), ('والو!', 3.68, 4.4)]),
    (1, 0.5, [('هدّي', 0.0, 0.32), ('راسك', 0.48, 0.667), ('أختي…', 0.693, 1.28), ('نسيت', 1.36, 1.68), ('البزطام', 1.76, 2.24), ('فالطاكسي،', 2.36, 3.12), ('وجابوه', 3.24, 3.68), ('ليا.', 3.8, 4.24)]),
    (0, 0.35, [('البزطام؟!', 0.08, 1.36), ('وأنا', 1.52, 1.76), ('كنوجد', 1.84, 2.16), ('فراسي', 2.32, 2.64), ('شنو', 2.72, 2.88), ('غنقول', 2.96, 3.2), ('فالكوميسارية!', 3.28, 4.24)]),
    (3, 0.6, [('إوا…', 0.224, 0.92), ('والفيديو،', 1.12, 1.96), ('واش', 2.16, 2.32), ('نمسحو؟', 2.4, 3.2)]),
    (0, 0.45, [('هادي', 0.784, 1.04), ('حكايتي…', 1.16, 2.08), ('كنكري', 2.2, 2.48), ('لأول', 2.56, 2.96), ('واحد،', 3.04, 3.68), ('ومن', 3.72, 3.92), ('بعد', 4.04, 4.16), ('كنبقى', 4.28, 4.56), ('خايفة.', 4.64, 5.2)]),
    (2, 0, [('والحل؟', 0.229, 0.72), ('خدمي', 0.96, 1.24), ('على', 1.28, 1.36), ('الإعلان', 1.44, 1.84), ('ديالك', 1.92, 2.24), ('باش', 2.32, 2.44), ('يبان', 2.48, 2.72), ('فالبحث', 2.8, 3.12), ('ديال', 3.2, 3.44), ('Airbnb', 3.56, 4.48), ('عنوان', 4.56, 4.88), ('واضح،', 4.96, 5.68), ('تصاور', 5.76, 6.08), ('مزيانين،', 6.12, 6.88), ('وقواعد', 7.0, 7.44), ('الدار', 7.52, 7.76), ('مكتوبين.', 7.84, 8.8), ('ملي', 8.84, 9.04), ('كيكثرو', 9.12, 9.52), ('الطلبات،', 9.6, 10.32), ('كتختاري', 10.4, 10.8), ('شكون', 10.84, 11.04), ('تكري', 11.16, 11.36), ('ليه.', 11.44, 11.92), ('الرابط', 11.96, 12.32), ('فالبيو.', 12.4, 12.96)]),
]


def load(path):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(p.stdout, np.float32).copy()


def main():
    chunks, offs, words, t, end = [], [], [], LEAD, 0.0
    for ti, (spk, pause, ws) in enumerate(TAKES):
        x = load(f'public/policenight/voice/l{ti + 1}.mp3')
        dur = len(x) / SR
        x = x * (0.11 / np.sqrt(np.mean(x ** 2) + 1e-12))  # same loudness for every voice
        f = int(SR * 0.004)
        x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f)
        o = round(t / 0.05) * 0.05
        offs.append(round(o, 2))
        chunks.append((o, x))
        for i, (w, s, e) in enumerate(ws):
            words.append({'w': w, 's': round(o + s, 3), 'e': round(o + min(e, dur), 3), 'spk': spk, 'take': ti, 'i': i})
        end = o + dur
        t = end + pause
    buf = np.zeros(int((end + 0.3) * SR), np.float32)
    for o, x in chunks:
        i = int(o * SR)
        buf[i:i + len(x)] += x
    buf = np.clip(buf, -1, 1)
    with wave.open('public/policenight/voice.wav', 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((buf * 32767).astype(np.int16).tobytes())
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', 'public/policenight/voice.wav', '-b:a', '192k', 'public/policenight/voice.mp3'], check=True)
    json.dump({'offsets': offs, 'voiceEnd': round(end, 2), 'total': round(end + 1.3, 2)}, open('src/policenight/timing.json', 'w'), indent=1)
    json.dump(words, open('src/policenight/words.json', 'w'), ensure_ascii=False)
    print('offsets', offs, 'voice', round(end, 2), 'total', round(end + 1.3, 2))


main()
