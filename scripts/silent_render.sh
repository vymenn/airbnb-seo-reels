#!/usr/bin/env bash
# SilentGuest: run from the project root. Set BROWSER=/path/to/chrome-headless-shell if Remotion cannot download one.
set -euo pipefail
python3 scripts/silent_audio.py
python3 scripts/silent_sfx.py
mkdir -p out reels/SilentGuest
npx remotion render src/index.ts SilentGuest out/silentguest-video.mp4 --muted --concurrency=1 ${BROWSER:+--browser-executable="$BROWSER"}
ffmpeg -y -v error -i out/silentguest-video.mp4 -i public/silentguest/voice.wav -i public/silentguest/sfx.wav \
  -filter_complex "[1:a][2:a]amix=inputs=2:duration=longest:normalize=0,alimiter=limit=0.95[a]" \
  -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -ar 44100 -shortest -movflags +faststart reels/SilentGuest/SilentGuest.mp4
echo "reels/SilentGuest/SilentGuest.mp4"
