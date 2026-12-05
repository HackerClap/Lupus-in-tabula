import React from 'react';
import { RefreshCw, RotateCcw, Trophy } from 'lucide-react';
import { ROLES } from '../data/roles';
import { LogEntry, Player, WinnerInfo } from '../types/game';

interface VictoryViewProps {
  winner: WinnerInfo;
  players: Player[];
  logs: LogEntry[];
  onPlayAgainSamePlayers: () => void;
  onResetAll: () => void;
}

export const VictoryView: React.FC<VictoryViewProps> = ({
  winner,
  players,
  logs,
  onPlayAgainSamePlayers,
  onResetAll,
}) => {
  return (
    <div className="stack-md">
      <section className="card card-victory center-box stack-md">
        <Trophy size={48} className="text-sun" />
        <h2>{winner.title}</h2>
        <p className="muted">{winner.subtitle}</p>
      </section>

      <section className="card stack-sm">
        <h3>Rivelazione Finale dei Ruoli</h3>
        {players.map((p) => {
          const r = p.roleId ? ROLES[p.roleId] : null;
          return (
            <div key={p.id} className="row-between list-row">
              <div>
                <strong>
                  {p.alive ? '🟢' : '💀'} {p.name}
                </strong>
                {!p.alive && p.deathReason && (
                  <div className="muted-xs">{p.deathReason}</div>
                )}
              </div>
              {r && (
                <span
                  className="pill"
                  style={{ backgroundColor: `${r.color}28`, color: r.color }}
                >
                  {r.emoji} {r.name}
                </span>
              )}
            </div>
          );
        })}
      </section>

      <section className="card stack-xs">
        <h3>Diario Completo</h3>
        {logs.map((entry) => (
          <div key={entry.id} className="log-row">
            <small className="muted-xs">
              {entry.phase === 'night'
                ? `🌙 Notte ${entry.turn}`
                : entry.phase === 'day'
                ? `☀️ Giorno ${entry.turn}`
                : '⚙️'}
            </small>
            <div>{entry.text}</div>
          </div>
        ))}
      </section>

      <div className="bottom-cta-bar stack-xs">
        <button
          type="button"
          className="btn btn-primary btn-block btn-lg"
          onClick={onPlayAgainSamePlayers}
        >
          <RefreshCw size={18} /> Nuova Partita (Stessi Giocatori)
        </button>
        <button
          type="button"
          className="btn btn-ghost btn-block"
          onClick={onResetAll}
        >
          <RotateCcw size={16} /> Azzera Tutto
        </button>
      </div>
    </div>
  );
};
