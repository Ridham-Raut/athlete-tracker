import { AlertsPanel } from '../components/alerts/AlertsPanel';
import { KpiCards } from '../components/athlete/KpiCards';
import { MuscleHeatmap } from '../components/athlete/MuscleHeatmap';
import { ProfileBanner } from '../components/athlete/ProfileBanner';
import { RiskExplainer } from '../components/athlete/RiskExplainer';
import { WorkloadChart } from '../components/athlete/WorkloadChart';
import { useDashboard } from '../state/DashboardContext';

export function AthleteView() {
  const { selectedPlayer: p } = useDashboard();
  return (
    <div className="space-y-4">
      <ProfileBanner player={p} />
      <KpiCards player={p} />
      <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-4">
          <WorkloadChart player={p} />
          <MuscleHeatmap player={p} />
        </div>
        <div className="space-y-4">
          <AlertsPanel playerId={p.id} />
          <RiskExplainer player={p} />
        </div>
      </div>
    </div>
  );
}
