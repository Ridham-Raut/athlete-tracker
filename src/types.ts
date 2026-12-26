export type Position = 'Goalkeeper' | 'Defender' | 'Midfielder' | 'Forward';
export type PlayerStatus = 'Healthy' | 'High Fatigue' | 'Injured';
export type RiskLevel = 'Low' | 'Medium' | 'High';

export type MuscleGroup =
  | 'hamstrings'
  | 'quads'
  | 'calves'
  | 'glutes'
  | 'groin'
  | 'hipFlexors'
  | 'lowerBack'
  | 'shoulders';

export type MuscleSoreness = Record<MuscleGroup, number>; // 1–10

export interface DailyMetrics {
  date: string; // ISO yyyy-mm-dd
  sleepHours: number;
  sleepEfficiency: number; // %
  hrv: number; // RMSSD, ms
  rpe: number; // 0–10 (CR-10)
  durationMin: number;
  sessionLoad: number; // sRPE = RPE × minutes (AU)
  totalDistanceKm: number;
  sprintDistanceM: number; // > 25 km/h
  soreness: MuscleSoreness;
  // pre-calculated rolling metrics
  acuteLoad: number; // 7-day average
  chronicLoad: number; // 28-day average
  acwr: number;
}

export interface InjuryRecord {
  date: string;
  type: string;
  muscle: MuscleGroup | null;
  daysOut: number;
}

export interface RiskFactor {
  key: string;
  label: string;
  value: string;
  contribution: number; // log-odds contribution (+ raises risk)
}

export interface Player {
  id: string;
  name: string;
  number: number;
  position: Position;
  age: number;
  heightCm: number;
  weightKg: number;
  nationality: string;
  status: PlayerStatus;
  injuryHistory: InjuryRecord[];
  currentInjury?: { type: string; expectedReturn: string };
  hrvBaseline: number;
  history: DailyMetrics[];
  // derived snapshot (latest day)
  latest: DailyMetrics;
  fatigueIndex: number; // 0–100
  riskScore: number; // 0–1 probability
  riskLevel: RiskLevel;
  riskFactors: RiskFactor[];
  sprintChangePct: number; // this week vs previous week
}

export type AlertSeverity = 'critical' | 'warning' | 'info';

export interface Alert {
  id: string;
  playerId: string;
  playerName: string;
  severity: AlertSeverity;
  title: string;
  explanation: string;
  drivers: string[];
  interventions: string[];
  timestamp: string;
}
