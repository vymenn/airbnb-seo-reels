#!/usr/bin/env bash
# Heater3am: put the 8 takes in public/heater3am/voice/l1.mp3..l8.mp3, then run from the project root.
set -euo pipefail
python3 scripts/heater_audio.py
python3 scripts/heater_sfx.py
mkdir -p out reels/Heater3am
npx remotion render src/index.ts Heater3am out/heater3am-video.mp4 --muted --concurrency=1 ${BROWSER:+--browser-executable="$BROWSER"}
ffmpeg -y -v error -i out/heater3am-video.mp4 -i public/heater3am/voice.wav -i public/heater3am/sfx.wav \
  -filter_complex "[1:a][2:a]amix=inputs=2:duration=longest:normalize=0,alimiter=limit=0.95[a]" \
  -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -ar 44100 -shortest -movflags +faststart reels/Heater3am/Heater3am.mp4
echo "reels/Heater3am/Heater3am.mp4"
