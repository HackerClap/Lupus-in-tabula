import { getRoleScript, ROLES } from '../data/roles';
import { CustomCaptions, GameRules, Player, RoleId } from '../types/game';

export type NightStepKind =
  | 'intro'
  | 'massone'
  | 'medium'
  | 'veggente'
  | 'guardia'
  | 'gufo'
  | 'lupo'
  | 'mitomane'
  | 'outro';

export interface NightStep {
  id: string;
  kind: NightStepKind;
  roleId?: RoleId;
  title: string;
  script: string;
  /** True se il ruolo era nel mazzo ma tutti i possessori sono già morti */
  allDeadBluff: boolean;
  /** True se in questa tappa i lupi si riconoscono soltanto (Notte 1) */
  wolvesMeetOnly?: boolean;
  actors: Player[];
}

function hasRoleInMatch(players: Player[], roleId: RoleId): boolean {
  return players.some((p) => p.roleId === roleId || p.originalRoleId === roleId);
}

function getLivingActors(players: Player[], roleId: RoleId): Player[] {
  return players.filter((p) => p.alive && p.roleId === roleId);
}

/**
 * Costruisce la sequenza ordinata delle tappe da seguire durante la notte corrente.
 */
export function buildNightSteps(
  turn: number,
  players: Player[],
  rules: GameRules,
  captions: CustomCaptions,
  lastLynchedPlayerId?: string
): NightStep[] {
  const steps: NightStep[] = [
    {
      id: 'night-intro',
      kind: 'intro',
      title: `Inizio Notte ${turn}`,
      script: captions.nightOpen,
      allDeadBluff: false,
      actors: [],
    },
  ];

  const maybeAddRoleStep = (
    kind: NightStepKind,
    roleId: RoleId,
    title: string,
    extra?: Partial<NightStep>
  ) => {
    const inMatch = hasRoleInMatch(players, roleId);
    if (!inMatch) return;

    const living = getLivingActors(players, roleId);
    if (living.length === 0 && !rules.callDeadRolesAtNight) return;

    steps.push({
      id: `night-${turn}-${kind}`,
      kind,
      roleId,
      title,
      script: getRoleScript(roleId, captions) || ROLES[roleId].nightScript,
      allDeadBluff: living.length === 0,
      actors: living,
      ...extra,
    });
  };

  // 1. Massoni (solo Notte 1)
  if (turn === 1) {
    maybeAddRoleStep('massone', 'massone', 'Massoni (Riconoscimento)');
  }

  // 2. Medium (dalla Notte 2 in poi, se c'è stato almeno un rogo)
  if (turn >= 2 && lastLynchedPlayerId) {
    maybeAddRoleStep('medium', 'medium', 'Medium');
  }

  // 3. Veggente (ogni notte)
  maybeAddRoleStep('veggente', 'veggente', 'Veggente');

  // 4. Guardia del Corpo (dalla Notte 1 se configurato, altrimenti dalla Notte 2)
  if (turn >= 2 || rules.guardFromNightOne) {
    maybeAddRoleStep('guardia', 'guardia', 'Guardia del Corpo');
  }

  // 5. Gufo (ogni notte se presente, o dalla Notte 2 se firstNightNoKill? Di solito ogni notte se ci sarà giorno)
  maybeAddRoleStep('gufo', 'gufo', 'Gufo');

  // 6. Lupi Mannari
  const wolvesMeetOnly = turn === 1 && rules.firstNightNoKill;
  maybeAddRoleStep(
    'lupo',
    'lupo',
    wolvesMeetOnly ? 'Lupi Mannari (Riconoscimento)' : 'Lupi Mannari (Sbrano)',
    {
      wolvesMeetOnly,
      script: wolvesMeetOnly
        ? 'Si svegliano i Lupi Mannari. Guardatevi negli occhi per riconoscervi (questa notte non si sbrana).'
        : getRoleScript('lupo', captions),
    }
  );

  // 7. Mitomane (solo alla fine della Notte 2)
  if (turn === 2) {
    maybeAddRoleStep('mitomane', 'mitomane', 'Mitomane (Trasformazione)');
  }

  steps.push({
    id: 'night-outro',
    kind: 'outro',
    title: `Fine Notte ${turn}`,
    script: captions.nightClose,
    allDeadBluff: false,
    actors: [],
  });

  return steps;
}
