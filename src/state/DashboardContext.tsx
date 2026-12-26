import { createContext, useContext, useMemo, useReducer, type ReactNode } from 'react';
import { ALERTS, PLAYERS } from '../data/mockData';
import type { Alert, Player, PlayerStatus, Position } from '../types';

export type View = 'roster' | 'athlete' | 'alerts';

interface State {
  view: View;
  selectedPlayerId: string;
  search: string;
  statusFilter: PlayerStatus | 'All';
  positionFilter: Position | 'All';
  sidebarOpen: boolean;
}

type Action =
  | { type: 'setView'; view: View }
  | { type: 'selectPlayer'; id: string }
  | { type: 'setSearch'; value: string }
  | { type: 'setStatus'; value: State['statusFilter'] }
  | { type: 'setPosition'; value: State['positionFilter'] }
  | { type: 'toggleSidebar'; open?: boolean };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'setView':
      return { ...state, view: action.view, sidebarOpen: false };
    case 'selectPlayer':
      return { ...state, selectedPlayerId: action.id, view: 'athlete', sidebarOpen: false };
    case 'setSearch':
      return { ...state, search: action.value };
    case 'setStatus':
      return { ...state, statusFilter: action.value };
    case 'setPosition':
      return { ...state, positionFilter: action.value };
    case 'toggleSidebar':
      return { ...state, sidebarOpen: action.open ?? !state.sidebarOpen };
  }
}

interface Ctx {
  state: State;
  dispatch: React.Dispatch<Action>;
  players: Player[];
  filteredPlayers: Player[];
  selectedPlayer: Player;
  alerts: Alert[];
}

const DashboardContext = createContext<Ctx | null>(null);

export function DashboardProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, {
    view: 'roster',
    selectedPlayerId: PLAYERS[0].id,
    search: '',
    statusFilter: 'All',
    positionFilter: 'All',
    sidebarOpen: false,
  });

  const filteredPlayers = useMemo(() => {
    const q = state.search.trim().toLowerCase();
    return PLAYERS.filter(
      (p) =>
        (state.statusFilter === 'All' || p.status === state.statusFilter) &&
        (state.positionFilter === 'All' || p.position === state.positionFilter) &&
        (!q || p.name.toLowerCase().includes(q) || String(p.number) === q),
    );
  }, [state.search, state.statusFilter, state.positionFilter]);

  const selectedPlayer = PLAYERS.find((p) => p.id === state.selectedPlayerId) ?? PLAYERS[0];

  const value = useMemo(
    () => ({ state, dispatch, players: PLAYERS, filteredPlayers, selectedPlayer, alerts: ALERTS }),
    [state, filteredPlayers, selectedPlayer],
  );
  return <DashboardContext.Provider value={value}>{children}</DashboardContext.Provider>;
}

export function useDashboard() {
  const ctx = useContext(DashboardContext);
  if (!ctx) throw new Error('useDashboard must be used inside <DashboardProvider>');
  return ctx;
}
