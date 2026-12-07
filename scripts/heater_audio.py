"""Heater3am - builds public/heater3am/voice.mp3 (8 takes, 4 voices) + src/heater3am/{words,timing}.json.
Run from the project root:  python3 scripts/heater_audio.py                (needs the 8 takes)
                            python3 scripts/heater_audio.py --timing-only  (word timings only, for stills)
Takes go in public/heater3am/voice/l1.mp3 ... l8.mp3 (ElevenLabs flow kMGi4R2cFX8PSqUbJAGT, eleven_v4, one take each).
Voices: 0 = owner (Ghalia), 1 = guest (Ghizlane), 2 = presenter (Loubna),
        3 = concierge (Rima M, GLRyn2pNxpZ4FAjmlY3z - Tunisian accent; only 3 Moroccan female voices exist)."""
import json, subprocess, sys, wave
import numpy as np

SR = 44100
LEAD = 0.3
# (speaker, take duration, pause after, [(word, start, end), ...]) - times from the ElevenLabs alignment, audio tags removed
TAKES = [
    (0, 4.32, .25, [('تلاتة', .2, .4), ('ديال', .48, .72), ('الليل…', .76, 1.36), ('وتلفوني', 1.48, 2.08), ('كيصوني.', 2.2, 2.88), ('الكونسيرج!', 3.04, 4.32)]),
    (3, 4.24, .35, [('ألو', .2, .24), ('لالة!', .28, .64), ('أجي', .88, 1.12), ('دابا!', 1.16, 1.68), ('دابا', 1.72, 2.0), ('دابا!', 2.04, 2.4), ('ما', 2.64, 2.68), ('نقدرش', 2.72, 3.04), ('نشرح', 3.16, 3.333), ('ليك', 3.387, 3.44), ('فالتلفون!', 3.48, 4.24)]),
    (0, 4.96, .8, [('ياكما', .08, .4), ('العافية؟', .44, 1.08), ('ياكما', 1.28, 1.6), ('الما', 1.64, 1.84), ('فايض؟', 1.92, 2.36), ('ولا', 2.48, 2.72), ('دايرين', 2.76, 3.04), ('حفلة؟', 3.08, 3.76), ('ويلي', 3.84, 4.12), ('على', 4.16, 4.32), ('داري!', 4.48, 4.96)]),
    (1, 3.52, .4, [('سمحي', .24, .56), ('ليا', .64, .8), ('أختي…', .88, 1.44), ('ما', 1.68, 1.76), ('عرفتش', 1.88, 2.08), ('كيفاش', 2.16, 2.48), ('كيشعل', 2.56, 2.88), ('السخان.', 2.92, 3.52)]),
    (0, 4.16, .4, [('السخان؟!', .08, 1.067), ('جيت', 1.2, 1.36), ('كنجري', 1.48, 1.76), ('بالبيجامة…', 1.88, 2.68), ('على', 2.88, 3.04), ('قبل', 3.16, 3.28), ('بوطونة؟!', 3.36, 4.16)]),
    (1, 3.04, .9, [('وملي', .08, .4), ('راكي', .48, .72), ('هنا…', .76, 1.2), ('شنو', 1.36, 1.56), ('هو', 1.6, 1.76), ('الكود', 1.84, 2.08), ('ديال', 2.16, 2.4), ('الويفي؟', 2.44, 3.04)]),
    (0, 5.6, .5, [('هادي', .784, 1.04), ('حكايتي…', 1.16, 2.08), ('كنقبل', 2.2, 2.56), ('أي', 2.64, 2.88), ('واحد،', 2.96, 3.6), ('حيت', 3.68, 3.84), ('خايفة', 3.88, 4.16), ('تبقى', 4.2, 4.4), ('الدار', 4.48, 4.72), ('خاوية.', 4.8, 5.6)]),
    (2, 10.72, 0, [('والحل؟', .229, .68), ('كتبي', .88, 1.2), ('كلشي', 1.28, 1.6), ('فدليل', 1.64, 2.0), ('الدار.', 2.08, 2.64), ('وخدمي', 2.72, 3.08), ('على', 3.12, 3.2), ('الإعلان', 3.28, 3.6), ('ديالك', 3.68, 4.16), ('باش', 4.24, 4.36), ('يبان', 4.4, 4.64), ('فالبحث', 4.72, 5.04), ('ديال', 5.12, 5.36), ('Airbnb.', 5.48, 6.48), ('ملي', 6.52, 6.72), ('كيكثرو', 6.8, 7.12), ('الطلبات،', 7.16, 8.0), ('كتختاري', 8.12, 8.56), ('شكون', 8.6, 8.8), ('تكري', 8.88, 9.12), ('ليه.', 9.2, 9.68), ('الرابط', 9.72, 10.08), ('فالبيو.', 10.16, 10.72)]),
]


def load(path):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(p.stdout, np.float32).copy()


def main():
    timing_only = '--timing-only' in sys.argv
    chunks, offs, words, t, end = [], [], [], LEAD, 0.0
    for ti, (spk, dur, pause, ws) in enumerate(TAKES):
        x = None
        if not timing_only:
            x = load(f'public/heater3am/voice/l{ti + 1}.mp3')
            if abs(len(x) / SR - dur) > 0.3:
                sys.exit(f'l{ti + 1}.mp3 lasts {len(x) / SR:.2f}s, expected {dur}s: wrong file or wrong order')
            dur = len(x) / SR
            x = x * (0.11 / np.sqrt(np.mean(x ** 2) + 1e-12))  # same loudness for every voice
            f = int(SR * 0.004)
            x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f)
        o = round(t / 0.05) * 0.05
        offs.append(round(o, 2))
        chunks.append((o, x))
        for i, (w, s, e) in enumerate(ws):
            words.append({'w': w, 's': round(o + s, 3), 'e': round(o + e, 3), 'spk': spk, 'take': ti, 'i': i})
        end = o + dur
        t = end + pause
    if not timing_only:
        buf = np.zeros(int((end + 0.3) * SR), np.float32)
        for o, x in chunks:
            i = int(o * SR)
            buf[i:i + len(x)] += x
        buf = np.clip(buf, -1, 1)
        with wave.open('public/heater3am/voice.wav', 'wb') as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
            w.writeframes((buf * 32767).astype(np.int16).tobytes())
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', 'public/heater3am/voice.wav', '-b:a', '192k', 'public/heater3am/voice.mp3'], check=True)
    json.dump({'offsets': offs, 'voiceEnd': round(end, 2), 'total': round(end + 1.6, 2)}, open('src/heater3am/timing.json', 'w'), indent=1)
    json.dump(words, open('src/heater3am/words.json', 'w'), ensure_ascii=False)
    print('offsets', offs, 'voice', round(end, 2), 'total', round(end + 1.6, 2))


main()
