import { AlertOctagon, AlertTriangle, CheckCircle2, Circle, Info, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useDashboard } from '../../state/DashboardContext';
import { SEVERITY_STYLE } from '../../lib/theme';
import type { Alert, AlertSeverity } from '../../types';
import { Card, Segmented } from '../ui/primitives';

const ICON: Record<AlertSeverity, typeof Info> = { critical: AlertOctagon, warning: AlertTriangle, info: Info };

function AlertItem({ alert, compact }: { alert: Alert; compact?: boolean }) {
  const { dispatch } = useDashboard();
  const [done, setDone] = useState<Set<number>>(new Set());
  const s = SEVERITY_STYLE[alert.severity];
  const Icon = ICON[alert.severity];
  const time = alert.timestamp.slice(11, 16);

  return (
    <article className={`rounded-lg border border-surface-700 border-l-[3px] ${s.border} bg-surface-850/60 p-3`}>
      <div className="flex items-start gap-2.5">
        <div className={`mt-0.5 rounded-md p-1 ${s.bg}`}><Icon size={14} className={s.text} /></div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className={`text-[10px] font-bold uppercase tracking-wider ${s.text}`}>{s.label}</span>
            <button onClick={() => dispatch({ type: 'selectPlayer', id: alert.playerId })} className="text-sm font-medium text-slate-100 hover:text-emerald-300 hover:underline">
              {alert.playerName}
            </button>
            <span className="num ml-auto text-[10px] text-slate-500">{time}</span>
          </div>
          <div className="text-xs text-slate-400">{alert.title}</div>
          <p className="mt-1.5 text-[13px] leading-relaxed text-slate-300">{alert.explanation}</p>

          {!compact && alert.drivers.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {alert.drivers.map((d) => (
                <span key={d} className="num rounded border border-surface-600 bg-surface-800 px-1.5 py-0.5 text-[10px] text-slate-400">{d}</span>
              ))}
            </div>
          )}

          {alert.interventions.length > 0 && (
            <div className="mt-2.5 rounded-md bg-surface-900/80 p-2">
              <div className="mb-1 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
                <Sparkles size={11} /> Recommended interventions
              </div>
              <ul className="space-y-1">
                {alert.interventions.map((iv, i) => (
                  <li key={iv}>
                    <button
                      onClick={() => setDone((prev) => { const n = new Set(prev); n.has(i) ? n.delete(i) : n.add(i); return n; })}
                      className={`flex items-start gap-1.5 text-left text-xs transition ${done.has(i) ? 'text-slate-500 line-through' : 'text-slate-300 hover:text-white'}`}
                    >
                      {done.has(i) ? <CheckCircle2 size={13} className="mt-px shrink-0 text-emerald-400" /> : <Circle size={13} className="mt-px shrink-0 text-slate-600" />}
                      {iv}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

export function AlertsPanel({ playerId, compact, limit }: { playerId?: string; compact?: boolean; limit?: number }) {
  const { alerts } = useDashboard();
  const [sev, setSev] = useState<AlertSeverity | 'all'>('all');
  const list = alerts.filter((a) => (!playerId || a.playerId === playerId) && (sev === 'all' || a.severity === sev)).slice(0, limit);
  const count = (s: AlertSeverity) => alerts.filter((a) => (!playerId || a.playerId === playerId) && a.severity === s).length;

  return (
    <Card
      title={playerId ? 'AI Alerts · this athlete' : 'AI Alerts & Explanations'}
      action={
        !playerId && !compact ? (
          <Segmented
            value={sev}
            onChange={setSev}
            options={[
              { value: 'all', label: 'All' },
              { value: 'critical', label: `Critical ${count('critical')}` },
              { value: 'warning', label: `Warning ${count('warning')}` },
              { value: 'info', label: `Monitor ${count('info')}` },
            ]}
          />
        ) : undefined
      }
    >
      <div className="space-y-2.5">
        {list.map((a) => <AlertItem key={a.id} alert={a} compact={compact} />)}
        {list.length === 0 && (
          <div className="flex items-center gap-2 rounded-lg border border-dashed border-surface-700 p-4 text-sm text-slate-500">
            <CheckCircle2 size={16} className="text-emerald-400" /> No active flags — load and recovery within targets.
          </div>
        )}
      </div>
    </Card>
  );
}
