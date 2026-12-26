import { COLORS } from '../../lib/theme';

/** Semicircular gauge, 0–100%, with Low / Medium / High bands at 35% and 60%. */
export function RiskGauge({ value }: { value: number }) {
  const size = 180;
  const r = 70;
  const cx = size / 2;
  const cy = 86;
  const pt = (t: number) => {
    const a = Math.PI * (1 - t);
    return [cx + r * Math.cos(a), cy - r * Math.sin(a)];
  };
  const arc = (t0: number, t1: number) => {
    const [x0, y0] = pt(t0);
    const [x1, y1] = pt(t1);
    return `M ${x0} ${y0} A ${r} ${r} 0 0 1 ${x1} ${y1}`;
  };
  const bands = [
    { from: 0, to: 0.35, color: COLORS.optimal },
    { from: 0.35, to: 0.6, color: COLORS.warning },
    { from: 0.6, to: 1, color: COLORS.critical },
  ];
  const v = Math.min(1, Math.max(0, value));
  const [nx, ny] = pt(v);
  const active = bands.find((b) => v <= b.to) ?? bands[2];

  return (
    <svg viewBox={`0 0 ${size} 100`} className="w-full max-w-[200px]">
      {bands.map((b) => (
        <path key={b.from} d={arc(b.from + 0.005, b.to - 0.005)} stroke={b.color} strokeOpacity={0.18} strokeWidth={12} fill="none" />
      ))}
      <path d={arc(0.001, Math.max(0.002, v))} stroke={active.color} strokeWidth={12} fill="none" strokeLinecap="round" />
      <line x1={cx} y1={cy} x2={nx} y2={ny} stroke="#e2e8f0" strokeWidth={2.5} strokeLinecap="round" />
      <circle cx={cx} cy={cy} r={5} fill="#e2e8f0" />
      <text x={cx - r} y={cy + 13} fontSize={9} fill={COLORS.axis} textAnchor="middle">0</text>
      <text x={cx + r} y={cy + 13} fontSize={9} fill={COLORS.axis} textAnchor="middle">100</text>
    </svg>
  );
}
