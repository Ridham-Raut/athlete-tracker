import { AlertsPanel } from './components/alerts/AlertsPanel';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import { DashboardProvider, useDashboard } from './state/DashboardContext';
import { AthleteView } from './views/AthleteView';
import { RosterView } from './views/RosterView';

function Main() {
  const { state } = useDashboard();
  return (
    <div className="min-h-screen lg:pl-64">
      <Header />
      <main className="mx-auto max-w-[1600px] p-4 md:p-6">
        {state.view === 'roster' && <RosterView />}
        {state.view === 'athlete' && <AthleteView />}
        {state.view === 'alerts' && (
          <div className="mx-auto max-w-3xl">
            <AlertsPanel />
          </div>
        )}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <DashboardProvider>
      <Sidebar />
      <Main />
    </DashboardProvider>
  );
}
