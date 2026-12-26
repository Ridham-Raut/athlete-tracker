import { Brain } from 'lucide-react';
import type { Player } from '../../types';
import { Card } from '../ui/primitives';

/**
 * XAI: shows each feature's contribution to the logistic model's log-odds
 * (SHAP-style attribution, exact for a linear model).
 */
export function RiskExplainer({ player }: { player: Player }) {
  const max = Math.max(1, ...player.riskFactors.map((f) => f.contribution));
  return (
    <Card title={<span className="flex items-center gap-2"><Brain size={14} /> Why this risk score?</span>}>
      <ul className="space-y-2.5">
        {player.riskFactors.map((f) => (
          <li key={f.key}>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-300">{f.label}</span>
              <span className="num text-slate-400">{f.value}</span>
            </div>
            <div className="mt-1 flex items-center gap-2">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-700">
                <div
                  className={`h-full rounded-full ${f.contribution > 1 ? 'bg-rose-500' : f.contribution > 0.3 ? 'bg-amber-400' : 'bg-emerald-400/60'}`}
                  style={{ width: `${Math.max(2, (f.contribution / max) * 100)}%` }}
                />
              </div>
              <span className="num w-10 text-right text-[11px] text-slate-500">+{f.contribution.toFixed(2)}</span>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[10px] leading-relaxed text-slate-500">
        Bars show each feature’s additive contribution to the model’s log-odds. Baseline log-odds −2.40 ≈ 8% risk.
      </p>
    </Card>
  );
}
