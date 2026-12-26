import type {
  Alert,
  DailyMetrics,
  InjuryRecord,
  MuscleGroup,
  MuscleSoreness,
  Player,
  PlayerStatus,
  Position,
} from '../types';
import {
  ACWR_DANGER,
  ACWR_SAFE_MAX,
  ACWR_SAFE_MIN,
  MUSCLE_LABELS,
  clamp,
  fatigueIndex,
  injuryRisk,
  mean,
  round,
  weekSum,
  withRollingLoads,
} from '../lib/metrics';

/* ------------------------------------------------------------------ */
/* Deterministic RNG so the dashboard is stable between reloads        */
/* ------------------------------------------------------------------ */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20261008);
const between = (lo: number, hi: number) => lo + rand() * (hi - lo);
const gauss = (mu = 0, sd = 1) => {
  const u = 1 - rand();
  const v = rand();
  return mu + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};

/* ------------------------------------------------------------------ */
/* Configuration                                                       */
/* ------------------------------------------------------------------ */
export const TODAY = new Date(Date.UTC(2026, 9, 8));
const DAYS = 56; // 28 warm-up days so chronic load is fully formed + 28 displayed

/**
 * Loading profiles let the generator produce realistic, varied scenarios:
 * steady   – well-periodised, ACWR in the sweet spot
 * building – progressive overload, ACWR edging toward 1.3–1.4
 * spike    – sudden acute spike (fixture congestion / return from int'l duty)
 * detrain  – reduced load (minor knock / rotation), ACWR < 0.8
 * injured  – currently in rehab
 */
type Profile = 'steady' | 'building' | 'spike' | 'detrain' | 'injured';

interface Seed {
  name: string;
  position: Position;
  number: number;
  nationality: string;
  profile: Profile;
  focusMuscle?: MuscleGroup;
  priorInjuries?: InjuryRecord[];
  currentInjury?: { type: string; expectedReturn: string };
}

const SEEDS: Seed[] = [
  { name: 'Marcus Reyes', position: 'Forward', number: 9, nationality: 'ESP', profile: 'spike', focusMuscle: 'hamstrings',
    priorInjuries: [{ date: '2025-11-14', type: 'Hamstring strain (Gr. 2)', muscle: 'hamstrings', daysOut: 24 }, { date: '2026-03-02', type: 'Hamstring tightness', muscle: 'hamstrings', daysOut: 6 }] },
  { name: 'Ethan Okafor', position: 'Midfielder', number: 8, nationality: 'NGA', profile: 'steady' },
  { name: 'Lukas Brandt', position: 'Defender', number: 4, nationality: 'GER', profile: 'building', focusMuscle: 'groin',
    priorInjuries: [{ date: '2026-01-20', type: 'Adductor strain', muscle: 'groin', daysOut: 12 }] },
  { name: 'Kenji Watanabe', position: 'Midfielder', number: 14, nationality: 'JPN', profile: 'steady' },
  { name: 'Diego Alvarez', position: 'Forward', number: 11, nationality: 'ARG', profile: 'spike', focusMuscle: 'calves',
    priorInjuries: [{ date: '2025-09-08', type: 'Calf strain', muscle: 'calves', daysOut: 18 }] },
  { name: 'Samuel Mensah', position: 'Defender', number: 5, nationality: 'GHA', profile: 'injured', focusMuscle: 'hamstrings',
    priorInjuries: [{ date: '2026-09-24', type: 'Hamstring strain (Gr. 2)', muscle: 'hamstrings', daysOut: 28 }],
    currentInjury: { type: 'Hamstring strain (Gr. 2) – biceps femoris', expectedReturn: '2026-10-22' } },
  { name: 'Oliver Grant', position: 'Goalkeeper', number: 1, nationality: 'ENG', profile: 'steady' },
  { name: 'Rafael Costa', position: 'Midfielder', number: 10, nationality: 'BRA', profile: 'building', focusMuscle: 'quads' },
  { name: 'Noah Lindqvist', position: 'Defender', number: 2, nationality: 'SWE', profile: 'steady',
    priorInjuries: [{ date: '2025-12-10', type: 'Ankle sprain', muscle: null, daysOut: 9 }] },
  { name: 'Arjun Mehta', position: 'Midfielder', number: 16, nationality: 'IND', profile: 'detrain' },
  { name: 'Theo Laurent', position: 'Forward', number: 19, nationality: 'FRA', profile: 'steady' },
  { name: 'Mateo Silva', position: 'Defender', number: 3, nationality: 'POR', profile: 'spike', focusMuscle: 'hipFlexors' },
  { name: 'Jonah Whitaker', position: 'Midfielder', number: 6, nationality: 'USA', profile: 'injured', focusMuscle: 'calves',
    priorInjuries: [{ date: '2026-10-01', type: 'Soleus strain', muscle: 'calves', daysOut: 21 }],
    currentInjury: { type: 'Soleus strain (Gr. 1)', expectedReturn: '2026-10-19' } },
  { name: 'Emil Novak', position: 'Defender', number: 15, nationality: 'CZE', profile: 'steady' },
  { name: 'Youssef Haddad', position: 'Forward', number: 7, nationality: 'MAR', profile: 'building', focusMuscle: 'hamstrings',
    priorInjuries: [{ date: '2026-04-11', type: 'Hamstring strain (Gr. 1)', muscle: 'hamstrings', daysOut: 10 }] },
  { name: 'Liam O’Connor', position: 'Goalkeeper', number: 13, nationality: 'IRL', profile: 'detrain' },
  { name: 'Andrés Moreno', position: 'Midfielder', number: 20, nationality: 'COL', profile: 'steady' },
  { name: 'Felix Bauer', position: 'Defender', number: 23, nationality: 'AUT', profile: 'steady', focusMuscle: 'lowerBack',
    priorInjuries: [{ date: '2025-10-30', type: 'Lumbar spasm', muscle: 'lowerBack', daysOut: 5 }] },
];

/* ------------------------------------------------------------------ */
/* Weekly microcycle (match on Saturday)                               */
/* ------------------------------------------------------------------ */
type SessionType = 'off' | 'recovery' | 'high' | 'medium' | 'low' | 'match';
// index = Date.getDay() → 0 Sun … 6 Sat
const MICROCYCLE: SessionType[] = ['off', 'recovery', 'high', 'high', 'medium', 'low', 'match'];

const SESSION: Record<SessionType, { rpe: number; min: number; km: number; sprint: number }> = {
  off: { rpe: 0, min: 0, km: 0, sprint: 0 },
  recovery: { rpe: 3, min: 45, km: 3.5, sprint: 20 },
  high: { rpe: 7, min: 85, km: 7.2, sprint: 260 },
  medium: { rpe: 5.5, min: 70, km: 5.8, sprint: 150 },
  low: { rpe: 4, min: 55, km: 4.2, sprint: 70 },
  match: { rpe: 8.5, min: 90, km: 10.6, sprint: 520 },
};

const POSITION_FACTOR: Record<Position, { km: number; sprint: number }> = {
  Goalkeeper: { km: 0.5, sprint: 0.15 },
  Defender: { km: 0.95, sprint: 0.85 },
  Midfielder: { km: 1.1, sprint: 0.95 },
  Forward: { km: 1.0, sprint: 1.3 },
};

const MUSCLES: MuscleGroup[] = ['hamstrings', 'quads', 'calves', 'glutes', 'groin', 'hipFlexors', 'lowerBack', 'shoulders'];

const isoDate = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (d: Date, n: number) => {
  const x = new Date(d);
  x.setUTCDate(x.getUTCDate() + n);
  return x;
};

/** Multiplier applied to the planned load for a given day, by profile. */
function profileMultiplier(profile: Profile, daysFromEnd: number): number {
  switch (profile) {
    case 'spike':
      return daysFromEnd < 7 ? between(1.45, 1.7) : between(0.9, 1.05);
    case 'building':
      // gentle ramp over the last 3 weeks
      return daysFromEnd < 21 ? 1 + (21 - daysFromEnd) * 0.022 : 0.95;
    case 'detrain':
      return daysFromEnd < 10 ? between(0.35, 0.6) : between(0.95, 1.05);
    case 'injured':
      return daysFromEnd < 12 ? between(0.05, 0.25) : between(0.95, 1.1);
    default:
      return between(0.92, 1.08);
  }
}

function generateHistory(seed: Seed, hrvBaseline: number) {
  const pos = POSITION_FACTOR[seed.position];
  const raw: Omit<DailyMetrics, 'acuteLoad' | 'chronicLoad' | 'acwr'>[] = [];
  let prevLoad = 0;
  let prevSprint = 0;

  for (let i = DAYS - 1; i >= 0; i--) {
    const date = addDays(TODAY, -i);
    const type = MICROCYCLE[date.getUTCDay()];
    const plan = SESSION[type];
    const m = type === 'off' ? 0 : profileMultiplier(seed.profile, i);
    // physiological stress state: spikes hit recovery hard, progressive building only mildly
    const stress =
      seed.profile === 'spike' && i < 7 ? { sleep: 6.2, eff: 73, hrv: 0.78 }
      : seed.profile === 'building' && i < 6 ? { sleep: 7.1, eff: 81, hrv: 0.9 }
      : null;
    const stressed = stress !== null;

    const rpe = type === 'off' ? 0 : clamp(round(plan.rpe * (0.6 + 0.4 * m) + gauss(0, 0.4), 1), 1, 10);
    const durationMin = Math.round(plan.min * Math.min(m, 1.8) + (type === 'off' ? 0 : gauss(0, 4)));
    const sessionLoad = Math.max(0, Math.round(rpe * durationMin));
    const totalDistanceKm = Math.max(0, round(plan.km * pos.km * m + gauss(0, 0.3) * (type === 'off' ? 0 : 1), 2));
    const sprintM = 1 + (m - 1) * 0.65; // sprint volume tracks load, but less than proportionally
    const sprintDistanceM = Math.max(0, Math.round(plan.sprint * pos.sprint * sprintM + gauss(0, 15 * pos.sprint) * (type === 'off' ? 0 : 1)));

    // Recovery markers respond to yesterday's load + profile stress
    const loadStress = prevLoad / 700; // ~1 after a match
    const sleepHours = clamp(round(gauss(stress?.sleep ?? 7.6, 0.45) - 0.15 * loadStress, 1), 4.5, 9.5);
    const sleepEfficiency = clamp(round(gauss(stress?.eff ?? 88, 3) - 2 * loadStress, 0), 60, 98);
    const hrv = Math.round(hrvBaseline * clamp(gauss(stress?.hrv ?? 1, 0.06) - 0.06 * loadStress, 0.55, 1.25));

    const soreness = {} as MuscleSoreness;
    for (const mg of MUSCLES) {
      let s = gauss(2.2, 0.6) + 1.6 * loadStress;
      if (mg === 'hamstrings') s += prevSprint / 350;
      if (mg === 'calves' || mg === 'quads') s += loadStress * 0.6;
      if (mg === 'shoulders') s -= seed.position === 'Goalkeeper' ? -1.5 : 1;
      if (seed.focusMuscle === mg && (stressed || (seed.profile === 'injured' && i < 14))) s += between(3, 4.2);
      soreness[mg] = Math.round(clamp(s, 1, 10));
    }

    raw.push({
      date: isoDate(date),
      sleepHours,
      sleepEfficiency,
      hrv,
      rpe,
      durationMin,
      sessionLoad,
      totalDistanceKm,
      sprintDistanceM,
      soreness,
    });
    prevLoad = sessionLoad;
    prevSprint = sprintDistanceM;
  }
  return withRollingLoads(raw);
}

function buildPlayer(seed: Seed, idx: number): Player {
  const hrvBaseline = Math.round(between(55, 95));
  const history = generateHistory(seed, hrvBaseline);
  const latest = history[history.length - 1];

  const thisWeek = weekSum(history, 'sprintDistanceM', 0);
  const lastWeek = weekSum(history, 'sprintDistanceM', 1);
  const sprintChangePct = lastWeek > 0 ? round(((thisWeek - lastWeek) / lastWeek) * 100, 1) : 0;

  const fatigue = fatigueIndex(history, hrvBaseline);
  const last3 = history.slice(-3);
  const peakSoreness = Math.max(...MUSCLES.map((m) => Math.round(mean(last3.map((d) => d.soreness[m])))));

  const priorInjuries = seed.priorInjuries ?? [];
  const risk = injuryRisk({
    acwr: latest.acwr,
    fatigue,
    sprintChangePct,
    sleepEff: mean(history.slice(-7).map((d) => d.sleepEfficiency)),
    maxSoreness: peakSoreness,
    priorInjuries: priorInjuries.length,
  });

  let status: PlayerStatus = 'Healthy';
  if (seed.currentInjury) status = 'Injured';
  else if (risk.level === 'High' || fatigue >= 60) status = 'High Fatigue';

  return {
    id: `P${String(idx + 1).padStart(3, '0')}`,
    name: seed.name,
    number: seed.number,
    position: seed.position,
    age: Math.round(between(19, 33)),
    heightCm: Math.round(seed.position === 'Goalkeeper' ? between(186, 196) : between(170, 191)),
    weightKg: Math.round(seed.position === 'Goalkeeper' ? between(82, 92) : between(66, 86)),
    nationality: seed.nationality,
    status,
    injuryHistory: priorInjuries,
    currentInjury: seed.currentInjury,
    hrvBaseline,
    history,
    latest,
    fatigueIndex: fatigue,
    riskScore: risk.score,
    riskLevel: risk.level,
    riskFactors: risk.factors,
    sprintChangePct,
  };
}

/* ------------------------------------------------------------------ */
/* XAI alert engine                                                     */
/* ------------------------------------------------------------------ */
const INTERVENTIONS: Record<string, string[]> = {
  acwr: ['Reduce next 3 sessions’ volume by 20–25%', 'Cap high-speed running at 60% of weekly plan'],
  sprint: ['Remove max-velocity drills for 48 h', 'Eccentric posterior-chain work (e.g. low-volume Nordics)'],
  sleep: ['Sleep-hygiene check-in with performance staff', 'Shift session start later to protect sleep window'],
  fatigue: ['Modified session: technical only, RPE ≤ 5', 'Schedule massage therapy / soft-tissue work'],
  soreness: ['Physio assessment of affected muscle group', 'Targeted mobility + compression recovery'],
  history: ['Prioritise injury-prevention screening this week'],
  under: ['Progressively reload: +10–15% per week', 'Add compensatory conditioning session for non-starters'],
};

/** One action per risk driver first (in driver order), then fill with secondary actions. */
function pickInterventions(keys: string[], max = 4): string[] {
  const lists = keys.map((k) => INTERVENTIONS[k] ?? []);
  const out: string[] = [];
  for (let round = 0; out.length < max && lists.some((l) => l[round]); round++)
    for (const l of lists) if (l[round] && out.length < max && !out.includes(l[round])) out.push(l[round]);
  return out;
}

export function generateAlerts(players: Player[]): Alert[] {
  const alerts: Alert[] = [];
  const stamp = (h: number) => `${isoDate(TODAY)}T${String(h).padStart(2, '0')}:${String(Math.floor(rand() * 60)).padStart(2, '0')}:00`;

  for (const p of players) {
    const first = p.name.split(' ')[0];
    const last7 = p.history.slice(-7);
    const sleepEff = Math.round(mean(last7.map((d) => d.sleepEfficiency)));
    const hrv7 = mean(last7.map((d) => d.hrv));
    const hrvDrop = Math.round(((p.hrvBaseline - hrv7) / p.hrvBaseline) * 100);
    const sore = Object.entries(p.latest.soreness).sort((a, b) => b[1] - a[1])[0] as [MuscleGroup, number];
    const muscle = MUSCLE_LABELS[sore[0]].toLowerCase();

    if (p.status === 'Injured' && p.currentInjury) {
      alerts.push({
        id: `${p.id}-rtp`,
        playerId: p.id,
        playerName: p.name,
        severity: 'info',
        title: 'Return-to-play monitoring',
        explanation: `${p.name} is in rehab for a ${p.currentInjury.type.toLowerCase()}. Rehab load is at ${Math.round(p.latest.acwr * 100)}% of chronic baseline; expected return ${p.currentInjury.expectedReturn}.`,
        drivers: [`ACWR ${p.latest.acwr.toFixed(2)}`, `${MUSCLE_LABELS[sore[0]]} soreness ${sore[1]}/10`],
        interventions: ['Follow graded RTP protocol (stage-gated)', 'Rebuild chronic load before full-team training'],
        timestamp: stamp(8),
      });
      continue;
    }

    const drivers: string[] = [];
    const parts: string[] = [];
    const keys = p.riskFactors.filter((f) => f.contribution > 0.15).map((f) => f.key);

    if (p.sprintChangePct > 15) {
      parts.push(`sprint volume increased by ${Math.round(p.sprintChangePct)}% this week`);
      drivers.push(`Sprint Δ +${Math.round(p.sprintChangePct)}%`);
    }
    if (p.latest.acwr > ACWR_SAFE_MAX) {
      parts.push(`ACWR reached ${p.latest.acwr.toFixed(2)}${p.latest.acwr > ACWR_DANGER ? ' (danger zone)' : ''}`);
      drivers.push(`ACWR ${p.latest.acwr.toFixed(2)}`);
    }
    if (sleepEff < 80) {
      parts.push(`sleep efficiency dropped to ${sleepEff}%`);
      drivers.push(`Sleep eff. ${sleepEff}%`);
    }
    if (hrvDrop > 12) {
      parts.push(`HRV is ${hrvDrop}% below baseline`);
      drivers.push(`HRV −${hrvDrop}%`);
    }
    if (sore[1] >= 6) drivers.push(`${MUSCLE_LABELS[sore[0]]} soreness ${sore[1]}/10`);

    if (p.riskLevel !== 'Low' && parts.length) {
      const sentence = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} while ${parts[parts.length - 1]}` : parts[0];
      const strain = sore[1] >= 6 ? ` ${MUSCLE_LABELS[sore[0]]} strain risk elevated.` : ' Soft-tissue injury risk elevated.';
      alerts.push({
        id: `${p.id}-risk`,
        playerId: p.id,
        playerName: p.name,
        severity: p.riskLevel === 'High' ? 'critical' : 'warning',
        title: `${p.riskLevel} injury risk · ${Math.round(p.riskScore * 100)}%`,
        explanation: `${p.name}’s ${sentence}.${strain}`,
        drivers,
        interventions: pickInterventions(keys),
        timestamp: stamp(p.riskLevel === 'High' ? 7 : 9),
      });
    } else if (p.latest.acwr < ACWR_SAFE_MIN) {
      alerts.push({
        id: `${p.id}-under`,
        playerId: p.id,
        playerName: p.name,
        severity: 'warning',
        title: 'Under-loading detected',
        explanation: `${first}’s acute load has fallen to ${Math.round(p.latest.acwr * 100)}% of chronic (ACWR ${p.latest.acwr.toFixed(2)}). A sudden return to full load would create a spike — ${muscle} is the most loaded tissue.`,
        drivers: [`ACWR ${p.latest.acwr.toFixed(2)}`, `Acute ${p.latest.acuteLoad} AU`],
        interventions: INTERVENTIONS.under,
        timestamp: stamp(10),
      });
    }
  }

  const order = { critical: 0, warning: 1, info: 2 };
  return alerts.sort((a, b) => order[a.severity] - order[b.severity] || b.timestamp.localeCompare(a.timestamp));
}

/* ------------------------------------------------------------------ */
export const PLAYERS: Player[] = SEEDS.map(buildPlayer);
export const ALERTS: Alert[] = generateAlerts(PLAYERS);
