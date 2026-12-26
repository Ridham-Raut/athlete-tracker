import { ChevronLeft, ChevronRight, History, Stethoscope } from 'lucide-react';
import { useDashboard } from '../../state/DashboardContext';
import { MUSCLE_LABELS } from '../../lib/metrics';
import type { Player } from '../../types';
import { Avatar, RiskBadge, StatusBadge } from '../ui/primitives';

export function ProfileBanner({ player }: { player: Player }) {
  const { players, dispatch } = useDashboard();
  const idx = players.findIndex((p) => p.id === player.id);
  const go = (d: number) => dispatch({ type: 'selectPlayer', id: players[(idx + d + players.length) % players.length].id });
  const injuries = player.injuryHistory.length;

  const stats = [
    { k: 'Age', v: player.age },
    { k: 'Height', v: `${player.heightCm} cm` },
    { k: 'Weight', v: `${player.weightKg} kg` },
    { k: 'HRV baseline', v: `${player.hrvBaseline} ms` },
  ];

  return (
    <section className="card relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(52,211,153,0.10),transparent_55%)]" />
      <div className="relative flex flex-col gap-5 p-5 md:flex-row md:items-center">
        <div className="flex items-center gap-4">
          <Avatar name={player.name} status={player.status} size="lg" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-semibold text-white">{player.name}</h2>
              <span className="num rounded bg-surface-700 px-1.5 py-0.5 text-xs text-slate-300">#{player.number}</span>
            </div>
            <div className="mt-0.5 text-sm text-slate-400">
              {player.position} · {player.nationality} · ID {player.id}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <StatusBadge status={player.status} />
              <RiskBadge level={player.riskLevel} score={player.riskScore} />
            </div>
          </div>
        </div>

        <div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-4 md:ml-6 md:border-l md:border-surface-700 md:pl-6">
          {stats.map((s) => (
            <div key={s.k}>
              <div className="text-[11px] uppercase tracking-wider text-slate-500">{s.k}</div>
              <div className="num text-sm font-medium text-slate-100">{s.v}</div>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-3 md:flex-col md:items-end">
          <div
            className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs ring-1 ring-inset ${
              injuries >= 2 ? 'bg-rose-500/10 text-rose-300 ring-rose-500/30' : injuries === 1 ? 'bg-amber-400/10 text-amber-300 ring-amber-400/30' : 'bg-surface-800 text-slate-400 ring-surface-700'
            }`}
            title={player.injuryHistory.map((i) => `${i.date}: ${i.type} (${i.daysOut}d)`).join('\n') || 'No injuries recorded'}
          >
            <History size={14} />
            <span>{injuries === 0 ? 'No injury history' : `${injuries} injur${injuries === 1 ? 'y' : 'ies'} · 24 mo`}</span>
          </div>
          <div className="flex gap-1">
            <button onClick={() => go(-1)} className="rounded-lg border border-surface-700 p-1.5 text-slate-400 hover:text-white" aria-label="Previous athlete"><ChevronLeft size={16} /></button>
            <button onClick={() => go(1)} className="rounded-lg border border-surface-700 p-1.5 text-slate-400 hover:text-white" aria-label="Next athlete"><ChevronRight size={16} /></button>
          </div>
        </div>
      </div>

      {(player.currentInjury || injuries > 0) && (
        <div className="relative flex flex-wrap gap-x-6 gap-y-1 border-t border-surface-700/70 px-5 py-2.5 text-xs">
          {player.currentInjury && (
            <span className="flex items-center gap-1.5 text-rose-300">
              <Stethoscope size={13} /> Current: {player.currentInjury.type} · ETA {player.currentInjury.expectedReturn}
            </span>
          )}
          {player.injuryHistory.map((i) => (
            <span key={i.date} className="text-slate-500">
              <span className="num">{i.date}</span> · {i.type}
              {i.muscle && ` (${MUSCLE_LABELS[i.muscle]})`} · <span className="num">{i.daysOut}d</span> out
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
