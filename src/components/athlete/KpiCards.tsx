import { Gauge, Moon, Activity as Pulse, Zap } from 'lucide-react';
import { ACWR_DANGER, ACWR_SAFE_MAX, ACWR_SAFE_MIN, acwrZone, mean } from '../../lib/metrics';
import { ACWR_ZONE_STYLE, RISK_STYLE } from '../../lib/theme';
import type { Player } from '../../types';
import { RiskGauge } from './RiskGauge';

function KpiShell({ label, icon: Icon, children }: { label: string; icon: typeof Gauge; children: React.ReactNode }) {
  return (
    <div className="card flex flex-col p-4">
      <div className="flex items-center justify-between">
        <span className="card-title">{label}</span>
        <Icon size={15} className="text-slate-500" />
      </div>
      <div className="mt-3 flex flex-1 flex-col">{children}</div>
    </div>
  );
}

/** Horizontal scale 0.4–2.0 showing ACWR zones and a marker for the current value. */
function AcwrScale({ value }: { value: number }) {
  const lo = 0.4, hi = 2.0;
  const pct = (x: number) => ((Math.min(hi, Math.max(lo, x)) - lo) / (hi - lo)) * 100;
  return (
    <div className="mt-auto pt-4">
      <div className="relative h-2 overflow-hidden rounded-full bg-surface-700">
        <div className="absolute inset-y-0 bg-sky-400/40" style={{ left: 0, width: `${pct(ACWR_SAFE_MIN)}%` }} />
        <div className="absolute inset-y-0 bg-emerald-400/60" style={{ left: `${pct(ACWR_SAFE_MIN)}%`, width: `${pct(ACWR_SAFE_MAX) - pct(ACWR_SAFE_MIN)}%` }} />
        <div className="absolute inset-y-0 bg-amber-400/50" style={{ left: `${pct(ACWR_SAFE_MAX)}%`, width: `${pct(ACWR_DANGER) - pct(ACWR_SAFE_MAX)}%` }} />
        <div className="absolute inset-y-0 right-0 bg-rose-500/60" style={{ left: `${pct(ACWR_DANGER)}%` }} />
      </div>
      <div className="relative h-0">
        <div className="absolute -top-3.5 h-5 w-1 -translate-x-1/2 rounded-full bg-white shadow-[0_0_0_2px_#0c1017]" style={{ left: `${pct(value)}%` }} />
      </div>
      <div className="num relative mt-1.5 h-3 text-[10px] text-slate-500">
        {[ACWR_SAFE_MIN, ACWR_SAFE_MAX, ACWR_DANGER].map((t) => (
          <span key={t} className="absolute -translate-x-1/2" style={{ left: `${pct(t)}%` }}>{t.toFixed(1)}</span>
        ))}
      </div>
    </div>
  );
}

export function KpiCards({ player }: { player: Player }) {
  const { latest, history } = player;
  const zone = ACWR_ZONE_STYLE[acwrZone(latest.acwr)];
  const weekAgo = history[history.length - 8];
  const delta = latest.acwr - weekAgo.acwr;

  const last3 = history.slice(-3);
  const sleep = mean(last3.map((d) => d.sleepHours));
  const hrv = mean(last3.map((d) => d.hrv));
  const rpe = mean(last3.map((d) => d.rpe));
  const hrvPct = ((hrv - player.hrvBaseline) / player.hrvBaseline) * 100;
  const fi = player.fatigueIndex;
  const fiColor = fi >= 60 ? 'text-rose-400' : fi >= 40 ? 'text-amber-300' : 'text-emerald-300';
  const fiBar = fi >= 60 ? 'bg-rose-500' : fi >= 40 ? 'bg-amber-400' : 'bg-emerald-400';

  return (
    <div className="grid gap-3 md:grid-cols-3">
      {/* ACWR */}
      <KpiShell label="Acute : Chronic Ratio" icon={Gauge}>
        <div className="flex items-end gap-3">
          <span className={`num text-4xl font-semibold ${zone.text}`}>{latest.acwr.toFixed(2)}</span>
          <div className="pb-1.5 text-xs">
            <div className={`font-medium ${zone.text}`}>{zone.label}</div>
            <div className={`num ${delta > 0 ? 'text-amber-300' : 'text-slate-400'}`}>
              {delta >= 0 ? '▲' : '▼'} {Math.abs(delta).toFixed(2)} vs 7d ago
            </div>
          </div>
        </div>
        <div className="num mt-2 grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-md bg-surface-850 px-2 py-1.5"><span className="text-slate-500">Acute </span><span className="text-orange-300">{latest.acuteLoad}</span></div>
          <div className="rounded-md bg-surface-850 px-2 py-1.5"><span className="text-slate-500">Chronic </span><span className="text-sky-300">{latest.chronicLoad}</span></div>
        </div>
        <AcwrScale value={latest.acwr} />
      </KpiShell>

      {/* Fatigue */}
      <KpiShell label="Fatigue Index" icon={Zap}>
        <div className="flex items-end gap-2">
          <span className={`num text-4xl font-semibold ${fiColor}`}>{fi}</span>
          <span className="pb-1.5 text-sm text-slate-500">/ 100</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-700">
          <div className={`h-full rounded-full ${fiBar}`} style={{ width: `${fi}%` }} />
        </div>
        <div className="mt-auto grid grid-cols-3 gap-2 pt-4 text-xs">
          {[
            { icon: Moon, label: 'Sleep', value: `${sleep.toFixed(1)}h`, bad: sleep < 7 },
            { icon: Pulse, label: 'HRV', value: `${hrvPct >= 0 ? '+' : ''}${hrvPct.toFixed(0)}%`, bad: hrvPct < -10 },
            { icon: Gauge, label: 'RPE', value: rpe.toFixed(1), bad: rpe > 7 },
          ].map(({ icon: I, label, value, bad }) => (
            <div key={label} className="rounded-md bg-surface-850 px-2 py-1.5">
              <div className="flex items-center gap-1 text-slate-500"><I size={11} /> {label}</div>
              <div className={`num font-medium ${bad ? 'text-amber-300' : 'text-slate-200'}`}>{value}</div>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[10px] text-slate-500">3-day mean · weights: HRV 40%, sleep 35%, RPE 25%</p>
      </KpiShell>

      {/* Risk */}
      <KpiShell label="Injury Risk" icon={Pulse}>
        <div className="flex items-center gap-3">
          <div className="flex-1"><RiskGauge value={player.riskScore} /></div>
          <div className="text-right">
            <div className={`text-2xl font-semibold ${RISK_STYLE[player.riskLevel].text}`}>{player.riskLevel}</div>
            <div className="num text-sm text-slate-400">{Math.round(player.riskScore * 100)}% prob.</div>
          </div>
        </div>
        <p className="mt-auto pt-2 text-[10px] text-slate-500">
          Logistic model · features: ACWR, fatigue, sprint Δ, sleep, soreness, history. 7-day horizon.
        </p>
      </KpiShell>
    </div>
  );
}
