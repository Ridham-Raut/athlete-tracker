import { Activity, BellRing, LayoutGrid, Settings, UserRound, X } from 'lucide-react';
import { useDashboard, type View } from '../../state/DashboardContext';
import { Avatar } from '../ui/primitives';

const NAV: { view: View; label: string; icon: typeof LayoutGrid }[] = [
  { view: 'roster', label: 'Roster Overview', icon: LayoutGrid },
  { view: 'athlete', label: 'Athlete Deep-Dive', icon: UserRound },
  { view: 'alerts', label: 'AI Alerts', icon: BellRing },
];

export function Sidebar() {
  const { state, dispatch, alerts, players } = useDashboard();
  const critical = alerts.filter((a) => a.severity === 'critical').length;
  const watchlist = players.filter((p) => p.riskLevel === 'High' || p.status === 'Injured');

  return (
    <>
      {/* mobile backdrop */}
      <div
        onClick={() => dispatch({ type: 'toggleSidebar', open: false })}
        className={`fixed inset-0 z-30 bg-black/60 backdrop-blur-sm transition lg:hidden ${state.sidebarOpen ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
      />
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-surface-700 bg-surface-900 transition-transform lg:translate-x-0 ${
          state.sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-surface-700 px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-400 to-sky-500">
              <Activity className="h-4.5 w-4.5 text-surface-950" strokeWidth={2.5} size={18} />
            </div>
            <div className="leading-tight">
              <div className="text-sm font-semibold text-white">PulseLoad</div>
              <div className="text-[10px] uppercase tracking-widest text-slate-500">Performance Lab</div>
            </div>
          </div>
          <button className="text-slate-400 lg:hidden" onClick={() => dispatch({ type: 'toggleSidebar', open: false })} aria-label="Close menu">
            <X size={18} />
          </button>
        </div>

        <nav className="space-y-1 p-3">
          {NAV.map(({ view, label, icon: Icon }) => {
            const active = state.view === view;
            return (
              <button
                key={view}
                onClick={() => dispatch({ type: 'setView', view })}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${
                  active ? 'bg-surface-700/70 text-white' : 'text-slate-400 hover:bg-surface-800 hover:text-slate-200'
                }`}
              >
                <Icon size={17} className={active ? 'text-emerald-400' : ''} />
                <span className="flex-1 text-left">{label}</span>
                {view === 'alerts' && critical > 0 && (
                  <span className="num rounded-full bg-rose-500/20 px-1.5 text-[11px] font-semibold text-rose-300">{critical}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="mt-2 flex-1 overflow-y-auto px-3">
          <div className="card-title px-3 pb-2">Watchlist</div>
          <div className="space-y-0.5">
            {watchlist.map((p) => (
              <button
                key={p.id}
                onClick={() => dispatch({ type: 'selectPlayer', id: p.id })}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-1.5 text-left transition hover:bg-surface-800 ${
                  state.view === 'athlete' && state.selectedPlayerId === p.id ? 'bg-surface-800' : ''
                }`}
              >
                <Avatar name={p.name} status={p.status} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] text-slate-200">{p.name}</div>
                  <div className="text-[11px] text-slate-500">
                    #{p.number} · {p.position}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="border-t border-surface-700 p-3">
          <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-400 hover:bg-surface-800 hover:text-slate-200">
            <Settings size={17} /> Settings
          </button>
        </div>
      </aside>
    </>
  );
}
