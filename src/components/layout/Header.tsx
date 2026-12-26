import { Bell, CalendarDays, Menu, Search } from 'lucide-react';
import { useDashboard } from '../../state/DashboardContext';

const TITLES = {
  roster: { title: 'Roster Overview', sub: 'First Team · Squad readiness & workload' },
  athlete: { title: 'Athlete Deep-Dive', sub: 'Individual load, recovery & risk profile' },
  alerts: { title: 'AI Alerts & Explanations', sub: 'Explainable risk flags with recommended interventions' },
};

export function Header() {
  const { state, dispatch, alerts } = useDashboard();
  const t = TITLES[state.view];

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-surface-700 bg-surface-950/85 px-4 backdrop-blur md:px-6">
      <button className="rounded-lg p-2 text-slate-400 hover:bg-surface-800 lg:hidden" onClick={() => dispatch({ type: 'toggleSidebar' })} aria-label="Open menu">
        <Menu size={18} />
      </button>
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-base font-semibold text-white">{t.title}</h1>
        <p className="hidden truncate text-xs text-slate-500 sm:block">{t.sub}</p>
      </div>

      <div className="relative hidden md:block">
        <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
        <input
          value={state.search}
          onChange={(e) => {
            dispatch({ type: 'setSearch', value: e.target.value });
            if (state.view !== 'roster') dispatch({ type: 'setView', view: 'roster' });
          }}
          placeholder="Search athletes or #number"
          className="h-9 w-64 rounded-lg border border-surface-700 bg-surface-900 pl-9 pr-3 text-sm text-slate-200 placeholder:text-slate-500 focus:border-emerald-400/50 focus:outline-none focus:ring-2 focus:ring-emerald-400/20"
        />
      </div>

      <div className="hidden items-center gap-2 rounded-lg border border-surface-700 bg-surface-900 px-3 py-1.5 text-xs text-slate-400 sm:flex">
        <CalendarDays size={14} />
        <span className="num">Thu 08 Oct 2026</span>
        <span className="rounded bg-surface-700 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">MD-2</span>
      </div>

      <button
        onClick={() => dispatch({ type: 'setView', view: 'alerts' })}
        className="relative rounded-lg border border-surface-700 bg-surface-900 p-2 text-slate-400 hover:text-slate-200"
        aria-label="Alerts"
      >
        <Bell size={16} />
        <span className="num absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
          {alerts.length}
        </span>
      </button>
    </header>
  );
}
