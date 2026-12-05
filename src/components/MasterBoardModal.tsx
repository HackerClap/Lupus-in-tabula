import React, { useState } from 'react';
import { HeartPulse, ScrollText, Skull, Users, X } from 'lucide-react';
import { ROLE_ORDER, ROLES } from '../data/roles';
import { LogEntry, Player, RoleId } from '../types/game';

interface MasterBoardModalProps {
  isOpen: boolean;
  players: Player[];
  logs: LogEntry[];
  onClose: () => void;
  onKillPlayerManual: (playerId: string) => void;
  onRevivePlayerManual: (playerId: string) => void;
  onChangePlayerRole: (playerId: string, newRole: RoleId) => void;
}

export const MasterBoardModal: React.FC<MasterBoardModalProps> = ({
  isOpen,
  players,
  logs,
  onClose,
  onKillPlayerManual,
  onRevivePlayerManual,
  onChangePlayerRole,
}) => {
  const [tab, setTab] = useState<'board' | 'log'>('board');

  if (!isOpen) return null;

  const alive = players.filter((p) => p.alive);
  const dead = players.filter((p) => !p.alive);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <header className="modal-header">
          <div>
            <h2>Plancia del Master</h2>
            <small className="muted">
              {alive.length} vivi • {dead.length} eliminati
            </small>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Chiudi">
            <X size={20} />
          </button>
        </header>

        <div className="segmented-tabs">
          <button
            type="button"
            className={`seg-tab ${tab === 'board' ? 'is-active' : ''}`}
            onClick={() => setTab('board')}
          >
            <Users size={15} /> Giocatori ({players.length})
          </button>
          <button
            type="button"
            className={`seg-tab ${tab === 'log' ? 'is-active' : ''}`}
            onClick={() => setTab('log')}
          >
            <ScrollText size={15} /> Diario ({logs.length})
          </button>
        </div>

        <div className="modal-body">
          {tab === 'board' ? (
            <div className="stack-md">
              <div className="stack-xs">
                <strong className="muted-xs">IN VITA ({alive.length})</strong>
                {alive.map((p) => {
                  const r = p.roleId ? ROLES[p.roleId] : null;
                  return (
                    <div key={p.id} className="board-row">
                      <div className="stack-none flex-1">
                        <div className="row gap-xs">
                          <strong>{p.name}</strong>
                          {r && (
                            <span
                              className="pill-sm"
                              style={{ backgroundColor: `${r.color}33`, color: r.color }}
                            >
                              {r.emoji} {r.name}
                            </span>
                          )}
                        </div>
                        <select
                          className="select-inline"
                          value={p.roleId || ''}
                          onChange={(e) =>
                            onChangePlayerRole(p.id, e.target.value as RoleId)
                          }
                        >
                          {ROLE_ORDER.map((rId) => (
                            <option key={rId} value={rId}>
                              Cambia ruolo: {ROLES[rId].emoji} {ROLES[rId].name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => onKillPlayerManual(p.id)}
                        title="Elimina giocatore"
                      >
                        <Skull size={14} /> Elimina
                      </button>
                    </div>
                  );
                })}
              </div>

              {dead.length > 0 && (
                <div className="stack-xs">
                  <strong className="muted-xs">CIMITERO ({dead.length})</strong>
                  {dead.map((p) => {
                    const r = p.roleId ? ROLES[p.roleId] : null;
                    return (
                      <div key={p.id} className="board-row is-dead">
                        <div className="stack-none flex-1">
                          <div className="row gap-xs">
                            <span className="text-dead">{p.name}</span>
                            {r && (
                              <span className="muted-xs">
                                {r.emoji} {r.name}
                              </span>
                            )}
                          </div>
                          <small className="muted-xs">
                            {p.deathReason || 'Eliminato'}
                            {p.deathTurn ? ` (Turno ${p.deathTurn})` : ''}
                          </small>
                        </div>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => onRevivePlayerManual(p.id)}
                        >
                          <HeartPulse size={14} /> Riporta
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="stack-xs">
              {logs.length === 0 ? (
                <p className="muted">Nessun evento registrato finora.</p>
              ) : (
                [...logs].reverse().map((entry) => (
                  <div key={entry.id} className="log-row">
                    <div className="row-between muted-xs">
                      <span>
                        {entry.phase === 'night'
                          ? `🌙 Notte ${entry.turn}`
                          : entry.phase === 'day'
                          ? `☀️ Giorno ${entry.turn}`
                          : entry.phase === 'manual'
                          ? '🛠️ Master'
                          : '⚙️ Setup'}
                      </span>
                      <span>{entry.timestamp}</span>
                    </div>
                    <div>{entry.text}</div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
