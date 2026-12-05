import { DEFAULT_CAPTIONS, DEFAULT_RULES, emptyRoleCounts, getStandardDeckForPlayerCount } from '../data/roles';
import { GameState, Player, RoleId } from '../types/game';

const GAME_STATE_KEY = 'lupus_master_game_state_v1';
const SAVED_ROSTER_KEY = 'lupus_master_saved_roster_v1';

export function createInitialGameState(): GameState {
  const defaultPlayers: Player[] = [];
  return {
    phase: 'setup',
    setupStep: 1,
    turn: 0,
    players: defaultPlayers,
    roleCounts: emptyRoleCounts(),
    rules: { ...DEFAULT_RULES },
    captions: { ...DEFAULT_CAPTIONS, roleScripts: {}, rolePowerOverrides: {} },
    distributionMode: 'pass_device',
    revealIndex: 0,
    nightStepIndex: 0,
    nightActions: {},
    daySubphase: 'dawn',
    nominatedIds: [],
    logs: [],
    winner: null,
  };
}

export function saveGameState(state: GameState): void {
  try {
    localStorage.setItem(GAME_STATE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export function loadGameState(): GameState | null {
  try {
    const raw = localStorage.getItem(GAME_STATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || !Array.isArray(parsed.players)) return null;
    return {
      ...createInitialGameState(),
      ...parsed,
      rules: { ...DEFAULT_RULES, ...(parsed.rules || {}) },
      captions: {
        ...DEFAULT_CAPTIONS,
        ...(parsed.captions || {}),
        roleScripts: parsed.captions?.roleScripts || {},
        rolePowerOverrides: parsed.captions?.rolePowerOverrides || {},
      },
    };
  } catch {
    return null;
  }
}

export function saveRosterNames(names: string[]): void {
  try {
    localStorage.setItem(SAVED_ROSTER_KEY, JSON.stringify(names));
  } catch {
    // ignore
  }
}

export function loadRosterNames(): string[] {
  try {
    const raw = localStorage.getItem(SAVED_ROSTER_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function buildDeckArray(roleCounts: Record<RoleId, number>): RoleId[] {
  const deck: RoleId[] = [];
  (Object.keys(roleCounts) as RoleId[]).forEach((roleId) => {
    const count = Math.max(0, roleCounts[roleId] || 0);
    for (let i = 0; i < count; i++) {
      deck.push(roleId);
    }
  });
  return deck;
}

export function syncDeckWithPlayers(
  playersCount: number,
  currentCounts: Record<RoleId, number>,
  deckMode: 'standard' | 'custom'
): Record<RoleId, number> {
  if (deckMode === 'standard') {
    return getStandardDeckForPlayerCount(playersCount);
  }
  return currentCounts;
}
