# PulseLoad — Athlete Performance & Injury Risk Tracker

React + TypeScript + Vite · Tailwind CSS · Recharts · Lucide React

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production build
```

## Structure

```
src/
├── types.ts                     # Domain model (Player, DailyMetrics, Alert…)
├── data/mockData.ts             # Seeded mock-data generator + XAI alert engine
├── lib/
│   ├── metrics.ts               # ACWR, Fatigue Index, logistic risk model
│   └── theme.ts                 # Semantic colours (status / risk / ACWR zones)
├── state/DashboardContext.tsx   # useReducer store: view, selected player, filters
├── components/
│   ├── layout/                  # Sidebar (nav + watchlist), Header
│   ├── ui/primitives.tsx        # Card, badges, avatar, segmented control, tooltip
│   ├── roster/                  # TeamSummary, RosterTable, RiskMatrix
│   ├── athlete/                 # ProfileBanner, KpiCards, RiskGauge,
│   │                            # WorkloadChart, MuscleHeatmap, RiskExplainer
│   └── alerts/AlertsPanel.tsx   # Alert feed with actionable interventions
└── views/                       # RosterView, AthleteView
```

## How the numbers are produced

**Mock data.** 18 players × 56 days, generated with a seeded RNG (stable across reloads).
It follows a weekly microcycle with the match on Saturday. Each player gets one loading
profile: `steady`, `building`, `spike`, `detrain` or `injured`. Recovery markers
(sleep, HRV, soreness) respond to the previous day's load and to the profile's stress state.

**Session load.** sRPE = RPE (CR-10) × minutes, in arbitrary units (AU).

**ACWR.** Acute load is the 7-day simple moving average. Chronic load is the 28-day simple
moving average. ACWR = acute ÷ chronic, pre-computed for every day.
The zones are: under-loaded below 0.8, sweet spot 0.8–1.3, caution 1.3–1.5, danger above 1.5.

**Fatigue Index (0–100).** A weighted composite over the 3-day mean:
- HRV suppression versus the player's own baseline: 40%
- Sleep deficit versus 8 h: 35%
- RPE: 25%

**Injury risk.** A logistic regression with fixed, interpretable coefficients over six
features: ACWR (U-shaped), fatigue, week-on-week sprint change, sleep efficiency, peak
soreness and injury history. Each feature's log-odds contribution is exposed, and the
"Why this risk score?" panel visualises it as an exact attribution for a linear model.
The tiers are Low below 35%, Medium 35–60% and High above 60%.

**Alerts.** Rule-based natural-language explanations are built from the triggered
drivers. Interventions are mapped from the top risk factors, with one action per driver.

## Swapping in real data
Replace `PLAYERS` in `src/data/mockData.ts` with your own `Player[]`, for example from GPS
or wellness APIs. Run raw daily rows through `withRollingLoads`, `fatigueIndex` and
`injuryRisk` from `lib/metrics.ts`. The UI needs no changes.

> The risk model is illustrative, with hand-set coefficients. Calibrate it on your own
> squad's injury data before using it for decisions.
