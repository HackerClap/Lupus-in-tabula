import React, { useEffect, useMemo, useState } from 'react';
import {
  Flame,
  Gavel,
  Moon,
  RotateCcw,
  Scale,
  Skull,
  Sparkles,
  Sun,
  Users,
} from 'lucide-react';
import { CustomCaptions, GameRules, NightSummary, Player } from '../types/game';

interface DayViewProps {
  turn: number;
  players: Player[];
  rules: GameRules;
  captions: CustomCaptions;
  daySubphase: 'dawn' | 'discussion' | 'ballot' | 'lynch';
  lastNightSummary?: NightSummary;
  nominatedIds: string[];
  onSetSubphase: (sub: 'dawn' | 'discussion' | 'ballot' | 'lynch') => void;
  onSetNominees: (ids: string[]) => void;
  onConfirmLynch: (playerId: string | null) => void;
}

export const DayView: React.FC<DayViewProps> = ({
  turn,
  players,
  rules,
  captions,
  daySubphase,
  lastNightSummary,
  nominatedIds,
  onSetSubphase,
  onSetNominees,
  onConfirmLynch,
}) => {
  const [votes, setVotes] = useState<Record<string, number>>({});
  const [selectedLynchId, setSelectedLynchId] = useState<string | null>(null);

  const livingPlayers = players.filter((p) => p.alive);
  const owlMarkedId = lastNightSummary?.owlMarkedId;
  const owlMarkedPlayer = owlMarkedId
    ? livingPlayers.find((p) => p.id === owlMarkedId)
    : undefined;

  // Inizializza i voti a ogni nuovo giorno (1 voto base se gufato con regola attiva)
  useEffect(() => {
    const initial: Record<string, number> = {};
    livingPlayers.forEach((p) => {
      initial[p.id] =
        rules.owlForcesSuspect && owlMarkedId === p.id ? 1 : 0;
    });
    setVotes(initial);
    setSelectedLynchId(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn]);

  // Calcola automaticamente i 2 giocatori più votati per il ballottaggio
  const topTwoBallot = useMemo(() => {
    const ranked = livingPlayers
      .map((p) => ({ player: p, count: votes[p.id] || 0 }))
      .filter((item) => item.count > 0)
      .sort((a, b) => b.count - a.count);

    return ranked.slice(0, 2);
  }, [livingPlayers, votes]);

  const changeVote = (playerId: string, delta: number) => {
    setVotes((prev) => {
      const nextVal = Math.max(0, (prev[playerId] || 0) + delta);
      const updated = { ...prev, [playerId]: nextVal };

      // Aggiorna automaticamente i 2 più votati al ballottaggio
      const top2Ids = livingPlayers
        .map((p) => ({ id: p.id, count: updated[p.id] || 0 }))
        .filter((x) => x.count > 0)
        .sort((a, b) => b.count - a.count)
        .slice(0, 2)
        .map((x) => x.id);

      onSetNominees(top2Ids);
      return updated;
    });
  };

  const resetVotes = () => {
    const cleared: Record<string, number> = {};
    livingPlayers.forEach((p) => {
      cleared[p.id] = 0;
    });
    setVotes(cleared);
    onSetNominees([]);
  };

  const ballotPlayers =
    nominatedIds.length > 0
      ? livingPlayers.filter((p) => nominatedIds.includes(p.id))
      : topTwoBallot.map((x) => x.player);

  return (
    <div className="stack-md">
      {/* Sub-step bar */}
      <div className="segmented-tabs">
        <button
          type="button"
          className={`seg-tab ${daySubphase === 'dawn' ? 'is-active' : ''}`}
          onClick={() => onSetSubphase('dawn')}
        >
          <Sun size={15} /> Alba
        </button>
        <button
          type="button"
          className={`seg-tab ${daySubphase === 'discussion' ? 'is-active' : ''}`}
          onClick={() => onSetSubphase('discussion')}
        >
          <Users size={15} /> Voti Indiziati
        </button>
        <button
          type="button"
          className={`seg-tab ${daySubphase === 'ballot' ? 'is-active' : ''}`}
          onClick={() => onSetSubphase('ballot')}
        >
          <Gavel size={15} /> Ballottaggio
        </button>
        <button
          type="button"
          className={`seg-tab ${daySubphase === 'lynch' ? 'is-active' : ''}`}
          onClick={() => onSetSubphase('lynch')}
        >
          <Flame size={15} /> Rogo
        </button>
      </div>

      {/* 1. ALBA */}
      {daySubphase === 'dawn' && (
        <section className="card stack-md">
          <div className="row gap-sm">
            <Sun size={28} className="text-sun" />
            <div>
              <h2>Alba del Giorno {turn}</h2>
              <small className="muted">{livingPlayers.length} giocatori ancora vivi</small>
            </div>
          </div>

          <div className="script-box">
            <small className="muted-xs block">LEGGI AD ALTA VOCE:</small>
            <p>“{captions.dayDawn}”</p>
          </div>

          {!lastNightSummary || lastNightSummary.deaths.length === 0 ? (
            <div className="alert alert-success">
              <Sparkles size={20} />
              <div>
                <strong>Nessuno è morto questa notte!</strong>
                <div className="muted-xs">
                  {lastNightSummary?.savedByGuard
                    ? '(Segreto Master: la Guardia del Corpo ha salvato la vittima!)'
                    : lastNightSummary?.wolfTargetWasHamster
                    ? '(Segreto Master: i Lupi hanno morso il Criceto Mannaro!)'
                    : 'Notte tranquilla al villaggio.'}
                </div>
              </div>
            </div>
          ) : (
            <div className="stack-sm">
              <strong className="text-danger">Vittime della notte:</strong>
              {lastNightSummary.deaths.map((d) => (
                <div key={d.playerId} className="alert alert-danger">
                  <Skull size={20} />
                  <div>
                    <strong>{d.playerName}</strong> è stato trovato morto!
                    <div className="muted-xs">Segreto Master: {d.reason}</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {owlMarkedPlayer && rules.owlForcesSuspect && (
            <div className="alert alert-info">
              <span>
                <strong>Segno del Gufo:</strong> {owlMarkedPlayer.name} parte con 1 voto di indizio per il ballottaggio di oggi.
              </span>
            </div>
          )}

          <button
            type="button"
            className="btn btn-primary btn-block btn-lg"
            onClick={() => onSetSubphase('discussion')}
          >
            Passa ai Voti per il Ballottaggio
          </button>
        </section>
      )}

      {/* 2. CONTATORE VOTI INDIZIATI -> TOP 2 AUTOMATICI AL BALLOTTAGGIO */}
      {daySubphase === 'discussion' && (
        <section className="card stack-md">
          <div className="row-between">
            <div>
              <h2>Conteggio Voti Indiziati</h2>
              <small className="muted">
                I 2 più votati vanno automaticamente al ballottaggio
              </small>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={resetVotes}
              title="Azzera voti"
            >
              <RotateCcw size={14} /> Azzera
            </button>
          </div>

          {/* Anteprima automatica dei 2 al ballottaggio */}
          <div className="card-inset stack-xs">
            <div className="row gap-xs">
              <Scale size={16} className="text-accent" />
              <strong>Al Ballottaggio (Top 2 automatici):</strong>
            </div>
            {topTwoBallot.length === 0 ? (
              <small className="muted">
                Assegna i voti ricevuti da ciascun giocatore qui sotto.
              </small>
            ) : (
              <div className="row gap-sm" style={{ flexWrap: 'wrap' }}>
                {topTwoBallot.map((item, index) => (
                  <span key={item.player.id} className="pill pill-accent">
                    {index + 1}° {item.player.name} ({item.count}{' '}
                    {item.count === 1 ? 'voto' : 'voti'})
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="stack-xs">
            {livingPlayers.map((p) => {
              const count = votes[p.id] || 0;
              const isInTop2 = topTwoBallot.some((x) => x.player.id === p.id);
              const isOwled = owlMarkedId === p.id;

              return (
                <div
                  key={p.id}
                  className="role-counter-row"
                  style={{
                    borderColor: isInTop2 ? 'var(--accent)' : undefined,
                  }}
                >
                  <div className="row gap-xs flex-1">
                    <strong>{p.name}</strong>
                    {isOwled && <span className="pill-sm">Gufato</span>}
                    {isInTop2 && (
                      <span className="pill-sm pill-accent">Ballottaggio</span>
                    )}
                  </div>

                  <div className="counter-controls">
                    <button
                      type="button"
                      className="counter-btn"
                      disabled={count <= 0}
                      onClick={() => changeVote(p.id, -1)}
                      aria-label={`Rimuovi voto a ${p.name}`}
                    >
                      -
                    </button>
                    <span className="counter-val">{count}</span>
                    <button
                      type="button"
                      className="counter-btn"
                      onClick={() => changeVote(p.id, 1)}
                      aria-label={`Aggiungi voto a ${p.name}`}
                    >
                      +
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="row gap-sm">
            <button
              type="button"
              className="btn btn-secondary flex-1"
              onClick={() => onSetSubphase('ballot')}
            >
              Arringhe ({ballotPlayers.length})
            </button>
            <button
              type="button"
              className="btn btn-primary flex-1"
              onClick={() => onSetSubphase('lynch')}
            >
              Vai al Rogo
            </button>
          </div>
        </section>
      )}

      {/* 3. ARRINGHE DEI 2 BALLOTTANTI */}
      {daySubphase === 'ballot' && (
        <section className="card stack-md">
          <h2>Ballottaggio & Arringhe</h2>
          <p className="muted">
            I due giocatori più votati fanno la propria difesa davanti al villaggio prima della votazione finale.
          </p>

          {ballotPlayers.length === 0 ? (
            <div className="alert alert-info">
              <span>
                Nessun votato registrato. Torna a <strong>Voti Indiziati</strong> per segnare i voti oppure vai direttamente al Rogo.
              </span>
            </div>
          ) : (
            <div className="stack-xs">
              {ballotPlayers.map((p, idx) => (
                <div key={p.id} className="row-between list-row">
                  <strong>
                    {idx + 1}. {p.name}
                  </strong>
                  <span className="pill pill-accent">
                    {votes[p.id] || 0} {(votes[p.id] || 0) === 1 ? 'voto' : 'voti'}
                  </span>
                </div>
              ))}
            </div>
          )}

          <button
            type="button"
            className="btn btn-primary btn-block btn-lg"
            onClick={() => onSetSubphase('lynch')}
          >
            <Flame size={18} /> Vai alla Votazione del Rogo
          </button>
        </section>
      )}

      {/* 4. ROGO (Scelta finale definitiva del Master) */}
      {daySubphase === 'lynch' && (
        <section className="card stack-md">
          <h2>Votazione Finale & Rogo</h2>

          <div className="script-box">
            <small className="muted-xs block">LEGGI AD ALTA VOCE:</small>
            <p>“{captions.dayVote}”</p>
          </div>

          <div className="stack-xs">
            <small className="muted-xs">
              SELEZIONA IL BALLOTTANTE DA ELIMINARE DEFINITIVAMENTE:
            </small>
            <div className="target-grid">
              {(ballotPlayers.length > 0 ? ballotPlayers : livingPlayers).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`target-chip target-danger ${
                    selectedLynchId === p.id ? 'is-selected' : ''
                  }`}
                  onClick={() =>
                    setSelectedLynchId(selectedLynchId === p.id ? null : p.id)
                  }
                >
                  <div>{p.name}</div>
                  {votes[p.id] ? (
                    <small className="muted-xs block">({votes[p.id]} voti indizio)</small>
                  ) : null}
                </button>
              ))}
            </div>

            <button
              type="button"
              className="btn-link"
              onClick={() => onSetSubphase('discussion')}
            >
              Modifica conteggio voti
            </button>
          </div>

          <div className="stack-sm">
            <button
              type="button"
              className="btn btn-danger btn-block btn-lg"
              disabled={!selectedLynchId}
              onClick={() => {
                if (selectedLynchId) onConfirmLynch(selectedLynchId);
              }}
            >
              <Flame size={18} />
              {selectedLynchId
                ? `Elimina ${
                    livingPlayers.find((p) => p.id === selectedLynchId)?.name
                  } al Rogo → Notte ${turn + 1}`
                : 'Seleziona chi eliminare'}
            </button>

            <button
              type="button"
              className="btn btn-secondary btn-block"
              onClick={() => onConfirmLynch(null)}
            >
              <Moon size={16} /> Nessun Rogo oggi → Vai alla Notte {turn + 1}
            </button>
          </div>
        </section>
      )}
    </div>
  );
};