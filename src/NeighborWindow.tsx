import React, {useEffect, useState} from 'react';
import {AbsoluteFill, cancelRender, continueRender, delayRender, staticFile, useCurrentFrame} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {FPS, SAFE_LEFT, SAFE_WIDTH} from './config';
import timing from './neighborwindow/timing.json';
import wordsJson from './neighborwindow/words.json';
import {Layer, Person, clamp, ease, mix, pop, prog} from './cafe/art';

/* NeighborWindow (idea 6): the neighbour photographs the house from her balcony -> she only studies why the listing shows first -> plan + Airbnb SEO link.
   Faceless avatars, 3 voices + neighbour. Silent composition: voice + sfx are muxed by scripts/neighborwindow_render.sh. */
const INK = '#102a2e';
const TEAL = '#0F766E';
const CORAL = '#FF6B5A';
const GOLD = '#FFC247';
const MINT = '#EAF7F3';
const PURPLE = '#7C6CF2';
const BLUE = '#3B7DD8';
const PYJAMA = '#6FB7D9';
const RED = '#E0463C';
const FONT = 'CairoBC, sans-serif';
const FEET = 1490;

const NAVY2 = '#1f3a68';

type Word = {w: string; s: number; e: number; spk: number; take: number; i: number};
const WD = wordsJson as Word[];
const gw = (take: number, i: number) => WD.find((x) => x.take === take && x.i === i)!.s;
const O = timing.offsets;
export const NW_FRAMES = Math.round(timing.total * FPS);

const SCENES = [
  {id: 'win0', a: 0, dark: true},
  {id: 'caught', a: O[1] - 0.15, dark: true},
  {id: 'accuse', a: O[2] - 0.15, dark: true},
  {id: 'neigh', a: O[3] - 0.15, dark: false},
  {id: 'own', a: O[4] - 0.15, dark: false},
  {id: 'hype', a: O[5] - 0.15, dark: false},
  {id: 'plan', a: O[6] - 0.2, dark: false},
  {id: 'search', a: gw(6, 9) - 0.1, dark: false},
  {id: 'choose', a: gw(6, 16) - 0.1, dark: false},
  {id: 'cta', a: gw(6, 25) - 0.1, dark: true},
];

const useFonts = () => {
  const [handle] = useState(() => delayRender('cairo'));
  useEffect(() => {
    const faces: Promise<unknown>[] = [];
    for (const w of ['600', '800']) {
      faces.push(loadFont({family: 'CairoBC', url: staticFile(`fonts/cairo-arabic-${w}-normal.woff2`), weight: w, unicodeRange: 'U+0600-06FF,U+0750-077F,U+FB50-FDFF,U+FE70-FEFF'}));
      faces.push(loadFont({family: 'CairoBC', url: staticFile(`fonts/cairo-latin-${w}-normal.woff2`), weight: w, unicodeRange: 'U+0000-00FF,U+2000-206F'}));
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
const KEY = ['الشباك','جارتك','الضيوف','شقة','ظلام','والو','كاميرا','واضح','فالبحث','الإعلان','بابي','دار','ديالي','حدايا','العنوان','واضح','بغلط','الباب','الموقع','جوج', 'ربعة', 'مناشف', 'قاعدة', 'ننعس', 'القواعد', 'الزايدين', 'الوصول', 'الضيفة', 'غبرات', 'والو', 'داري', 'الورد', 'طفى', 'خالتي', 'شارجور', 'Airbnb', 'SEO', 'كتختاري', 'الرابط', 'فالبيو'];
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
const Neighbor = char(3, PYJAMA, 'bun');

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

const OwnerApron = char(0, TEAL, 'bun', {apron: INK});

const Spark: React.FC<{x: number; y: number; g: number; i: number}> = ({x, y, g, i}) => (
  <path d="M0 -30 L8 -8 L30 0 L8 8 L0 30 L-8 8 L-30 0 L-8 -8 Z" fill={GOLD} transform={`translate(${x} ${y}) scale(${0.5 + 0.5 * Math.abs(Math.sin(g * 4 + i * 1.7))})`} />
);

const Suitcase: React.FC<{x: number; y: number; c?: string}> = ({x, y, c = CORAL}) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-28 -170 V-206 H28 V-170" fill="none" stroke={INK} strokeWidth={13} />
    <rect x={-66} y={-170} width={132} height={160} rx={22} fill={c} />
    <rect x={-40} y={-150} width={14} height={120} rx={7} fill="#fff" opacity={0.5} />
    <rect x={26} y={-150} width={14} height={120} rx={7} fill="#fff" opacity={0.5} />
    <circle cx={-38} cy={0} r={13} fill={INK} /><circle cx={38} cy={0} r={13} fill={INK} />
  </g>
);

const Towel: React.FC<{x: number; y: number; p: number; c: string}> = ({x, y, p, c}) => (
  <g transform={`translate(${x} ${y}) scale(${p})`} opacity={clamp(p)}>
    <rect x={-52} y={0} width={104} height={170} rx={16} fill={c} />
    <rect x={-52} y={110} width={104} height={14} fill="#fff" opacity={0.6} />
    <rect x={-52} y={134} width={104} height={14} fill="#fff" opacity={0.6} />
  </g>
);

const Chair: React.FC<{x: number; p: number}> = ({x, p}) => (
  <g transform={`translate(${x} ${FEET}) scale(${p})`} opacity={clamp(p)}>
    <rect x={-44} y={-230} width={20} height={230} rx={8} fill="#7B4F32" />
    <rect x={-44} y={-250} width={88} height={34} rx={14} fill="#9a6a45" />
    <rect x={-44} y={-150} width={110} height={26} rx={10} fill="#9a6a45" />
    <rect x={40} y={-125} width={20} height={125} rx={8} fill="#7B4F32" />
  </g>
);

const Plate: React.FC<{x: number; y: number; p: number}> = ({x, y, p}) => (
  <g transform={`translate(${x} ${y}) scale(${p})`} opacity={clamp(p)}>
    <ellipse rx={64} ry={20} fill="#fff" stroke="#c4d6d3" strokeWidth={6} />
    <ellipse rx={36} ry={11} fill={CORAL} />
  </g>
);

const Num: React.FC<{x: number; y: number; n: number; p: number}> = ({x, y, n, p}) => (
  <g transform={`translate(${x} ${y}) scale(${p})`} opacity={clamp(p)}>
    <circle r={40} fill={RED} />
    <text y={17} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={52} fill="#fff">{n}</text>
  </g>
);


const Arrow: React.FC<{x: number; y: number; p: number}> = ({x, y, p}) => (
  <g transform={`translate(${x} ${y}) scale(${clamp(p)})`} opacity={clamp(p)}>
    <path d="M-110 0 H90 M40 -50 L100 0 L40 50" fill="none" stroke={GOLD} strokeWidth={26} strokeLinecap="round" strokeLinejoin="round" />
  </g>
);
const Mark: React.FC<{x: number; y: number; n: string; color: string}> = ({x, y, n, color}) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-60} y={-40} width={120} height={80} rx={20} fill={color} />
    <text y={20} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={54} fill="#fff">{n}</text>
  </g>
);
const Phone: React.FC<{x: number; y: number; g: number}> = ({x, y, g}) => (
  <g transform={`translate(${x} ${y}) rotate(${Math.sin(g * 20) * 5})`}>
    <rect x={-40} y={-70} width={80} height={140} rx={16} fill={INK} stroke="#fff" strokeWidth={6} />
    <rect x={-30} y={-56} width={60} height={100} rx={8} fill={BLUE} />
  </g>
);

const RowX: React.FC<{g: number; y: number; at: number; label: string}> = ({g, y, at, label}) => (
  <g transform={`translate(540 ${y}) scale(${pop(g, at, 0.45)})`} opacity={clamp(pop(g, at, 0.45))}>
    <rect x={-320} y={-62} width={640} height={124} rx={34} fill="#FDECEA" />
    <text x={270} y={18} textAnchor="start" direction="rtl" fontFamily={FONT} fontWeight={800} fontSize={48} fill={INK}>{label}</text>
    <Badge x={-245} y={0} p={pop(g, at + 0.35, 0.35)} ok={false} />
  </g>
);

const Balcony: React.FC<{g: number; flash?: boolean; arm?: number; talk?: boolean}> = ({g, flash = true, arm = -110}) => (
  <g>
    <rect x={560} y={560} width={460} height={300} rx={20} fill="#1b3a5c" />
    <rect x={590} y={590} width={400} height={240} rx={14} fill="#FFD98A" opacity={0.85} />
    <rect x={520} y={1000} width={540} height={36} rx={10} fill="#7B4F32" />
    <rect x={540} y={1036} width={500} height={FEET - 1036} fill="#1b3a5c" />
    <Neighbor g={g} x={800} y={1000} s={0.5} flip phone armR={arm} waveColor="#fff" />
    {flash && Math.abs(Math.sin(g * 9)) > 0.85 ? <circle cx={700} cy={760} r={90} fill="#fff" opacity={0.85} /> : null}
  </g>
);

/* HOOK: someone photographs the house at night */
const SWin0: React.FC<P> = ({g}) => (
  <>
    <Night g={g} floor="#152b3c" />
    <Layer>
      <Door x={260} open />
      <Owner g={g} x={330} y={FEET} s={0.9} armR={-120} waveColor="#fff" />
      <Balcony g={g} />
      <Sweat x={290} y={FEET - 560} g={g} />
    </Layer>
  </>
);

/* it is the neighbour: "why does your listing show first?" */
const SCaught: React.FC<P> = ({g}) => (
  <>
    <Night g={g} floor="#152b3c" />
    <Layer>
      <Door x={260} open />
      <Owner g={g} x={330} s={0.9} />
      <Balcony g={g} flash={false} arm={-60} />
    </Layer>
    <Bubble x={540} y={420} w={640} p={pop(g, gw(1, 11), 0.4)} bg="#fff" size={54}>علاش قبل ديالي؟</Bubble>
  </>
);

/* "are you here to take my guests?" */
const SAccuse: React.FC<P> = ({g}) => {
  const cs = [0, 1, 2].map((i) => ease(prog(g, gw(2, 3) + i * 0.15, gw(2, 3) + i * 0.15 + 0.9)));
  return (
    <>
      <Night g={g} floor="#152b3c" />
      <Layer>
        <Door x={260} open />
        <Owner g={g} x={330} s={0.9} armR={-90} />
        <Balcony g={g} flash={false} arm={-30} />
        {cs.map((p, i) => <Card key={i} x={mix(420, 800, p)} y={1180 + i * 40 - p * 160} rot={(i - 1) * 8} s={0.6 * clamp(p * 3)} color={[PURPLE, CORAL, BLUE][i]} />)}
        <Badge x={800} y={470} p={pop(g, gw(2, 4), 0.4)} ok={false} />
      </Layer>
    </>
  );
};

/* the neighbour's own listing is the problem */
const SNeigh: React.FC<P> = ({g, a}) => (
  <>
    <Day />
    <Layer>
      <Sheet g={g} a={a} title="إعلان الجارة" h={590} />
      <RowX g={g} y={710} at={gw(3, 6) - 0.05} label="العنوان: شقة" />
      <RowX g={g} y={855} at={gw(3, 8) - 0.05} label="تصاور ظلام" />
      <RowX g={g} y={1000} at={gw(3, 10) - 0.05} label="وصف: والو" />
      <Neighbor g={g} x={300} s={0.7} head={14} armR={-70} />
      <Owner g={g} x={760} s={0.7} flip />
    </Layer>
  </>
);

/* the owner's listing is clear: no window, no camera */
const SOwn: React.FC<P> = ({g, a}) => (
  <>
    <Day />
    <Layer>
      <Sheet g={g} a={a} title="إعلان الدار" h={590} />
      <Row g={g} y={710} at={gw(4, 3) - 0.05} label="عنوان واضح" />
      <Row g={g} y={855} at={gw(4, 5) - 0.05} label="تصاور مزيانين" />
      <Row g={g} y={1000} at={gw(4, 7) - 0.05} label="وصف مكتوب" />
      <g transform={`translate(540 1230) scale(${pop(g, gw(4, 11), 0.4)})`}>
        <rect x={-70} y={-45} width={140} height={90} rx={20} fill={INK} />
        <circle r={26} fill="#fff" /><circle r={13} fill={BLUE} />
        <rect x={-30} y={-62} width={44} height={22} rx={8} fill={INK} />
      </g>
      <Badge x={540} y={1230} p={pop(g, gw(4, 13), 0.4)} ok={false} />
      <Neighbor g={g} x={290} s={0.65} head={8} />
      <Owner g={g} x={800} s={0.65} flip />
    </Layer>
  </>
);

/* the neighbour is thrilled and goes to fix her listing */
const SHype: React.FC<P> = ({g}) => (
  <>
    <Day />
    <Layer>
      {[0, 1, 2].map((i) => <Spark key={i} x={300 + i * 240} y={640 + (i % 2) * 120} g={g} i={i} />)}
      <Neighbor g={g} x={500} s={0.95} phone armR={-120 + Math.sin(g * 8) * 15} />
      <Owner g={g} x={880} s={0.6} flip />
    </Layer>
    <Bubble x={540} y={470} w={620} p={pop(g, gw(5, 4), 0.45)} bg={GOLD} size={56}>نبدل الإعلان</Bubble>
  </>
);

const SPlan: React.FC<P> = ({g, a}) => (
  <>
    <Day />
    <Layer>
      <Sheet g={g} a={a} title="Airbnb SEO" h={590} />
      <Row g={g} y={710} at={gw(6, 3) - 0.05} label="عنوان واضح" />
      <Row g={g} y={855} at={gw(6, 5) - 0.05} label="تصاور مزيانين" />
      <Row g={g} y={1000} at={gw(6, 7) - 0.05} label="وصف مكتوب" />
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
  const rise = ease(prog(g, gw(6, 12) - 0.1, gw(6, 12) + 0.8));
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
  const pick = pop(g, gw(6, 21), 0.45);
  const guests = [{x: 600, c: PURPLE, h: 'bun' as const}, {x: 750, c: CORAL, h: 'short' as const}, {x: 895, c: BLUE, h: 'bun' as const}];
  return (
    <>
      <Day />
      <Layer>
        <Owner g={g} x={270} s={0.95} armR={-85} />
        {guests.map((q, i) => {
          const p = ease(prog(g, gw(6, 17) + i * 0.2 - 0.1, gw(6, 17) + i * 0.2 + 0.7));
          return <Person key={i} x={mix(1300, q.x, p)} y={FEET} s={0.7} t={g} body={q.c} hair={q.h} flip walk={p > 0 && p < 1 ? 1 : 0} />;
        })}
        {guests.map((q, i) => <Card key={i} x={q.x === 600 ? 310 : q.x === 750 ? 540 : 770} y={700 + (i % 2) * 190} rot={(i - 1) * 5} s={0.8 * pop(g, gw(6, 17) + i * 0.2, 0.45)} color={q.c} />)}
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

const VIEWS: Record<string, React.FC<P>> = {win0: SWin0, caught: SCaught, accuse: SAccuse, neigh: SNeigh, own: SOwn, hype: SHype, plan: SPlan, search: SSearch, choose: SChoose, cta: SCta};

export const NeighborWindow: React.FC = () => {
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
        <div style={{width: `${(f / NW_FRAMES) * 100}%`, height: '100%', borderRadius: 10, background: CORAL}} />
      </div>
    </AbsoluteFill>
  );
};
