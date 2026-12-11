import React, {useEffect, useState} from 'react';
import {AbsoluteFill, cancelRender, continueRender, delayRender, staticFile, useCurrentFrame} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {FPS, SAFE_LEFT, SAFE_WIDTH} from './config';
import timing from './silentguest/timing.json';
import wordsJson from './silentguest/words.json';
import {Layer, Person, clamp, ease, mix, pop, prog} from './cafe/art';

/* SilentGuest (idea 3): the guest stops answering -> the host spirals -> her phone was just dead -> plan + Airbnb SEO link.
   Faceless avatars, 3 voices (owner / guest / presenter). Silent composition:
   voice + sfx are muxed by scripts/silent_render.sh. */

const INK = '#102a2e';
const TEAL = '#0F766E';
const CORAL = '#FF6B5A';
const GOLD = '#FFC247';
const MINT = '#EAF7F3';
const PURPLE = '#7C6CF2';
const BLUE = '#3B7DD8';
const PYJAMA = '#6FB7D9';
const RED = '#E0463C';
const FONT = 'CairoSG, sans-serif';
const FEET = 1490;

const NAVY2 = '#1f3a68';

type Word = {w: string; s: number; e: number; spk: number; take: number; i: number};
const WD = wordsJson as Word[];
const gw = (take: number, i: number) => WD.find((x) => x.take === take && x.i === i)!.s;
const O = timing.offsets;
export const SILENT_FRAMES = Math.round(timing.total * FPS);

const SCENES = [
  {id: 'ring', a: 0, dark: true},
  {id: 'booked', a: O[1] - 0.15, dark: true},
  {id: 'other', a: O[2] - 0.15, dark: true},
  {id: 'clean', a: O[3] - 0.15, dark: false},
  {id: 'door', a: O[4] - 0.75, dark: false},
  {id: 'hunt', a: O[5] - 0.15, dark: false},
  {id: 'charger', a: O[6] - 0.15, dark: false},
  {id: 'tired', a: O[7] - 0.2, dark: true},
  {id: 'plan', a: O[8] - 0.2, dark: false},
  {id: 'listing', a: gw(8, 13) - 0.1, dark: false},
  {id: 'search', a: gw(8, 23) - 0.1, dark: false},
  {id: 'choose', a: gw(8, 27) - 0.1, dark: false},
  {id: 'cta', a: gw(8, 34) - 0.1, dark: true},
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

/* ---------- captions ---------- */
const GROUPS: Word[][] = [];
WD.forEach((w, k) => {
  const prev = WD[k - 1];
  if (!prev || prev.take !== w.take || /[،.؟!…:]$/.test(prev.w) || GROUPS[GROUPS.length - 1].length >= 5) GROUPS.push([]);
  GROUPS[GROUPS.length - 1].push(w);
});
const KEY = ['الضيفة', 'غبرات', 'والو', 'داري', 'الورد', 'طفى', 'خالتي', 'شارجور', 'Airbnb', 'SEO', 'كتختاري', 'الرابط', 'فالبيو'];
const norm = (s: string) => s.replace(/[،.؟!…:?]/g, '');

const Caption: React.FC<{g: number; dark: boolean}> = ({g, dark}) => {
  let cur: Word[] | null = GROUPS[0];
  for (const grp of GROUPS) if (grp[0].s - 0.06 <= g) cur = grp;
  if (!cur || g > cur[cur.length - 1].e + 0.7) return null;
  return (
    <div style={{position: 'absolute', left: SAFE_LEFT, width: SAFE_WIDTH, top: 232, direction: 'rtl', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: 20, fontFamily: FONT, fontWeight: 800, fontSize: 76, lineHeight: 1.38}}>
      {cur.map((w, i) => {
        // the first phrase is readable from frame 0 (hook)
        const p = w.take === 0 && w.i < 2 ? 1 : pop(g, w.s - 0.06, 0.28);
        return (
          <span key={i} style={{display: 'inline-block', unicodeBidi: 'isolate', opacity: clamp(p), transform: `translateY(${(1 - p) * 34}px)`, color: KEY.includes(norm(w.w)) ? CORAL : dark ? '#fff' : INK}}>{w.w}</span>
        );
      })}
    </div>
  );
};

/* ---------- helpers ---------- */
const speaking = (g: number, spk: number) => WD.some((x) => x.spk === spk && g >= x.s - 0.05 && g <= x.e + 0.12);
const gest = (g: number, spk: number) => {
  const w = WD.find((x) => x.spk === spk && g >= x.s - 0.05 && g <= x.e + 0.05);
  return w ? Math.sin(prog(g, w.s - 0.05, w.e + 0.05) * Math.PI) : 0;
};

const Waves: React.FC<{x: number; y: number; g: number; dir?: 1 | -1; color?: string}> = ({x, y, g, dir = 1, color = INK}) => (
  <g transform={`translate(${x} ${y}) scale(${dir} 1)`}>
    {[0, 1, 2].map((i) => {
      const p = (g * 2.6 + i * 0.33) % 1;
      return <path key={i} d={`M${14 + i * 22} -20 Q${30 + i * 22} 0 ${14 + i * 22} 20`} fill="none" stroke={color} strokeWidth={9} strokeLinecap="round" opacity={Math.sin(p * Math.PI) * 0.8} />;
    })}
  </g>
);

const Sweat: React.FC<{x: number; y: number; g: number}> = ({x, y, g}) => (
  <g>
    {[0, 1].map((i) => {
      const p = (g * 1.5 + i * 0.5) % 1;
      return <path key={i} transform={`translate(${x + i * 110} ${y + p * 50})`} d="M0 -22 Q16 0 0 12 Q-16 0 0 -22 Z" fill="#7cc4ec" opacity={1 - p * 0.6} />;
    })}
  </g>
);

type CharProps = {g: number; x: number; y?: number; s?: number; flip?: boolean; walk?: number; armL?: number; armR?: number; head?: number; lean?: number; phone?: boolean; waveColor?: string};
const char = (spk: number, body: string, hair: 'short' | 'bun', extra: {apron?: string; legs?: string} = {}): React.FC<CharProps> =>
  ({g, x, y = FEET, s = 1, flip, walk = 0, armL, armR, head = 0, lean = 0, phone, waveColor}) => {
    const talk = speaking(g, spk);
    const gs = gest(g, spk);
    return (
      <>
        <Person x={x} y={y} s={s} t={g} body={body} hair={hair} flip={flip} walk={walk} {...extra} hold={phone ? 'phone' : null}
          lean={lean + (talk ? Math.sin(g * 11) * 1.8 : 0)} headDown={head + 4 * gs}
          armL={armL ?? 8 + 24 * gs * Math.sin(g * 2.3 + 1)} armR={armR ?? -8 - 50 * gs} />
        {talk ? <Waves x={x + (flip ? -72 : 72) * s} y={y - 516 * s} g={g} dir={flip ? -1 : 1} color={waveColor ?? INK} /> : null}
      </>
    );
  };
const Owner = char(0, TEAL, 'bun');
const Guest = char(1, PURPLE, 'bun');
const Presenter = char(2, GOLD, 'short');

const Bubble: React.FC<{x: number; y: number; w: number; p: number; bg?: string; color?: string; size?: number; children: React.ReactNode}> = ({x, y, w, p, bg = '#fff', color = INK, size = 56, children}) => (
  <div style={{position: 'absolute', left: x - w / 2, top: y, width: w, padding: '12px 10px 20px', borderRadius: 60, background: bg, color, direction: 'rtl', textAlign: 'center', fontFamily: FONT, fontWeight: 800, fontSize: size, lineHeight: 1.25, boxShadow: '0 16px 36px rgba(10,40,40,.2)', opacity: clamp(p), transform: `scale(${0.4 + 0.6 * p})`, whiteSpace: 'nowrap'}}>{children}</div>
);

const Cross: React.FC = () => <path d="M-13 -13 L13 13 M13 -13 L-13 13" stroke="#fff" strokeWidth={9} strokeLinecap="round" />;
const Badge: React.FC<{x: number; y: number; p: number; ok: boolean}> = ({x, y, p, ok}) => (
  <g transform={`translate(${x} ${y}) scale(${p})`} opacity={clamp(p)}>
    <circle r={36} fill={ok ? TEAL : RED} />
    {ok ? <path d="M-17 0 L-4 13 L19 -13" fill="none" stroke="#fff" strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" /> : <Cross />}
  </g>
);

/* ---------- backgrounds ---------- */
const Night: React.FC<{g: number; floor?: string}> = ({g, floor = '#0c2a2d'}) => (
  <AbsoluteFill style={{background: 'linear-gradient(180deg,#14284a,#0a1428)'}}>
    <Layer>
      {Array.from({length: 26}).map((_, i) => <circle key={i} cx={(i * 197) % 1080} cy={180 + ((i * 131) % 760)} r={3 + (i % 3)} fill="#fff" opacity={0.25 + 0.3 * Math.abs(Math.sin(g * 1.4 + i))} />)}
      <rect x={-100} y={FEET} width={1280} height={430} fill={floor} />
    </Layer>
  </AbsoluteFill>
);
const Room: React.FC<{children?: React.ReactNode}> = ({children}) => (
  <Layer>
    <rect x={0} y={0} width={1080} height={FEET} fill="#F8EEDD" />
    <rect x={0} y={FEET - 40} width={1080} height={40} fill="#e3d0b4" />
    <rect x={0} y={FEET} width={1080} height={440} fill="#cfe6df" />
    {children}
  </Layer>
);
const Day: React.FC = () => (
  <>
    <AbsoluteFill style={{background: `linear-gradient(180deg,#F6FCFA,${MINT})`}} />
    <Layer><rect x={-100} y={FEET} width={1280} height={430} fill="#cfe6df" /></Layer>
  </>
);

const Door: React.FC<{x: number; open?: boolean}> = ({x, open}) => (
  <g>
    <rect x={x - 135} y={640} width={270} height={850} rx={22} fill="#7B4F32" />
    <rect x={x - 112} y={664} width={224} height={826} fill={open ? '#FFD98A' : '#9a6a45'} />
    {open ? null : <circle cx={x + 76} cy={1100} r={15} fill={GOLD} />}
  </g>
);

const Card: React.FC<{x: number; y: number; rot: number; s: number; color: string}> = ({x, y, rot, s, color}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} opacity={clamp(s)}>
    <rect x={-160} y={-70} width={320} height={140} rx={26} fill="#fff" />
    <circle cx={-105} cy={0} r={34} fill={color} />
    <rect x={-52} y={-30} width={130} height={16} rx={8} fill="#c4d6d3" />
    <rect x={-52} y={4} width={90} height={14} rx={7} fill="#dde9e7" />
    <Badge x={122} y={0} p={0.85} ok />
  </g>
);

type P = {g: number; a: number};

const Txt: React.FC<{x: number; y: number; size: number; color?: string; children: React.ReactNode}> = ({x, y, size, color = INK, children}) => (
  <text x={x} y={y} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={size} fill={color} style={{direction: 'rtl'}}>{children}</text>
);

/* big phone: outgoing call that nobody picks up */
const CallPhone: React.FC<{g: number; x: number; y: number; s?: number}> = ({g, x, y, s = 1}) => (
  <g transform={`translate(${x} ${y}) scale(${s}) rotate(${Math.sin(g * 34) * 1.6})`}>
    <rect x={-170} y={-320} width={340} height={640} rx={56} fill="#05101f" stroke="#fff" strokeWidth={9} />
    {[0, 1, 2].map((i) => {
      const p = (g * 1.1 + i / 3) % 1;
      return <circle key={i} cy={-130} r={70 + p * 80} fill="none" stroke={GOLD} strokeWidth={8} opacity={1 - p} />;
    })}
    <circle cy={-130} r={70} fill={PURPLE} />
    <circle cy={-148} r={24} fill="#fff" />
    <path d="M-40 -88 Q0 -140 40 -88 Z" fill="#fff" />
    <Txt x={0} y={50} size={64} color="#fff">الضيفة</Txt>
    <Txt x={0} y={118} size={40} color="#9fb4d8">{'كنعيط' + '.'.repeat(1 + (Math.floor(g * 3) % 3))}</Txt>
    <circle cy={225} r={54} fill={RED} />
    <path d="M-28 232 Q0 208 28 232" fill="none" stroke="#fff" strokeWidth={16} strokeLinecap="round" />
  </g>
);

const SRing: React.FC<P> = ({g}) => (
  <>
    <Night g={g} floor="#152b3c" />
    <Layer>
      <Owner g={g} x={290} phone armR={-150} armL={20 + Math.sin(g * 11) * 70} waveColor="#fff" />
      <Sweat x={240} y={FEET - 660} g={g} />
      <CallPhone g={g} x={705} y={1010} />
    </Layer>
    <Bubble x={540} y={500} w={800} p={Math.max(0.94, pop(g, 0, 0.3))} bg={RED} color="#fff" size={62}>الضيفة ما كتجاوبش!</Bubble>
  </>
);

const Msg: React.FC<{y: number; p: number; w: number}> = ({y, p, w}) => (
  <g transform={`translate(${850 - w / 2} ${y}) scale(${p})`} opacity={clamp(p)}>
    <rect x={-w / 2} y={-46} width={w} height={92} rx={40} fill="#d9f6c8" />
    <rect x={-w / 2 + 34} y={-8} width={w - 130} height={16} rx={8} fill="#8fb886" />
    <path d={`M${w / 2 - 66} 4 l12 13 l26 -30`} fill="none" stroke="#8a9a9a" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
  </g>
);

/* booked, due this evening, then nothing */
const SBooked: React.FC<P> = ({g, a}) => {
  const turn = (g - a) * 150;
  return (
    <>
      <Night g={g} />
      <Layer>
        <g transform={`translate(365 700) scale(${pop(g, a + 0.05, 0.45)})`}>
          <rect x={-215} y={-110} width={430} height={220} rx={40} fill="#fff" />
          <Txt x={40} y={22} size={60}>الحجز مؤكد</Txt>
          <Badge x={-150} y={0} p={1} ok />
        </g>
        <g transform={`translate(780 700) scale(${pop(g, gw(1, 3) - 0.05, 0.45)})`}>
          <circle r={115} fill="#fff" stroke={GOLD} strokeWidth={16} />
          <line y2={-78} stroke={INK} strokeWidth={13} strokeLinecap="round" transform={`rotate(${turn * 3})`} />
          <line y2={-50} stroke={CORAL} strokeWidth={15} strokeLinecap="round" transform={`rotate(${150 + turn / 3})`} />
          <circle r={12} fill={INK} />
        </g>
        <Msg y={880} p={pop(g, gw(1, 1), 0.4)} w={380} />
        <Msg y={990} p={pop(g, gw(1, 3), 0.4)} w={300} />
        <Msg y={1100} p={pop(g, gw(1, 5), 0.4)} w={420} />
        <Owner g={g} x={290} phone armR={-80} head={12} waveColor="#fff" />
      </Layer>
      <Bubble x={650} y={1190} w={380} p={pop(g, gw(1, 7) - 0.05, 0.4)} bg={RED} color="#fff" size={80}>والو!</Bubble>
    </>
  );
};

const Spark: React.FC<{x: number; y: number; g: number; i: number}> = ({x, y, g, i}) => (
  <path d="M0 -30 L8 -8 L30 0 L8 8 L0 30 L-8 8 L-30 0 L-8 -8 Z" fill={GOLD} transform={`translate(${x} ${y}) scale(${0.5 + 0.5 * Math.abs(Math.sin(g * 4 + i * 1.7))})`} />
);

/* overthinking: she must have found a nicer place */
const SOther: React.FC<P> = ({g, a}) => {
  const th = pop(g, a + 0.1, 0.5);
  return (
    <>
      <Night g={g} />
      <Layer>
        <Owner g={g} x={310} head={-8} armR={-140} waveColor="#fff" />
        <g opacity={clamp(th)}>
          <circle cx={360} cy={970} r={20} fill="#fff" /><circle cx={420} cy={915} r={32} fill="#fff" />
          <g transform={`translate(560 720) scale(${th}) translate(-560 -720)`}>
            <ellipse cx={560} cy={720} rx={350} ry={230} fill="#fff" />
            <rect x={420} y={680} width={280} height={170} rx={14} fill="#ffe7c2" />
            <path d="M395 690 L560 570 L725 690 Z" fill={CORAL} />
            {[0, 1, 2].map((i) => <rect key={i} x={448 + i * 82} y={715} width={60} height={62} rx={10} fill={BLUE} />)}
            <rect x={530} y={792} width={60} height={58} rx={8} fill={INK} />
            <rect x={440} y={870} width={240} height={46} rx={23} fill="#7cc4ec" />
            <Spark x={320} y={650} g={g} i={0} /><Spark x={790} y={640} g={g} i={1} /><Spark x={770} y={810} g={g} i={2} />
          </g>
        </g>
      </Layer>
      <Bubble x={700} y={1150} w={330} p={pop(g, gw(2, 2) - 0.05, 0.4)} bg={GOLD} size={52}>دار حسن؟</Bubble>
    </>
  );
};

const OwnerApron = char(0, TEAL, 'bun', {apron: INK});

/* she cleaned, cooked and even bought flowers */
const SClean: React.FC<P> = ({g}) => {
  const swing = Math.sin(g * 7) * 16;
  const mop = pop(g, gw(3, 1) - 0.05, 0.4);
  const pot = pop(g, gw(3, 2) - 0.05, 0.4);
  const fl = pop(g, gw(3, 4) - 0.05, 0.5);
  return (
    <Room>
      <rect x={600} y={1190} width={330} height={40} rx={14} fill="#9a6a45" />
      <rect x={630} y={1230} width={30} height={260} fill="#7B4F32" /><rect x={870} y={1230} width={30} height={260} fill="#7B4F32" />
      <g transform={`translate(690 1190) scale(${pot})`}>
        <path d="M-75 -110 H75 L62 0 H-62 Z" fill={CORAL} />
        <rect x={-90} y={-128} width={180} height={24} rx={12} fill={INK} />
        {[-35, 5, 45].map((d, i) => {
          const p = (g * 0.7 + i * 0.33) % 1;
          return <path key={d} d={`M${d} -150 q22 -30 0 -60 q-22 -30 0 -60`} fill="none" stroke="#c9a98c" strokeWidth={10} strokeLinecap="round" opacity={Math.sin(p * Math.PI)} transform={`translate(0 ${-p * 40})`} />;
        })}
      </g>
      <g transform={`translate(855 1190) scale(${fl})`}>
        {[[-55, -190, CORAL], [0, -240, PURPLE], [50, -180, GOLD]].map(([x, y, c], i) => (
          <g key={i}>
            <path d={`M0 -80 L${x} ${y}`} stroke="#2e8b57" strokeWidth={10} strokeLinecap="round" />
            {[0, 72, 144, 216, 288].map((r) => <circle key={r} cx={Number(x) + Math.cos((r * Math.PI) / 180) * 24} cy={Number(y) + Math.sin((r * Math.PI) / 180) * 24} r={20} fill={String(c)} />)}
            <circle cx={Number(x)} cy={Number(y)} r={17} fill="#fff" />
          </g>
        ))}
        <path d="M-44 -95 H44 L32 0 H-32 Z" fill={BLUE} />
      </g>
      <OwnerApron g={g} x={340} armR={-55 + swing} armL={55 - swing} />
      <g transform={`translate(${480 + swing * 5} 1470) scale(${mop})`}>
        <path d={`M${-70 - swing * 5} -330 L0 -20`} stroke="#9a6a45" strokeWidth={18} strokeLinecap="round" />
        <path d="M-60 -30 H60 L76 20 H-76 Z" fill={BLUE} />
      </g>
      {[0, 1, 2].map((i) => <Spark key={i} x={[190, 530, 770][i]} y={[820, 760, 700][i]} g={g} i={i} />)}
    </Room>
  );
};

const Suitcase: React.FC<{x: number; y: number}> = ({x, y}) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-28 -170 V-206 H28 V-170" fill="none" stroke={INK} strokeWidth={13} />
    <rect x={-66} y={-170} width={132} height={160} rx={22} fill={CORAL} />
    <rect x={-40} y={-150} width={14} height={120} rx={7} fill="#fff" opacity={0.5} />
    <rect x={26} y={-150} width={14} height={120} rx={7} fill="#fff" opacity={0.5} />
    <circle cx={-38} cy={0} r={13} fill={INK} /><circle cx={38} cy={0} r={13} fill={INK} />
  </g>
);

const Battery: React.FC<{x: number; y: number; p: number; level: number; g: number}> = ({x, y, p, level, g}) => (
  <g transform={`translate(${x} ${y}) scale(${p})`} opacity={clamp(p)}>
    <circle r={125} fill="#fff" />
    <rect x={-74} y={-40} width={136} height={80} rx={14} fill="none" stroke={INK} strokeWidth={11} />
    <rect x={66} y={-17} width={18} height={34} rx={6} fill={INK} />
    <rect x={-60} y={-26} width={Math.max(10, 108 * level)} height={52} rx={6} fill={level < 0.2 ? RED : TEAL} opacity={level < 0.2 && Math.floor(g * 3) % 2 ? 0.25 : 1} />
  </g>
);

/* doorbell, the door opens: she is here, phone dead */
const SDoor: React.FC<P> = ({g, a}) => {
  const open = g > a + 0.4;
  const inP = ease(prog(g, a + 0.45, a + 1.2));
  const x = mix(840, 670, inP);
  return (
    <>
      <Room>
        <Door x={800} open={open} />
        {open ? (
          <g opacity={clamp(prog(g, a + 0.4, a + 0.6))}>
            <Suitcase x={x + 140} y={FEET} />
            <Guest g={g} x={x} flip phone armR={g > gw(4, 4) - 0.1 ? -95 : -20} />
          </g>
        ) : null}
        <Owner g={g} x={290} armL={open ? 40 : 8} />
        {!open ? [0, 1, 2].map((i) => <path key={i} d={`M${600 - i * 34} ${880 - i * 20} q-30 ${60 + i * 20} 0 ${120 + i * 40}`} fill="none" stroke={CORAL} strokeWidth={12} strokeLinecap="round" opacity={Math.abs(Math.sin(g * 14 + i))} />) : null}
      </Room>
      <Bubble x={620} y={600} w={400} p={open ? 0 : pop(g, a, 0.25)} bg={GOLD} size={64}>دينغ دونغ</Bubble>
      <Layer><Battery x={540} y={720} p={pop(g, gw(4, 4) - 0.05, 0.45)} level={0.06} g={g} /></Layer>
    </>
  );
};

/* she searched Facebook and called the aunt */
const SHunt: React.FC<P> = ({g}) => {
  const fb = pop(g, gw(5, 4) - 0.05, 0.45);
  const kh = pop(g, gw(5, 6) - 0.1, 0.45);
  return (
    <Room>
      <Owner g={g} x={330} armL={135 + Math.sin(g * 12) * 22} armR={-135 - Math.sin(g * 12) * 22} />
      <Suitcase x={895} y={FEET} />
      <Guest g={g} x={750} flip head={-6} />
      <Sweat x={270} y={FEET - 690} g={g} />
      <g transform={`translate(340 720) rotate(-4) scale(${fb})`} opacity={clamp(fb)}>
        <rect x={-190} y={-110} width={380} height={220} rx={36} fill={BLUE} />
        <Txt x={-40} y={20} size={62} color="#fff">فايسبوك</Txt>
        <circle cx={128} cy={-8} r={34} fill="none" stroke="#fff" strokeWidth={12} />
        <path d="M150 16 L174 42" stroke="#fff" strokeWidth={15} strokeLinecap="round" />
      </g>
      <g transform={`translate(740 720) rotate(4) scale(${kh})`} opacity={clamp(kh)}>
        <rect x={-190} y={-110} width={380} height={220} rx={36} fill="#fff" />
        <circle cx={-100} cy={-18} r={50} fill="#F2C9A5" />
        <path d="M-156 -10 Q-162 -92 -100 -88 Q-38 -92 -44 -10 L-62 -14 Q-64 -62 -100 -60 Q-136 -62 -138 -14 Z" fill={CORAL} />
        <path d="M-168 90 Q-160 36 -100 36 Q-40 36 -32 90 Z" fill={CORAL} />
        <Txt x={74} y={22} size={62}>خالتك</Txt>
      </g>
    </Room>
  );
};

const SCharger: React.FC<P> = ({g, a}) => (
  <>
    <Room>
      <Owner g={g} x={300} head={g > gw(6, 3) ? 22 : 0} armR={g > gw(6, 5) ? -155 : undefined} lean={g > gw(6, 5) ? -5 : 0} />
      <Suitcase x={885} y={FEET} />
      <Guest g={g} x={740} flip phone armR={-95} />
      <Battery x={540} y={930} p={pop(g, a + 0.1, 0.45) * 0.9} level={0.06} g={g} />
    </Room>
    <Bubble x={380} y={560} w={440} p={pop(g, gw(6, 0) - 0.05, 0.4)} size={56}>عند خالتك؟</Bubble>
    <Bubble x={560} y={690} w={640} p={pop(g, gw(6, 3) - 0.05, 0.4)} bg={GOLD} size={62}>عندك شي شارجور؟</Bubble>
  </>
);

const STired: React.FC<P> = ({g, a}) => (
  <>
    <Night g={g} />
    <Layer>
      <Owner g={g} x={300} head={14} lean={-4} waveColor="#fff" />
      <rect x={885} y={FEET - 330} width={60} height={70} rx={14} fill="#fff" />
      <path d={`M730 ${FEET - 360} C 780 ${FEET - 200} 860 ${FEET - 150} 915 ${FEET - 270}`} fill="none" stroke="#fff" strokeWidth={9} strokeLinecap="round" />
      <Suitcase x={870} y={FEET} />
      <Guest g={g} x={690} flip phone armR={-95} head={12} />
      <Battery x={720} y={780} p={pop(g, a + 0.1, 0.45)} level={mix(0.08, 0.9, prog(g, a, a + 4))} g={g} />
    </Layer>
    <Bubble x={400} y={640} w={440} p={pop(g, gw(7, 4) - 0.05, 0.4)} bg={GOLD} size={58}>واش بزاف؟</Bubble>
  </>
);

const Row: React.FC<{g: number; y: number; at: number; label: string}> = ({g, y, at, label}) => (
  <g transform={`translate(540 ${y}) scale(${pop(g, at, 0.45)})`} opacity={clamp(pop(g, at, 0.45))}>
    <rect x={-320} y={-62} width={640} height={124} rx={34} fill={MINT} />
    <text x={270} y={18} textAnchor="start" direction="rtl" fontFamily={FONT} fontWeight={800} fontSize={48} fill={INK}>{label}</text>
    <Badge x={-245} y={0} p={pop(g, at + 0.35, 0.35)} ok />
  </g>
);

const Sheet: React.FC<{g: number; a: number; title: string; h: number}> = ({g, a, title, h}) => (
  <g transform={`translate(540 800) scale(${pop(g, a + 0.05, 0.5)}) translate(-540 -800)`}>
    <rect x={180} y={512} width={720} height={h} rx={50} fill="#000" opacity={0.12} />
    <rect x={180} y={500} width={720} height={h} rx={50} fill="#fff" />
    <Txt x={540} y={600} size={66} color={CORAL}>{title}</Txt>
  </g>
);

/* the plan before the guest comes */
const SPlan: React.FC<P> = ({g, a}) => (
  <>
    <Day />
    <Layer>
      <Sheet g={g} a={a} title="قبل ما تجي" h={450} />
      <Row g={g} y={710} at={gw(8, 6) - 0.05} label="وقت الوصول" />
      <Row g={g} y={855} at={gw(8, 8) - 0.05} label="رقم آخر" />
      <Presenter g={g} x={300} s={0.8} phone armR={-80} />
      <Owner g={g} x={750} s={0.8} flip />
    </Layer>
  </>
);

const SListing: React.FC<P> = ({g, a}) => (
  <>
    <Day />
    <Layer>
      <Sheet g={g} a={a} title="Airbnb SEO" h={590} />
      <Row g={g} y={710} at={gw(8, 17) - 0.05} label="عنوان واضح" />
      <Row g={g} y={855} at={gw(8, 19) - 0.05} label="تصاور مزيانين" />
      <Row g={g} y={1000} at={gw(8, 21) - 0.05} label="معلومات مكتوبة" />
      <Presenter g={g} x={300} s={0.7} phone armR={-80} />
      <Owner g={g} x={720} s={0.7} flip />
    </Layer>
  </>
);

const Listing: React.FC<{y: number; mine?: boolean; p: number}> = ({y, mine, p}) => (
  <g transform={`translate(540 ${y}) scale(${clamp(p)})`} opacity={clamp(p)}>
    <rect x={-390} y={-52} width={780} height={130} rx={30} fill="#000" opacity={0.12} />
    <rect x={-390} y={-60} width={780} height={130} rx={30} fill="#fff" stroke={mine ? CORAL : 'none'} strokeWidth={mine ? 8 : 0} />
    <rect x={-366} y={-40} width={90} height={90} rx={18} fill={mine ? CORAL : '#cfe3de'} />
    <path d="M-346 20 L-321 -8 L-296 20 Z M-338 20 H-304 V40 H-338 Z" fill="#fff" />
    <rect x={-250} y={-34} width={300} height={16} rx={8} fill="#c4d6d3" />
    <rect x={-250} y={-6} width={210} height={13} rx={6} fill="#dde9e7" />
    <rect x={-250} y={22} width={160} height={13} rx={6} fill="#dde9e7" />
    {mine ? (
      <g transform="translate(240 -10)">
        <rect x={-120} y={-32} width={240} height={64} rx={32} fill={CORAL} />
        <text x={0} y={14} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={36} fill="#fff">الدار ديالك</text>
      </g>
    ) : null}
  </g>
);

const SSearch: React.FC<P> = ({g, a}) => {
  const rise = ease(prog(g, gw(8, 25) - 0.1, gw(8, 25) + 0.8));
  const ys = [650, 800, 950, 1100];
  return (
    <>
      <Day />
      <Layer>
        {[0, 1, 2].map((i) => <Listing key={i} y={i === 0 ? ys[0] : mix(ys[i], ys[i + 1], rise)} p={pop(g, a + 0.05 + i * 0.1, 0.4)} />)}
        <Listing y={mix(ys[3], ys[1], rise)} mine p={pop(g, a + 0.35, 0.4)} />
        <g transform={`translate(${810 + Math.sin(g * 3) * 26} ${1250 + Math.cos(g * 3) * 16})`}>
          <path d="M40 40 L100 100" stroke={INK} strokeWidth={30} strokeLinecap="round" />
          <circle r={62} fill="#fff" fillOpacity={0.7} stroke={INK} strokeWidth={18} />
        </g>
        <Presenter g={g} x={300} s={0.62} phone armR={-80} />
      </Layer>
      <Bubble x={540} y={470} w={420} p={pop(g, a, 0.4)} bg={INK} color="#fff" size={48}>بحث Airbnb</Bubble>
    </>
  );
};

const SChoose: React.FC<P> = ({g}) => {
  const pick = pop(g, gw(8, 30), 0.45);
  const guests = [{x: 600, c: PURPLE, h: 'bun' as const}, {x: 750, c: CORAL, h: 'short' as const}, {x: 895, c: BLUE, h: 'bun' as const}];
  return (
    <>
      <Day />
      <Layer>
        <Owner g={g} x={270} s={0.95} armR={-85} />
        {guests.map((q, i) => {
          const p = ease(prog(g, gw(8, 28) + i * 0.2 - 0.1, gw(8, 28) + i * 0.2 + 0.7));
          return <Person key={i} x={mix(1300, q.x, p)} y={FEET} s={0.7} t={g} body={q.c} hair={q.h} flip walk={p > 0 && p < 1 ? 1 : 0} />;
        })}
        {guests.map((q, i) => <Card key={i} x={q.x === 600 ? 310 : q.x === 750 ? 540 : 770} y={700 + (i % 2) * 190} rot={(i - 1) * 5} s={0.8 * pop(g, gw(8, 28) + i * 0.2, 0.45)} color={q.c} />)}
        <circle cx={600} cy={FEET - 200} r={120} fill="none" stroke={TEAL} strokeWidth={14} opacity={clamp(pick)} />
        <Badge x={600} y={FEET - 430} p={pick} ok />
      </Layer>
      <Bubble x={540} y={470} w={620} p={pick} bg={GOLD} size={58}>نتي اللي كتختاري</Bubble>
    </>
  );
};

const SCta: React.FC<P> = ({g, a}) => {
  const p = pop(g, a + 0.05, 0.6);
  const pulse = 1 + Math.sin((g - a) * 6) * 0.025;
  return (
    <>
      <Night g={g} />
      <Layer>
        <Presenter g={g} x={310} phone armR={-85 + Math.sin(g * 8) * 8} waveColor="#fff" />
        <Owner g={g} x={720} flip armR={-150 + Math.sin(g * 9) * 18} />
      </Layer>
      <div style={{position: 'absolute', left: 150, top: 680, width: 780, height: 170, borderRadius: 90, background: '#fff', transform: `scale(${p * pulse})`, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 26, direction: 'rtl', fontFamily: FONT, fontWeight: 800, fontSize: 84, color: INK, boxShadow: '0 0 0 14px rgba(255,107,90,.25), 0 30px 70px rgba(0,0,0,.4)'}}>
        <svg width={86} height={86} viewBox="0 0 86 86"><path d="M36 50 L50 36 M30 40 L22 48 A14 14 0 0 0 42 68 L50 60 M56 46 L64 38 A14 14 0 0 0 44 18 L36 26" fill="none" stroke={CORAL} strokeWidth={9} strokeLinecap="round" /></svg>
        <span>الرابط <span style={{color: CORAL}}>فالبيو</span></span>
      </div>
    </>
  );
};

const VIEWS: Record<string, React.FC<P>> = {ring: SRing, booked: SBooked, other: SOther, clean: SClean, door: SDoor, hunt: SHunt, charger: SCharger, tired: STired, plan: SPlan, listing: SListing, search: SSearch, choose: SChoose, cta: SCta};

export const SilentGuest: React.FC = () => {
  useFonts();
  const f = useCurrentFrame();
  const g = f / FPS;
  const idx = SCENES.reduce((v, s, i) => (s.a <= g + 0.001 ? i : v), 0);
  const sc = SCENES[idx];
  const prev = SCENES[idx - 1];
  const fade = prev ? ease(prog(g, sc.a, sc.a + 0.25)) : 1;
  const end = SCENES[idx + 1]?.a ?? timing.total;
  const zoom = 1 + 0.045 * prog(g, sc.a, end);
  const render = (s: (typeof SCENES)[number], opacity: number, z: number) => {
    const View = VIEWS[s.id];
    return (
      <AbsoluteFill key={s.id} style={{opacity}}>
        <div style={{position: 'absolute', inset: 0, transform: `scale(${z})`, transformOrigin: '540px 960px'}}>
          <View g={g} a={s.a} />
        </div>
      </AbsoluteFill>
    );
  };
  return (
    <AbsoluteFill style={{background: INK}}>
      {prev && fade < 1 ? render(prev, 1, 1.045) : null}
      {render(sc, fade, zoom)}
      <Caption g={g} dark={sc.dark} />
      <div style={{position: 'absolute', left: SAFE_LEFT, width: SAFE_WIDTH, top: 165, height: 10, borderRadius: 10, background: sc.dark ? 'rgba(255,255,255,.18)' : 'rgba(10,40,40,.12)'}}>
        <div style={{width: `${(f / SILENT_FRAMES) * 100}%`, height: '100%', borderRadius: 10, background: CORAL}} />
      </div>
    </AbsoluteFill>
  );
};
