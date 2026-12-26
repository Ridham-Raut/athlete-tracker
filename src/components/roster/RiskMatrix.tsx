import { CartesianGrid, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis, Cell } from 'recharts';
import { useDashboard } from '../../state/DashboardContext';
import { COLORS, STATUS_STYLE } from '../../lib/theme';
import type { Player } from '../../types';
import { Card } from '../ui/primitives';

interface Point { x: number; y: number; z: number; player: Player }

function MatrixTooltip({ active, payload }: { active?: boolean; payload?: { payload: Point }[] }) {
  if (!active || !payload?.length) return null;
  const { player: p } = payload[0].payload;
  return (
    <div className="rounded-lg border border-surface-600 bg-surface-850/95 px-3 py-2 text-xs shadow-xl">
      <div className="font-medium text-slate-100">{p.name}</div>
      <div className="text-slate-500">{p.position} · {p.status}</div>
      <div className="num mt-1 grid grid-cols-2 gap-x-3 text-slate-300">
        <span className="text-slate-500">Acute</span><span>{p.latest.acuteLoad} AU</span>
        <span className="text-slate-500">Chronic</span><span>{p.latest.chronicLoad} AU</span>
        <span className="text-slate-500">ACWR</span><span>{p.latest.acwr.toFixed(2)}</span>
      </div>
    </div>
  );
}

/**
 * Team Risk Matrix: Chronic (x) vs Acute (y). Diagonal guides are lines of
 * constant ACWR (y = k·x) so the safe corridor 0.8–1.3 and the >1.5 danger
 * zone are visible at a glance.
 */
export function RiskMatrix() {
  const { players, dispatch } = useDashboard();
  const data: Point[] = players.map((p) => ({ x: p.latest.chronicLoad, y: p.latest.acuteLoad, z: Math.max(40, p.riskScore * 260), player: p }));
  const max = Math.ceil(Math.max(...data.flatMap((d) => [d.x, d.y])) / 100) * 100 + 50;
  const ratioLine = (k: number) => [{ x: 0, y: 0 }, { x: max / Math.max(k, 1), y: (max / Math.max(k, 1)) * k }];

  return (
    <Card
      title="Team Risk Matrix"
      action={
        <div className="flex items-center gap-3 text-[11px] text-slate-400">
          {(['Healthy', 'High Fatigue', 'Injured'] as const).map((s) => (
            <span key={s} className="flex items-center gap-1.5">
              <span className={`h-2 w-2 rounded-full ${STATUS_STYLE[s].dot}`} />
              {s}
            </span>
          ))}
        </div>
      }
    >
      <div className="h-[320px]">
        <ResponsiveContainer>
          <ScatterChart margin={{ top: 10, right: 16, bottom: 24, left: 0 }}>
            <CartesianGrid stroke={COLORS.grid} strokeDasharray="3 3" />
            <XAxis type="number" dataKey="x" domain={[0, max]} tick={{ fill: COLORS.axis, fontSize: 11 }} stroke={COLORS.grid}
              label={{ value: 'Chronic load (28-d avg, AU)', position: 'insideBottom', offset: -12, fill: COLORS.axis, fontSize: 11 }} />
            <YAxis type="number" dataKey="y" domain={[0, max]} tick={{ fill: COLORS.axis, fontSize: 11 }} stroke={COLORS.grid}
              label={{ value: 'Acute load (7-d avg)', angle: -90, position: 'insideLeft', offset: 14, fill: COLORS.axis, fontSize: 11 }} />
            <ZAxis type="number" dataKey="z" range={[40, 260]} />
            <ReferenceLine segment={ratioLine(0.8)} stroke={COLORS.info} strokeDasharray="4 4" strokeOpacity={0.6}
              label={{ value: '0.8', position: 'insideTopRight', fill: COLORS.info, fontSize: 10 }} ifOverflow="hidden" />
            <ReferenceLine segment={ratioLine(1.3)} stroke={COLORS.warning} strokeDasharray="4 4" strokeOpacity={0.7}
              label={{ value: '1.3', position: 'insideTopRight', fill: COLORS.warning, fontSize: 10 }} ifOverflow="hidden" />
            <ReferenceLine segment={ratioLine(1.5)} stroke={COLORS.critical} strokeOpacity={0.8}
              label={{ value: '1.5 danger', position: 'insideTopLeft', fill: COLORS.critical, fontSize: 10 }} ifOverflow="hidden" />
            <Tooltip content={<MatrixTooltip />} cursor={{ strokeDasharray: '3 3', stroke: COLORS.axis }} />
            <Scatter data={data} onClick={(d: Point) => dispatch({ type: 'selectPlayer', id: d.player.id })} className="cursor-pointer">
              {data.map((d) => (
                <Cell key={d.player.id} fill={STATUS_STYLE[d.player.status].hex} fillOpacity={0.85} stroke="#0c1017" strokeWidth={1.5} />
              ))}
            </Scatter>
          </ScatterChart>
        </ResponsiveContainer>
      </div>
      <p className="mt-1 text-[11px] text-slate-500">Bubble size = model injury probability. Click a player to open their deep-dive.</p>
    </Card>
  );
}
