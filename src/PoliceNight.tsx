import React, {useEffect, useState} from 'react';
import {AbsoluteFill, cancelRender, continueRender, delayRender, staticFile, useCurrentFrame} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {FPS, SAFE_LEFT, SAFE_WIDTH} from './config';
import timing from './policenight/timing.json';
import wordsJson from './policenight/words.json';
import {Layer, Person, clamp, ease, mix, pop, prog} from './cafe/art';

/* PoliceNight: police at the door at night -> the neighbour filmed it -> they only returned the guest's wallet -> SEO link.
   Faceless avatars, 4 voices (owner / guest / presenter / neighbour). Silent composition:
   voice + sfx are muxed by scripts/police_render.sh. */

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
export const POLICE_FRAMES = Math.round(timing.total * FPS);

const SCENES = [
  {id: 'knock', a: 0, dark: true},
  {id: 'shock', a: O[1] - 0.15, dark: true},
  {id: 'film', a: O[2] - 0.15, dark: true},
  {id: 'run', a: O[3] - 0.15, dark: true},
  {id: 'door', a: O[4] - 0.4, dark: false},
  {id: 'wallet', a: O[5] - 0.2, dark: false},
  {id: 'station', a: O[6] - 0.15, dark: false},
  {id: 'del', a: O[7] - 0.15, dark: false},
  {id: 'tired', a: O[8] - 0.15, dark: true},
  {id: 'search', a: O[9] - 0.15, dark: false},
  {id: 'tips', a: gw(9, 10) - 0.1, dark: false},
  {id: 'choose', a: gw(9, 17) - 0.1, dark: false},
  {id: 'cta', a: gw(9, 24) - 0.1, dark: true},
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
const KEY = ['البوليس', 'للحومة', 'سمعتي', 'والو', 'البزطام', 'فالطاكسي', 'الكوميسارية', 'نمسحو', 'خايفة', 'الإعلان', 'Airbnb', 'كتختاري', 'الرابط', 'فالبيو'];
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
const Owner = char(0, PYJAMA, 'bun', {legs: PYJAMA});
const OwnerDay = char(0, TEAL, 'bun');
const Guest = char(1, PURPLE, 'bun');
const Presenter = char(2, GOLD, 'short');
const Neighbour = char(3, CORAL, 'bun', {apron: INK});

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

/* police officer: faceless, uniform + cap, friendly. Never speaks. */
const Officer: React.FC<{g: number; x: number; s?: number; flip?: boolean; armR?: number}> = ({g, x, s = 1, flip, armR = -8}) => (
  <>
    <Person x={x} y={FEET} s={s} t={g} body={NAVY2} legs="#0d1830" hair="short" flip={flip} armR={armR} />
    <g transform={`translate(${x} ${FEET - (430 + 86) * s - Math.sin(g * 2.2) * 3 * s}) scale(${s})`}>
      <path d="M-82 -52 Q-84 -120 0 -120 Q84 -120 82 -52 Z" fill={NAVY2} />
      <rect x={-86} y={-62} width={172} height={22} rx={11} fill="#0d1830" />
      <circle cy={-86} r={15} fill={GOLD} />
    </g>
    <circle cx={x + (flip ? -26 : 26) * s} cy={FEET - 360 * s} r={15 * s} fill={GOLD} />
  </>
);

const Door: React.FC<{x: number; open?: boolean}> = ({x, open}) => (
  <g>
    <rect x={x - 135} y={640} width={270} height={850} rx={22} fill="#7B4F32" />
    <rect x={x - 112} y={664} width={224} height={826} fill={open ? '#FFD98A' : '#9a6a45'} />
    {open ? null : <circle cx={x + 76} cy={1100} r={15} fill={GOLD} />}
  </g>
);

const Beacon: React.FC<{g: number}> = ({g}) => {
  const r = Math.floor(g * 4) % 2 === 0;
  return (
    <AbsoluteFill style={{background: `radial-gradient(circle at ${r ? 12 : 88}% 62%, ${r ? 'rgba(235,60,60,.45)' : 'rgba(50,120,255,.45)'}, transparent 55%)`}} />
  );
};

const PoliceCar: React.FC<{x: number; y: number; g: number; s?: number}> = ({x, y, g, s = 1}) => {
  const r = Math.floor(g * 4) % 2 === 0;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-52} y={-190} width={50} height={30} rx={10} fill={r ? '#ff4d4d' : '#7a2a2a'} />
      <rect x={2} y={-190} width={50} height={30} rx={10} fill={r ? '#24406f' : '#4d8dff'} />
      <path d="M-120 -90 L-80 -162 H80 L124 -90 Z" fill="#fff" />
      <path d="M-88 -96 L-64 -142 H-8 V-96 Z M8 -96 V-142 H66 L92 -96 Z" fill="#9fc6ea" />
      <rect x={-180} y={-100} width={360} height={90} rx={36} fill="#fff" />
      <rect x={-180} y={-66} width={360} height={28} fill={BLUE} />
      {[-105, 105].map((d) => <g key={d}><circle cx={d} cy={-8} r={38} fill="#10141f" /><circle cx={d} cy={-8} r={15} fill="#c9ccd8" /></g>)}
    </g>
  );
};

const Clock: React.FC<{y: number; g: number; text: string}> = ({y, g, text}) => (
  <div style={{position: 'absolute', left: 340, top: y, width: 400, padding: '2px 0 8px', borderRadius: 40, background: '#071021', border: `7px solid ${RED}`, textAlign: 'center', fontFamily: FONT, fontWeight: 800, fontSize: 110, color: '#ff6a5c', direction: 'ltr', transform: `scale(${1 + 0.03 * Math.max(0, Math.sin(g * 9))})`}}>{text}</div>
);

type P = {g: number; a: number};

/* hook: police car + officer at her door, the neighbour calls */
const SKnock: React.FC<P> = ({g}) => {
  const knock = Math.max(0, Math.sin(g * 13));
  return (
    <>
      <Night g={g} floor="#152b3c" />
      <Layer>
        <rect x={150} y={520} width={780} height={970} rx={50} fill="#1c3558" />
        {[0, 1, 2].map((i) => <rect key={i} x={230 + i * 250} y={600} width={120} height={150} rx={14} fill={i === 2 ? GOLD : '#27446b'} />)}
        <Door x={650} />
        <Officer g={g} x={500} s={1.0} armR={-112 - 22 * knock} />
        <PoliceCar x={290} y={1600} g={g} s={1.05} />
      </Layer>
      <Beacon g={g} />
      <Bubble x={540} y={430} w={660} p={Math.max(0.92, pop(g, 0, 0.3))} bg={RED} color="#fff" size={62}>البوليس حدا دارك!</Bubble>
    </>
  );
};

const SShock: React.FC<P> = ({g, a}) => (
  <>
    <Night g={g} />
    <Layer>
      <rect x={150} y={1130} width={90} height={360} rx={30} fill="#7B4F32" />
      <Owner g={g} x={430} y={1560} s={0.98} phone armR={-150} armL={g > a + 1.8 ? 130 + Math.sin(g * 12) * 20 : 8} waveColor="#fff" />
      <rect x={200} y={1300} width={620} height={190} rx={50} fill={TEAL} />
      <rect x={200} y={1300} width={620} height={46} rx={23} fill="#fff" opacity={0.85} />
      <Sweat x={380} y={880} g={g} />
    </Layer>
    <Clock y={500} g={g} text="02:00" />
    <Bubble x={720} y={760} w={380} p={pop(g, gw(1, 0), 0.4)} bg={GOLD} size={66}>البوليس؟!</Bubble>
    <Bubble x={720} y={940} w={420} p={pop(g, gw(1, 3) - 0.05, 0.4)} size={48}>شنو دارو؟</Bubble>
  </>
);

/* the neighbour at her window, filming everything */
const SFilm: React.FC<P> = ({g}) => {
  const send = ease(prog(g, gw(2, 7) - 0.05, gw(2, 7) + 0.7));
  return (
    <>
      <Night g={g} floor="#10333a" />
      <Layer>
        <rect x={150} y={640} width={440} height={620} rx={36} fill="#7B4F32" />
        <rect x={176} y={666} width={388} height={568} rx={22} fill="#FFE3A3" />
        <svg x={176} y={666} width={388} height={568} viewBox="176 666 388 568">
          <Neighbour g={g} x={330} y={1480} s={1.05} phone armR={-98 + Math.sin(g * 5) * 4} />
        </svg>
        <rect x={130} y={1234} width={480} height={44} rx={16} fill="#9a6a45" />
        <PoliceCar x={760} y={1490} g={g} s={0.75} />
        <circle cx={220} cy={716} r={18} fill={RED} opacity={Math.floor(g * 2) % 2 ? 0.3 : 1} />
        <text x={252} y={730} fontFamily={FONT} fontWeight={800} fontSize={40} fill={INK} direction="ltr">REC</text>
        {send > 0 ? [0, 1, 2].map((i) => {
          const p = ease(prog(g, gw(2, 7) + i * 0.18, gw(2, 7) + 0.7 + i * 0.18));
          return (
            <g key={i} transform={`translate(${mix(500, 790, p)} ${mix(900, 740 + i * 170, p)}) scale(${0.4 + 0.6 * p})`} opacity={clamp(p * 3)}>
              <rect x={-110} y={-65} width={220} height={130} rx={24} fill="#fff" />
              <rect x={-92} y={-48} width={184} height={96} rx={14} fill="#14284a" />
              <path d="M-18 -24 L28 0 L-18 24 Z" fill="#fff" />
            </g>
          );
        }) : null}
      </Layer>
      <Beacon g={g} />
      <Bubble x={540} y={490} w={520} p={pop(g, gw(2, 8) - 0.05, 0.4)} bg="#2fbf71" color="#fff" size={52}>كروب: الحومة</Bubble>
    </>
  );
};

const SRun: React.FC<P> = ({g, a}) => {
  const x = mix(280, 620, ease(prog(g, a, O[4] - 0.2)));
  const scroll = (g - a) * 520;
  return (
    <>
      <Night g={g} floor="#152b3c" />
      <Layer>
        {Array.from({length: 7}).map((_, i) => {
          const bx = ((((i * 260 - scroll * 0.55) % 1820) + 1820) % 1820) - 280;
          const h = 360 + (i % 3) * 110;
          return (
            <g key={i}>
              <rect x={bx} y={FEET - h} width={200} height={h} rx={16} fill="#1c3558" />
              {[0, 1, 2, 3].map((j) => <rect key={j} x={bx + 36 + (j % 2) * 84} y={FEET - h + 50 + Math.floor(j / 2) * 100} width={44} height={56} rx={8} fill={(i + j) % 4 ? '#27446b' : GOLD} />)}
            </g>
          );
        })}
        {Array.from({length: 8}).map((_, i) => <rect key={i} x={((((i * 200 - scroll) % 1600) + 1600) % 1600) - 200} y={1600} width={100} height={16} rx={8} fill="#fff" opacity={0.3} />)}
        {[0, 1, 2].map((i) => <path key={i} d={`M${x - 190 - i * 20} ${1130 + i * 100} h${90 + ((i * 40 + g * 200) % 60)}`} stroke="#fff" strokeWidth={10} strokeLinecap="round" opacity={0.45} />)}
        <Owner g={g * 1.4} x={x} walk={1} lean={10} waveColor="transparent" />
        {speaking(g, 0) ? <Waves x={x + 76} y={FEET - 520} g={g} color="#fff" /> : null}
        <Sweat x={x - 60} y={FEET - 660} g={g} />
      </Layer>
      <Bubble x={540} y={640} w={440} p={pop(g, gw(3, 3) - 0.05, 0.4)} bg={RED} color="#fff" size={66}>سمعتي!</Bubble>
    </>
  );
};

const SDoor: React.FC<P> = ({g, a}) => {
  const inP = ease(prog(g, a, a + 0.6));
  const up = g > gw(4, 4) - 0.1;
  return (
    <>
      <Room>
        <Door x={800} open />
        <Officer g={g} x={780} s={1.02} flip />
        <Owner g={g} x={mix(-80, 330, inP)} walk={inP < 1 ? 1 : 0} armL={up ? 142 + Math.sin(g * 13) * 8 : undefined} armR={up ? -142 - Math.sin(g * 13) * 8 : undefined} />
        <Sweat x={270} y={FEET - 690} g={g} />
      </Room>
      <Beacon g={g} />
      <Bubble x={420} y={560} w={540} p={pop(g, gw(4, 4) - 0.05, 0.4)} size={56}>ما فخباري والو!</Bubble>
    </>
  );
};

const Wallet: React.FC<{x: number; y: number; s: number}> = ({x, y, s}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} opacity={clamp(s)}>
    <rect x={-110} y={-78} width={220} height={156} rx={26} fill="#8a5a36" />
    <path d="M-110 -34 H110" stroke="#6b4328" strokeWidth={10} />
    <rect x={36} y={-24} width={92} height={62} rx={20} fill="#6b4328" />
    <circle cx={66} cy={7} r={13} fill={GOLD} />
  </g>
);

const SWallet: React.FC<P> = ({g}) => {
  const w = pop(g, gw(5, 4) - 0.05, 0.5);
  const back = ease(prog(g, gw(5, 6) - 0.05, gw(5, 6) + 0.8));
  const taxi = pop(g, gw(5, 5) - 0.05, 0.45);
  return (
    <>
      <Room>
        <Owner g={g} x={250} s={0.95} />
        <Guest g={g} x={560} s={0.95} armR={-30 - 70 * back} />
        <Officer g={g} x={820} s={1.0} flip armR={-85 * back} />
        <Wallet x={mix(760, 650, back)} y={1130} s={0.6 * back} />
        <circle cx={410} cy={730} r={140} fill="#fff" opacity={clamp(w)} />
        <Wallet x={410} y={730} s={w} />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <path key={i} d="M0 -166 V-196" stroke={GOLD} strokeWidth={13} strokeLinecap="round" transform={`translate(410 730) rotate(${i * 45 + g * 40})`} opacity={clamp(w)} />)}
        <g transform={`translate(780 740) scale(${taxi})`} opacity={clamp(taxi)}>
          <circle r={118} fill="#fff" />
          <path d="M-52 -4 L-32 -48 H32 L52 -4 Z M-80 -8 H80 V42 H-80 Z" fill={GOLD} />
          <rect x={-22} y={-70} width={44} height={20} rx={6} fill={INK} />
          <circle cx={-46} cy={46} r={18} fill={INK} /><circle cx={46} cy={46} r={18} fill={INK} />
        </g>
      </Room>
    </>
  );
};

const SStation: React.FC<P> = ({g}) => {
  const th = pop(g, gw(6, 3) - 0.1, 0.5);
  return (
    <>
      <Room>
        <OwnerDay g={g} x={290} s={1.05} armL={g < gw(6, 1) ? 130 : undefined} head={4} />
        <Officer g={g} x={820} s={0.8} flip armR={-70} />
        <Wallet x={745} y={1220} s={0.55} />
        <g opacity={clamp(th)}>
          <circle cx={390} cy={880} r={20} fill="#fff" /><circle cx={440} cy={830} r={30} fill="#fff" />
          <g transform={`translate(620 650) scale(${th}) translate(-620 -650)`}>
            <ellipse cx={620} cy={650} rx={270} ry={190} fill="#fff" />
            <rect x={510} y={610} width={220} height={160} fill="#dbe6f4" />
            <path d="M490 615 L620 530 L750 615 Z" fill={NAVY2} />
            {[0, 1, 2].map((i) => <rect key={i} x={534 + i * 62} y={640} width={44} height={50} rx={8} fill={BLUE} />)}
            <rect x={596} y={712} width={48} height={58} rx={8} fill={NAVY2} />
          </g>
        </g>
      </Room>
      <Bubble x={620} y={900} w={420} p={pop(g, gw(6, 6) - 0.05, 0.4)} bg={RED} color="#fff" size={56}>الكوميسارية!</Bubble>
    </>
  );
};

const SDelete: React.FC<P> = ({g, a}) => {
  const p = pop(g, a + 0.1, 0.5);
  const ask = pop(g, gw(7, 3) - 0.05, 0.4);
  return (
    <>
      <Room>
        <Neighbour g={g} x={300} s={1.0} phone armR={-75} head={10} />
        <g transform={`translate(700 880) scale(${p}) translate(-700 -880)`} opacity={clamp(p)}>
          <rect x={500} y={520} width={400} height={720} rx={60} fill={INK} />
          <rect x={524} y={566} width={352} height={628} rx={30} fill="#14284a" />
          <svg x={524} y={566} width={352} height={440} viewBox="150 780 600 750">
            <PoliceCar x={330} y={1500} g={g} s={1.1} />
            <Officer g={g} x={600} s={1.0} />
          </svg>
          <path d="M660 740 L752 794 L660 848 Z" fill="#fff" opacity={0.9} />
          <rect x={570} y={1040} width={260} height={100} rx={50} fill={RED} />
          <path d="M672 1068 H728 M682 1068 V1056 H718 V1068 M680 1068 L686 1116 H714 L720 1068" fill="none" stroke="#fff" strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
        </g>
        <circle cx={700} cy={1090} r={70 + Math.sin(g * 9) * 8} fill="none" stroke={GOLD} strokeWidth={14} opacity={clamp(ask)} />
      </Room>
    </>
  );
};

const Card: React.FC<{x: number; y: number; rot: number; s: number; color: string}> = ({x, y, rot, s, color}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`} opacity={clamp(s)}>
    <rect x={-160} y={-70} width={320} height={140} rx={26} fill="#fff" />
    <circle cx={-105} cy={0} r={34} fill={color} />
    <rect x={-52} y={-30} width={130} height={16} rx={8} fill="#c4d6d3" />
    <rect x={-52} y={4} width={90} height={14} rx={7} fill="#dde9e7" />
    <Badge x={122} y={0} p={0.85} ok />
  </g>
);

const STired: React.FC<P> = ({g}) => (
  <>
    <Night g={g} />
    <Layer>
      <OwnerDay g={g} x={300} head={16} lean={-4} waveColor="#fff" />
      <Card x={690} y={740} rot={-4} s={pop(g, gw(8, 2) - 0.05, 0.45)} color={PURPLE} />
      <g transform={`translate(690 960) scale(${pop(g, gw(8, 3) - 0.05, 0.4)})`}>
        <circle r={62} fill={GOLD} />
        <text x={0} y={26} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={72} fill={INK}>1</text>
      </g>
      <g transform={`translate(690 1300) scale(${pop(g, gw(8, 7) - 0.05, 0.5)})`}>
        <path d="M-130 -20 L0 -130 L130 -20 H100 V110 H-100 V-20 Z" fill="#27446b" stroke="#fff" strokeWidth={10} strokeLinejoin="round" />
        <rect x={-30} y={30} width={60} height={80} rx={10} fill="#0a1428" />
      </g>
      {g > gw(8, 8) ? <Sweat x={240} y={FEET - 660} g={g} /> : null}
    </Layer>
  </>
);

const SListingTips: React.FC<P> = ({g, a}) => {
  const row = (y: number, at: number, label: string) => (
    <g transform={`translate(540 ${y}) scale(${pop(g, at, 0.45)})`} opacity={clamp(pop(g, at, 0.45))}>
      <rect x={-300} y={-62} width={600} height={124} rx={34} fill={MINT} />
      <text x={250} y={18} textAnchor="start" direction="rtl" fontFamily={FONT} fontWeight={800} fontSize={48} fill={INK}>{label}</text>
      <Badge x={-225} y={0} p={pop(g, at + 0.35, 0.35)} ok />
    </g>
  );
  return (
    <>
      <Day />
      <Layer>
        <g transform={`translate(540 800) scale(${pop(g, a + 0.1, 0.5)}) translate(-540 -800)`}>
          <rect x={180} y={500} width={720} height={590} rx={50} fill="#000" opacity={0.12} transform="translate(0 12)" />
          <rect x={180} y={500} width={720} height={590} rx={50} fill="#fff" />
          <text x={540} y={600} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={66} fill={CORAL}>الإعلان ديالك</text>
        </g>
        {row(710, gw(9, 10) - 0.05, 'عنوان واضح')}
        {row(855, gw(9, 12) - 0.05, 'تصاور مزيانين')}
        {row(1000, gw(9, 14) - 0.05, 'قواعد الدار')}
        <Presenter g={g} x={300} s={0.7} phone armR={-80} />
        <OwnerDay g={g} x={720} s={0.7} flip />
      </Layer>
    </>
  );
};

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
  const rise = ease(prog(g, gw(9, 6) - 0.1, gw(9, 6) + 0.8));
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
  const pick = pop(g, gw(9, 20), 0.45);
  const guests = [{x: 600, c: PURPLE, h: 'bun' as const}, {x: 750, c: CORAL, h: 'short' as const}, {x: 895, c: BLUE, h: 'bun' as const}];
  return (
    <>
      <Day />
      <Layer>
        <OwnerDay g={g} x={270} s={0.95} armR={-85} />
        {guests.map((q, i) => {
          const p = ease(prog(g, gw(9, 18) + i * 0.2 - 0.1, gw(9, 18) + i * 0.2 + 0.7));
          return <Person key={i} x={mix(1300, q.x, p)} y={FEET} s={0.7} t={g} body={q.c} hair={q.h} flip walk={p > 0 && p < 1 ? 1 : 0} />;
        })}
        {guests.map((q, i) => <Card key={i} x={q.x === 600 ? 310 : q.x === 750 ? 540 : 770} y={700 + (i % 2) * 190} rot={(i - 1) * 5} s={0.8 * pop(g, gw(9, 18) + i * 0.2, 0.45)} color={q.c} />)}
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
        <OwnerDay g={g} x={720} flip armR={-150 + Math.sin(g * 9) * 18} />
      </Layer>
      <div style={{position: 'absolute', left: 150, top: 680, width: 780, height: 170, borderRadius: 90, background: '#fff', transform: `scale(${p * pulse})`, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 26, direction: 'rtl', fontFamily: FONT, fontWeight: 800, fontSize: 84, color: INK, boxShadow: '0 0 0 14px rgba(255,107,90,.25), 0 30px 70px rgba(0,0,0,.4)'}}>
        <svg width={86} height={86} viewBox="0 0 86 86"><path d="M36 50 L50 36 M30 40 L22 48 A14 14 0 0 0 42 68 L50 60 M56 46 L64 38 A14 14 0 0 0 44 18 L36 26" fill="none" stroke={CORAL} strokeWidth={9} strokeLinecap="round" /></svg>
        <span>الرابط <span style={{color: CORAL}}>فالبيو</span></span>
      </div>
    </>
  );
};

const VIEWS: Record<string, React.FC<P>> = {knock: SKnock, shock: SShock, film: SFilm, run: SRun, door: SDoor, wallet: SWallet, station: SStation, del: SDelete, tired: STired, tips: SListingTips, search: SSearch, choose: SChoose, cta: SCta};

export const PoliceNight: React.FC = () => {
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
        <div style={{width: `${(f / POLICE_FRAMES) * 100}%`, height: '100%', borderRadius: 10, background: CORAL}} />
      </div>
    </AbsoluteFill>
  );
};
