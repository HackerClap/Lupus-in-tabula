import { ROLES } from '../data/roles';
import { GameRules, NightActions, NightSummary, Player, RoleId } from '../types/game';

export function isSeenAsWolf(player: Player | undefined): boolean {
  if (!player || !player.roleId) return false;
  return ROLES[player.roleId].seenAsWolfBySeer;
}

export interface NightResolutionOutput {
  updatedPlayers: Player[];
  summary: NightSummary;
  logs: string[];
  newLastGuardTargetId?: string;
}

export function resolveNight(
  turn: number,
  players: Player[],
  actions: NightActions,
  rules: GameRules
): NightResolutionOutput {
  const updatedPlayers = players.map((p) => ({ ...p }));
  const deaths: NightSummary['deaths'] = [];
  const logs: string[] = [];

  let savedByGuard = false;
  let wolfTargetWasHamster = false;
  let lethalOwlKilledId: string | undefined;

  // 1. Veggente -> controlla Criceto Mannaro
  if (actions.seerTargetId) {
    const seerTarget = updatedPlayers.find((p) => p.id === actions.seerTargetId);
    if (seerTarget) {
      const seerLabel = isSeenAsWolf(seerTarget) ? 'LUPO' : 'NON Lupo';
      logs.push(`Veggente ha indagato ${seerTarget.name}: risultato ${seerLabel}.`);
      if (seerTarget.roleId === 'criceto' && seerTarget.alive) {
        seerTarget.alive = false;
        seerTarget.deathTurn = turn;
        seerTarget.deathPhase = 'night';
        seerTarget.deathReason = 'Visto dal Veggente (Criceto Mannaro)';
        deaths.push({
          playerId: seerTarget.id,
          playerName: seerTarget.name,
          reason: 'Trovato morto (Criceto Mannaro visto dal Veggente)',
        });
        logs.push(`${seerTarget.name} (Criceto Mannaro) è morto perché visto dal Veggente.`);
      }
    }
  }

  // 2. Guardia del Corpo
  if (actions.guardTargetId) {
    const guarded = updatedPlayers.find((p) => p.id === actions.guardTargetId);
    if (guarded) {
      logs.push(`Guardia del Corpo ha protetto ${guarded.name}.`);
    }
  }

  // 3. Medium
  if (actions.mediumTargetId && actions.mediumResult) {
    const lynched = updatedPlayers.find((p) => p.id === actions.mediumTargetId);
    if (lynched) {
      logs.push(
        `Medium ha saputo che ${lynched.name} era ${
          actions.mediumResult === 'lupo' ? 'un Lupo Mannaro' : 'NON Lupo'
        }.`
      );
    }
  }

  // 4. Lupi Mannari
  const wolvesCanKill = !(turn === 1 && rules.firstNightNoKill);
  if (wolvesCanKill && actions.wolvesTargetId) {
    const victim = updatedPlayers.find((p) => p.id === actions.wolvesTargetId);
    if (victim) {
      if (actions.guardTargetId && actions.guardTargetId === victim.id) {
        savedByGuard = true;
        logs.push(
          `I Lupi hanno scelto ${victim.name}, ma era protetto dalla Guardia del Corpo: nessuno sbranato.`
        );
      } else if (victim.roleId === 'criceto') {
        wolfTargetWasHamster = true;
        logs.push(
          `I Lupi hanno scelto ${victim.name}, ma è il Criceto Mannaro: nessuno sbranato.`
        );
      } else if (victim.alive) {
        victim.alive = false;
        victim.deathTurn = turn;
        victim.deathPhase = 'night';
        victim.deathReason = 'Sbranato dai Lupi Mannari';
        deaths.push({
          playerId: victim.id,
          playerName: victim.name,
          reason: 'Sbranato dai Lupi Mannari',
        });
        logs.push(`I Lupi Mannari hanno sbranato ${victim.name}.`);
      }
    }
  }

  // 5. Gufo (normale o Letale con 20+ giocatori)
  if (actions.owlTargetId) {
    const owled = updatedPlayers.find((p) => p.id === actions.owlTargetId);
    if (owled) {
      const isLethalActive = rules.lethalOwl || players.length >= 20;
      const isMannaro = owled.roleId === 'lupo' || owled.roleId === 'criceto';
      if (isLethalActive && !isMannaro && owled.alive) {
        owled.alive = false;
        owled.deathTurn = turn;
        owled.deathPhase = 'night';
        owled.deathReason = 'Ucciso dal Gufo Letale';
        lethalOwlKilledId = owled.id;
        deaths.push({
          playerId: owled.id,
          playerName: owled.name,
          reason: 'Colpito dal Gufo Letale (non era un Mannaro)',
        });
        logs.push(`Gufo Letale: ${owled.name} non era un Mannaro ed è morto all’alba.`);
      } else {
        logs.push(`Il Gufo ha gufato ${owled.name} per il giorno seguente.`);
      }
    }
  }

  // 6. Mitomane (Notte 2)
  if (turn === 2 && actions.mythomaniacTargetId) {
    const mytho = updatedPlayers.find((p) => p.roleId === 'mitomane' && p.alive);
    const target = updatedPlayers.find((p) => p.id === actions.mythomaniacTargetId);
    if (mytho && target) {
      let newRole: RoleId = 'villico';
      if (target.roleId === 'lupo') newRole = 'lupo';
      else if (target.roleId === 'veggente') newRole = 'veggente';

      mytho.originalRoleId = 'mitomane';
      mytho.roleId = newRole;
      logs.push(
        `Mitomane (${mytho.name}) ha imitato ${target.name} diventando ${ROLES[newRole].name}.`
      );
    }
  }

  const summary: NightSummary = {
    turn,
    deaths,
    savedByGuard,
    wolfTargetWasHamster,
    owlMarkedId: lethalOwlKilledId ? undefined : actions.owlTargetId,
    lethalOwlKilledId,
  };

  return {
    updatedPlayers,
    summary,
    logs,
    newLastGuardTargetId: actions.guardTargetId,
  };
}
