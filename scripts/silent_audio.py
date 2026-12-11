"""SilentGuest - builds public/silentguest/voice.{wav,mp3} (9 takes, 3 voices) + src/silentguest/{words,timing}.json.
Run from the project root:  python3 scripts/silent_audio.py
Takes: public/silentguest/voice/l1.mp3 ... l9.mp3 (ElevenLabs flow uQLhaQfzM0s3z4SpCqxQ, eleven_v4, one take each).
Voices: 0 = owner (Ghalia), 1 = guest (Ghizlane), 2 = presenter (Loubna).
Word times come from src/silentguest/stt.json (one transcription of the finished voice track)."""
import json, os, subprocess, wave
import numpy as np

SR = 44100
LEAD = 0.1
# (speaker, pause after, text without audio tags)
TAKES = [
    (0, 0.2, 'جاوبي! عافاك جاوبي! الضيفة غبرات!'),
    (0, 0.25, 'حجزات عندي، وقالت جاية العشية. ومن تما… والو.'),
    (0, 0.2, 'يمكن لقات دار حسن من داري؟'),
    (0, 0.9, 'وأنا مسحت، وطيبت، وحتى الورد شريت!'),
    (1, 0.3, 'السلام أختي! سمحي ليا، التيليفون طفى ليا فالطريق.'),
    (0, 0.3, 'طفى؟! وأنا قلبت عليك فالفايسبوك، وعند خالتي!'),
    (1, 0.55, 'عند خالتك؟ المهم… عندك شي شارجور؟'),
    (0, 0.55, 'بغيت غير ضيفة كتجاوب. واش هادشي بزاف؟'),
    (2, 0, 'والحل؟ هضري مع الضيف من قبل: امتى غيوصل، ورقم آخر إلى طفى التيليفون. ومن بعد، Airbnb SEO: عنوان واضح، تصاور مزيانين، ومعلومات مكتوبة، باش الإعلان يبان فالبحث. ملي كيكثرو الطلبات، كتختاري شكون تكري ليه. الرابط فالبيو.'),
]


def load(path):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(p.stdout, np.float32).copy()


def main():
    chunks, offs, ends, t, end = [], [], [], LEAD, 0.0
    for ti, (spk, pause, _) in enumerate(TAKES):
        x = load(f'public/silentguest/voice/l{ti + 1}.mp3')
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
    with wave.open('public/silentguest/voice.wav', 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((buf * 32767).astype(np.int16).tobytes())
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', 'public/silentguest/voice.wav', '-b:a', '128k', 'public/silentguest/voice.mp3'], check=True)
    os.makedirs('src/silentguest', exist_ok=True)
    json.dump({'offsets': offs, 'ends': ends, 'voiceEnd': round(end, 2), 'total': round(end + 1.3, 2)}, open('src/silentguest/timing.json', 'w'), indent=1)
    print('offsets', offs, 'voice', round(end, 2), 'total', round(end + 1.3, 2))


main()
