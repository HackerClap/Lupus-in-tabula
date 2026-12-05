import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Unlock,
} from 'lucide-react';
import { getRolePower, ROLES } from '../data/roles';
import { MasterRoomInfo } from '../engine/multiDeviceClient';
import { CustomCaptions, DistributionMode, Player } from '../types/game';
import { RoleBadgeIcon } from './RoleBadgeIcon';

interface RoleRevealViewProps {
  players: Player[];
  revealIndex: number;
  distributionMode: DistributionMode;
  captions: CustomCaptions;
  multiRoom: MasterRoomInfo | null;
  masterPin: string;
  onNextPassPlayer: () => void;
  onReshuffleRoles: () => void;
  onUnlockMultiPlayer: (playerId: string) => void;
  onProceedToNightOne: () => void;
  onBackToSetup: () => void;
}

export const RoleRevealView: React.FC<RoleRevealViewProps> = ({
  players,
  revealIndex,
  distributionMode,
  captions,
  multiRoom,
  masterPin,
  onNextPassPlayer,
  onReshuffleRoles,
  onUnlockMultiPlayer,
  onProceedToNightOne,
  onBackToSetup,
}) => {
  const [cardVisible, setCardVisible] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);
  const [masterUnlocked, setMasterUnlocked] = useState(false);

  // MULTI-DISPOSITIVO: stato ricezione carte sui telefoni dei giocatori
  if (distributionMode === 'multi_device') {
    const claimedCount = multiRoom
      ? multiRoom.players.filter((p) => p.claimed).length
      : 0;

    return (
      <div className="stack-md">
        <section className="card stack-md">
          <div className="row-between">
            <div className="row gap-sm">
              <QrCode size={22} className="text-accent" />
              <div>
                <h2>Carte Inviate ai Telefoni</h2>
                <small className="muted">
                  Stanza {multiRoom?.roomCode} • {claimedCount}/{players.length} giocatori collegati
                </small>
              </div>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onReshuffleRoles}>
              <RefreshCw size={14} /> Rimescola
            </button>
          </div>

          <p className="muted">
            Ogni giocatore visualizza la propria carta segreta sul proprio dispositivo. Verifica che tutti siano pronti prima di iniziare la Notte 1.
          </p>

          <div className="stack-xs">
            {players.map((p) => {
              const mp = multiRoom?.players.find((x) => x.id === p.id);
              const claimed = mp?.claimed;
              return (
                <div key={p.id} className="row-between list-row">
                  <strong>{p.name}</strong>
                  {claimed ? (
                    <div className="row gap-xs">
                      <span className="pill pill-success">
                        <CheckCircle2 size={12} /> Carta ricevuta
                      </span>
                      <button
                        type="button"
                        className="icon-btn"
                        title="Sblocca questo slot"
                        onClick={() => onUnlockMultiPlayer(p.id)}
                      >
                        <Unlock size={14} />
                      </button>
                    </div>
                  ) : (
                    <span className="pill">In attesa...</span>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <div className="bottom-cta-bar stack-xs">
          <button
            type="button"
            className="btn btn-primary btn-block btn-lg"
            onClick={onProceedToNightOne}
          >
            <ArrowRight size={20} /> Tutti pronti: Inizia Notte 1
          </button>
          <button type="button" className="btn btn-ghost btn-block" onClick={onBackToSetup}>
            Torna al Setup
          </button>
        </div>
      </div>
    );
  }

  // PASSA LA CARTA: tutti hanno visto la carta -> blocco PIN Master prima di riaprire la regia
  const allSeen = revealIndex >= players.length;

  if (allSeen) {
    const handleVerifyPin = (e: React.FormEvent) => {
      e.preventDefault();
      if (pinInput.trim() === masterPin) {
        setMasterUnlocked(true);
        setPinError(false);
      } else {
        setPinError(true);
      }
    };

    return (
      <div className="stack-md">
        <section className="card center-box stack-md">
          <ShieldCheck size={46} className="text-accent" />
          <h2>Tutte le carte sono state consegnate!</h2>
          <p className="muted">
            Restituisci il dispositivo al <strong>Master</strong>. Inserisci il PIN Master per sbloccare la regia della partita.
          </p>

          {!masterUnlocked ? (
            <form onSubmit={handleVerifyPin} className="stack-sm full-width">
              <div className="row gap-sm">
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  className="input input-code"
                  placeholder="PIN MASTER"
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value);
                    setPinError(false);
                  }}
                />
                <button type="submit" className="btn btn-primary">
                  <KeyRound size={18} /> Sblocca
                </button>
              </div>
              {pinError && (
                <div className="alert alert-danger">
                  PIN non corretto. Solo il Master può sbloccare la plancia.
                </div>
              )}
            </form>
          ) : (
            <div className="stack-sm full-width">
              <button
                type="button"
                className="btn btn-primary btn-block btn-lg"
                onClick={onProceedToNightOne}
              >
                <ArrowRight size={20} /> Inizia Notte 1
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-block"
                onClick={() => {
                  setMasterUnlocked(false);
                  setPinInput('');
                  onReshuffleRoles();
                }}
              >
                <RefreshCw size={16} /> Rimescola e riconsegna le carte
              </button>
              <button type="button" className="btn btn-ghost btn-block" onClick={onBackToSetup}>
                Torna al Setup
              </button>
            </div>
          )}
        </section>
      </div>
    );
  }

  const currentPlayer = players[revealIndex];
  const role = currentPlayer.roleId ? ROLES[currentPlayer.roleId] : null;

  return (
    <div className="stack-md">
      <div className="status-pill-row">
        <span className="pill pill-accent">
          Giocatore {revealIndex + 1} di {players.length}
        </span>
      </div>

      <section className="card stack-md">
        <div className="center-box stack-xs">
          <small className="muted">PASSA IL TELEFONO A</small>
          <h2 className="player-spotlight">{currentPlayer.name}</h2>
        </div>

        {!cardVisible ? (
          <button
            type="button"
            className="boardgame-card is-facedown"
            onClick={() => setCardVisible(true)}
          >
            <div className="boardgame-card-frame center-box stack-sm">
              <div className="card-crest-seal">
                <Lock size={28} />
              </div>
              <strong className="font-display">Tocca per scoprire la tua carta</strong>
              <small className="muted">
                Solo {currentPlayer.name} deve guardare lo schermo
              </small>
            </div>
          </button>
        ) : (
          role && (
            <div className="stack-md">
              <div
                className="boardgame-card is-faceup"
                style={{ '--card-accent': role.color } as React.CSSProperties}
              >
                <div className="boardgame-card-frame stack-sm">
                  <div className="row-between">
                    <span className="card-faction-tag" style={{ backgroundColor: role.color }}>
                      {role.faction === 'lupi'
                        ? 'Fazione Lupi'
                        : role.faction === 'villaggio'
                        ? 'Villaggio'
                        : 'Solitario'}
                    </span>
                    <span className="card-corner-badge">{role.badgeText}</span>
                  </div>

                  <div className="center-box stack-xs" style={{ padding: '8px 0' }}>
                    <RoleBadgeIcon roleId={role.id} size="lg" />
                    <h2 className="boardgame-card-title" style={{ color: role.color }}>
                      {role.name}
                    </h2>
                  </div>

                  <div className="boardgame-card-divider" />

                  <p className="boardgame-card-text">{getRolePower(role.id, captions)}</p>
                </div>
              </div>

              <button
                type="button"
                className="btn btn-primary btn-block btn-lg"
                onClick={() => {
                  setCardVisible(false);
                  onNextPassPlayer();
                }}
              >
                <EyeOff size={20} /> Ho capito, copri e passa
              </button>
            </div>
          )
        )}

        {!cardVisible && (
          <div className="row center-inline muted-xs gap-xs">
            <Eye size={14} /> Nessun altro giocatore deve vedere il tuo personaggio.
          </div>
        )}
      </section>
    </div>
  );
};