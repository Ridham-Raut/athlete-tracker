import { useState } from 'react';
import { MUSCLE_LABELS, mean } from '../../lib/metrics';
import { sorenessColor } from '../../lib/theme';
import type { MuscleGroup, Player } from '../../types';
import { Card } from '../ui/primitives';

type Region = { muscle: MuscleGroup; shapes: JSX.Element[] };

const ell = (cx: number, cy: number, rx: number, ry: number, key: string) => <ellipse key={key} cx={cx} cy={cy} rx={rx} ry={ry} />;
const mirror = (cx: number, cy: number, rx: number, ry: number, key: string) => [ell(cx, cy, rx, ry, `${key}L`), ell(120 - cx, cy, rx, ry, `${key}R`)];

/** Neutral body silhouette, 120×290 coordinate space. */
function Silhouette() {
  return (
    <g fill="#1e2633" stroke="#2d3748" strokeWidth={1}>
      <circle cx={60} cy={20} r={14} />
      <rect x={54} y={32} width={12} height={10} rx={3} />
      <path d="M30 46 Q60 38 90 46 L86 120 Q84 134 82 142 L38 142 Q36 134 34 120 Z" />
      <path d="M30 47 Q20 50 19 62 L15 112 L12 160 L20 162 L26 114 L32 72 Z" />
      <path d="M90 47 Q100 50 101 62 L105 112 L108 160 L100 162 L94 114 L88 72 Z" />
      <path d="M38 140 L59 142 L58 218 L56 280 L44 282 L42 220 Z" />
      <path d="M82 140 L61 142 L62 218 L64 280 L76 282 L78 220 Z" />
    </g>
  );
}

const FRONT: Region[] = [
  { muscle: 'shoulders', shapes: mirror(31, 54, 9, 8, 'sh') },
  { muscle: 'hipFlexors', shapes: mirror(47, 138, 7, 5, 'hf') },
  { muscle: 'groin', shapes: mirror(56, 158, 3, 12, 'gr') },
  { muscle: 'quads', shapes: mirror(47, 180, 8, 26, 'q') },
];
const BACK: Region[] = [
  { muscle: 'shoulders', shapes: mirror(31, 54, 9, 8, 'sh') },
  { muscle: 'lowerBack', shapes: [<rect key="lb" x={46} y={104} width={28} height={24} rx={6} />] },
  { muscle: 'glutes', shapes: mirror(49, 150, 10, 10, 'gl') },
  { muscle: 'hamstrings', shapes: mirror(49, 190, 8, 22, 'hm') },
  { muscle: 'calves', shapes: mirror(50, 240, 6.5, 17, 'ca') },
];

export function MuscleHeatmap({ player }: { player: Player }) {
  const [hover, setHover] = useState<MuscleGroup | null>(null);
  const last3 = player.history.slice(-3);
  const scores = Object.fromEntries(
    (Object.keys(MUSCLE_LABELS) as MuscleGroup[]).map((m) => [m, Math.round(mean(last3.map((d) => d.soreness[m])) * 10) / 10]),
  ) as Record<MuscleGroup, number>;
  const ranked = (Object.keys(scores) as MuscleGroup[]).sort((a, b) => scores[b] - scores[a]);

  const Body = ({ regions, label }: { regions: Region[]; label: string }) => (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 120 290" className="h-[260px] w-auto">
        <Silhouette />
        {regions.map((r) => (
          <g
            key={r.muscle}
            fill={sorenessColor(scores[r.muscle])}
            fillOpacity={hover && hover !== r.muscle ? 0.25 : 0.35 + scores[r.muscle] / 16}
            stroke={hover === r.muscle ? '#fff' : 'none'}
            strokeWidth={1.2}
            onMouseEnter={() => setHover(r.muscle)}
            onMouseLeave={() => setHover(null)}
            className="cursor-pointer transition-all"
            style={{ filter: scores[r.muscle] >= 7 ? `drop-shadow(0 0 6px ${sorenessColor(scores[r.muscle])})` : undefined }}
          >
            <title>{`${MUSCLE_LABELS[r.muscle]}: ${scores[r.muscle]}/10`}</title>
            {r.shapes}
          </g>
        ))}
      </svg>
      <span className="mt-1 text-[10px] uppercase tracking-widest text-slate-500">{label}</span>
    </div>
  );

  return (
    <Card title="Muscle Fatigue Heatmap" action={<span className="text-[11px] text-slate-500">Soreness · 3-day mean</span>}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="flex justify-center gap-2">
          <Body regions={FRONT} label="Anterior" />
          <Body regions={BACK} label="Posterior" />
        </div>
        <ul className="flex-1 space-y-1.5">
          {ranked.map((m) => (
            <li
              key={m}
              onMouseEnter={() => setHover(m)}
              onMouseLeave={() => setHover(null)}
              className={`rounded-md px-2 py-1 transition ${hover === m ? 'bg-surface-800' : ''}`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300">{MUSCLE_LABELS[m]}</span>
                <span className="num font-medium" style={{ color: sorenessColor(scores[m]) }}>{scores[m].toFixed(1)}</span>
              </div>
              <div className="mt-1 h-1 overflow-hidden rounded-full bg-surface-700">
                <div className="h-full rounded-full" style={{ width: `${scores[m] * 10}%`, background: sorenessColor(scores[m]) }} />
              </div>
            </li>
          ))}
          <li className="flex items-center gap-2 px-2 pt-2 text-[10px] text-slate-500">
            <span>1</span>
            <span className="h-1.5 flex-1 rounded-full bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500" />
            <span>10</span>
          </li>
        </ul>
      </div>
    </Card>
  );
}
