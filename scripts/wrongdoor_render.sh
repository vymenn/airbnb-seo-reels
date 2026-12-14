#!/usr/bin/env bash
# WrongDoor: run from the project root. Set BROWSER=/path/to/chrome-headless-shell if Remotion cannot download one.
set -euo pipefail
python3 scripts/wrongdoor_audio.py
python3 scripts/wrongdoor_sfx.py
mkdir -p out reels/WrongDoor
npx remotion render src/index.ts WrongDoor out/wrongdoor-video.mp4 --muted --concurrency=1 ${BROWSER:+--browser-executable="$BROWSER"}
ffmpeg -y -v error -i out/wrongdoor-video.mp4 -i public/wrongdoor/voice.wav -i public/wrongdoor/sfx.wav \
  -filter_complex "[1:a][2:a]amix=inputs=2:duration=longest:normalize=0,alimiter=limit=0.95[a]" \
  -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -ar 44100 -shortest -movflags +faststart reels/WrongDoor/WrongDoor.mp4
echo "reels/WrongDoor/WrongDoor.mp4"
