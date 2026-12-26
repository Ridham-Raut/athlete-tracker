import { AlertsPanel } from '../components/alerts/AlertsPanel';
import { RiskMatrix } from '../components/roster/RiskMatrix';
import { RosterTable } from '../components/roster/RosterTable';
import { TeamSummary } from '../components/roster/TeamSummary';

export function RosterView() {
  return (
    <div className="space-y-4">
      <TeamSummary />
      <div className="grid gap-4 2xl:grid-cols-[1fr_400px]">
        <div className="min-w-0 space-y-4">
          <RosterTable />
          <RiskMatrix />
        </div>
        <AlertsPanel compact limit={6} />
      </div>
    </div>
  );
}
