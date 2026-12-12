#!/usr/bin/env bash
# BadCount: run from the project root. Set BROWSER=/path/to/chrome-headless-shell if Remotion cannot download one.
set -euo pipefail
python3 scripts/badcount_audio.py
python3 scripts/badcount_sfx.py
mkdir -p out reels/BadCount
npx remotion render src/index.ts BadCount out/badcount-video.mp4 --muted --concurrency=1 ${BROWSER:+--browser-executable="$BROWSER"}
ffmpeg -y -v error -i out/badcount-video.mp4 -i public/badcount/voice.wav -i public/badcount/sfx.wav \
  -filter_complex "[1:a][2:a]amix=inputs=2:duration=longest:normalize=0,alimiter=limit=0.95[a]" \
  -map 0:v -map "[a]" -c:v copy -c:a aac -b:a 192k -ar 44100 -shortest -movflags +faststart reels/BadCount/BadCount.mp4
echo "reels/BadCount/BadCount.mp4"
