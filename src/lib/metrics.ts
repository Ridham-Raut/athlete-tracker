import type { DailyMetrics, MuscleGroup, RiskFactor, RiskLevel } from '../types';

/* ---------- thresholds (sports-science conventions) ---------- */
export const ACWR_SAFE_MIN = 0.8;
export const ACWR_SAFE_MAX = 1.3;
export const ACWR_DANGER = 1.5;

export const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
export const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
export const round = (x: number, dp = 2) => Math.round(x * 10 ** dp) / 10 ** dp;
const sigmoid = (z: number) => 1 / (1 + Math.exp(-z));

/** Rolling averages: acute = 7-day, chronic = 28-day (simple moving average). */
export function withRollingLoads(days: Omit<DailyMetrics, 'acuteLoad' | 'chronicLoad' | 'acwr'>[]): DailyMetrics[] {
  return days.map((d, i) => {
    const acute = mean(days.slice(Math.max(0, i - 6), i + 1).map((x) => x.sessionLoad));
    const chronic = mean(days.slice(Math.max(0, i - 27), i + 1).map((x) => x.sessionLoad));
    return {
      ...d,
      acuteLoad: round(acute, 0),
      chronicLoad: round(chronic, 0),
      acwr: chronic > 0 ? round(acute / chronic, 2) : 0,
    };
  });
}

export type AcwrZone = 'under' | 'safe' | 'caution' | 'danger';
export function acwrZone(acwr: number): AcwrZone {
  if (acwr > ACWR_DANGER) return 'danger';
  if (acwr > ACWR_SAFE_MAX) return 'caution';
  if (acwr >= ACWR_SAFE_MIN) return 'safe';
  return 'under';
}

/**
 * Fatigue Index (0–100). Weighted composite of:
 *  - Sleep deficit vs 8h target (35%)
 *  - HRV suppression vs individual 30-day baseline (40%)
 *  - 3-day mean RPE (25%)
 */
export function fatigueIndex(history: DailyMetrics[], hrvBaseline: number): number {
  const last3 = history.slice(-3);
  const sleep = mean(last3.map((d) => d.sleepHours));
  const hrv = mean(last3.map((d) => d.hrv));
  const rpe = mean(last3.map((d) => d.rpe));

  const sleepScore = clamp((8 - sleep) / 3, 0, 1); // 5h → 1
  const hrvScore = clamp((hrvBaseline - hrv) / (hrvBaseline * 0.3), 0, 1); // −30% → 1
  const rpeScore = clamp((rpe - 3) / 6, 0, 1); // RPE 9 → 1

  return Math.round(100 * (0.35 * sleepScore + 0.4 * hrvScore + 0.25 * rpeScore));
}

export function weekSum(history: DailyMetrics[], key: 'sprintDistanceM' | 'totalDistanceKm', weeksAgo = 0) {
  const end = history.length - weeksAgo * 7;
  return history.slice(Math.max(0, end - 7), end).reduce((a, d) => a + d[key], 0);
}

/**
 * Explainable injury-risk model.
 * A logistic regression with fixed, interpretable coefficients — each feature's
 * contribution to the log-odds is exposed so the UI can show *why* (XAI).
 */
const INTERCEPT = -2.4;
export function injuryRisk(input: {
  acwr: number;
  fatigue: number;
  sprintChangePct: number;
  sleepEff: number;
  maxSoreness: number;
  priorInjuries: number;
}): { score: number; level: RiskLevel; factors: RiskFactor[] } {
  const factors: RiskFactor[] = [
    {
      key: 'acwr',
      label: 'ACWR',
      value: input.acwr.toFixed(2),
      // U-shaped: spikes above 1.3 are worst, under-loading mildly bad
      contribution: input.acwr > 1.3 ? 4.0 * (input.acwr - 1.3) : input.acwr < 0.8 ? 1.2 * (0.8 - input.acwr) : 0,
    },
    {
      key: 'fatigue',
      label: 'Fatigue Index',
      value: `${input.fatigue}/100`,
      contribution: 0.035 * Math.max(0, input.fatigue - 30),
    },
    {
      key: 'sprint',
      label: 'Sprint volume Δ (WoW)',
      value: `${input.sprintChangePct >= 0 ? '+' : ''}${input.sprintChangePct.toFixed(0)}%`,
      contribution: 0.025 * Math.max(0, input.sprintChangePct - 10),
    },
    {
      key: 'sleep',
      label: 'Sleep efficiency',
      value: `${input.sleepEff.toFixed(0)}%`,
      contribution: 0.08 * Math.max(0, 85 - input.sleepEff),
    },
    {
      key: 'soreness',
      label: 'Peak muscle soreness',
      value: `${input.maxSoreness}/10`,
      contribution: 0.3 * Math.max(0, input.maxSoreness - 4),
    },
    {
      key: 'history',
      label: 'Injury history (24 mo)',
      value: `${input.priorInjuries} event${input.priorInjuries === 1 ? '' : 's'}`,
      contribution: 0.35 * input.priorInjuries,
    },
  ].map((f) => ({ ...f, contribution: round(f.contribution, 2) }));

  const z = INTERCEPT + factors.reduce((a, f) => a + f.contribution, 0);
  const score = round(sigmoid(z), 3);
  const level: RiskLevel = score >= 0.6 ? 'High' : score >= 0.35 ? 'Medium' : 'Low';
  return { score, level, factors: factors.sort((a, b) => b.contribution - a.contribution) };
}

export const MUSCLE_LABELS: Record<MuscleGroup, string> = {
  hamstrings: 'Hamstrings',
  quads: 'Quadriceps',
  calves: 'Calves',
  glutes: 'Glutes',
  groin: 'Groin / Adductors',
  hipFlexors: 'Hip Flexors',
  lowerBack: 'Lower Back',
  shoulders: 'Shoulders',
};
