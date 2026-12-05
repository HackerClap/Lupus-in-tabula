import { ROLES } from '../data/roles';
import { Player, WinnerInfo } from '../types/game';

/**
 * Controlla le condizioni di vittoria secondo le regole di Lupus in Tabula:
 * - Se non ci sono più Lupi vivi:
 *   - Se il Criceto Mannaro è vivo -> vince il Criceto Mannaro da solo!
 *   - Altrimenti -> vincono gli Umani / Villaggio.
 * - Se i Lupi vivi sono >= agli altri giocatori vivi (esclusi Lupi):
 *   - Se il Criceto Mannaro è vivo -> vince il Criceto Mannaro da solo!
 *   - Altrimenti -> vincono i Lupi Mannari (e l'eventuale Indemoniato).
 */
export function checkWinCondition(players: Player[]): WinnerInfo | null {
  const alive = players.filter((p) => p.alive);
  if (alive.length === 0) return null;

  const wolvesAlive = alive.filter(
    (p) => p.roleId && ROLES[p.roleId].countsAsWolfForVictory
  ).length;
  const nonWolvesAlive = alive.length - wolvesAlive;
  const hamsterAlive = alive.some((p) => p.roleId === 'criceto');

  if (wolvesAlive === 0) {
    if (hamsterAlive) {
      return {
        faction: 'solitario',
        title: 'Vince il Criceto Mannaro!',
        subtitle:
          'Tutti i Lupi sono stati eliminati, ma il Criceto Mannaro è arrivato vivo fino alla fine e ruba la vittoria!',
      };
    }
    return {
      faction: 'villaggio',
      title: 'Vince il Villaggio!',
      subtitle: 'Tutti i Lupi Mannari sono stati smascherati ed eliminati.',
    };
  }

  if (wolvesAlive >= nonWolvesAlive) {
    if (hamsterAlive) {
      return {
        faction: 'solitario',
        title: 'Vince il Criceto Mannaro!',
        subtitle:
          'I Lupi hanno raggiunto la parità numerica, ma il Criceto Mannaro è sopravvissuto fino alla fine e vince da solo!',
      };
    }
    return {
      faction: 'lupi',
      title: 'Vincono i Lupi Mannari!',
      subtitle: `I Lupi (${wolvesAlive}) hanno ormai raggiunto o superato in numero gli abitanti rimasti (${nonWolvesAlive}).`,
    };
  }

  return null;
}
