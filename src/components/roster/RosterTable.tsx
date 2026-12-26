import { ChevronRight, Search, Users } from 'lucide-react';
import { useState } from 'react';
import { useDashboard } from '../../state/DashboardContext';
import { acwrZone } from '../../lib/metrics';
import { ACWR_ZONE_STYLE } from '../../lib/theme';
import type { Player, PlayerStatus, Position } from '../../types';
import { Avatar, Card, RiskBadge, StatusBadge } from '../ui/primitives';

const STATUSES: (PlayerStatus | 'All')[] = ['All', 'Healthy', 'High Fatigue', 'Injured'];
const POSITIONS: (Position | 'All')[] = ['All', 'Goalkeeper', 'Defender', 'Midfielder', 'Forward'];

type SortKey = 'name' | 'acwr' | 'fatigue' | 'risk';

function Sparkline({ values, color }: { values: number[]; color: string }) {
  const w = 72, h = 22;
  const max = Math.max(...values), min = Math.min(...values);
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * w},${h - ((v - min) / (max - min || 1)) * (h - 2) - 1}`).join(' ');
  return (
    <svg width={w} height={h} className="overflow-visible">
      <polyline points={pts} fill="none" stroke={color} strokeWidth={1.5} strokeLinejoin="round" />
    </svg>
  );
}

export function RosterTable() {
  const { state, dispatch, filteredPlayers, players } = useDashboard();
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'risk', dir: -1 });

  const sorted = [...filteredPlayers].sort((a, b) => {
    const val = (p: Player) =>
      sort.key === 'name' ? p.name : sort.key === 'acwr' ? p.latest.acwr : sort.key === 'fatigue' ? p.fatigueIndex : p.riskScore;
    const va = val(a), vb = val(b);
    return (typeof va === 'string' ? va.localeCompare(vb as string) : (va as number) - (vb as number)) * sort.dir;
  });

  const th = (key: SortKey, label: string, cls = '') => (
    <th
      onClick={() => setSort((s) => ({ key, dir: s.key === key ? ((s.dir * -1) as 1 | -1) : -1 }))}
      className={`cursor-pointer select-none px-3 py-2.5 font-medium hover:text-slate-200 ${cls}`}
    >
      {label}
      {sort.key === key && <span className="ml-1 text-emerald-400">{sort.dir === -1 ? '↓' : '↑'}</span>}
    </th>
  );

  return (
    <Card
      title={
        <span className="flex items-center gap-2">
          <Users size={14} /> Squad · {filteredPlayers.length}/{players.length}
        </span>
      }
      className="overflow-hidden"
    >
      {/* Filters */}
      <div className="-mt-1 mb-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative md:hidden">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            value={state.search}
            onChange={(e) => dispatch({ type: 'setSearch', value: e.target.value })}
            placeholder="Search athletes"
            className="h-8 w-full rounded-lg border border-surface-700 bg-surface-850 pl-8 pr-3 text-sm focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-1">
          {STATUSES.map((s) => (
            <button
              key={s}
              onClick={() => dispatch({ type: 'setStatus', value: s })}
              className={`rounded-full border px-2.5 py-1 text-xs transition ${
                state.statusFilter === s ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300' : 'border-surface-700 text-slate-400 hover:text-slate-200'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
        <select
          value={state.positionFilter}
          onChange={(e) => dispatch({ type: 'setPosition', value: e.target.value as Position | 'All' })}
          className="h-8 rounded-lg border border-surface-700 bg-surface-850 px-2 text-xs text-slate-300 focus:outline-none sm:ml-auto"
        >
          {POSITIONS.map((p) => (
            <option key={p} value={p}>
              {p === 'All' ? 'All positions' : p}
            </option>
          ))}
        </select>
      </div>

      <div className="-mx-4 -mb-4 overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="border-y border-surface-700 bg-surface-850/60 text-left text-[11px] uppercase tracking-wider text-slate-500">
            <tr>
              {th('name', 'Athlete', 'pl-4')}
              <th className="px-3 py-2.5 font-medium">Position</th>
              <th className="px-3 py-2.5 font-medium">Status</th>
              {th('acwr', 'ACWR')}
              <th className="px-3 py-2.5 font-medium">14-day load</th>
              {th('fatigue', 'Fatigue')}
              {th('risk', 'Injury risk')}
              <th className="w-8" />
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-700/60">
            {sorted.map((p) => {
              const zone = ACWR_ZONE_STYLE[acwrZone(p.latest.acwr)];
              return (
                <tr key={p.id} onClick={() => dispatch({ type: 'selectPlayer', id: p.id })} className="group cursor-pointer transition hover:bg-surface-800/60">
                  <td className="py-2.5 pl-4 pr-3">
                    <div className="flex items-center gap-3">
                      <Avatar name={p.name} size="sm" />
                      <div>
                        <div className="font-medium text-slate-100">{p.name}</div>
                        <div className="num text-[11px] text-slate-500">#{p.number} · {p.nationality}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 text-slate-400">{p.position}</td>
                  <td className="px-3"><StatusBadge status={p.status} /></td>
                  <td className="px-3">
                    <span className={`num font-semibold ${zone.text}`}>{p.latest.acwr.toFixed(2)}</span>
                  </td>
                  <td className="px-3"><Sparkline values={p.history.slice(-14).map((d) => d.acuteLoad)} color={zone.hex} /></td>
                  <td className="px-3">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-surface-700">
                        <div
                          className={`h-full rounded-full ${p.fatigueIndex >= 60 ? 'bg-rose-500' : p.fatigueIndex >= 40 ? 'bg-amber-400' : 'bg-emerald-400'}`}
                          style={{ width: `${p.fatigueIndex}%` }}
                        />
                      </div>
                      <span className="num text-xs text-slate-400">{p.fatigueIndex}</span>
                    </div>
                  </td>
                  <td className="px-3"><RiskBadge level={p.riskLevel} score={p.riskScore} /></td>
                  <td className="pr-3 text-slate-600 group-hover:text-slate-300"><ChevronRight size={16} /></td>
                </tr>
              );
            })}
            {sorted.length === 0 && (
              <tr>
                <td colSpan={8} className="py-10 text-center text-sm text-slate-500">No athletes match these filters.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
