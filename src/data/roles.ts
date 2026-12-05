import { CustomCaptions, GameRules, RoleDefinition, RoleId } from '../types/game';

export const MIN_PLAYERS = 9;

export const ROLES: Record<RoleId, RoleDefinition> = {
  lupo: {
    id: 'lupo',
    name: 'Lupo Mannaro',
    pluralName: 'Lupi Mannari',
    faction: 'lupi',
    minRecommendedPlayers: 9,
    iconName: 'Wolf',
    badgeText: 'Lupo',
    color: '#9e1c1c',
    shortDesc: 'Sbrana un abitante ogni notte',
    powerDesc:
      'Ogni notte i Lupi Mannari aprono gli occhi, si riconoscono e si mettono silenziosamente d’accordo per sbranare un giocatore. Di giorno fingono di essere normali umani.',
    nightScript:
      'I Lupi Mannari aprono gli occhi e scelgono silenziosamente una persona da sbranare.',
    wakesAtNight: true,
    seenAsWolfBySeer: true,
    countsAsWolfForVictory: true,
  },
  villico: {
    id: 'villico',
    name: 'Villico',
    pluralName: 'Villici',
    faction: 'villaggio',
    minRecommendedPlayers: 9,
    iconName: 'Villager',
    badgeText: 'Villaggio',
    color: '#2d5a7b',
    shortDesc: 'Umano senza poteri notturni',
    powerDesc:
      'È un normale abitante del villaggio. Di notte dorme; di giorno partecipa alla discussione e vota per smascherare e linciare i Lupi Mannari.',
    nightScript: '',
    wakesAtNight: false,
    seenAsWolfBySeer: false,
    countsAsWolfForVictory: false,
  },
  veggente: {
    id: 'veggente',
    name: 'Veggente',
    pluralName: 'Veggenti',
    faction: 'villaggio',
    minRecommendedPlayers: 9,
    iconName: 'Seer',
    badgeText: 'Villaggio',
    color: '#6b3fa0',
    shortDesc: 'Indaga ogni notte se un giocatore è Lupo',
    powerDesc:
      'Ogni notte indica un giocatore ancora in vita e scopre se si tratta di un Lupo Mannaro oppure no. Se indaga il Criceto Mannaro, quest’ultimo muore.',
    nightScript:
      'Il Veggente apre gli occhi e sceglie una persona di cui vuole conoscere la natura.',
    wakesAtNight: true,
    seenAsWolfBySeer: false,
    countsAsWolfForVictory: false,
    unique: true,
  },
  medium: {
    id: 'medium',
    name: 'Medium',
    pluralName: 'Medium',
    faction: 'villaggio',
    minRecommendedPlayers: 9,
    iconName: 'Medium',
    badgeText: 'Villaggio',
    color: '#1b6d70',
    shortDesc: 'Scopre se il linciato al rogo era Lupo',
    powerDesc:
      'Dalla seconda notte in poi, scopre all’inizio della notte se la persona linciata al rogo nel turno precedente era un Lupo Mannaro oppure no.',
    nightScript:
      'Il Medium apre gli occhi per sapere se il giocatore linciato ieri era un Lupo Mannaro.',
    wakesAtNight: true,
    seenAsWolfBySeer: false,
    countsAsWolfForVictory: false,
    unique: true,
  },
  indemoniato: {
    id: 'indemoniato',
    name: 'Indemoniato',
    pluralName: 'Indemoniati',
    faction: 'lupi',
    minRecommendedPlayers: 10,
    iconName: 'Possessed',
    badgeText: 'Pro-Lupi',
    color: '#b45309',
    shortDesc: 'Umano alleato dei Lupi (non li conosce)',
    powerDesc:
      'È un umano a tutti gli effetti (risulta Non Lupo al Veggente), ma parteggia per i Lupi Mannari senza sapere chi siano: vince se vincono i Lupi.',
    nightScript: '',
    wakesAtNight: false,
    seenAsWolfBySeer: false,
    countsAsWolfForVictory: false,
    unique: true,
  },
  guardia: {
    id: 'guardia',
    name: 'Guardia del Corpo',
    pluralName: 'Guardie del Corpo',
    faction: 'villaggio',
    minRecommendedPlayers: 11,
    iconName: 'Guard',
    badgeText: 'Villaggio',
    color: '#1f6f4a',
    shortDesc: 'Protegge un giocatore dallo sbrano',
    powerDesc:
      'Dalla seconda notte in poi (prima dei Lupi), indica un giocatore diverso da sé da proteggere: se i Lupi scelgono quella persona, nella notte nessuno è sbranato.',
    nightScript:
      'La Guardia del Corpo apre gli occhi e sceglie una persona da proteggere questa notte.',
    wakesAtNight: true,
    seenAsWolfBySeer: false,
    countsAsWolfForVictory: false,
    unique: true,
  },
  gufo: {
    id: 'gufo',
    name: 'Gufo',
    pluralName: 'Gufi',
    faction: 'villaggio',
    minRecommendedPlayers: 12,
    iconName: 'Owl',
    badgeText: 'Villaggio',
    color: '#4338ca',
    shortDesc: 'Manda il gufato tra gli indiziati (Letale con 20+)',
    powerDesc:
      'Ogni notte indica un giocatore che entra di diritto tra gli indiziati del giorno. Con 20 o più giocatori diventa Gufo Letale: se il gufato non è un Mannaro (Lupo o Criceto), muore all’alba.',
    nightScript:
      'Il Gufo apre gli occhi e indica il giocatore da gufare per la giornata seguente.',
    wakesAtNight: true,
    seenAsWolfBySeer: false,
    countsAsWolfForVictory: false,
    unique: true,
  },
  massone: {
    id: 'massone',
    name: 'Massone',
    pluralName: 'Massoni',
    faction: 'villaggio',
    minRecommendedPlayers: 13,
    iconName: 'Mason',
    badgeText: 'Villaggio (Coppia)',
    color: '#854d0e',
    shortDesc: 'Si riconoscono nella prima notte (sempre in coppia)',
    powerDesc:
      'Vanno aggiunti sempre in coppia (2 giocatori). Solo durante la prima notte aprono gli occhi insieme e si riconoscono come umani fidati.',
    nightScript:
      'I Massoni aprono gli occhi e si riconoscono reciprocamente.',
    wakesAtNight: true,
    seenAsWolfBySeer: false,
    countsAsWolfForVictory: false,
    mustBePair: true,
  },
  criceto: {
    id: 'criceto',
    name: 'Criceto Mannaro',
    pluralName: 'Criceti Mannari',
    faction: 'solitario',
    minRecommendedPlayers: 15,
    iconName: 'Hamster',
    badgeText: 'Solitario',
    color: '#a16207',
    shortDesc: 'Vince da solo se sopravvive; muore se visto dal Veggente',
    powerDesc:
      'Non può essere sbranato dai Lupi Mannari (se lo scelgono, non muore nessuno), ma muore se indagato dal Veggente. È l’unico vincitore se è ancora vivo quando la partita termina.',
    nightScript: '',
    wakesAtNight: false,
    seenAsWolfBySeer: false,
    countsAsWolfForVictory: false,
    unique: true,
  },
  mitomane: {
    id: 'mitomane',
    name: 'Mitomane',
    pluralName: 'Mitomani',
    faction: 'villaggio',
    minRecommendedPlayers: 16,
    iconName: 'Mythomaniac',
    badgeText: 'Variabile',
    color: '#9d174d',
    shortDesc: 'Alla fine della Notte 2 copia un giocatore vivo',
    powerDesc:
      'Alla fine della seconda notte indica un giocatore vivo: se è un Lupo diventa Lupo, se è il Veggente diventa Veggente, altrimenti resta un umano normale fino a fine partita.',
    nightScript:
      'Il Mitomane apre gli occhi (Notte 2) e indica il giocatore di cui vuole copiare il ruolo.',
    wakesAtNight: true,
    seenAsWolfBySeer: false,
    countsAsWolfForVictory: false,
    unique: true,
  },
};

export const ROLE_ORDER: RoleId[] = [
  'lupo',
  'veggente',
  'medium',
  'indemoniato',
  'guardia',
  'gufo',
  'massone',
  'criceto',
  'mitomane',
  'villico',
];

export const DEFAULT_RULES: GameRules = {
  deckMode: 'standard',
  firstNightNoKill: true,
  guardFromNightOne: false,
  guardNoConsecutiveSame: true,
  callDeadRolesAtNight: true,
  owlForcesSuspect: true,
  lethalOwl: false,
  ghostsVoteSuspects: true,
  phantomMenaceVariant: false,
  dayDiscussionSeconds: 180,
  defenseSeconds: 45,
};

export const DEFAULT_CAPTIONS: CustomCaptions = {
  nightOpen:
    'È notte, chiudete tutti gli occhi e battete ritmicamente una mano sul tavolo.',
  nightClose:
    'La notte è terminata. Tutti i giocatori tengano ancora gli occhi chiusi fino al mio segnale.',
  dayDawn:
    'È giorno, aprite tutti gli occhi! Ecco cosa è successo stanotte al villaggio di Tabula.',
  dayVote:
    'Terminate le arringhe, chi è ancora vivo (esclusi indiziati e fantasmi) voti in segreto chi linciare.',
  roleScripts: {},
  rolePowerOverrides: {},
};

export function emptyRoleCounts(): Record<RoleId, number> {
  return {
    lupo: 0,
    villico: 0,
    veggente: 0,
    medium: 0,
    guardia: 0,
    massone: 0,
    indemoniato: 0,
    gufo: 0,
    criceto: 0,
    mitomane: 0,
  };
}

/**
 * Composizione ufficiale dal regolamento di Lupus in Tabula (9 - 24+ giocatori):
 * - 2 Lupi fino a 15 giocatori, 3 Lupi da 16+ (4 da 22+)
 * - 1 Veggente sempre presente
 * - Personaggi speciali introdotti progressivamente dai loro minimi consigliati:
 *   Medium (9), Indemoniato (10), Guardia (11), Gufo (12), Massoni x2 (13), Criceto (15), Mitomane (16)
 */
export function getStandardDeckForPlayerCount(playerCount: number): Record<RoleId, number> {
  const counts = emptyRoleCounts();
  if (playerCount <= 0) return counts;

  let wolves = 2;
  if (playerCount >= 16 && playerCount < 22) wolves = 3;
  else if (playerCount >= 22) wolves = 4;

  counts.lupo = wolves;
  counts.veggente = 1;
  if (playerCount >= 9) counts.medium = 1;
  if (playerCount >= 10) counts.indemoniato = 1;
  if (playerCount >= 11) counts.guardia = 1;
  if (playerCount >= 12) counts.gufo = 1;
  if (playerCount >= 13) counts.massone = 2;
  if (playerCount >= 15) counts.criceto = 1;
  if (playerCount >= 16) counts.mitomane = 1;

  const specialSum = Object.values(counts).reduce((s, n) => s + n, 0);
  if (specialSum > playerCount) {
    const trimOrder: RoleId[] = [
      'mitomane',
      'criceto',
      'massone',
      'gufo',
      'guardia',
      'indemoniato',
      'medium',
    ];
    let excess = specialSum - playerCount;
    for (const r of trimOrder) {
      if (excess <= 0) break;
      if (r === 'massone' && counts.massone === 2) {
        counts.massone = 0;
        excess -= 2;
      } else {
        const take = Math.min(counts[r], excess);
        counts[r] -= take;
        excess -= take;
      }
    }
  }

  const assigned = Object.values(counts).reduce((sum, n) => sum + n, 0);
  counts.villico = Math.max(0, playerCount - assigned);
  return counts;
}

export function getRoleScript(roleId: RoleId, captions: CustomCaptions): string {
  return captions.roleScripts[roleId]?.trim() || ROLES[roleId].nightScript;
}

export function getRolePower(roleId: RoleId, captions: CustomCaptions): string {
  return captions.rolePowerOverrides[roleId]?.trim() || ROLES[roleId].powerDesc;
}
