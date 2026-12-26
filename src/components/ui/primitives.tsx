import type { ReactNode } from 'react';
import { STATUS_STYLE, RISK_STYLE, initials } from '../../lib/theme';
import type { PlayerStatus, RiskLevel } from '../../types';

export function Card({ title, action, children, className = '' }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`card ${className}`}>
      {(title || action) && (
        <header className="flex items-center justify-between gap-3 border-b border-surface-700/70 px-4 py-3">
          {title && <h2 className="card-title">{title}</h2>}
          {action}
        </header>
      )}
      <div className="p-4">{children}</div>
    </section>
  );
}

export function StatusBadge({ status }: { status: PlayerStatus }) {
  const s = STATUS_STYLE[status];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${s.badge}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {status}
    </span>
  );
}

export function RiskBadge({ level, score }: { level: RiskLevel; score?: number }) {
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-md px-1.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${RISK_STYLE[level].badge}`}>
      {level}
      {score !== undefined && <span className="num font-normal opacity-80">{Math.round(score * 100)}%</span>}
    </span>
  );
}

export function Avatar({ name, status, size = 'md' }: { name: string; status?: PlayerStatus; size?: 'sm' | 'md' | 'lg' }) {
  const dim = { sm: 'h-8 w-8 text-xs', md: 'h-10 w-10 text-sm', lg: 'h-20 w-20 text-2xl' }[size];
  return (
    <div className={`relative shrink-0 ${dim}`}>
      <div className={`flex h-full w-full items-center justify-center rounded-full bg-gradient-to-br from-surface-600 to-surface-800 font-semibold text-slate-200 ring-1 ring-surface-600`}>
        {initials(name)}
      </div>
      {status && (
        <span className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full ring-2 ring-surface-900 ${STATUS_STYLE[status].dot} ${size === 'lg' ? 'h-4 w-4' : ''}`} />
      )}
    </div>
  );
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="inline-flex rounded-lg border border-surface-700 bg-surface-850 p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
            value === o.value ? 'bg-surface-700 text-white shadow' : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function ChartTooltip({ active, payload, label, formatter }: {
  active?: boolean;
  payload?: { name: string; value: number; color: string }[];
  label?: string;
  formatter?: (name: string, v: number) => string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-surface-600 bg-surface-850/95 px-3 py-2 text-xs shadow-xl backdrop-blur">
      {label && <div className="mb-1 font-medium text-slate-300">{label}</div>}
      {payload.map((p) => (
        <div key={p.name} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-slate-400">
            <span className="h-2 w-2 rounded-full" style={{ background: p.color }} />
            {p.name}
          </span>
          <span className="num text-slate-100">{formatter ? formatter(p.name, p.value) : p.value}</span>
        </div>
      ))}
    </div>
  );
}
