"""BadCount - builds public/badcount/voice.{wav,mp3} (9 takes, 3 voices) + src/badcount/{words,timing}.json.
Run from the project root:  python3 scripts/badcount_audio.py
Takes: public/badcount/voice/l1.mp3 ... l9.mp3 (ElevenLabs flow 1wufrYPtaGU9Xj8H1KzL, eleven_v4, one take each).
Voices: 0 = owner (Ghalia), 1 = guest (Ghizlane), 2 = presenter (Loubna).
Word times come from src/badcount/stt.json (one transcription of the finished voice track)."""
import json, os, subprocess, wave
import numpy as np

SR = 44100
LEAD = 0.1
# (speaker, pause after, text without audio tags)
TAKES = [
    (0, 0.2, 'الباب كيتدق! شكون هادو؟ الحجز كان غير جوج!'),
    (0, 0.25, 'وجدت جوج مناشف، وجوج كراسي، وعشا ديال جوج.'),
    (1, 0.3, 'السلام أختي! حنا غير جوج: أنا، وختي، وجوج صحاب.'),
    (0, 0.3, 'جوج؟! هادي ربعة!'),
    (1, 0.3, 'ما حسبتش ختي والصحاب! وفالإعلان ما كاين حتى شي قاعدة.'),
    (0, 0.3, 'وأنا عندي غير جوج مناشف! واش نتقاسموهم؟'),
    (1, 0.3, 'ما تقلقيش، حنا كنتناوبو!'),
    (0, 0.7, 'تناوبو؟! وأنا فين غادي ننعس؟'),
    (2, 0, 'والحل؟ فالإعلان كتبي القواعد بوضوح: العدد الأقصى ديال الضيوف، والضيوف الزايدين، ووقت الوصول. وبعدا، Airbnb SEO: عنوان واضح، تصاور مزيانين، ووصف مكتوب، باش الإعلان يبان فالبحث. ملي كيكثرو الطلبات، كتختاري شكون تكري ليه. الرابط فالبيو.'),
]


def load(path):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(p.stdout, np.float32).copy()


def main():
    chunks, offs, ends, t, end = [], [], [], LEAD, 0.0
    for ti, (spk, pause, _) in enumerate(TAKES):
        x = load(f'public/badcount/voice/l{ti + 1}.mp3')
        dur = len(x) / SR
        x = x * (0.11 / np.sqrt(np.mean(x ** 2) + 1e-12))  # same loudness for every voice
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
    with wave.open('public/badcount/voice.wav', 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((buf * 32767).astype(np.int16).tobytes())
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', 'public/badcount/voice.wav', '-b:a', '128k', 'public/badcount/voice.mp3'], check=True)
    os.makedirs('src/badcount', exist_ok=True)
    json.dump({'offsets': offs, 'ends': ends, 'voiceEnd': round(end, 2), 'total': round(end + 1.3, 2)}, open('src/badcount/timing.json', 'w'), indent=1)
    print('offsets', offs, 'voice', round(end, 2), 'total', round(end + 1.3, 2))


main()


def words():
    """captions use the script spelling; timings come from the transcription, matched take by take."""
    import difflib, re
    stt = [x for x in json.load(open('src/badcount/stt.json', encoding='utf-8')) if not x['text'].startswith('[')]
    T = json.load(open('src/badcount/timing.json'))
    norm = lambda s: re.sub(r'[^\w]', '', s).replace('أ', 'ا').replace('إ', 'ا')
    out = []
    for ti, (spk, _, text) in enumerate(TAKES):
        off = T['offsets'][ti]
        heard = [{'text': x['text'], 'start': x['start'] + off, 'end': x['end'] + off} for x in stt if x['take'] == ti]
        toks = text.split()
        times = [None] * len(toks)
        if len(heard) == len(toks):
            times = [(h['start'], h['end']) for h in heard]
        else:
            m = difflib.SequenceMatcher(a=[norm(t) for t in toks], b=[norm(h['text']) for h in heard], autojunk=False)
            for a, b, n in m.get_matching_blocks():
                for k in range(n):
                    times[a + k] = (heard[b + k]['start'], heard[b + k]['end'])
            k = 0
            while k < len(toks):
                if times[k] is None:
                    j = k
                    while j < len(toks) and times[j] is None:
                        j += 1
                    s = times[k - 1][1] if k else T['offsets'][ti]
                    e = times[j][0] if j < len(toks) else T['ends'][ti]
                    step = max(0.12, (e - s) / (j - k))
                    for q in range(k, j):
                        times[q] = (s + step * (q - k), s + step * (q - k + 1))
                    k = j
                else:
                    k += 1
        print(ti, len(toks), len(heard))
        for i, (w, (s, e)) in enumerate(zip(toks, times)):
            out.append({'w': w, 's': round(s, 3), 'e': round(e, 3), 'spk': spk, 'take': ti, 'i': i})
    json.dump(out, open('src/badcount/words.json', 'w'), ensure_ascii=False)


words()
