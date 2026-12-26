import type { AlertSeverity, PlayerStatus, RiskLevel } from '../types';
import type { AcwrZone } from './metrics';

/** Single source of truth for semantic colours (hex for charts, classes for Tailwind). */
export const COLORS = {
  optimal: '#34d399', // emerald-400
  warning: '#fbbf24', // amber-400
  critical: '#f43f5e', // rose-500
  info: '#38bdf8', // sky-400
  acute: '#fb923c', // orange-400
  chronic: '#38bdf8', // sky-400
  acwr: '#c084fc', // purple-400
  grid: '#212938',
  axis: '#64748b',
};

export const STATUS_STYLE: Record<PlayerStatus, { dot: string; badge: string; hex: string }> = {
  Healthy: { dot: 'bg-emerald-400', badge: 'bg-emerald-400/10 text-emerald-300 ring-emerald-400/30', hex: COLORS.optimal },
  'High Fatigue': { dot: 'bg-amber-400', badge: 'bg-amber-400/10 text-amber-300 ring-amber-400/30', hex: COLORS.warning },
  Injured: { dot: 'bg-rose-500', badge: 'bg-rose-500/10 text-rose-300 ring-rose-500/30', hex: COLORS.critical },
};

export const RISK_STYLE: Record<RiskLevel, { text: string; hex: string; badge: string }> = {
  Low: { text: 'text-emerald-300', hex: COLORS.optimal, badge: 'bg-emerald-400/10 text-emerald-300 ring-emerald-400/30' },
  Medium: { text: 'text-amber-300', hex: COLORS.warning, badge: 'bg-amber-400/10 text-amber-300 ring-amber-400/30' },
  High: { text: 'text-rose-400', hex: COLORS.critical, badge: 'bg-rose-500/10 text-rose-300 ring-rose-500/30' },
};

export const SEVERITY_STYLE: Record<AlertSeverity, { border: string; text: string; bg: string; label: string }> = {
  critical: { border: 'border-l-rose-500', text: 'text-rose-400', bg: 'bg-rose-500/10', label: 'Critical' },
  warning: { border: 'border-l-amber-400', text: 'text-amber-300', bg: 'bg-amber-400/10', label: 'Warning' },
  info: { border: 'border-l-sky-400', text: 'text-sky-300', bg: 'bg-sky-400/10', label: 'Monitor' },
};

export const ACWR_ZONE_STYLE: Record<AcwrZone, { label: string; text: string; hex: string }> = {
  under: { label: 'Under-loaded', text: 'text-sky-300', hex: COLORS.info },
  safe: { label: 'Sweet spot', text: 'text-emerald-300', hex: COLORS.optimal },
  caution: { label: 'Caution', text: 'text-amber-300', hex: COLORS.warning },
  danger: { label: 'Danger zone', text: 'text-rose-400', hex: COLORS.critical },
};

/** Soreness 1–10 → colour along green → amber → red. */
export function sorenessColor(score: number): string {
  if (score <= 3) return COLORS.optimal;
  if (score <= 5) return '#a3e635'; // lime – mild
  if (score <= 6) return COLORS.warning;
  if (score <= 7) return '#fb923c';
  return COLORS.critical;
}

export const initials = (name: string) =>
  name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
