import React from 'react';
import {QR_ROWS} from './qr';

export const NAVY = '#15172e';
export const ORANGE = '#F58220';
export const PURPLE = '#8B5CF6';
export const CREAM = '#FBF5EC';
export const GREEN = '#22A06B';
export const GREY = '#9a9aab';
export const SKIN = '#F2C9A5';

export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const mix = (a: number, b: number, p: number) => a + (b - a) * p;
export const pop = (t: number, at: number, d = 0.45) => {
  const x = prog(t, at, at + d);
  if (x <= 0) return 0;
  const c = 1.9;
  return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
};

/* Absolute-positioned SVG layer in full-frame coordinates */
export const Layer: React.FC<{children: React.ReactNode; style?: React.CSSProperties}> = ({children, style}) => (
  <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible', ...style}}>
    {children}
  </svg>
);

/* Faceless character: smooth shapes only. x,y = point between the feet. */
type PersonProps = {
  x: number; y: number; s?: number; body?: string; legs?: string; skin?: string;
  walk?: number; t?: number; armL?: number; armR?: number; bendR?: number; apron?: string;
  hair?: 'short' | 'bun' | 'none'; flip?: boolean; lean?: number; headDown?: number; opacity?: number;
  hold?: 'cup' | 'phone' | null;
};
export const Person: React.FC<PersonProps> = ({
  x, y, s = 1, body = PURPLE, legs = NAVY, skin = SKIN, walk = 0, t = 0, armL = 8, armR = -8,
  bendR = 0, apron, hair = 'short', flip, lean = 0, headDown = 0, opacity = 1, hold = null,
}) => {
  const ph = t * 8.5;
  const swing = Math.sin(ph) * 28 * walk;
  const bob = walk ? Math.abs(Math.cos(ph)) * 10 : Math.sin(t * 2.2) * 3;
  const limb = (px: number, py: number, a: number, bend: number, l1: number, l2: number, w: number, c: string, end?: React.ReactNode, endC?: string) => (
    <g transform={`translate(${px} ${py}) rotate(${a})`}>
      <line x1={0} y1={0} x2={0} y2={l1} stroke={c} strokeWidth={w} strokeLinecap="round" />
      <g transform={`translate(0 ${l1}) rotate(${bend})`}>
        <line x1={0} y1={0} x2={0} y2={l2} stroke={c} strokeWidth={w * 0.9} strokeLinecap="round" />
        {endC ? <circle cx={0} cy={l2 + 6} r={w * 0.46} fill={endC} /> : null}
        {end ? <g transform={`translate(0 ${l2 + 6}) rotate(${-(a + bend)})`}>{end}</g> : null}
      </g>
    </g>
  );
  const holding =
    hold === 'cup' ? (
      <g>
        <path d="M-24 -34 H24 L18 18 Q0 28 -18 18 Z" fill="#fff" stroke={NAVY} strokeWidth={5} />
        <rect x={-22} y={-18} width={44} height={16} fill={ORANGE} />
      </g>
    ) : hold === 'phone' ? (
      <rect x={-22} y={-58} width={44} height={76} rx={10} fill={NAVY} stroke="#fff" strokeWidth={5} />
    ) : null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s * (flip ? -1 : 1)} ${s})`} opacity={opacity}>
      <ellipse cx={0} cy={4} rx={100} ry={18} fill="#000" opacity={0.13} />
      <g transform={`translate(0 ${-bob})`}>
        {limb(-30, -210, swing, Math.max(0, -swing) * 0.7, 105, 100, 46, legs)}
        {limb(30, -210, -swing, Math.max(0, swing) * 0.7, 105, 100, 46, legs)}
        <g transform={`rotate(${lean} 0 -210)`}>
          {limb(-66, -392, armL - swing * 0.8, -8 * walk, 96, 84, 40, body, undefined, skin)}
          <path d="M-78 -360 Q-78 -430 0 -430 Q78 -430 78 -360 L66 -205 Q66 -185 44 -185 H-44 Q-66 -185 -66 -205 Z" fill={body} />
          <path d="M20 -428 Q78 -420 78 -360 L66 -205 Q66 -185 44 -185 H20 Z" fill="#000" opacity={0.1} />
          {apron ? (
            <g>
              <path d="M-34 -400 H34 L50 -190 Q50 -170 30 -170 H-30 Q-50 -170 -50 -190 Z" fill={apron} />
              <rect x={-28} y={-290} width={56} height={36} rx={10} fill="#000" opacity={0.12} />
            </g>
          ) : null}
          {limb(66, -392, armR + swing * 0.8, bendR - 8 * walk, 96, 84, 40, body, holding, skin)}
          <g transform={`translate(0 -430) rotate(${headDown})`}>
            <rect x={-18} y={-22} width={36} height={34} rx={14} fill={skin} />
            {hair === 'bun' ? <circle cx={-34} cy={-146} r={36} fill={NAVY} /> : null}
            <circle cx={0} cy={-86} r={72} fill={skin} />
            {hair !== 'none' ? <path d="M-74 -86 Q-76 -166 0 -166 Q76 -166 74 -86 Q50 -128 4 -126 Q-44 -126 -74 -86 Z" fill={NAVY} /> : null}
          </g>
        </g>
      </g>
    </g>
  );
};

export const Cup: React.FC<{x: number; y: number; s?: number; t: number}> = ({x, y, s = 1, t}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={0} cy={4} rx={86} ry={16} fill="#fff" stroke={NAVY} strokeWidth={5} />
    <path d="M40 -70 Q92 -66 78 -36 Q68 -18 38 -26" fill="none" stroke={NAVY} strokeWidth={10} />
    <path d="M-56 -86 H56 L42 -10 Q0 8 -42 -10 Z" fill="#fff" stroke={NAVY} strokeWidth={5} />
    <ellipse cx={0} cy={-86} rx={55} ry={12} fill="#6b3f24" stroke={NAVY} strokeWidth={4} />
    {[-26, 4, 32].map((dx, i) => {
      const p = (t * 0.55 + i * 0.33) % 1;
      return (
        <path key={i} d={`M${dx} -108 q18 -24 0 -46 q-18 -22 0 -46`} fill="none" stroke="#c9a98c" strokeWidth={9}
          strokeLinecap="round" opacity={Math.sin(p * Math.PI) * 0.85} transform={`translate(0 ${-p * 40})`} />
      );
    })}
  </g>
);

export const QR: React.FC<{x: number; y: number; size: number}> = ({x, y, size}) => {
  const n = QR_ROWS.length;
  const c = size / n;
  return (
    <g transform={`translate(${x - size / 2} ${y - size / 2})`}>
      <rect x={-c * 3} y={-c * 3} width={size + c * 6} height={size + c * 6} rx={c * 2} fill="#fff" />
      {QR_ROWS.map((r, j) => r.split('').map((v, i) => (v === '1' ? <rect key={`${i}-${j}`} x={i * c} y={j * c} width={c + 0.5} height={c + 0.5} fill={NAVY} /> : null)))}
    </g>
  );
};

const COLORS = [ORANGE, PURPLE, '#FFC94D', NAVY, ORANGE, PURPLE, '#FFC94D', NAVY];
export const Wheel: React.FC<{x: number; y: number; r: number; angle: number; tilt?: number}> = ({x, y, r, angle, tilt = 1}) => {
  const seg = 360 / 8;
  const pt = (a: number, rr: number) => [Math.sin((a * Math.PI) / 180) * rr, -Math.cos((a * Math.PI) / 180) * rr];
  return (
    <g transform={`translate(${x} ${y})`}>
      <g transform={`scale(1 ${tilt})`}>
        <circle cx={0} cy={r * 0.08} r={r * 1.1} fill="#000" opacity={0.18} />
        <circle r={r * 1.1} fill={NAVY} />
        <g transform={`rotate(${angle})`}>
          {COLORS.map((c, i) => {
            const [x1, y1] = pt(i * seg, r);
            const [x2, y2] = pt((i + 1) * seg, r);
            const [gx, gy] = pt(i * seg + seg / 2, r * 0.64);
            return (
              <g key={i}>
                <path d={`M0 0 L${x1} ${y1} A${r} ${r} 0 0 1 ${x2} ${y2} Z`} fill={c} stroke="#fff" strokeWidth={r * 0.012} />
                <g transform={`translate(${gx} ${gy}) rotate(${i * seg + seg / 2}) scale(${r / 300})`}>
                  <rect x={-24} y={-14} width={48} height={40} rx={6} fill="#fff" />
                  <rect x={-30} y={-26} width={60} height={16} rx={5} fill="#fff" />
                  <rect x={-5} y={-26} width={10} height={52} fill={c} />
                  <path d="M0 -28 Q-26 -54 -22 -30 Z M0 -28 Q26 -54 22 -30 Z" fill="#fff" />
                </g>
              </g>
            );
          })}
        </g>
        {Array.from({length: 16}).map((_, i) => {
          const [bx, by] = pt(i * 22.5, r * 1.05);
          return <circle key={i} cx={bx} cy={by} r={r * 0.022} fill={(i + Math.floor(angle / 45)) % 2 ? '#FFE3A3' : '#fff'} />;
        })}
        <circle r={r * 0.17} fill="#fff" />
        <circle r={r * 0.09} fill={ORANGE} />
      </g>
      <path d={`M${-r * 0.1} ${-r * 1.2 * tilt} H${r * 0.1} L0 ${-r * 0.9 * tilt} Z`} fill="#fff" stroke={NAVY} strokeWidth={r * 0.02} />
    </g>
  );
};

export const Gift: React.FC<{x: number; y: number; s?: number; open?: number}> = ({x, y, s = 1, open = 0}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-90} y={-70} width={180} height={140} rx={16} fill={PURPLE} />
    <rect x={-16} y={-70} width={32} height={140} fill={ORANGE} />
    <g transform={`translate(0 ${-open * 90}) rotate(${-open * 18})`}>
      <rect x={-106} y={-106} width={212} height={46} rx={14} fill="#7c4ae8" />
      <rect x={-16} y={-106} width={32} height={46} fill={ORANGE} />
      <path d="M0 -108 Q-80 -180 -64 -112 Z M0 -108 Q80 -180 64 -112 Z" fill={ORANGE} />
    </g>
  </g>
);

export const Shop: React.FC<{x: number; ground: number; wall: string; awning: string; lit?: number; kind: 'mine' | 'other'; name?: React.ReactNode}> = ({x, ground, wall, awning, kind, lit = 1}) => (
  <g transform={`translate(${x} ${ground})`}>
    <rect x={-200} y={-640} width={400} height={640} rx={26} fill={wall} />
    <rect x={150} y={-640} width={50} height={640} fill="#000" opacity={0.07} />
    <rect x={-160} y={-600} width={320} height={100} rx={24} fill="#fff" />
    {kind === 'mine' ? (
      <g transform="translate(0 -550) scale(0.55)">
        <path d="M-56 -36 H56 L42 40 Q0 58 -42 40 Z" fill={ORANGE} />
        <path d="M40 -18 Q92 -14 76 14 Q66 30 38 24" fill="none" stroke={ORANGE} strokeWidth={12} />
      </g>
    ) : (
      <path d="M0 -592 L14 -564 L45 -560 L22 -538 L28 -508 L0 -523 L-28 -508 L-22 -538 L-45 -560 L-14 -564 Z" fill={GREY} />
    )}
    {Array.from({length: 6}).map((_, i) => (
      <g key={i}>
        <rect x={-210 + i * 70} y={-470} width={70} height={74} fill={i % 2 ? '#fff' : awning} />
        <circle cx={-175 + i * 70} cy={-396} r={35} fill={i % 2 ? '#fff' : awning} />
      </g>
    ))}
    <rect x={-170} y={-330} width={150} height={190} rx={18} fill={NAVY} />
    <rect x={-162} y={-322} width={134} height={174} rx={12} fill="#FFD98A" opacity={0.25 + 0.65 * lit} />
    <rect x={30} y={-330} width={140} height={330} rx={18} fill={NAVY} />
    <rect x={42} y={-318} width={116} height={318} rx={12} fill="#FFD98A" opacity={0.2 + 0.6 * lit} />
    <circle cx={60} cy={-160} r={9} fill={NAVY} />
  </g>
);

export const Machine: React.FC<{x: number; y: number; t: number}> = ({x, y, t}) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x={-120} y={-220} width={240} height={220} rx={30} fill={NAVY} />
    <rect x={-96} y={-196} width={192} height={64} rx={16} fill="#2b2e52" />
    {[-60, -20, 20].map((d, i) => <circle key={d} cx={d} cy={-164} r={11} fill={i === 0 ? ORANGE : '#fff'} />)}
    <rect x={-44} y={-132} width={88} height={30} rx={8} fill="#c9ccd8" />
    <rect x={-6} y={-102} width={12} height={46 + Math.sin(t * 18) * 5} rx={6} fill="#6b3f24" />
    <path d="M-34 -62 H34 L26 -10 H-26 Z" fill="#fff" />
    <rect x={-132} y={-8} width={264} height={20} rx={8} fill="#c9ccd8" />
  </g>
);

export const Confetti: React.FC<{t: number; at: number}> = ({t, at}) => {
  const d = t - at;
  if (d < 0) return null;
  return (
    <g>
      {Array.from({length: 90}).map((_, i) => {
        const r = (n: number) => {
          const v = Math.sin(i * 91.7 + n * 37.3) * 43758.5453;
          return v - Math.floor(v);
        };
        const x = 540 + (r(1) - 0.5) * 1100 * Math.min(1, d * 1.6);
        const y = 900 - (300 + r(2) * 600) * d + 520 * d * d + (r(3) - 0.5) * 200;
        return <rect key={i} x={x} y={y} width={18} height={30} rx={4} fill={[ORANGE, PURPLE, '#FFC94D', GREEN][i % 4]} transform={`rotate(${d * 360 * (r(4) - 0.5) * 3} ${x + 9} ${y + 15})`} />;
      })}
    </g>
  );
};
