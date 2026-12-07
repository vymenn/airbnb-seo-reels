# Heater3am (idea #1) - waiting for the voice files, NOT published

Blocked on 2026-12-07: the cloud shell cannot download from elevenlabsusercontent.com (egress proxy, 403).
The 8 takes already exist. DO NOT regenerate them (credits).

ElevenLabs flow "Airbnb SEO reel - 3am heater" (flow_id kMGi4R2cFX8PSqUbJAGT), eleven_v4, one take each:

| file | voice | session_id | line starts with |
|---|---|---|---|
| l1.mp3 | Ghalia (owner) | KpNpFgAMc5lYy5gJCKSE | تلاتة ديال الليل |
| l2.mp3 | Rima M (concierge) | ggYGBMs2RUL8f2Mb0AxR | ألو لالة |
| l3.mp3 | Ghalia | QlwV8qf6OP1W1JEbC8K3 | ياكما العافية |
| l4.mp3 | Ghizlane (guest) | rGSBOStcVkmYKCIy4dFI | سمحي ليا أختي |
| l5.mp3 | Ghalia | Pm9bxeyJDQXS3znpZ8K3 | السخان؟! |
| l6.mp3 | Ghizlane | wJZwer9Q2Lnmo6kFbeQg | وملي راكي هنا |
| l7.mp3 | Ghalia | Fl2AN55tr2nPtHwlh9Hr | هادي حكايتي |
| l8.mp3 | Loubna (presenter) | FhTnSfvtqvC4PYreP6rM | والحل؟ |

To finish:
1. Put the files in public/heater3am/voice/ with those names.
2. `npm ci`, then `BROWSER=<chrome-headless-shell path> scripts/heater_render.sh` (renders with --concurrency=1, muxes voice + sfx).
3. Check stills, commit the mp4, mark idea #1 DONE in IDEAS.md, schedule with caption.md on Metricool brand 8601553 only.

Word timings come from the ElevenLabs generation alignment (already in scripts/heater_audio.py);
creative_transcribe_audio has not been run, so the spoken words and pronunciation are unchecked.
