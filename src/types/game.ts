export type RoleId =
  | 'villico'
  | 'lupo'
  | 'veggente'
  | 'medium'
  | 'guardia'
  | 'massone'
  | 'indemoniato'
  | 'gufo'
  | 'criceto'
  | 'mitomane';

export type Faction = 'villaggio' | 'lupi' | 'solitario';

export type GamePhase = 'setup' | 'reveal' | 'night' | 'day' | 'victory';

export type DistributionMode = 'pass_device' | 'multi_device' | 'manual';

export interface RoleDefinition {
  id: RoleId;
  name: string;
  pluralName: string;
  faction: Faction;
  minRecommendedPlayers: number;
  iconName: string;
  badgeText: string;
  color: string;
  shortDesc: string;
  powerDesc: string;
  /** Didascalia letta dal Master ad alta voce quando chiama il ruolo */
  nightScript: string;
  wakesAtNight: boolean;
  seenAsWolfBySeer: boolean;
  countsAsWolfForVictory: boolean;
  mustBePair?: boolean;
  unique?: boolean;
}

export interface GameRules {
  /** 'standard' = preset ufficiali automatici, 'custom' = composizione libera */
  deckMode: 'standard' | 'custom';
  /** Nella Notte 1 i Lupi si riconoscono ma non sbranano */
  firstNightNoKill: boolean;
  /** La Guardia del Corpo agisce già dalla Notte 1 oppure dalla Notte 2 */
  guardFromNightOne: boolean;
  /** La Guardia del Corpo non può proteggere lo stesso giocatore due notti consecutive */
  guardNoConsecutiveSame: boolean;
  /** Il Master chiama ad alta voce anche i ruoli già eliminati per non dare indizi */
  callDeadRolesAtNight: boolean;
  /** Il Gufo manda automaticamente il bersaglio tra gli indiziati del giorno */
  owlForcesSuspect: boolean;
  /** Regola ufficiale 20+ giocatori: il Gufo diventa Letale (uccide i non-Mannari di notte) */
  lethalOwl: boolean;
  /** Promemoria regola ufficiale: i Fantasmi votano per gli indiziati ma non per il linciaggio */
  ghostsVoteSuspects: boolean;
  /** Variante ufficiale "La Minaccia Fantasma" (Spada e Scudo ai primi 2 eliminati) */
  phantomMenaceVariant: boolean;
  /** Durata timer discussione diurna in secondi */
  dayDiscussionSeconds: number;
  /** Durata timer arringa per indiziato in secondi */
  defenseSeconds: number;
}

export interface Player {
  id: string;
  name: string;
  roleId: RoleId | null;
  originalRoleId?: RoleId | null;
  alive: boolean;
  deathTurn?: number;
  deathPhase?: 'night' | 'day' | 'manual';
  deathReason?: string;
}

export interface NightActions {
  seerTargetId?: string;
  seerResult?: 'lupo' | 'non_lupo';
  guardTargetId?: string;
  owlTargetId?: string;
  mythomaniacTargetId?: string;
  mythomaniacCopiedRole?: RoleId;
  wolvesTargetId?: string;
  mediumTargetId?: string;
  mediumResult?: 'lupo' | 'non_lupo';
}

export interface NightSummary {
  turn: number;
  deaths: Array<{
    playerId: string;
    playerName: string;
    reason: string;
  }>;
  savedByGuard: boolean;
  wolfTargetWasHamster: boolean;
  owlMarkedId?: string;
  lethalOwlKilledId?: string;
}

export interface LogEntry {
  id: string;
  turn: number;
  phase: 'setup' | 'night' | 'day' | 'manual';
  text: string;
  timestamp: string;
}

export interface WinnerInfo {
  faction: Faction;
  title: string;
  subtitle: string;
}

export interface CustomCaptions {
  nightOpen: string;
  nightClose: string;
  dayDawn: string;
  dayVote: string;
  roleScripts: Partial<Record<RoleId, string>>;
  rolePowerOverrides: Partial<Record<RoleId, string>>;
}

export interface GameState {
  phase: GamePhase;
  setupStep: 1 | 2 | 3 | 4;
  turn: number;
  players: Player[];
  roleCounts: Record<RoleId, number>;
  rules: GameRules;
  captions: CustomCaptions;
  distributionMode: DistributionMode;
  revealIndex: number;
  nightStepIndex: number;
  nightActions: NightActions;
  lastGuardTargetId?: string;
  lastLynchedPlayerId?: string;
  lastNightSummary?: NightSummary;
  daySubphase: 'dawn' | 'discussion' | 'ballot' | 'lynch';
  nominatedIds: string[];
  logs: LogEntry[];
  winner: WinnerInfo | null;
}
