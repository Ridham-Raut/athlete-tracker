import { Activity, AlertTriangle, HeartPulse, ShieldCheck } from 'lucide-react';
import { useDashboard } from '../../state/DashboardContext';
import { mean } from '../../lib/metrics';

export function TeamSummary() {
  const { players } = useDashboard();
  const available = players.filter((p) => p.status !== 'Injured');
  const healthy = players.filter((p) => p.status === 'Healthy').length;
  const fatigued = players.filter((p) => p.status === 'High Fatigue').length;
  const injured = players.filter((p) => p.status === 'Injured').length;
  const teamAcwr = mean(available.map((p) => p.latest.acwr));
  const inDanger = available.filter((p) => p.latest.acwr > 1.5).length;

  const tiles = [
    { label: 'Availability', value: `${Math.round((available.length / players.length) * 100)}%`, sub: `${available.length}/${players.length} available`, icon: ShieldCheck, tone: 'text-emerald-400' },
    { label: 'Optimal', value: healthy, sub: 'Healthy & within load targets', icon: HeartPulse, tone: 'text-emerald-400' },
    { label: 'High Fatigue', value: fatigued, sub: `${inDanger} in ACWR danger zone`, icon: AlertTriangle, tone: 'text-amber-400' },
    { label: 'Team ACWR', value: teamAcwr.toFixed(2), sub: `${injured} injured · excluded`, icon: Activity, tone: 'text-sky-400' },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {tiles.map(({ label, value, sub, icon: Icon, tone }) => (
        <div key={label} className="card flex items-start justify-between p-4">
          <div>
            <div className="card-title">{label}</div>
            <div className="num mt-1.5 text-2xl font-semibold text-white">{value}</div>
            <div className="mt-0.5 text-xs text-slate-500">{sub}</div>
          </div>
          <Icon size={18} className={tone} />
        </div>
      ))}
    </div>
  );
}
