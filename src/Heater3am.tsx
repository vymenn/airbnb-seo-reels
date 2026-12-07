import React, {useEffect, useState} from 'react';
import {AbsoluteFill, cancelRender, continueRender, delayRender, staticFile, useCurrentFrame} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {FPS, SAFE_LEFT, SAFE_WIDTH} from './config';
import timing from './heater3am/timing.json';
import wordsJson from './heater3am/words.json';
import {Layer, Person, clamp, ease, mix, pop, prog} from './cafe/art';

/* Heater3am: 3am call -> panic run -> "how do I switch on the water heater?" -> SEO link.
   Faceless avatars, 4 voices (owner / guest / presenter / concierge). Silent composition:
   voice + sfx are muxed by scripts/heater_render.sh. */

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

type Word = {w: string; s: number; e: number; spk: number; take: number; i: number};
const WD = wordsJson as Word[];
const gw = (take: number, i: number) => WD.find((x) => x.take === take && x.i === i)!.s;
const O = timing.offsets;
export const HEATER_FRAMES = Math.round(timing.total * FPS);

const CLICK = gw(4, 6) + 0.75; // owner presses the button

const SCENES = [
  {id: 'ring', a: 0, dark: true},
  {id: 'call', a: O[1] - 0.15, dark: true},
  {id: 'run', a: O[2] - 0.15, dark: true},
  {id: 'door', a: O[3] - 0.45, dark: false},
  {id: 'button', a: O[4] - 0.15, dark: false},
  {id: 'wifi', a: O[5] - 0.15, dark: false},
  {id: 'tired', a: O[6] - 0.1, dark: true},
  {id: 'manual', a: O[7] - 0.15, dark: false},
  {id: 'search', a: gw(7, 5) - 0.05, dark: false},
  {id: 'choose', a: gw(7, 14) - 0.05, dark: false},
  {id: 'cta', a: gw(7, 21) - 0.1, dark: true},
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
const KEY = ['تلاتة', 'دابا', 'العافية', 'فايض', 'حفلة', 'السخان', 'بالبيجامة', 'بوطونة', 'الويفي', 'خاوية', 'الإعلان', 'Airbnb', 'كتختاري', 'الرابط', 'فالبيو'];
const norm = (s: string) => s.replace(/[،.؟!…:?]/g, '');

const Caption: React.FC<{g: number; dark: boolean}> = ({g, dark}) => {
  let cur: Word[] | null = GROUPS[0];
  for (const grp of GROUPS) if (grp[0].s - 0.06 <= g) cur = grp;
  if (!cur || g > cur[cur.length - 1].e + 0.7) return null;
  return (
    <div style={{position: 'absolute', left: SAFE_LEFT, width: SAFE_WIDTH, top: 232, direction: 'rtl', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', columnGap: 20, fontFamily: FONT, fontWeight: 800, fontSize: 76, lineHeight: 1.38}}>
      {cur.map((w, i) => {
        // the first phrase is readable from frame 0 (hook)
        const p = w.take === 0 && w.i < 3 ? 1 : pop(g, w.s - 0.06, 0.28);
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
const Concierge = char(3, BLUE, 'bun', {apron: INK});

/* thick blanket wrapped around the guest, from the shoulders to below the knees */
const Blanket: React.FC<{x: number; g: number; shiver: number}> = ({x, g, shiver}) => (
  <g transform={`translate(${x + Math.sin(g * 38) * 4 * shiver} ${FEET})`}>
    <path d="M-96 -408 Q0 -448 96 -408 L128 -70 Q0 -38 -128 -70 Z" fill={CORAL} />
    <path d="M0 -430 L-14 -54" stroke="#fff" strokeWidth={8} opacity={0.5} />
    <path d="M-108 -300 H108 M-116 -200 H116" stroke="#fff" strokeWidth={12} opacity={0.35} />
  </g>
);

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

const Heater: React.FC<{x: number; y: number; s?: number; on?: number}> = ({x, y, s = 1, on = 0}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-40 190 V280 M40 190 V280" stroke="#b9c6c6" strokeWidth={16} />
    <rect x={-120} y={-200} width={240} height={400} rx={70} fill="#000" opacity={0.12} transform="translate(0 12)" />
    <rect x={-120} y={-200} width={240} height={400} rx={70} fill="#fff" stroke="#c9d6d6" strokeWidth={6} />
    <rect x={-70} y={-130} width={140} height={20} rx={10} fill="#dde9e7" />
    <circle cx={0} cy={20} r={48} fill={on > 0.5 ? TEAL : '#c4d0d0'} />
    <path d="M0 -4 V18 M-17 4 A24 24 0 1 0 17 4" fill="none" stroke="#fff" strokeWidth={8} strokeLinecap="round" />
    <circle cx={0} cy={128} r={14} fill={on > 0.5 ? '#5BE08A' : RED} />
  </g>
);

const Clock3: React.FC<{y: number; g: number}> = ({y, g}) => (
  <div style={{position: 'absolute', left: 300, top: y, width: 480, padding: '6px 0 14px', borderRadius: 50, background: '#071021', border: `8px solid ${RED}`, textAlign: 'center', fontFamily: FONT, fontWeight: 800, fontSize: 150, color: '#ff6a5c', direction: 'ltr', transform: `scale(${1 + 0.03 * Math.max(0, Math.sin(g * 9))})`}}>
    03<span style={{opacity: Math.floor(g * 2) % 2 ? 0.25 : 1}}>:</span>00
  </div>
);

/* ---------- scenes ---------- */
type P = {g: number; a: number};

const SRing: React.FC<P> = ({g}) => {
  const up = ease(prog(g, 0.55, 1.15));
  const buzz = g < 2.2 ? Math.sin(g * 70) * 9 : 0;
  return (
    <>
      <Night g={g} />
      <Layer>
        {/* bed */}
        <rect x={150} y={1130} width={90} height={360} rx={30} fill="#7B4F32" />
        <g transform={`translate(430 1330) rotate(${mix(-82, 0, up)})`}>
          <g transform="translate(-430 -1330)">
            <Owner g={g} x={430} y={1560} s={0.95} armR={-8 - 140 * ease(prog(g, 1.1, 1.5))} waveColor="#fff" head={mix(0, 6, up)} />
          </g>
        </g>
        <rect x={200} y={1300} width={620} height={190} rx={50} fill={TEAL} />
        <rect x={200} y={1300} width={620} height={46} rx={23} fill="#fff" opacity={0.85} />
        {/* phone on the night table */}
        <rect x={850} y={1330} width={110} height={160} rx={12} fill="#7B4F32" />
        <g transform={`translate(${885 + buzz} 1240) rotate(${buzz * 1.3})`}>
          <rect x={-46} y={-86} width={92} height={172} rx={18} fill="#0b0f1e" stroke="#fff" strokeWidth={6} />
          <circle r={26} fill="#5BE08A" />
        </g>
        <Waves x={935} y={1180} g={g} color={GOLD} />
        {up > 0.8 ? <Sweat x={375} y={870} g={g} /> : null}
      </Layer>
      <Clock3 y={520} g={g} />
      <Bubble x={640} y={820} w={520} p={pop(g, gw(0, 5) - 0.1, 0.45)} bg={GOLD}>الكونسيرج كتعيط</Bubble>
    </>
  );
};

const SCall: React.FC<P> = ({g, a}) => {
  const urgent = g > gw(1, 2) - 0.05;
  return (
    <>
      <Night g={g} floor="#10333a" />
      <Layer>
        <rect x={150} y={560} width={780} height={930} rx={60} fill="#1d4a57" />
        <rect x={190} y={760} width={250} height={730} rx={20} fill="#7B4F32" />
        <circle cx={405} cy={1130} r={14} fill={GOLD} />
        <Concierge g={g} x={640} s={1.2} phone armR={-150 + Math.sin(g * 12) * 6} armL={urgent ? 120 + Math.sin(g * 15) * 30 : 8} waveColor="#fff" />
        <Sweat x={585} y={700} g={g} />
      </Layer>
      <Bubble x={540} y={520} w={560} p={pop(g, a, 0.35)} bg={INK} color="#fff" size={44}>مكالمة · الكونسيرج</Bubble>
      <Bubble x={360} y={680} w={400} p={pop(g, gw(1, 3) - 0.1, 0.4)} bg={RED} color="#fff" size={82}>أجي دابا!</Bubble>
    </>
  );
};

const Flame: React.FC = () => (
  <g>
    <path d="M0 -80 Q60 -10 44 36 Q32 76 0 76 Q-44 76 -48 30 Q-50 -4 -20 -30 Q-18 0 0 4 Q-14 -40 0 -80 Z" fill={CORAL} />
    <path d="M0 0 Q28 34 18 56 Q8 72 -8 68 Q-28 56 -14 30 Z" fill={GOLD} />
  </g>
);
const Flood: React.FC = () => (
  <g>
    <path d="M0 -74 Q56 4 44 36 Q30 70 0 70 Q-30 70 -44 36 Q-56 4 0 -74 Z" fill="#4FB3E8" />
    <path d="M-66 62 Q-44 40 -22 62 T22 62 T66 62" fill="none" stroke="#2b8fc4" strokeWidth={12} strokeLinecap="round" />
  </g>
);
const Party: React.FC<{g: number}> = ({g}) => (
  <g>
    <path d="M0 -84 V-56" stroke={INK} strokeWidth={7} />
    <circle r={52} fill={PURPLE} />
    <path d="M-52 0 H52 M-44 -26 H44 M-44 26 H44 M0 -52 V52 M-26 -45 Q-42 0 -26 45 M26 -45 Q42 0 26 45" fill="none" stroke="#fff" strokeWidth={4} opacity={0.7} />
    {[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={Math.cos(i + g * 4) * 74} cy={Math.sin(i + g * 4) * 74} r={8} fill={[GOLD, CORAL, '#5BE08A'][i % 3]} />)}
  </g>
);

const SRun: React.FC<P> = ({g, a}) => {
  const x = mix(260, 560, ease(prog(g, a, O[3] - 0.6)));
  const scroll = (g - a) * 520;
  const items = [
    {at: gw(2, 1) - 0.05, x: 270, el: <Flame />},
    {at: gw(2, 4) - 0.05, x: 540, el: <Flood />},
    {at: gw(2, 7) - 0.05, x: 810, el: <Party g={g} />},
  ];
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
        <Owner g={g * 1.5} x={x} s={1.0} walk={1} lean={10} waveColor="transparent" />
        {speaking(g, 0) ? <Waves x={x + 76} y={FEET - 520} g={g} color="#fff" /> : null}
        <Sweat x={x - 60} y={FEET - 660} g={g} />
        {items.map((it, i) => (
          <g key={i} transform={`translate(${it.x} ${700 + Math.sin(g * 3 + i) * 10}) scale(${pop(g, it.at, 0.45)})`} opacity={clamp(pop(g, it.at, 0.45))}>
            <circle r={122} fill="#fff" />
            {it.el}
          </g>
        ))}
      </Layer>
    </>
  );
};

const SDoor: React.FC<P> = ({g, a}) => {
  const inP = ease(prog(g, a, a + 0.55));
  const sorry = g > gw(3, 0) - 0.1;
  return (
    <>
      <Room>
        <rect x={130} y={620} width={250} height={870} rx={22} fill="#7B4F32" />
        <rect x={152} y={642} width={206} height={848} fill="#14284a" />
        <Heater x={845} y={870} s={0.8} />
        <Owner g={g} x={mix(-80, 300, inP)} walk={inP < 1 ? 1 : 0} armL={inP < 1 ? undefined : 20} />
        <Concierge g={g} x={500} s={0.9} armR={-70} />
        <Guest g={g} x={760} s={0.98} flip armR={-20} armL={8} head={sorry ? 12 : 0} />
        <Blanket x={760} g={g} shiver={1} />
      </Room>
      <Bubble x={745} y={500} w={400} p={pop(g, gw(3, 7) - 0.05, 0.45)} bg={GOLD} size={72}>السخان؟</Bubble>
    </>
  );
};

const SButton: React.FC<P> = ({g}) => {
  const on = g > CLICK ? 1 : 0;
  const reach = ease(prog(g, CLICK - 0.55, CLICK - 0.05));
  const ring = pop(g, gw(4, 6) - 0.05, 0.4);
  const hx = mix(250, 640, reach);
  const hy = mix(1380, 964, reach);
  return (
    <>
      <Room>
        <Heater x={680} y={920} s={1.15} on={on} />
        <circle cx={680} cy={943} r={92 + Math.sin(g * 10) * 6} fill="none" stroke={RED} strokeWidth={14} opacity={clamp(ring) * (1 - on)} />
        <OwnerDay g={g} x={290} s={1.05} armL={g < gw(4, 1) ? 140 : undefined} armR={g < gw(4, 1) ? -140 : undefined} head={g > gw(4, 5) ? 8 : 0} />
        {/* her finger travels to the button */}
        {reach > 0 ? (
          <g>
            <path d={`M360 1090 Q430 1150 ${hx} ${hy}`} fill="none" stroke={TEAL} strokeWidth={40} strokeLinecap="round" />
            <circle cx={hx} cy={hy} r={24} fill="#F2C9A5" />
          </g>
        ) : null}
        {on ? [0, 1, 2, 3, 4, 5, 6, 7].map((i) => <path key={i} d="M0 -150 V-196" stroke={GOLD} strokeWidth={14} strokeLinecap="round" transform={`translate(680 943) rotate(${i * 45 + 22})`} opacity={1 - prog(g, CLICK, CLICK + 0.8)} />) : null}
      </Room>
      <Bubble x={440} y={540} w={480} p={pop(g, gw(4, 3) - 0.05, 0.4)} size={60}>بالبيجامة…</Bubble>
      <Bubble x={660} y={1300} w={420} p={pop(g, gw(4, 6) - 0.05, 0.4)} bg={RED} color="#fff" size={80}>بوطونة!</Bubble>
    </>
  );
};

const Wifi: React.FC<{x: number; y: number; p: number; color?: string}> = ({x, y, p, color = TEAL}) => (
  <g transform={`translate(${x} ${y}) scale(${p})`} opacity={clamp(p)}>
    <circle r={130} fill="#fff" />
    <path d="M-76 -16 Q0 -88 76 -16 M-48 16 Q0 -30 48 16 M-22 46 Q0 24 22 46" fill="none" stroke={color} strokeWidth={18} strokeLinecap="round" />
    <circle cy={72} r={13} fill={color} />
  </g>
);

const SWifi: React.FC<P> = ({g}) => {
  const frozen = g > gw(5, 7) + 0.5;
  return (
    <>
      <Room>
        <Heater x={845} y={870} s={0.8} on={1} />
        <OwnerDay g={frozen ? 0 : g} x={340} s={1.05} armL={frozen ? 4 : 8} armR={frozen ? -4 : -8} head={frozen ? 18 : 0} />
        <Guest g={g} x={720} s={1.0} flip armR={-105 + Math.sin(g * 6) * 8} />
        <Blanket x={720} g={g} shiver={0} />
        <Wifi x={650} y={650} p={pop(g, gw(5, 7) - 0.05, 0.5)} />
        {frozen ? [0, 1, 2].map((i) => <circle key={i} cx={290 + i * 55} cy={830} r={17} fill={INK} opacity={pop(g, gw(5, 7) + 0.55 + i * 0.22, 0.2)} />) : null}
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
      {[0, 1, 2].map((i) => <Card key={i} x={690 + (i - 1) * 24} y={620 + i * 175} rot={(i - 1) * 6} s={pop(g, gw(6, 2) + i * 0.3, 0.45)} color={[CORAL, PURPLE, GOLD][i]} />)}
      <g transform={`translate(690 1300) scale(${pop(g, gw(6, 8) - 0.05, 0.5)})`}>
        <path d="M-130 -20 L0 -130 L130 -20 H100 V110 H-100 V-20 Z" fill="#27446b" stroke="#fff" strokeWidth={10} strokeLinejoin="round" />
        <rect x={-30} y={30} width={60} height={80} rx={10} fill="#0a1428" />
      </g>
    </Layer>
  </>
);

const SManual: React.FC<P> = ({g, a}) => {
  const row = (y: number, at: number, label: string, icon: React.ReactNode) => (
    <g transform={`translate(540 ${y}) scale(${pop(g, at, 0.45)})`} opacity={clamp(pop(g, at, 0.45))}>
      <rect x={-300} y={-80} width={600} height={160} rx={34} fill={MINT} />
      <g transform="translate(215 0)">{icon}</g>
      <text x={110} y={20} textAnchor="end" direction="ltr" fontFamily={FONT} fontWeight={800} fontSize={54} fill={INK}>{label}</text>
      <Badge x={-225} y={0} p={pop(g, at + 0.45, 0.35)} ok />
    </g>
  );
  return (
    <>
      <Day />
      <Layer>
        <g transform={`translate(540 800) scale(${pop(g, a + 0.1, 0.5)}) translate(-540 -800)`}>
          <rect x={180} y={500} width={720} height={570} rx={50} fill="#000" opacity={0.12} transform="translate(0 12)" />
          <rect x={180} y={500} width={720} height={570} rx={50} fill="#fff" />
          <text x={540} y={610} textAnchor="middle" fontFamily={FONT} fontWeight={800} fontSize={72} fill={CORAL}>دليل الدار</text>
        </g>
        {row(750, gw(7, 2) - 0.05, 'السخان', <g><circle r={48} fill={TEAL} /><path d="M0 -24 V-2 M-17 -14 A24 24 0 1 0 17 -14" fill="none" stroke="#fff" strokeWidth={8} strokeLinecap="round" /></g>)}
        {row(940, gw(7, 3) - 0.05, 'الويفي', <g><circle r={48} fill={TEAL} /><path d="M-26 -6 Q0 -30 26 -6 M-13 8 Q0 -4 13 8" fill="none" stroke="#fff" strokeWidth={8} strokeLinecap="round" /><circle cy={22} r={6} fill="#fff" /></g>)}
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
  const rise = ease(prog(g, gw(7, 10) - 0.1, gw(7, 10) + 0.8));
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
  const pick = pop(g, gw(7, 17), 0.45);
  const guests = [{x: 600, c: PURPLE, h: 'bun' as const}, {x: 750, c: CORAL, h: 'short' as const}, {x: 895, c: BLUE, h: 'bun' as const}];
  return (
    <>
      <Day />
      <Layer>
        <OwnerDay g={g} x={270} s={0.95} armR={-85} />
        {guests.map((q, i) => {
          const p = ease(prog(g, gw(7, 15) + i * 0.2 - 0.1, gw(7, 15) + i * 0.2 + 0.7));
          return <Person key={i} x={mix(1300, q.x, p)} y={FEET} s={0.7} t={g} body={q.c} hair={q.h} flip walk={p > 0 && p < 1 ? 1 : 0} />;
        })}
        {guests.map((q, i) => <Card key={i} x={q.x === 600 ? 310 : q.x === 750 ? 540 : 770} y={700 + (i % 2) * 190} rot={(i - 1) * 5} s={0.8 * pop(g, gw(7, 15) + i * 0.2, 0.45)} color={q.c} />)}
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

const VIEWS: Record<string, React.FC<P>> = {ring: SRing, call: SCall, run: SRun, door: SDoor, button: SButton, wifi: SWifi, tired: STired, manual: SManual, search: SSearch, choose: SChoose, cta: SCta};

export const Heater3am: React.FC = () => {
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
        <div style={{width: `${(f / HEATER_FRAMES) * 100}%`, height: '100%', borderRadius: 10, background: CORAL}} />
      </div>
    </AbsoluteFill>
  );
};
