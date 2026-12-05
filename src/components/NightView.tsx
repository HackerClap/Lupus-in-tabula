import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  Moon,
  Shield,
  Skull,
  Sun,
  Users,
} from 'lucide-react';
import { getRoleScript, ROLES } from '../data/roles';
import {
  CustomCaptions,
  GameRules,
  NightActions,
  Player,
  RoleId,
} from '../types/game';
import { RoleBadgeIcon } from './RoleBadgeIcon';

interface NightViewProps {
  turn: number;
  players: Player[];
  rules: GameRules;
  captions: CustomCaptions;
  stepIndex: number;
  nightActions: NightActions;
  lastGuardTargetId?: string;
  lastLynchedPlayerId?: string;
  onUpdateActions: (patch: Partial<NightActions>) => void;
  onChangeStep: (nextIndex: number) => void;
  onFinishNight: () => void;
}

type NightStepKind =
  | 'open_night'
  | 'medium'
  | 'mason'
  | 'guard'
  | 'seer'
  | 'owl'
  | 'wolves'
  | 'mythomaniac'
  | 'close_night';

interface NightStep {
  kind: NightStepKind;
  roleId?: RoleId;
  title: string;
  subtitle: string;
  script: string;
  actors: Player[];
}

export const NightView: React.FC<NightViewProps> = ({
  turn,
  players,
  rules,
  captions,
  stepIndex,
  nightActions,
  lastGuardTargetId,
  lastLynchedPlayerId,
  onUpdateActions,
  onChangeStep,
  onFinishNight,
}) => {
  const [seerRevealedFor, setSeerRevealedFor] = useState<string | null>(null);

  const steps = useMemo<NightStep[]>(() => {
    const list: NightStep[] = [];

    const hasRoleInGame = (roleId: RoleId) =>
      players.some((p) => p.roleId === roleId || p.originalRoleId === roleId);
    const aliveWithRole = (roleId: RoleId) =>
      players.filter((p) => p.alive && p.roleId === roleId);

    const shouldCall = (roleId: RoleId) => {
      if (!hasRoleInGame(roleId)) return false;
      if (rules.callDeadRolesAtNight) return true;
      return aliveWithRole(roleId).length > 0;
    };

    // 1. Apertura notte
    list.push({
      kind: 'open_night',
      title: `Inizio Notte ${turn}`,
      subtitle: 'Chiusura degli occhi',
      script: captions.nightOpen,
      actors: [],
    });

    // 2. Medium (dalla Notte 2 in poi, all'inizio della notte)
    if (turn >= 2 && shouldCall('medium')) {
      list.push({
        kind: 'medium',
        roleId: 'medium',
        title: 'Turno del Medium',
        subtitle: 'Scopre se il linciato di ieri era Lupo',
        script: getRoleScript('medium', captions),
        actors: aliveWithRole('medium'),
      });
    }

    // 3. Massoni (solo Notte 1)
    if (turn === 1 && shouldCall('massone')) {
      list.push({
        kind: 'mason',
        roleId: 'massone',
        title: 'Turno dei Massoni',
        subtitle: 'Riconoscimento reciproco (Notte 1)',
        script: getRoleScript('massone', captions),
        actors: aliveWithRole('massone'),
      });
    }

    // 4. Guardia del Corpo (dalla Notte 2 in poi, o dalla 1 se regola attiva; prima dei Lupi)
    const guardActiveThisNight = rules.guardFromNightOne ? turn >= 1 : turn >= 2;
    if (guardActiveThisNight && shouldCall('guardia')) {
      list.push({
        kind: 'guard',
        roleId: 'guardia',
        title: 'Turno della Guardia del Corpo',
        subtitle: 'Protegge un giocatore dallo sbrano',
        script: getRoleScript('guardia', captions),
        actors: aliveWithRole('guardia'),
      });
    }

    // 5. Veggente (ogni notte)
    if (shouldCall('veggente')) {
      list.push({
        kind: 'seer',
        roleId: 'veggente',
        title: 'Turno del Veggente',
        subtitle: 'Indaga su un giocatore vivo',
        script: getRoleScript('veggente', captions),
        actors: aliveWithRole('veggente'),
      });
    }

    // 6. Gufo (ogni notte)
    if (shouldCall('gufo')) {
      list.push({
        kind: 'owl',
        roleId: 'gufo',
        title: 'Turno del Gufo',
        subtitle:
          players.length >= 20 || rules.lethalOwl
            ? 'Gufo Letale (20+ giocatori)'
            : 'Indica l’indiziato del giorno',
        script: getRoleScript('gufo', captions),
        actors: aliveWithRole('gufo'),
      });
    }

    // 7. Lupi Mannari (ogni notte)
    const wolvesMeetOnly = turn === 1 && rules.firstNightNoKill;
    list.push({
      kind: 'wolves',
      roleId: 'lupo',
      title: 'Turno dei Lupi Mannari',
      subtitle: wolvesMeetOnly
        ? 'Notte 1: si riconoscono (nessuno sbrano)'
        : 'Scelgono una vittima da sbranare',
      script: wolvesMeetOnly
        ? 'I Lupi Mannari aprono gli occhi e si riconoscono tra loro (nessuno sbrano nella prima notte).'
        : getRoleScript('lupo', captions),
      actors: aliveWithRole('lupo'),
    });

    // 8. Mitomane (alla fine della Notte 2)
    if (turn === 2 && shouldCall('mitomane')) {
      list.push({
        kind: 'mythomaniac',
        roleId: 'mitomane',
        title: 'Turno del Mitomane (Notte 2)',
        subtitle: 'Copia il ruolo di un giocatore vivo',
        script: getRoleScript('mitomane', captions),
        actors: aliveWithRole('mitomane'),
      });
    }

    // 9. Chiusura notte
    list.push({
      kind: 'close_night',
      title: `Fine Notte ${turn}`,
      subtitle: 'Prepara l’annuncio dell’alba',
      script: captions.nightClose,
      actors: [],
    });

    return list;
  }, [turn, players, rules, captions]);

  const safeIdx = Math.min(stepIndex, steps.length - 1);
  const currentStep = steps[safeIdx];
  const livingPlayers = players.filter((p) => p.alive);
  const roleInfo = currentStep.roleId ? ROLES[currentStep.roleId] : null;
  const isRoleDead =
    currentStep.roleId !== undefined && currentStep.actors.length === 0;

  const lastLynchedPlayer = lastLynchedPlayerId
    ? players.find((p) => p.id === lastLynchedPlayerId)
    : undefined;

  return (
    <div className="stack-md">
      {/* Progress */}
      <div className="step-progress">
        <div className="row-between">
          <span className="pill pill-accent">
            <Moon size={13} /> Notte {turn} • Step {safeIdx + 1}/{steps.length}
          </span>
          <span className="muted-xs">{livingPlayers.length} vivi</span>
        </div>
        <div className="progress-track">
          <div
            className="progress-fill"
            style={{ width: `${((safeIdx + 1) / steps.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Main Step Card */}
      <section className="card stack-md">
        <div className="row gap-sm">
          {roleInfo ? (
            <RoleBadgeIcon roleId={roleInfo.id} size="lg" />
          ) : (
            <span className="badge-moon">
              <Moon size={22} />
            </span>
          )}
          <div>
            <h2>{currentStep.title}</h2>
            <small className="muted">{currentStep.subtitle}</small>
          </div>
        </div>

        {/* Chi interpreta questo ruolo */}
        {currentStep.roleId && (
          <div className="card-inset stack-xs">
            <small className="muted-xs">GIOCATORI CON QUESTO RUOLO:</small>
            {isRoleDead ? (
              <div className="row gap-xs text-danger">
                <Skull size={15} />
                <strong>
                  Già eliminato! Chiama comunque ad alta voce e fingi l’attesa.
                </strong>
              </div>
            ) : (
              <div className="actor-pills">
                {currentStep.actors.map((a) => (
                  <span key={a.id} className="pill pill-success">
                    {a.name}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Didascalia da leggere */}
        <div className="script-box">
          <small className="muted-xs block">LEGGI AD ALTA VOCE:</small>
          <p>“{currentStep.script}”</p>
        </div>

        {/* CONTROLLI INTERATTIVI PER OGNI RUOLO */}
        {currentStep.kind === 'medium' && !isRoleDead && (
          <div className="stack-sm">
            {lastLynchedPlayer ? (
              <div
                className="result-banner"
                style={{
                  borderColor:
                    lastLynchedPlayer.roleId &&
                    ROLES[lastLynchedPlayer.roleId].seenAsWolfBySeer
                      ? '#ef4444'
                      : '#3b82f6',
                }}
              >
                <div>
                  <small className="muted-xs block">LINCIATO DI IERI</small>
                  <strong>{lastLynchedPlayer.name}</strong>
                </div>
                <span
                  className={`result-tag ${
                    lastLynchedPlayer.roleId &&
                    ROLES[lastLynchedPlayer.roleId].seenAsWolfBySeer
                      ? 'is-wolf'
                      : 'is-human'
                  }`}
                >
                  {lastLynchedPlayer.roleId &&
                  ROLES[lastLynchedPlayer.roleId].seenAsWolfBySeer
                    ? 'ERA UN LUPO (Pollice su)'
                    : 'NON ERA LUPO (Pollice giù)'}
                </span>
              </div>
            ) : (
              <div className="alert alert-info">
                <span>Nessuno è stato linciato al rogo nel giorno precedente.</span>
              </div>
            )}
          </div>
        )}

        {currentStep.kind === 'guard' && !isRoleDead && (
          <div className="stack-sm">
            <div className="row gap-xs">
              <Shield size={16} />
              <strong>Chi protegge la Guardia del Corpo?</strong>
            </div>
            <div className="target-grid">
              {livingPlayers.map((p) => {
                const isSelf = p.roleId === 'guardia';
                const isSameAsLast =
                  rules.guardNoConsecutiveSame && lastGuardTargetId === p.id;
                const disabled = isSelf || isSameAsLast;
                const selected = nightActions.guardTargetId === p.id;

                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={disabled}
                    className={`target-chip ${selected ? 'is-selected' : ''}`}
                    onClick={() =>
                      onUpdateActions({
                        guardTargetId: selected ? undefined : p.id,
                      })
                    }
                  >
                    <div>{p.name}</div>
                    {isSelf && <small className="muted-xs">(Sé stesso)</small>}
                    {isSameAsLast && (
                      <small className="muted-xs">(Protetto ieri)</small>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {currentStep.kind === 'seer' && !isRoleDead && (
          <div className="stack-sm">
            <div className="row gap-xs">
              <Eye size={16} />
              <strong>Su chi indaga il Veggente?</strong>
            </div>
            <div className="target-grid">
              {livingPlayers
                .filter((p) => p.roleId !== 'veggente')
                .map((p) => {
                  const selected = nightActions.seerTargetId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      className={`target-chip ${selected ? 'is-selected' : ''}`}
                      onClick={() => {
                        onUpdateActions({ seerTargetId: p.id });
                        setSeerRevealedFor(p.id);
                      }}
                    >
                      {p.name}
                    </button>
                  );
                })}
            </div>

            {nightActions.seerTargetId && seerRevealedFor && (() => {
              const target = players.find(
                (p) => p.id === nightActions.seerTargetId
              );
              if (!target || !target.roleId) return null;
              const isWolf = ROLES[target.roleId].seenAsWolfBySeer;
              const isHamster = target.roleId === 'criceto';
              return (
                <div
                  className="result-banner"
                  style={{ borderColor: isWolf ? '#ef4444' : '#3b82f6' }}
                >
                  <div>
                    <small className="muted-xs block">
                      MOSTRA IL SEGNO AL VEGGENTE
                    </small>
                    <strong>{target.name}</strong>
                    {isHamster && (
                      <span className="text-danger block">
                        Criceto Mannaro! Morirà all’alba!
                      </span>
                    )}
                  </div>
                  <span
                    className={`result-tag ${isWolf ? 'is-wolf' : 'is-human'}`}
                  >
                    {isWolf
                      ? 'È LUPO (Pollice su)'
                      : 'NON È LUPO (Pollice giù)'}
                  </span>
                </div>
              );
            })()}
          </div>
        )}

        {currentStep.kind === 'owl' && !isRoleDead && (
          <div className="stack-sm">
            <strong>Chi viene gufato stanotte?</strong>
            <div className="target-grid">
              {livingPlayers
                .filter((p) => p.roleId !== 'gufo')
                .map((p) => {
                  const selected = nightActions.owlTargetId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      className={`target-chip ${selected ? 'is-selected' : ''}`}
                      onClick={() =>
                        onUpdateActions({
                          owlTargetId: selected ? undefined : p.id,
                        })
                      }
                    >
                      {p.name}
                    </button>
                  );
                })}
            </div>
          </div>
        )}

        {currentStep.kind === 'wolves' && !(turn === 1 && rules.firstNightNoKill) && (
          <div className="stack-sm">
            <div className="row gap-xs">
              <Users size={16} />
              <strong>Chi sbranano i Lupi Mannari?</strong>
            </div>
            <div className="target-grid">
              {livingPlayers
                .filter((p) => p.roleId !== 'lupo')
                .map((p) => {
                  const selected = nightActions.wolfTargetId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      className={`target-chip target-danger ${
                        selected ? 'is-selected' : ''
                      }`}
                      onClick={() =>
                        onUpdateActions({
                          wolfTargetId: selected ? undefined : p.id,
                        })
                      }
                    >
                      {p.name}
                    </button>
                  );
                })}
            </div>
          </div>
        )}

        {currentStep.kind === 'mythomaniac' && !isRoleDead && (
          <div className="stack-sm">
            <strong>Chi indica il Mitomane (Notte 2)?</strong>
            <div className="target-grid">
              {livingPlayers
                .filter((p) => p.roleId !== 'mitomane')
                .map((p) => {
                  const selected = nightActions.mythomaniacTargetId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      className={`target-chip ${selected ? 'is-selected' : ''}`}
                      onClick={() =>
                        onUpdateActions({
                          mythomaniacTargetId: selected ? undefined : p.id,
                        })
                      }
                    >
                      {p.name}
                    </button>
                  );
                })}
            </div>
            {nightActions.mythomaniacTargetId && (() => {
              const target = players.find(
                (p) => p.id === nightActions.mythomaniacTargetId
              );
              if (!target || !target.roleId) return null;
              const copied =
                target.roleId === 'lupo'
                  ? 'Diventerà LUPO MANNARO (fagli il segno del Lupo)'
                  : target.roleId === 'veggente'
                  ? 'Diventerà VEGGENTE (fagli il segno del Veggente)'
                  : 'Resterà Umano / Villico';
              return (
                <div className="alert alert-info">
                  <span>
                    Ha indicato <strong>{target.name}</strong> ({ROLES[target.roleId].name}):{' '}
                    <strong>{copied}</strong>
                  </span>
                </div>
              );
            })()}
          </div>
        )}

        {currentStep.kind === 'close_night' && (
          <div className="stack-sm">
            <div className="card-inset stack-xs">
              <strong>Riepilogo azioni registrate stanotte:</strong>
              <small className="muted">
                • Guardia:{' '}
                {nightActions.guardTargetId
                  ? players.find((p) => p.id === nightActions.guardTargetId)?.name
                  : 'Nessuna'}
              </small>
              <small className="muted">
                • Veggente:{' '}
                {nightActions.seerTargetId
                  ? players.find((p) => p.id === nightActions.seerTargetId)?.name
                  : 'Nessuno'}
              </small>
              <small className="muted">
                • Gufo:{' '}
                {nightActions.owlTargetId
                  ? players.find((p) => p.id === nightActions.owlTargetId)?.name
                  : 'Nessuno'}
              </small>
              <small className="muted">
                • Sbrano Lupi:{' '}
                {turn === 1 && rules.firstNightNoKill
                  ? 'Nessuno (Notte 1)'
                  : nightActions.wolfTargetId
                  ? players.find((p) => p.id === nightActions.wolfTargetId)?.name
                  : 'Nessuno'}
              </small>
            </div>
          </div>
        )}
      </section>

      {/* Navigation bar */}
      <div className="bottom-cta-bar row gap-sm">
        <button
          type="button"
          className="btn btn-secondary"
          disabled={safeIdx === 0}
          onClick={() => onChangeStep(Math.max(0, safeIdx - 1))}
        >
          <ArrowLeft size={18} /> Indietro
        </button>

        {safeIdx < steps.length - 1 ? (
          <button
            type="button"
            className="btn btn-primary flex-1 btn-lg"
            onClick={() => onChangeStep(safeIdx + 1)}
          >
            Prossimo Passo <ArrowRight size={18} />
          </button>
        ) : (
          <button
            type="button"
            className="btn btn-sun flex-1 btn-lg"
            onClick={onFinishNight}
          >
            <Sun size={18} /> Sorgi il Sole (Giorno {turn}) <Check size={18} />
          </button>
        )}
      </div>
    </div>
  );
};