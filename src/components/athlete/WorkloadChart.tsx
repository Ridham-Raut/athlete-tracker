import { useMemo, useState } from 'react';
import { Bar, CartesianGrid, ComposedChart, Legend, Line, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ACWR_DANGER, ACWR_SAFE_MAX, ACWR_SAFE_MIN } from '../../lib/metrics';
import { COLORS } from '../../lib/theme';
import type { Player } from '../../types';
import { Card, ChartTooltip, Segmented } from '../ui/primitives';

type Range = '14' | '28';
type Overlay = 'acwr' | 'sprint';

const fmtDate = (iso: string) => new Date(iso + 'T00:00:00Z').toLocaleDateString('en-GB', { day: '2-digit', month: 'short', timeZone: 'UTC' });

/**
 * Dual-axis workload chart.
 * Left axis : daily sRPE (bars), Acute 7-d avg & Chronic 28-d avg (lines), AU.
 * Right axis: ACWR (with safe band) or sprint distance (m), user-selectable.
 */
export function WorkloadChart({ player }: { player: Player }) {
  const [range, setRange] = useState<Range>('28');
  const [overlay, setOverlay] = useState<Overlay>('acwr');

  const data = useMemo(
    () =>
      player.history.slice(-Number(range)).map((d) => ({
        date: fmtDate(d.date),
        'Daily sRPE': d.sessionLoad,
        'Acute (7d)': d.acuteLoad,
        'Chronic (28d)': d.chronicLoad,
        ACWR: d.acwr,
        'Sprint (m)': d.sprintDistanceM,
      })),
    [player, range],
  );

  const rightMax = overlay === 'acwr' ? Math.max(2, Math.ceil(Math.max(...data.map((d) => d.ACWR)) * 10) / 10) : undefined;

  return (
    <Card
      title="Workload Trends"
      action={
        <div className="flex flex-wrap items-center gap-2">
          <Segmented<Overlay> value={overlay} onChange={setOverlay} options={[{ value: 'acwr', label: 'ACWR' }, { value: 'sprint', label: 'Sprint' }]} />
          <Segmented<Range> value={range} onChange={setRange} options={[{ value: '14', label: '14d' }, { value: '28', label: '28d' }]} />
        </div>
      }
    >
      <div className="h-[300px]">
        <ResponsiveContainer>
          <ComposedChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: -8 }}>
            <CartesianGrid stroke={COLORS.grid} strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="date" tick={{ fill: COLORS.axis, fontSize: 10 }} stroke={COLORS.grid} interval={range === '28' ? 3 : 1} tickMargin={6} />
            <YAxis yAxisId="load" tick={{ fill: COLORS.axis, fontSize: 10 }} stroke={COLORS.grid} width={44} />
            <YAxis
              yAxisId="right"
              orientation="right"
              domain={overlay === 'acwr' ? [0, rightMax!] : [0, 'auto']}
              tick={{ fill: overlay === 'acwr' ? COLORS.acwr : COLORS.axis, fontSize: 10 }}
              stroke={COLORS.grid}
              width={38}
            />
            {overlay === 'acwr' && (
              <>
                <ReferenceArea yAxisId="right" y1={ACWR_SAFE_MIN} y2={ACWR_SAFE_MAX} fill={COLORS.optimal} fillOpacity={0.06} />
                <ReferenceLine yAxisId="right" y={ACWR_DANGER} stroke={COLORS.critical} strokeDasharray="4 3" strokeOpacity={0.7}
                  label={{ value: 'ACWR 1.5', position: 'insideTopRight', fill: COLORS.critical, fontSize: 10 }} />
              </>
            )}
            <Tooltip
              content={<ChartTooltip formatter={(n, v) => (n === 'ACWR' ? v.toFixed(2) : `${v.toLocaleString()}${n === 'Sprint (m)' ? ' m' : ' AU'}`)} />}
            />
            <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} iconType="circle" iconSize={8} />
            <Bar yAxisId="load" dataKey="Daily sRPE" fill="#475569" fillOpacity={0.35} radius={[3, 3, 0, 0]} maxBarSize={14} />
            <Line yAxisId="load" type="monotone" dataKey="Chronic (28d)" stroke={COLORS.chronic} strokeWidth={2.5} dot={false} />
            <Line yAxisId="load" type="monotone" dataKey="Acute (7d)" stroke={COLORS.acute} strokeWidth={2.5} dot={false} />
            {overlay === 'acwr' ? (
              <Line yAxisId="right" type="monotone" dataKey="ACWR" stroke={COLORS.acwr} strokeWidth={1.5} strokeDasharray="5 3" dot={false} />
            ) : (
              <Line yAxisId="right" type="stepAfter" dataKey="Sprint (m)" stroke="#f472b6" strokeWidth={1.5} dot={false} />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
