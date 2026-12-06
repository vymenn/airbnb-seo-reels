# Airbnb SEO reels - playbook (Aymen)

Standing rules (do not break):
- Darija comedy of situation, 1080x1920, 30 fps, important text/graphics in x=120..960.
- Voice: ElevenLabs ONLY (eleven_v4). Editing/animation: Remotion ONLY. Never ElevenLabs video, Higgsfield, Base44.
- One voice per character (owner=Ghalia, client girl=Ghizlane, presenter=Loubna). Never reuse one voice for two avatars.
- Opening = 3 seconds of tension (3am call, police at the door, guest not answering), then a comic reveal, then the SEO link.
- No invented numbers/results/promises. Adults only, nothing suggestive or violent. Do not claim ranking prevents crime; the message is "more requests -> you choose guests".
- CTA: "الرابط فالبيو". No music, light SFX only.
- Render with `--concurrency=1` (2 CPU container) to avoid flash/incomplete frames; mux with ffmpeg (voice+sfx amix).
- Never modify the original public/talking.mp4 if present.

Schedule: Tue, Wed, Fri, Sat. Produce in the morning, schedule on Instagram via Metricool for 18:00 Africa/Casablanca.
Each reel lives in reels/<Name>/ (mp4 + caption.md in Darija, optional French version).
