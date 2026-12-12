import React, {useEffect, useState} from 'react';
import {AbsoluteFill, cancelRender, continueRender, delayRender, staticFile, useCurrentFrame} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {FPS, SAFE_LEFT, SAFE_WIDTH} from './config';
import timing from './badcount/timing.json';
import wordsJson from './badcount/words.json';
import {Layer, Person, clamp, ease, mix, pop, prog} from './cafe/art';

/* BadCount (idea 3): the guest stops answering -> the host spirals -> her phone was just dead -> plan + Airbnb SEO link.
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
const FONT = 'CairoBC, sans-serif';
const FEET = 1490;

const NAVY2 = '#1f3a68';

type Word = {w: string; s: number; e: number; spk: number; take: number; i: number};
const WD = wordsJson as Word[];
const gw = (take: number, i: number) => WD.find((x) => x.take === take && x.i === i)!.s;
const O = timing.offsets;
export const BAD_FRAMES = Math.round(timing.total * FPS);

const SCENES = [
  {id: 'door0', a: 0, dark: true},
  {id: 'prep', a: O[1] - 0.15, dark: false},
  {id: 'arrive', a: O[2] - 0.3, dark: false},
  {id: 'count', a: O[3] - 0.15, dark: true},
  {id: 'rule', a: O[4] - 0.15, dark: false},
  {id: 'towel', a: O[5] - 0.15, dark: false},
  {id: 'swap', a: O[6] - 0.15, dark: false},
  {id: 'sleep', a: O[7] - 0.15, dark: true},
  {id: 'plan', a: O[8] - 0.2, dark: false},
  {id: 'listing', a: gw(8, 13) - 0.1, dark: false},
  {id: 'search', a: gw(8, 22) - 0.1, dark: false},
  {id: 'choose', a: gw(8, 26) - 0.1, dark: false},
  {id: 'cta', a: gw(8, 33) - 0.1, dark: true},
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
const KEY = ['جوج', 'ربعة', 'مناشف', 'قاعدة', 'ننعس', 'القواعد', 'الزايدين', 'الوصول', 'الضيفة', 'غبرات', 'والو', 'داري', 'الورد', 'طفى', 'خالتي', 'شارجور', 'Airbnb', 'SEO', 'كتختاري', 'الرابط', 'فالبيو'];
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

/* HOOK: someone knocks, the booking says 2 */
const SDoor0: React.FC<P> = ({g}) => {
  const sh = Math.sin(g * 46) * 5 * (g % 0.5 < 0.25 ? 1 : 0.15);
  return (
    <>
      <Night g={g} floor="#152b3c" />
      <Layer>
        <g transform={`translate(${sh} 0)`}><Door x={790} /></g>
        {[0, 1, 2].map((i) => <path key={i} d={`M${560 - i * 34} ${880 - i * 20} q-30 ${60 + i * 20} 0 ${120 + i * 40}`} fill="none" stroke={CORAL} strokeWidth={12} strokeLinecap="round" opacity={Math.abs(Math.sin(g * 14 + i))} />)}
        <Owner g={g} x={270} armR={-120} head={8} waveColor="#fff" />
        <Sweat x={220} y={FEET - 660} g={g} />
        <g transform={`translate(${430} 760) scale(${Math.max(0.94, pop(g, 0, 0.3))})`}>
          <rect x={-215} y={-100} width={430} height={200} rx={40} fill="#fff" />
          <Txt x={50} y={20} size={60}>حجز: 2</Txt>
          {[-150, -100].map((d) => <g key={d}><circle cx={d} cy={-14} r={22} fill={TEAL} /><path d={`M${d - 30} 50 Q${d} 6 ${d + 30} 50 Z`} fill={TEAL} /></g>)}
        </g>
      </Layer>
    </>
  );
};

/* prepared everything for two */
const SPrep: React.FC<P> = ({g}) => {
  const t = pop(g, gw(1, 2) - 0.1, 0.45);
  const c = pop(g, gw(1, 4) - 0.1, 0.45);
  const d = pop(g, gw(1, 7) - 0.3, 0.45);
  return (
    <Room>
      <rect x={470} y={880} width={380} height={14} rx={7} fill="#9a6a45" />
      <Towel x={540} y={894} p={t} c={BLUE} /><Towel x={670} y={894} p={pop(g, gw(1, 1) - 0.05, 0.4)} c={PURPLE} />
      <Chair x={560} p={c} /><Chair x={760} p={pop(g, gw(1, 3) - 0.05, 0.4)} />
      <rect x={600} y={1260} width={330} height={30} rx={12} fill="#9a6a45" />
      <rect x={620} y={1290} width={26} height={200} fill="#7B4F32" /><rect x={880} y={1290} width={26} height={200} fill="#7B4F32" />
      <Plate x={690} y={1250} p={d} /><Plate x={840} y={1250} p={pop(g, gw(1, 7), 0.4)} />
      <OwnerApron g={g} x={260} armR={-60} armL={50} />
      <Spark x={420} y={760} g={g} i={0} /><Spark x={950} y={1080} g={g} i={2} />
    </Room>
  );
};

/* four people walk in */
const SArrive: React.FC<P> = ({g, a}) => {
  const open = g > a + 0.3;
  const xs = [610, 730, 850, 960];
  const cols = [PURPLE, CORAL, BLUE, PYJAMA];
  return (
    <Room>
      <Door x={800} open />
      <Owner g={g} x={250} armL={40} />
      {open ? xs.map((x, i) => {
        const p = ease(prog(g, a + 0.3 + i * 0.35, a + 1.1 + i * 0.35));
        return (
          <g key={i} opacity={clamp(p * 3)}>
            <Suitcase x={mix(1150, x, p) + 70} y={FEET} c={cols[i]} />
            {i === 0 ? <Guest g={g} x={mix(1150, x, p)} s={0.9} flip walk={p > 0 && p < 1 ? 1 : 0} /> : <Person x={mix(1150, x, p)} y={FEET} s={0.9} t={g} body={cols[i]} hair={i === 1 ? 'short' : 'bun'} flip walk={p > 0 && p < 1 ? 1 : 0} />}
          </g>
        );
      }) : null}
    </Room>
  );
};

/* 2 versus 4 */
const SCount: React.FC<P> = ({g}) => {
  const xs = [570, 680, 790, 900];
  const cols = [PURPLE, CORAL, BLUE, PYJAMA];
  const big = pop(g, gw(3, 2) - 0.05, 0.4);
  return (
    <>
      <Night g={g} />
      <Layer>
        <Owner g={g} x={250} head={-6} armR={-150} waveColor="#fff" />
        <Sweat x={200} y={FEET - 660} g={g} />
        {xs.map((x, i) => <Person key={i} x={x} y={FEET} s={0.68} t={g} body={cols[i]} hair={i % 2 ? 'short' : 'bun'} flip />)}
        {xs.map((x, i) => <Num key={i} x={x} y={1010} n={i + 1} p={pop(g, gw(3, 1) + i * 0.14, 0.3)} />)}
        <g transform={`translate(540 760) scale(${pop(g, gw(3, 0) - 0.05, 0.4)})`}>
          <rect x={-190} y={-70} width={380} height={140} rx={40} fill="#fff" />
          <Txt x={0} y={22} size={64}>حجز: 2</Txt>
          <path d="M-190 -70 L190 70" stroke={RED} strokeWidth={12} strokeLinecap="round" />
        </g>
      </Layer>
      <Bubble x={640} y={1140} w={300} p={big} bg={RED} color="#fff" size={84}>4</Bubble>
    </>
  );
};

const RowX: React.FC<{g: number; y: number; at: number; label: string}> = ({g, y, at, label}) => (
  <g transform={`translate(540 ${y}) scale(${pop(g, at, 0.45)})`} opacity={clamp(pop(g, at, 0.45))}>
    <rect x={-320} y={-62} width={640} height={124} rx={34} fill="#FDECEA" />
    <text x={270} y={18} textAnchor="start" direction="rtl" fontFamily={FONT} fontWeight={800} fontSize={48} fill={INK}>{label}</text>
    <Badge x={-245} y={0} p={pop(g, at + 0.35, 0.35)} ok={false} />
  </g>
);

/* the listing says nothing about group size */
const SRule: React.FC<P> = ({g, a}) => (
  <>
    <Day />
    <Layer>
      <Sheet g={g} a={a} title="الإعلان" h={450} />
      <RowX g={g} y={710} at={gw(4, 6) - 0.05} label="قواعد البيت" />
      <RowX g={g} y={855} at={gw(4, 9) - 0.1} label="عدد الضيوف" />
      <Owner g={g} x={290} s={0.8} armR={-100} />
      <Guest g={g} x={780} s={0.8} flip />
    </Layer>
  </>
);

/* two towels for four */
const STowel: React.FC<P> = ({g}) => {
  const xs = [700, 790, 880, 960];
  const cols = [PURPLE, CORAL, BLUE, PYJAMA];
  return (
    <Room>
      <rect x={300} y={840} width={300} height={14} rx={7} fill="#9a6a45" />
      <Towel x={370} y={854} p={pop(g, gw(5, 2) - 0.1, 0.4)} c={BLUE} />
      <Towel x={500} y={854} p={pop(g, gw(5, 3) - 0.05, 0.4)} c={PURPLE} />
      <OwnerApron g={g} x={250} armR={-120} />
      {xs.map((x, i) => <Person key={i} x={x} y={FEET} s={0.6} t={g} body={cols[i]} hair={i % 2 ? 'short' : 'bun'} flip />)}
      <g transform={`translate(540 1130) scale(${pop(g, gw(5, 5) - 0.05, 0.45)})`}>
        <rect x={-290} y={-70} width={580} height={130} rx={40} fill={GOLD} />
        <Txt x={0} y={22} size={60}>2 مناشف / 4 ناس</Txt>
      </g>
    </Room>
  );
};

/* "we'll take turns" */
const SSwap: React.FC<P> = ({g}) => {
  const rot = g * 140;
  return (
    <Room>
      <Owner g={g} x={250} head={6} />
      <Guest g={g} x={760} flip />
      <g transform={`translate(520 950)`}>
        <g transform={`rotate(${rot})`}>
          <path d="M-100 0 A100 100 0 0 1 90 -45" fill="none" stroke={TEAL} strokeWidth={22} strokeLinecap="round" />
          <path d="M60 -80 L100 -40 L45 -20 Z" fill={TEAL} />
          <path d="M100 0 A100 100 0 0 1 -90 45" fill="none" stroke={CORAL} strokeWidth={22} strokeLinecap="round" />
          <path d="M-60 80 L-100 40 L-45 20 Z" fill={CORAL} />
        </g>
        <Towel x={0} y={-60} p={0.7} c={BLUE} />
      </g>
    </Room>
  );
};

/* where do I sleep */
const SSleep: React.FC<P> = ({g, a}) => (
  <>
    <Night g={g} />
    <Layer>
      <Owner g={g} x={290} head={14} lean={-4} armR={-150} waveColor="#fff" />
      <rect x={560} y={1300} width={380} height={140} rx={34} fill="#7C6CF2" />
      <rect x={560} y={1220} width={380} height={110} rx={34} fill="#6a5ce0" />
      <rect x={580} y={1440} width={26} height={50} fill={INK} /><rect x={900} y={1440} width={26} height={50} fill={INK} />
      <g transform={`translate(740 900) scale(${pop(g, a + 0.5, 0.5) * (1 + Math.sin(g * 6) * 0.05)})`}>
        <text textAnchor="middle" y={150} fontFamily={FONT} fontWeight={800} fontSize={420} fill={GOLD}>؟</text>
      </g>
    </Layer>
  </>
);

/* the fix: write the rules in the listing */
const SPlan: React.FC<P> = ({g, a}) => (
  <>
    <Day />
    <Layer>
      <Sheet g={g} a={a} title="فالإعلان" h={590} />
      <Row g={g} y={710} at={gw(8, 5) - 0.05} label="عدد الضيوف" />
      <Row g={g} y={855} at={gw(8, 9) - 0.05} label="الضيوف الزايدين" />
      <Row g={g} y={1000} at={gw(8, 11) - 0.05} label="وقت الوصول" />
      <Presenter g={g} x={300} s={0.7} phone armR={-80} />
      <Owner g={g} x={720} s={0.7} flip />
    </Layer>
  </>
);

const SListing: React.FC<P> = ({g, a}) => (
  <>
    <Day />
    <Layer>
      <Sheet g={g} a={a} title="Airbnb SEO" h={590} />
      <Row g={g} y={710} at={gw(8, 16) - 0.05} label="عنوان واضح" />
      <Row g={g} y={855} at={gw(8, 18) - 0.05} label="تصاور مزيانين" />
      <Row g={g} y={1000} at={gw(8, 20) - 0.05} label="وصف مكتوب" />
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
  const rise = ease(prog(g, gw(8, 24) - 0.1, gw(8, 24) + 0.8));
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
  const pick = pop(g, gw(8, 29), 0.45);
  const guests = [{x: 600, c: PURPLE, h: 'bun' as const}, {x: 750, c: CORAL, h: 'short' as const}, {x: 895, c: BLUE, h: 'bun' as const}];
  return (
    <>
      <Day />
      <Layer>
        <Owner g={g} x={270} s={0.95} armR={-85} />
        {guests.map((q, i) => {
          const p = ease(prog(g, gw(8, 27) + i * 0.2 - 0.1, gw(8, 27) + i * 0.2 + 0.7));
          return <Person key={i} x={mix(1300, q.x, p)} y={FEET} s={0.7} t={g} body={q.c} hair={q.h} flip walk={p > 0 && p < 1 ? 1 : 0} />;
        })}
        {guests.map((q, i) => <Card key={i} x={q.x === 600 ? 310 : q.x === 750 ? 540 : 770} y={700 + (i % 2) * 190} rot={(i - 1) * 5} s={0.8 * pop(g, gw(8, 27) + i * 0.2, 0.45)} color={q.c} />)}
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

const VIEWS: Record<string, React.FC<P>> = {door0: SDoor0, prep: SPrep, arrive: SArrive, count: SCount, rule: SRule, towel: STowel, swap: SSwap, sleep: SSleep, plan: SPlan, listing: SListing, search: SSearch, choose: SChoose, cta: SCta};

export const BadCount: React.FC = () => {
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
        <div style={{width: `${(f / BAD_FRAMES) * 100}%`, height: '100%', borderRadius: 10, background: CORAL}} />
      </div>
    </AbsoluteFill>
  );
};
