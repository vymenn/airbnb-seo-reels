import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Sequence, cancelRender, continueRender, delayRender, staticFile, useCurrentFrame} from 'remotion';
import {Audio} from '@remotion/media';
import {loadFont} from '@remotion/fonts';
import {FPS, SAFE_LEFT, SAFE_WIDTH} from './config';
import timing from './airbnb/timing.json';
import wordsJson from './airbnb/words.json';
import {Layer, Person, clamp, ease, mix, pop, prog} from './cafe/art';

/* AirbnbNoContract: flat-vector faceless avatars, 3 voices (owner / client girl / service presenter), Remotion only. */
const HAS_SFX = true;

const INK = '#102a2e';
const TEAL = '#0F766E';
const CORAL = '#FF6B5A';
const GOLD = '#FFC247';
const MINT = '#EAF7F3';
const PURPLE = '#7C6CF2';
const RED = '#E0463C';
const WOOD = '#C8814A';

type Word = {w: string; s: number; e: number; spk: number; take: number; i: number};
const WD = wordsJson as Word[];
const gw = (take: number, i: number) => WD.find((x) => x.take === take && x.i === i)!.s;
const ge = (take: number, i: number) => WD.find((x) => x.take === take && x.i === i)!.e;
const O = timing.offsets;
export const AIRBNB_FRAMES = Math.round(timing.total * FPS);

const T_OPEN = gw(0, 10) - 0.2; // "هاهوما جاو"
const T_CLOSE0 = gw(4, 11) + 0.45; // "كيتسد": she starts pushing the door shut
const T_CLOSE1 = T_CLOSE0 + 0.7; // door closed
const KNOCKS = [3.8, 4.15, 4.5];
const SH = O[3] - 23.9; // everything after the thinking take moved when it was re-recorded
const STAIR_X = 860;
const TREAD = 46;
const RISE = 30;

const SCENES = [
  {id: 'door', a: 0, b: O[1], dark: false},
  {id: 'ask', a: O[1], b: O[2], dark: false},
  {id: 'think', a: O[2], b: O[3], dark: false},
  {id: 'back', a: O[3], b: O[4], dark: false},
  {id: 'slam', a: O[4], b: O[5], dark: false},
  {id: 'time', a: O[5], b: O[6], dark: true},
  {id: 'solve', a: O[6], b: gw(6, 13) - 0.05, dark: false},
  {id: 'gate', a: gw(6, 13) - 0.05, b: gw(6, 20) - 0.05, dark: false},
  {id: 'cta', a: gw(6, 20) - 0.05, b: timing.total, dark: true},
];

const useFonts = () => {
  const [handle] = useState(() => delayRender('cairo'));
  useEffect(() => {
    const faces: Promise<unknown>[] = [];
    for (const w of ['600', '800']) {
      faces.push(loadFont({family: 'CairoSG', url: staticFile(`fonts/cairo-arabic-${w}-normal.woff2`), weight: w, unicodeRange: 'U+0600-06FF,U+0750-077F,U+FB50-FDFF,U+FE70-FEFF'}));
      faces.push(loadFont({family: 'CairoSG', url: staticFile(`fonts/cairo-latin-${w}-normal.woff2`), weight: w, unicodeRange: 'U+0000-00FF,U+2000-206F'}));
    }
    Promise.all(faces).then(() => continueRender(handle)).catch((e) => cancelRender(e));
  }, [handle]);
};
const FONT = 'CairoSG, sans-serif';

const speakerAt = (g: number) => WD.find((x) => g >= x.s - 0.04 && g <= x.e + 0.18)?.spk ?? -1;

/* caption phrases: split at punctuation or long gaps */
const GROUPS: Word[][] = [];
WD.forEach((w, k) => {
  const prev = WD[k - 1];
  if (!prev || /[،.؟!…:]$/.test(prev.w) || w.s - prev.e > 0.8) GROUPS.push([]);
  GROUPS[GROUPS.length - 1].push(w);
});
const KEY = ['عقد', 'الزواج', 'نكري', 'غيرجع', 'الأوائل', 'Airbnb', 'الصحاح', 'صداع', 'الرابط', 'فالبيو', 'دخول', 'أختي', 'الحل'];
const norm = (s: string) => s.replace(/[،.؟!…:?]/g, '');

const Caption: React.FC<{g: number; dark: boolean}> = ({g, dark}) => {
  let cur: Word[] | null = null;
  for (const grp of GROUPS) if (grp[0].s - 0.06 <= g) cur = grp;
  if (!cur || g > cur[cur.length - 1].e + 0.7) return null;
  return (
    <div style={{position: 'absolute', left: SAFE_LEFT, width: SAFE_WIDTH, top: 232, direction: 'rtl', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: 20, fontFamily: FONT, fontWeight: 800, fontSize: 76, lineHeight: 1.38}}>
      {cur.map((w, i) => {
        const p = pop(g, w.s - 0.06, 0.28);
        return (
          <span key={i} style={{display: 'inline-block', unicodeBidi: 'isolate', opacity: clamp(p), transform: `translateY(${(1 - p) * 34}px)`, color: KEY.includes(norm(w.w)) ? CORAL : dark ? '#fff' : INK}}>{w.w}</span>
        );
      })}
    </div>
  );
};

/* ---------- small props ---------- */
const Waves: React.FC<{x: number; y: number; g: number; dir?: 1 | -1; color?: string}> = ({x, y, g, dir = 1, color = INK}) => (
  <g transform={`translate(${x} ${y}) scale(${dir} 1)`}>
    {[0, 1, 2].map((i) => {
      const p = (g * 2.6 + i * 0.33) % 1;
      return <path key={i} d={`M${14 + i * 22} -20 Q${30 + i * 22} 0 ${14 + i * 22} 20`} fill="none" stroke={color} strokeWidth={9} strokeLinecap="round" opacity={Math.sin(p * Math.PI) * 0.8} />;
    })}
  </g>
);
const Sweat: React.FC<{x: number; y: number; g: number; on: number}> = ({x, y, g, on}) => (
  <g opacity={clamp(on)}>
    {[0, 1].map((i) => {
      const p = (g * 1.3 + i * 0.5) % 1;
      return <path key={i} transform={`translate(${x + i * 70} ${y + p * 50})`} d="M0 -22 Q16 0 0 12 Q-16 0 0 -22 Z" fill="#7cc4ec" opacity={1 - p * 0.6} />;
    })}
  </g>
);
const Steam: React.FC<{x: number; y: number; g: number; on: number}> = ({x, y, g, on}) => (
  <g opacity={clamp(on)}>
    {[0, 1, 2, 3].map((i) => {
      const p = (g * 1.2 + i * 0.25) % 1;
      return <circle key={i} cx={x + (i - 1.5) * 44 + Math.sin(g * 6 + i) * 8} cy={y - p * 120} r={14 + p * 18} fill="#fff" opacity={(1 - p) * 0.9} stroke="#e7b0a8" strokeWidth={3} />;
    })}
  </g>
);

const Bubble: React.FC<{x: number; y: number; w: number; p: number; children: React.ReactNode; bg?: string; color?: string; size?: number; tail?: {x: number; y: number}}> = ({x, y, w, p, children, bg = '#fff', color = INK, size = 56, tail}) => (
  <>
    <div style={{position: 'absolute', left: x - w / 2, top: y, width: w, padding: '12px 10px 20px', borderRadius: 60, background: bg, color, direction: 'rtl', textAlign: 'center', fontFamily: FONT, fontWeight: 800, fontSize: size, lineHeight: 1.25, boxShadow: '0 16px 36px rgba(10,40,40,.2)', opacity: clamp(p), transform: `scale(${0.4 + 0.6 * p})`, whiteSpace: 'nowrap'}}>{children}</div>
    {tail ? (
      <svg width={1080} height={1920} style={{position: 'absolute', inset: 0, opacity: clamp(p)}}>
        <circle cx={tail.x} cy={tail.y} r={14} fill={bg} />
        <circle cx={mix(tail.x, x, 0.45)} cy={mix(tail.y, y + 40, 0.45)} r={22} fill={bg} />
      </svg>
    ) : null}
  </>
);

/* ---------- house ---------- */
const doorOpen = (g: number) => {
  if (g < T_OPEN) return 0;
  if (g < T_CLOSE0) return ease(prog(g, T_OPEN, T_OPEN + 0.7));
  return 1 - ease(prog(g, T_CLOSE0, T_CLOSE1));
};
const knockShake = (g: number) => {
  let s = 0;
  for (const k of KNOCKS) if (g >= k && g < k + 0.2) s += Math.sin((g - k) * 70) * 8 * (1 - (g - k) / 0.2);
  return s;
};

const House: React.FC<{g: number; open: number; sign?: boolean}> = ({g, open, sign = true}) => {
  const pw = 240 * (1 - 0.82 * open);
  return (
    <Layer>
      <defs>
        <linearGradient id="wallG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FBF3E6" /><stop offset="1" stopColor="#F2E2CB" /></linearGradient>
        <linearGradient id="outG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#cdeefb" /><stop offset="1" stopColor="#bfe3b8" /></linearGradient>
      </defs>
      <rect x={0} y={0} width={1080} height={1480} fill="url(#wallG)" />
      <rect x={0} y={1440} width={1080} height={40} fill="#e3d0b4" />
      <rect x={0} y={1480} width={1080} height={440} fill="#cfe6df" />
      {Array.from({length: 8}).map((_, i) => <rect key={i} x={i * 160 - 40} y={1480} width={80} height={440} fill="#fff" opacity={0.3} />)}
      {Array.from({length: 5}).map((_, j) => {
        const x0 = STAIR_X + j * TREAD;
        const y0 = 1490 + RISE * (j + 1);
        return (
          <g key={j}>
            <rect x={x0} y={y0} width={1300 - x0} height={1920 - y0} fill={j % 2 ? '#d6c5a8' : '#e4d6bd'} />
            <rect x={x0} y={y0} width={1300 - x0} height={9} fill="#fff" opacity={0.7} />
            <rect x={x0} y={y0} width={6} height={RISE} fill="#000" opacity={0.08} />
          </g>
        );
      })}
      {/* window */}
      <rect x={130} y={560} width={320} height={430} rx={34} fill="#fff" />
      <rect x={152} y={582} width={276} height={386} rx={22} fill="#bfe3f0" />
      <circle cx={360} cy={680} r={46} fill="#FFE08A" />
      <path d="M290 982 V582 M152 775 H428" stroke="#fff" strokeWidth={14} />
      <path d="M130 560 Q175 700 150 990 H130 Z M450 560 Q405 700 430 990 H450 Z" fill={CORAL} opacity={0.85} />
      {/* plant */}
      <g transform="translate(470 1480)">
        <path d="M-34 -70 H34 L26 0 H-26 Z" fill={WOOD} />
        {[-26, 0, 26].map((d, i) => <ellipse key={i} cx={d} cy={-120 - (i === 1 ? 26 : 0)} rx={20} ry={58} fill={TEAL} transform={`rotate(${(i - 1) * 24 + Math.sin(g * 1.4 + i) * 2} ${d} -70)`} />)}
      </g>
      {/* door */}
      <rect x={556} y={806} width={288} height={676} rx={22} fill="#7B4F32" />
      <rect x={580} y={830} width={240} height={650} fill="url(#outG)" />
      {open > 0.02 ? <ellipse cx={700} cy={1490} rx={170 * open + 20} ry={34} fill="#FFE9B8" opacity={0.7 * open} /> : null}
      <g transform={`translate(${knockShake(g)} 0)`}>
        <rect x={820 - pw} y={830} width={pw} height={650} fill={WOOD} />
        <rect x={820 - pw + pw * 0.12} y={860} width={pw * 0.76} height={250} rx={10} fill="#000" opacity={0.1} />
        <rect x={820 - pw + pw * 0.12} y={1140} width={pw * 0.76} height={290} rx={10} fill="#000" opacity={0.1} />
        <circle cx={820 - pw + 26} cy={1150} r={12} fill={GOLD} />
      </g>
      {sign ? (
        <g transform={`translate(700 740) rotate(${Math.sin(g * 2.1) * 3} 0 -60)`}>
          <path d="M-40 -64 L-40 -2 M40 -64 L40 -2" stroke={INK} strokeWidth={5} />
          <rect x={-120} y={-4} width={240} height={78} rx={22} fill={CORAL} />
          <text x={0} y={52} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={48} fill="#fff">للكراء</text>
        </g>
      ) : null}
    </Layer>
  );
};

/* ---------- cast ---------- */
const OWNER_X = 450;
const FEET = 1490;
const sstep = (p: number) => {
  const e = clamp(p);
  return e * e * (3 - 2 * e);
};
const stairOff = (x: number) => {
  let o = 0;
  for (let j = 0; j < 5; j++) o += RISE * sstep((x - (STAIR_X + j * TREAD - 12)) / 24);
  return o;
};
type Key = {t: number; x: number; lin?: boolean};
const path = (g: number, keys: Key[]) => {
  if (g <= keys[0].t) return {x: keys[0].x, moving: 0};
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i];
    const b = keys[i + 1];
    if (g <= b.t) {
      const p = prog(g, a.t, b.t);
      return {x: mix(a.x, b.x, b.lin ? p : ease(p)), moving: a.x !== b.x && p > 0 && p < 1 ? 1 : 0};
    }
  }
  return {x: keys[keys.length - 1].x, moving: 0};
};
const MAN_KEYS: Key[] = [{t: 2.7, x: 1250}, {t: 3.7, x: 925}, {t: 5.35, x: 925}, {t: 6.35, x: 640}, {t: 34.4 + SH, x: 640}, {t: 35.7 + SH, x: 1300, lin: true}];
const WOM_KEYS: Key[] = [{t: 2.9, x: 1350}, {t: 4.0, x: 985}, {t: 5.6, x: 985}, {t: 6.6, x: 820}, {t: 34.6 + SH, x: 820}, {t: 36.0 + SH, x: 1400, lin: true}];
const knockPulse = (g: number) => KNOCKS.reduce((v, k) => v + (g >= k && g < k + 0.14 ? Math.sin(((g - k) / 0.14) * Math.PI) : 0), 0);
const HANDLE_X = (g: number) => 820 - 240 * (1 - 0.82 * doorOpen(g)) + 26;

/* two-link arm reach: returns upper-arm angle and elbow bend (degrees) so the hand lands on (tx, ty) */
const reachArm = (px: number, py: number, s: number, flip: boolean, tx: number, ty: number) => {
  const dx = (flip ? -1 : 1) * (tx - px) - 66 * s;
  const dy = ty - py + 392 * s;
  const l1 = 96 * s;
  const l2 = 90 * s;
  const d = Math.max(Math.min(Math.hypot(dx, dy), l1 + l2 - 1), Math.abs(l1 - l2) + 1);
  const phi = Math.atan2(dx, dy);
  const alpha = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  const beta = Math.acos(clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1));
  return {a: (-(phi - alpha) * 180) / Math.PI, bend: (-(Math.PI - beta) * 180) / Math.PI};
};

/* camera: keyframes (time, zoom, focus point) + a small punch on every knock and on the slam */
type CK = {t: number; s: number; x: number; y: number};
const CAMK: CK[] = [
  {t: 0, s: 1.0, x: 300, y: 1050}, {t: 3.4, s: 1.2, x: 300, y: 1050}, {t: 3.9, s: 1.2, x: 320, y: 1050},
  {t: 4.9, s: 1.1, x: 500, y: 1060}, {t: 6.3, s: 1.08, x: 620, y: 1050},
  // she speaks: zoom on the client girl, then punch in on "ما عندناش عقد الزواج"
  {t: 6.9, s: 1.12, x: 730, y: 1040}, {t: 9.3, s: 1.4, x: 770, y: 1030}, {t: 10.9, s: 1.25, x: 700, y: 1040},
  {t: 11.3, s: 1.65, x: 820, y: 1000}, {t: 13.0, s: 1.5, x: 800, y: 1000}, {t: 16.1, s: 1.0, x: 540, y: 1050},
  // the owner thinks alone: close-up on her
  {t: 17.6, s: 1.75, x: 450, y: 980}, {t: O[3] - 0.5, s: 1.75, x: 450, y: 980},
  // the couple again, then back on her
  {t: O[3] + 0.3, s: 1.3, x: 740, y: 1040}, {t: 29.0 + SH, s: 1.35, x: 750, y: 1030}, {t: 29.4 + SH, s: 1.3, x: 700, y: 1030},
  {t: 29.6 + SH, s: 1.5, x: 450, y: 1000}, {t: 33.3 + SH, s: 1.3, x: 480, y: 1030}, {t: 35.95 + SH, s: 1.3, x: 520, y: 1030},
  {t: 36.9 + SH, s: 1.0, x: 540, y: 1050}, {t: 37.1 + SH, s: 1.0, x: 480, y: 1050}, {t: 43.7 + SH, s: 1.1, x: 520, y: 1000},
  {t: 43.9 + SH, s: 1.0, x: 540, y: 1050}, {t: 53.0 + SH, s: 1.05, x: 540, y: 1050}, {t: 56.1 + SH, s: 1.06, x: 540, y: 1000},
];
const camAt = (g: number) => {
  let r = {s: CAMK[CAMK.length - 1].s, x: CAMK[CAMK.length - 1].x, y: CAMK[CAMK.length - 1].y};
  for (let i = 0; i < CAMK.length - 1; i++) {
    if (g < CAMK[i + 1].t) {
      const a = CAMK[i];
      const b = CAMK[i + 1];
      const p = ease(prog(g, a.t, b.t));
      r = {s: mix(a.s, b.s, p), x: mix(a.x, b.x, p), y: mix(a.y, b.y, p)};
      break;
    }
  }
  const punch = KNOCKS.reduce((v, k) => v + (g >= k ? 0.05 * Math.exp(-(g - k) * 9) : 0), 0) + (g >= T_CLOSE1 ? 0.07 * Math.exp(-(g - T_CLOSE1) * 8) : 0);
  return {...r, s: r.s + punch};
};
const cp = (g: number, x: number, y: number) => {
  const c = camAt(g);
  return {x: c.x + (x - c.x) * c.s, y: c.y + (y - c.y) * c.s};
};
const CamWrap: React.FC<{g: number; children: React.ReactNode}> = ({g, children}) => {
  const c = camAt(g);
  return <div style={{position: 'absolute', inset: 0, transform: `scale(${c.s})`, transformOrigin: `${c.x}px ${c.y}px`}}>{children}</div>;
};

type Blend = {a: number; bend?: number; w: number};
const blend = (base: number, bl?: Blend[], key: 'a' | 'bend' = 'a') => (bl ?? []).reduce((v, b) => mix(v, key === 'a' ? b.a : b.bend ?? 0, clamp(b.w)), base);
const wordAt = (g: number, spk: number) => WD.find((x) => x.spk === spk && g >= x.s - 0.05 && g <= x.e + 0.05);
const gest = (g: number, spk: number) => {
  const w = wordAt(g, spk);
  return w ? Math.sin(prog(g, w.s - 0.05, w.e + 0.05) * Math.PI) : 0;
};

type OwnerMood = {angry?: number; tired?: boolean; cup?: boolean; wave?: boolean; point?: boolean};
type OwnerEx = {blendR?: Blend[]; blendL?: Blend[]; lean?: number; head?: number; walk?: number};
const Owner: React.FC<{g: number; x?: number; s?: number; mood?: OwnerMood; spk: number; ex?: OwnerEx}> = ({g, x = OWNER_X, s = 1.05, mood = {}, spk, ex = {}}) => {
  const gs = spk === 0 ? gest(g, 0) : 0;
  const talk = spk === 0 ? Math.sin(g * 11) * 1.6 : 0;
  const laugh = mood.angry === -1 ? Math.sin(g * 22) * 5 : 0;
  const angry = !!mood.angry && mood.angry > 0;
  const baseR = mood.wave ? -150 + Math.sin(g * 9) * 18 : mood.cup ? -62 : mood.point ? -85 : angry ? -62 + Math.sin(g * 14) * 6 : -8 - 52 * gs;
  const baseL = angry ? 55 : 8 + 26 * gs * Math.sin(g * 2.3 + 1);
  return (
    <>
      <Person x={x} y={FEET} s={s} t={g} body={angry ? RED : TEAL} apron={INK} hair="bun" walk={ex.walk ?? 0} lean={talk + laugh + (mood.tired ? -4 : 0) + (ex.lean ?? 0)} headDown={(mood.tired ? 16 : 0) + 5 * gs + (ex.head ?? 0)} armL={blend(baseL, ex.blendL)} armR={blend(baseR, ex.blendR)} bendR={blend(0, ex.blendR, 'bend')} hold={mood.cup ? 'cup' : null} />
      {spk === 0 ? <Waves x={x + 70 * s} y={FEET - 520 * s} g={g} /> : null}
    </>
  );
};

/* the owner walks to the door, startles at the knock, reaches the handle and pulls it open, then welcomes the couple in */
const ownerDoor = (g: number): {x: number; ex: OwnerEx} => {
  const wp = prog(g, 4.45, 5.0);
  const x = mix(260, 450, ease(wp));
  const st = sstep((g - 3.8) / 0.15) * (1 - sstep((g - 4.3) / 0.25));
  const rc = reachArm(x, FEET, 1.05, false, Math.min(HANDLE_X(g), 720), 1150);
  const wr = sstep((g - 4.85) / 0.25) * (1 - sstep((g - 5.45) / 0.4));
  const wl = sstep((g - 5.8) / 0.3) * (1 - sstep((g - 6.45) / 0.25));
  return {
    x,
    ex: {
      walk: wp > 0 && wp < 1 ? 1 : 0,
      lean: -7 * st,
      head: 10 * sstep((g - 3.85) / 0.15) * (1 - sstep((g - 5.3) / 0.3)),
      blendL: [{a: 40, w: st}],
      blendR: [{a: rc.a, bend: rc.bend, w: wr}, {a: -55 + Math.sin(g * 7) * 8, bend: -20, w: wl}],
    },
  };
};

/* ---------- scenes ---------- */
type P = {g: number; a: number};
const Pill: React.FC<{y: number; w: number; p: number; bg?: string; color?: string; size?: number; children: React.ReactNode}> = ({y, w, p, bg = '#fff', color = INK, size = 52, children}) => (
  <div style={{position: 'absolute', left: 540 - w / 2, top: y, width: w, padding: '10px 0 18px', borderRadius: 70, background: bg, color, direction: 'rtl', textAlign: 'center', fontFamily: FONT, fontWeight: 800, fontSize: size, boxShadow: '0 16px 36px rgba(10,40,40,.2)', opacity: clamp(p), transform: `scale(${0.4 + 0.6 * p})`, whiteSpace: 'nowrap'}}>{children}</div>
);

const Couple: React.FC<{g: number; spk: number; shy?: number}> = ({g, spk, shy = 0}) => {
  const M = path(g, MAN_KEYS);
  const Wm = path(g, WOM_KEYS);
  const vis = clamp(1 - sstep((g - 17.0) / 0.4) + sstep((g - (O[3] - 0.3)) / 0.4));
  if ((M.x > 1180 && Wm.x > 1180) || vis < 0.01) return null;
  const talk = spk === 1 ? Math.sin(g * 12) * 2.4 : 0;
  const joy = g > gw(3, 5) && g < ge(3, 10);
  const hop = joy ? Math.abs(Math.sin(g * 7)) * 26 : 0;
  const mY = FEET + stairOff(M.x) - hop * 0.6;
  const wY = FEET + stairOff(Wm.x) - hop;
  const kw = sstep((g - 3.55) / 0.2) * (1 - sstep((g - 4.9) / 0.2));
  const kr = reachArm(M.x, mY, 1.0, true, 740 - 40 * knockPulse(g), 1110);
  const mBase = joy ? -120 + Math.sin(g * 9) * 14 : -8;
  const wGest = shy ? -8 : -8 - 45 * gest(g, 1);
  return (
    <g opacity={vis}>
      <Person x={M.x} y={mY} s={1.0} t={g} body={CORAL} hair="short" flip={g < 34.4 + SH} walk={M.moving} headDown={shy * 22} armL={shy ? 30 : 8} armR={mix(mBase, kr.a, kw)} bendR={mix(0, kr.bend, kw)} />
      <Person x={Wm.x} y={wY} s={1.0} t={g} body={PURPLE} hair="bun" flip={g < 34.6 + SH} walk={Wm.moving} lean={talk + shy * Math.sin(g * 16) * 3} headDown={shy * 10} armL={shy ? 140 : 8} armR={wGest} />
      {spk === 1 ? <Waves x={Wm.x - 70} y={wY - 516} g={g} dir={-1} color={PURPLE} /> : null}
      <Sweat x={Wm.x - 20} y={FEET - 640} g={g} on={shy} />
    </g>
  );
};

const SDoor: React.FC<P> = ({g}) => {
  const spk = speakerAt(g);
  const od = ownerDoor(g);
  return (
    <>
      <House g={g} open={doorOpen(g)} />
      <Layer>
        <Owner g={g} x={od.x} spk={spk} ex={od.ex} />
        <Couple g={g} spk={spk} />
      </Layer>
    </>
  );
};

const SAsk: React.FC<P> = ({g}) => {
  const spk = speakerAt(g);
  const shy = g > gw(1, 6) - 0.1 && g < ge(1, 9) + 0.1 ? 1 : 0;
  return (
    <>
      <House g={g} open={1} />
      <Layer>
        <Owner g={g} spk={spk} />
        <Couple g={g} spk={spk} shy={shy} />
      </Layer>
    </>
  );
};

const thinkAmt = (g: number) => sstep((g - 17.3) / 0.5) * (1 - sstep((g - (O[3] - 0.5)) / 0.4));
const SThink: React.FC<P> = ({g}) => {
  const spk = speakerAt(g);
  const th = thinkAmt(g);
  const rc = reachArm(OWNER_X, FEET, 1.05, false, OWNER_X + 28, 1012);
  const ex: OwnerEx = {head: 7 * th + 3 * Math.sin(g * 1.3) * th, lean: 2 * th, blendR: [{a: rc.a, bend: rc.bend, w: th}]};
  return (
    <>
      <House g={g} open={1} />
      <Layer>
        <Owner g={g} spk={spk} ex={ex} />
        <Couple g={g} spk={-1} />
      </Layer>
    </>
  );
};
const SThinkOver: React.FC<P> = ({g}) => {
  const p1 = pop(g, gw(2, 3) - 0.2, 0.5);
  const p2 = pop(g, gw(2, 10) - 0.2, 0.5);
  return (
    <>
      <Bubble x={420} y={470} w={600} p={p1} tail={cp(g, 450, 880)} size={60}>نكري ليهم ولا لا؟</Bubble>
      <Bubble x={560} y={620} w={700} p={p2} tail={cp(g, 450, 900)} size={60} bg={GOLD}>واش غيرجعو عندي؟</Bubble>
    </>
  );
};

const Calendar: React.FC<{x: number; y: number; p: number; g: number}> = ({x, y, p, g}) => (
  <g transform={`translate(${x} ${y}) scale(${clamp(p)})`} opacity={clamp(p)}>
    <rect x={-210} y={-170} width={420} height={360} rx={36} fill="#000" opacity={0.12} transform="translate(0 10)" />
    <rect x={-210} y={-180} width={420} height={360} rx={36} fill="#fff" />
    <path d="M-210 -144 Q-210 -180 -174 -180 H174 Q210 -180 210 -144 V-96 H-210 Z" fill={CORAL} />
    <text x={0} y={-112} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={54} fill="#fff">كل شهر</text>
    {Array.from({length: 12}).map((_, i) => <rect key={i} x={-170 + (i % 4) * 90} y={-70 + Math.floor(i / 4) * 80} width={66} height={56} rx={14} fill={i === 5 ? GOLD : MINT} />)}
    <g transform={`translate(150 130) rotate(${g * 240})`}>
      <path d="M0 -34 A34 34 0 1 1 -30 16" fill="none" stroke={TEAL} strokeWidth={11} strokeLinecap="round" />
      <path d="M-44 -2 L-30 18 L-10 4 Z" fill={TEAL} />
    </g>
  </g>
);

const SBack: React.FC<P> = ({g}) => {
  const spk = speakerAt(g);
  return (
    <>
      <House g={g} open={1} />
      <Layer>
        <Owner g={g} spk={spk} mood={{angry: g > gw(3, 5) ? -1 : 0}} />
        <Couple g={g} spk={spk} />
        <Calendar x={500} y={640} p={pop(g, gw(3, 5) - 0.1, 0.6)} g={g} />
      </Layer>
    </>
  );
};

const Contract: React.FC<{x: number; y: number; p: number}> = ({x, y, p}) => (
  <g transform={`translate(${x} ${y}) scale(${clamp(p)}) rotate(${(1 - clamp(p)) * -20})`} opacity={clamp(p)}>
    <rect x={-130} y={-170} width={260} height={340} rx={22} fill="#000" opacity={0.14} transform="translate(0 10)" />
    <rect x={-130} y={-180} width={260} height={340} rx={22} fill="#fff" />
    <rect x={-90} y={-140} width={180} height={14} rx={7} fill="#c4d6d3" />
    <rect x={-90} y={-112} width={130} height={12} rx={6} fill="#dde9e7" />
    <circle cx={-26} cy={-30} r={40} fill="none" stroke={GOLD} strokeWidth={13} />
    <circle cx={26} cy={-30} r={40} fill="none" stroke={GOLD} strokeWidth={13} />
    <rect x={-90} y={46} width={180} height={12} rx={6} fill="#dde9e7" />
    <text x={0} y={118} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={40} fill={INK}>عقد الزواج</text>
    <circle cx={86} cy={116} r={30} fill={TEAL} />
    <path d="M70 116 L82 128 L104 102" fill="none" stroke="#fff" strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
  </g>
);

const NoEntry: React.FC<{x: number; y: number; p: number}> = ({x, y, p}) => (
  <g transform={`translate(${x} ${y}) scale(${clamp(p)})`} opacity={clamp(p)}>
    <circle r={150} fill="#000" opacity={0.15} transform="translate(0 10)" />
    <circle r={150} fill="#fff" />
    <circle r={124} fill="none" stroke={RED} strokeWidth={34} />
    <path d="M-88 -88 L88 88" stroke={RED} strokeWidth={34} strokeLinecap="round" />
  </g>
);

const SSlam: React.FC<P> = ({g}) => {
  const spk = speakerAt(g);
  const angry = g < gw(4, 4) ? -1 : 1;
  const shake = g > T_CLOSE1 - 0.05 && g < T_CLOSE1 + 0.45 ? Math.sin(g * 90) * 6 * (1 - prog(g, T_CLOSE1, T_CLOSE1 + 0.45)) : 0;
  const cpv = g < gw(4, 10) ? pop(g, gw(4, 5) - 0.1, 0.5) : 0;
  const np = g >= gw(4, 10) ? pop(g, gw(4, 10) - 0.05, 0.45) * (1 - prog(g, T_CLOSE1, T_CLOSE1 + 0.4)) : 0;
  const point = sstep((g - (gw(4, 10) - 0.1)) / 0.3) * (1 - sstep((g - (T_CLOSE0 - 0.05)) / 0.15));
  const push = sstep((g - (T_CLOSE0 - 0.05)) / 0.2) * (1 - sstep((g - (T_CLOSE1 + 0.1)) / 0.4));
  const rc = reachArm(OWNER_X, FEET, 1.05, false, Math.min(HANDLE_X(g), 700), 1150);
  const ex: OwnerEx = {lean: 6 * push, blendR: [{a: -88 + Math.sin(g * 18) * 4, w: point}, {a: rc.a, bend: rc.bend, w: push}]};
  return (
    <div style={{position: 'absolute', inset: 0, transform: `translateX(${shake}px)`}}>
      <House g={g} open={doorOpen(g)} />
      <Layer>
        <Owner g={g} spk={spk} mood={{angry}} ex={ex} />
        <Couple g={g} spk={-1} />
        <Contract x={340} y={640} p={cpv} />
        <NoEntry x={340} y={640} p={np} />
        <Steam x={OWNER_X} y={FEET - 640} g={g} on={g > gw(4, 4) ? prog(g, gw(4, 4), gw(4, 4) + 0.4) : 0} />
      </Layer>
    </div>
  );
};
const Card: React.FC<{x: number; y: number; rot?: number; s?: number; color: string; bad?: boolean}> = ({x, y, rot = 0, s = 1, color, bad}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <rect x={-150} y={-66} width={300} height={140} rx={26} fill="#000" opacity={0.14} />
    <rect x={-150} y={-74} width={300} height={140} rx={26} fill="#fff" />
    <circle cx={-100} cy={-30} r={26} fill={color} />
    <rect x={-60} y={-46} width={150} height={14} rx={7} fill="#c4d6d3" />
    <rect x={-60} y={-22} width={100} height={12} rx={6} fill="#dde9e7" />
    <rect x={-110} y={22} width={220} height={12} rx={6} fill="#dde9e7" />
    {bad ? (
      <g transform="translate(120 -64)">
        <circle r={26} fill={RED} />
        <path d="M-10 -10 L10 10 M10 -10 L-10 10" stroke="#fff" strokeWidth={8} strokeLinecap="round" />
      </g>
    ) : null}
  </g>
);

const Clock: React.FC<{x: number; y: number; g: number; p: number}> = ({x, y, g, p}) => (
  <g transform={`translate(${x} ${y}) scale(${clamp(p)})`} opacity={clamp(p)}>
    <circle r={118} fill="#fff" stroke={CORAL} strokeWidth={14} />
    {Array.from({length: 12}).map((_, i) => <rect key={i} x={-4} y={-104} width={8} height={i % 3 ? 12 : 22} rx={4} fill={INK} transform={`rotate(${i * 30})`} />)}
    <rect x={-5} y={-74} width={10} height={78} rx={5} fill={INK} transform={`rotate(${g * 360})`} />
    <rect x={-4} y={-92} width={8} height={96} rx={4} fill={CORAL} transform={`rotate(${g * 90})`} />
    <circle r={10} fill={INK} />
  </g>
);

const DarkBg: React.FC<{g: number}> = ({g}) => (
  <AbsoluteFill style={{background: 'linear-gradient(180deg,#12393d,#081b1e)'}}>
    <div style={{position: 'absolute', left: -240 + Math.sin(g * 0.7) * 40, top: 420, width: 760, height: 760, borderRadius: 999, background: '#2dd4bf', opacity: 0.12}} />
    <div style={{position: 'absolute', left: 660 - Math.sin(g * 0.5) * 40, top: 1080, width: 600, height: 600, borderRadius: 999, background: CORAL, opacity: 0.1}} />
    <Layer>
      <rect x={-100} y={1490} width={1280} height={430} fill="#0c2a2d" />
    </Layer>
  </AbsoluteFill>
);

const STime: React.FC<P> = ({g}) => {
  const spk = speakerAt(g);
  const f = (i: number) => pop(g, gw(5, 4) + i * 0.22, 0.5);
  return (
    <>
      <DarkBg g={g} />
      <Layer>
        <Owner g={g} x={260} spk={spk} mood={{tired: true}} />
        {[0, 1, 2].map((i) => <Card key={i} x={640 + (i - 1) * 40 + Math.sin(g * 9 + i) * (f(i) > 0.9 ? 3 : 0)} y={640 + i * 160} rot={(i - 1) * 7} s={f(i)} color={[CORAL, PURPLE, GOLD][i]} bad />)}
        <Clock x={700} y={1120} g={g} p={pop(g, gw(5, 9) - 0.1, 0.6)} />
      </Layer>
    </>
  );
};

const Listing: React.FC<{y: number; mine?: boolean; g: number; p: number}> = ({y, mine, g, p}) => (
  <g transform={`translate(540 ${y}) scale(${clamp(p)})`} opacity={clamp(p)}>
    <rect x={-390} y={-52} width={780} height={130} rx={30} fill="#000" opacity={0.2} />
    <rect x={-390} y={-60} width={780} height={130} rx={30} fill="#fff" stroke={mine ? CORAL : 'none'} strokeWidth={mine ? 8 : 0} />
    <rect x={-366} y={-40} width={90} height={90} rx={18} fill={mine ? CORAL : '#cfe3de'} />
    <path d="M-346 20 L-321 -8 L-296 20 Z M-338 20 H-304 V40 H-338 Z" fill="#fff" />
    <rect x={-250} y={-34} width={300} height={16} rx={8} fill="#c4d6d3" />
    <rect x={-250} y={-6} width={210} height={13} rx={6} fill="#dde9e7" />
    <rect x={-250} y={22} width={160} height={13} rx={6} fill="#dde9e7" />
    {mine ? (
      <g transform="translate(250 -10)">
        <rect x={-110} y={-30} width={220} height={60} rx={30} fill={CORAL} />
        <text x={0} y={14} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={34} fill="#fff">الدار ديالك</text>
      </g>
    ) : (
      <circle cx={320} cy={-10} r={24} fill="none" stroke="#c4d6d3" strokeWidth={7} />
    )}
  </g>
);

const SSolve: React.FC<P> = ({g}) => {
  const spk = speakerAt(g);
  const rise = ease(prog(g, gw(6, 4) - 0.1, gw(6, 4) + 0.7));
  const ys = [540, 690, 840];
  const myY = mix(ys[2], ys[0], rise);
  const otherY = (i: number) => mix(ys[i], ys[i + 1], rise);
  const gp = ease(prog(g, gw(6, 7), gw(6, 7) + 1.0));
  const ok = pop(g, gw(6, 9) - 0.05, 0.5);
  return (
    <>
      <AbsoluteFill style={{background: `linear-gradient(180deg,#F6FCFA,${MINT})`}} />
      <Layer>
        <rect x={-100} y={1490} width={1280} height={430} fill="#cfe6df" />
        <Listing y={otherY(0)} g={g} p={pop(g, 0.1, 0.5)} />
        <Listing y={otherY(1)} g={g} p={pop(g, 0.25, 0.5)} />
        <Listing y={myY} g={g} mine p={pop(g, 0.4, 0.5)} />
        <Person x={300} y={FEET} s={0.9} t={g} body={GOLD} hair="short" hold="phone" armR={-80 + Math.sin(g * 5) * 6} lean={spk === 2 ? Math.sin(g * 11) * 2 : 0} />
        {spk === 2 ? <Waves x={300 + 64} y={FEET - 470} g={g} color={INK} /> : null}
        <Owner g={g} x={620} s={0.9} spk={-1} mood={{cup: g > gw(6, 12) - 0.2}} />
        <Person x={mix(1000, 830, gp)} y={FEET} s={0.8} t={g} body={PURPLE} hair="short" flip walk={gp > 0 && gp < 1 ? 1 : 0} />
        <g transform={`translate(830 ${FEET - 520}) scale(${ok})`}><circle r={34} fill={TEAL} /><path d="M-16 0 L-4 12 L18 -12" fill="none" stroke="#fff" strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" /></g>
      </Layer>
      <Pill y={402} w={260} p={pop(g, 0.0, 0.5)} bg={INK} color="#fff" size={44}>Airbnb</Pill>
    </>
  );
};

const SGate: React.FC<P> = ({g}) => {
  const spk = speakerAt(g);
  const a = ease(prog(g, gw(6, 14), gw(6, 14) + 1.0));
    const okp = pop(g, gw(6, 14) + 1.0, 0.45);
  const nop = pop(g, gw(6, 16), 0.45);
  return (
    <>
      <AbsoluteFill style={{background: `linear-gradient(180deg,#F6FCFA,${MINT})`}} />
      <Layer>
        <rect x={-100} y={1490} width={1280} height={430} fill="#cfe6df" />
        <Person x={250} y={FEET} s={0.95} t={g} body={GOLD} hair="short" hold="phone" armR={-85} lean={spk === 2 ? Math.sin(g * 11) * 2 : 0} />
        {spk === 2 ? <Waves x={250 + 66} y={FEET - 490} g={g} /> : null}
        <Owner g={g} x={470} s={0.95} spk={-1} mood={{point: true}} />
        <Person x={mix(900, 690, a)} y={FEET} s={0.9} t={g} body={PURPLE} hair="short" flip walk={a > 0 && a < 1 ? 1 : 0} />
        <Person x={900} y={FEET} s={0.9} t={g} body={'#E9A23B'} hair="bun" flip opacity={a > 0.2 ? 1 : 1} />
        <g transform={`translate(690 ${FEET - 560}) scale(${okp})`}><circle r={36} fill={TEAL} /><path d="M-17 0 L-4 13 L19 -13" fill="none" stroke="#fff" strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" /></g>
        <g transform={`translate(900 ${FEET - 560}) scale(${nop})`}><circle r={36} fill={RED} /><path d="M-13 -13 L13 13 M13 -13 L-13 13" stroke="#fff" strokeWidth={9} strokeLinecap="round" /></g>
      </Layer>
    </>
  );
};

const SCta: React.FC<P> = ({g, a}) => {
  const spk = speakerAt(g);
  const p = pop(g, gw(6, 20) - 0.05, 0.6);
  const pulse = 1 + Math.sin((g - a) * 6) * 0.025;
  return (
    <>
      <DarkBg g={g} />
      <Layer>
        <Person x={290} y={FEET} s={1.0} t={g} body={GOLD} hair="short" hold="phone" armR={-85 + Math.sin(g * 8) * 8} lean={spk === 2 ? Math.sin(g * 11) * 2 : 0} />
        {spk === 2 ? <Waves x={290 + 70} y={FEET - 515} g={g} color="#fff" /> : null}
        <Owner g={g} x={640} s={1.0} spk={-1} mood={{wave: true}} />
      </Layer>
      <div style={{position: 'absolute', left: 150, top: 700, width: 780, height: 170, borderRadius: 90, background: '#fff', transform: `scale(${p * pulse})`, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 26, direction: 'rtl', fontFamily: FONT, fontWeight: 800, fontSize: 84, color: INK, boxShadow: '0 0 0 14px rgba(255,107,90,.25), 0 30px 70px rgba(0,0,0,.4)'}}>
        <svg width={86} height={86} viewBox="0 0 86 86"><path d="M36 50 L50 36 M30 40 L22 48 A14 14 0 0 0 42 68 L50 60 M56 46 L64 38 A14 14 0 0 0 44 18 L36 26" fill="none" stroke={CORAL} strokeWidth={9} strokeLinecap="round" /></svg>
        <span>الرابط <span style={{color: CORAL}}>فالبيو</span></span>
      </div>
    </>
  );
};

const OVERS: Record<string, React.FC<P>> = {think: SThinkOver};
const VIEWS: Record<string, React.FC<P>> = {door: SDoor, ask: SAsk, think: SThink, back: SBack, slam: SSlam, time: STime, solve: SSolve, gate: SGate, cta: SCta};

const SceneBlock: React.FC<{sc: (typeof SCENES)[number]; first: boolean; fade: number}> = ({sc, first, fade}) => {
  const f = useCurrentFrame();
  const g = sc.a + f / FPS;
  const View = VIEWS[sc.id];
  const inP = first ? 1 : ease(prog(f, 0, fade));
  return (
    <AbsoluteFill style={{opacity: inP}}>
      <CamWrap g={g}>
        <View g={g} a={sc.a} />
      </CamWrap>
      {OVERS[sc.id] ? React.createElement(OVERS[sc.id], {g, a: sc.a}) : null}
      <Caption g={g} dark={sc.dark} />
    </AbsoluteFill>
  );
};

export const AirbnbNoContract: React.FC = () => {
  useFonts();
  const f = useCurrentFrame();
  const g = f / FPS;
  const cur = SCENES.filter((s) => s.a <= g + 0.01).pop()!;
  return (
    <AbsoluteFill style={{background: MINT}}>
      {SCENES.map((sc, i) => {
        const next = SCENES[i + 1];
        const from = Math.round(sc.a * FPS);
        const ov = next ? (next.dark !== sc.dark ? 16 : 8) : 0;
        const dur = next ? Math.round((sc.b - sc.a) * FPS) + ov : AIRBNB_FRAMES - from;
        const fade = SCENES[i - 1] && SCENES[i - 1].dark !== sc.dark ? 16 : 8;
        return (
          <Sequence key={sc.id} from={from} durationInFrames={dur} name={sc.id}>
            <SceneBlock sc={sc} first={i === 0} fade={fade} />
          </Sequence>
        );
      })}
      <Audio src={staticFile('airbnb/voice.mp3')} />
      {HAS_SFX ? <Audio src={staticFile('airbnb/sfx.wav')} /> : null}
      <div style={{position: 'absolute', left: SAFE_LEFT, width: SAFE_WIDTH, top: 165, height: 10, borderRadius: 10, background: cur.dark ? 'rgba(255,255,255,.18)' : 'rgba(10,40,40,.12)'}}>
        <div style={{width: `${(f / AIRBNB_FRAMES) * 100}%`, height: '100%', borderRadius: 10, background: CORAL}} />
      </div>
    </AbsoluteFill>
  );
};
