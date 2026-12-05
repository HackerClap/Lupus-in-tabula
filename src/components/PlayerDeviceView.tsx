import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Moon,
  RefreshCw,
  Shield,
  Skull,
  Sparkles,
  Sun,
  UserCheck,
  Users,
} from 'lucide-react';
import { DEFAULT_CAPTIONS, ROLES } from '../data/roles';
import {
  getStoredPlayerClaimToken,
  getWsUrl,
  PlayerNightPrompt,
  PlayerRoomViewState,
  savePlayerClaimToken,
} from '../engine/multiDeviceClient';
import { RoleBadgeIcon } from './RoleBadgeIcon';

interface PlayerDeviceViewProps {
  initialRoomCode: string;
  lockedAsPlayer: boolean;
  onExitToMaster?: () => void;
}

export const PlayerDeviceView: React.FC<PlayerDeviceViewProps> = ({
  initialRoomCode,
  lockedAsPlayer,
  onExitToMaster,
}) => {
  const [roomCodeInput, setRoomCodeInput] = useState(initialRoomCode.toUpperCase());
  const [connectedCode, setConnectedCode] = useState<string | null>(
    initialRoomCode ? initialRoomCode.toUpperCase() : null
  );
  const [roomState, setRoomState] = useState<PlayerRoomViewState | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string>('Connessione alla stanza...');
  const [selfName, setSelfName] = useState('');
  const [revealSecret, setRevealSecret] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);

  const connectToRoom = (code: string) => {
    const clean = code.toUpperCase().trim();
    if (!clean) return;
    setErrorMsg(null);
    setStatusMsg(`Connessione alla stanza ${clean}...`);
    setConnectedCode(clean);

    if (wsRef.current) {
      wsRef.current.close();
    }

    const ws = new WebSocket(getWsUrl());
    wsRef.current = ws;

    const pingId = window.setInterval(() => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'ping' }));
      }
    }, 25000);

    ws.onopen = () => {
      const claimToken = getStoredPlayerClaimToken(clean);
      ws.send(
        JSON.stringify({
          type: 'player_join',
          roomCode: clean,
          claimToken,
        })
      );
    };

    ws.onmessage = (evt) => {
      try {
        const msg = JSON.parse(evt.data);
        if (msg.type === 'pong') return;
        if (msg.type === 'error') {
          setErrorMsg(msg.message);
          return;
        }
        if (msg.type === 'claim_confirmed') {
          savePlayerClaimToken(clean, msg.claimToken);
          return;
        }
        if (msg.type === 'player_room_state') {
          setRoomState(msg.data);
          setStatusMsg('');
          setErrorMsg(null);
        }
      } catch {
        // ignore
      }
    };

    ws.onerror = () => {
      setErrorMsg('Impossibile connettersi al server della partita. Riprova tra qualche secondo.');
    };

    ws.onclose = () => {
      window.clearInterval(pingId);
      setStatusMsg('Connessione chiusa.');
    };
  };

  useEffect(() => {
    if (initialRoomCode) {
      connectToRoom(initialRoomCode);
    }
    return () => {
      wsRef.current?.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialRoomCode]);

  const handleClaimPlayer = (playerId: string) => {
    wsRef.current?.send(JSON.stringify({ type: 'player_claim', playerId }));
  };

  const handleSelfRegister = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = selfName.trim();
    if (!clean) return;
    wsRef.current?.send(JSON.stringify({ type: 'player_self_register', name: clean }));
    setSelfName('');
  };

  const sendNightAction = (
    kind: 'veggente' | 'guardia' | 'gufo' | 'mitomane' | 'lupo',
    targetId: string
  ) => {
    wsRef.current?.send(
      JSON.stringify({
        type: 'player_night_action',
        kind,
        targetId,
      })
    );
  };

  const myPlayer = roomState?.players.find((p) => p.isMe) || null;
  const myRole = roomState?.myRoleId ? ROLES[roomState.myRoleId] : null;
  const myRolePower =
    myRole &&
    (roomState?.rolePowerOverrides?.[myRole.id]?.trim() ||
      myRole.powerDesc ||
      DEFAULT_CAPTIONS.nightOpen);

  // Tema dinamico anche sul telefono del giocatore: Pergamena in attesa, Scuro di Notte, Chiaro di Giorno
  const themeClass = !roomState
    ? 'theme-parchment'
    : roomState.phase === 'night'
    ? 'theme-night'
    : roomState.phase === 'day'
    ? 'theme-day'
    : 'theme-parchment';

  const phaseLabel = !roomState
    ? 'Area Giocatore'
    : roomState.phase === 'setup'
    ? 'In attesa di iniziare'
    : roomState.phase === 'reveal'
    ? 'Consegna delle Carte'
    : roomState.phase === 'night'
    ? `Notte ${roomState.turn}`
    : roomState.phase === 'day'
    ? `Giorno ${roomState.turn}`
    : 'Partita Conclusa';

  const livingPlayers = roomState?.players.filter((p) => p.alive) || [];
  const deadPlayers = roomState?.players.filter((p) => !p.alive) || [];

  const renderNightPrompt = (prompt: PlayerNightPrompt) => {
    switch (prompt.kind) {
      case 'medium':
        return (
          <section className="card stack-sm" style={{ borderColor: '#1b6d70' }}>
            <div className="row gap-xs">
              <Sparkles size={18} className="text-accent" />
              <h3>Comunicazione Notturna — Medium</h3>
            </div>
            {prompt.lynchedName ? (
              <div
                className="result-banner"
                style={{
                  borderColor: prompt.result === 'lupo' ? '#ef4444' : '#3b82f6',
                }}
              >
                <div>
                  <small className="muted-xs block">LINCIATO DI IERI</small>
                  <strong>{prompt.lynchedName}</strong>
                </div>
                <span
                  className={`result-tag ${
                    prompt.result === 'lupo' ? 'is-wolf' : 'is-human'
                  }`}
                >
                  {prompt.result === 'lupo' ? 'ERA UN LUPO' : 'NON ERA UN LUPO'}
                </span>
              </div>
            ) : (
              <p className="muted">Nessun giocatore è stato linciato ieri.</p>
            )}
          </section>
        );

      case 'massone':
        return (
          <section className="card stack-sm">
            <h3>Riconoscimento Massoni</h3>
            {prompt.partners.length > 0 ? (
              <p>
                L’altro Massone al tavolo è: <strong>{prompt.partners.join(', ')}</strong>.
              </p>
            ) : (
              <p className="muted">Nessun altro Massone attivo.</p>
            )}
          </section>
        );

      case 'veggente':
        return (
          <section className="card stack-md" style={{ borderColor: '#6b3fa0' }}>
            <div className="row gap-xs">
              <Eye size={18} className="text-accent" />
              <h3>È il tuo turno — Veggente</h3>
            </div>
            <p className="muted">
              Scegli un giocatore ancora vivo per scoprire subito se è un Lupo Mannaro:
            </p>
            <div className="target-grid">
              {prompt.candidates.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  disabled={Boolean(prompt.targetId)}
                  className={`target-chip ${prompt.targetId === c.id ? 'is-selected' : ''}`}
                  onClick={() => sendNightAction('veggente', c.id)}
                >
                  {c.name}
                </button>
              ))}
            </div>
            {prompt.targetName && prompt.result && (
              <div
                className="result-banner"
                style={{
                  borderColor: prompt.result === 'lupo' ? '#ef4444' : '#3b82f6',
                }}
              >
                <strong>{prompt.targetName}</strong>
                <span
                  className={`result-tag ${
                    prompt.result === 'lupo' ? 'is-wolf' : 'is-human'
                  }`}
                >
                  {prompt.result === 'lupo' ? 'È UN LUPO' : 'NON È UN LUPO'}
                </span>
              </div>
            )}
          </section>
        );

      case 'guardia':
        return (
          <section className="card stack-md" style={{ borderColor: '#1f6f4a' }}>
            <div className="row gap-xs">
              <Shield size={18} className="text-accent" />
              <h3>È il tuo turno — Guardia del Corpo</h3>
            </div>
            <p className="muted">Scegli chi vuoi proteggere questa notte dallo sbrano:</p>
            <div className="target-grid">
              {prompt.candidates.map((c) => {
                const blocked = prompt.blockedTargetId === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    disabled={blocked}
                    className={`target-chip ${prompt.targetId === c.id ? 'is-selected' : ''}`}
                    onClick={() => sendNightAction('guardia', c.id)}
                  >
                    {c.name}
                    {blocked && <small className="muted-xs block">(Ieri)</small>}
                  </button>
                );
              })}
            </div>
            {prompt.targetName && (
              <div className="alert alert-success">
                <CheckCircle2 size={16} />
                <span>
                  Protezione inviata al Master: <strong>{prompt.targetName}</strong>
                </span>
              </div>
            )}
          </section>
        );

      case 'gufo':
        return (
          <section className="card stack-md">
            <h3>È il tuo turno — Gufo</h3>
            <p className="muted">Scegli il giocatore da gufare per la giornata di domani:</p>
            <div className="target-grid">
              {prompt.candidates.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={`target-chip ${prompt.targetId === c.id ? 'is-selected' : ''}`}
                  onClick={() => sendNightAction('gufo', c.id)}
                >
                  {c.name}
                </button>
              ))}
            </div>
            {prompt.targetName && (
              <div className="alert alert-info">
                <span>
                  Hai gufato: <strong>{prompt.targetName}</strong> (inviato al Master)
                </span>
              </div>
            )}
          </section>
        );

      case 'mitomane':
        return (
          <section className="card stack-md">
            <h3>Notte 2 — Mitomane</h3>
            <p className="muted">Scegli il giocatore di cui vuoi copiare il ruolo:</p>
            <div className="target-grid">
              {prompt.candidates.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  disabled={Boolean(prompt.targetId)}
                  className={`target-chip ${prompt.targetId === c.id ? 'is-selected' : ''}`}
                  onClick={() => sendNightAction('mitomane', c.id)}
                >
                  {c.name}
                </button>
              ))}
            </div>
            {prompt.targetName && prompt.copiedRole && (
              <div className="alert alert-info">
                <span>
                  Hai imitato <strong>{prompt.targetName}</strong>: dall’alba sarai{' '}
                  <strong>{ROLES[prompt.copiedRole].name}</strong>!
                </span>
              </div>
            )}
          </section>
        );

      case 'lupo':
        return (
          <section className="card stack-md" style={{ borderColor: '#ef4444' }}>
            <h3>È il tuo turno — Lupi Mannari</h3>
            {prompt.packmates.length > 0 && (
              <div className="alert alert-danger">
                <span>
                  I tuoi compagni Lupi: <strong>{prompt.packmates.join(', ')}</strong>
                </span>
              </div>
            )}
            {prompt.wolvesMeetOnly ? (
              <p className="muted">
                Prima notte: vi siete riconosciuti, stanotte nessuno viene sbranato.
              </p>
            ) : (
              <>
                <p className="muted">
                  Concorda con gli altri Lupi chi sbranare (la scelta viene inviata al Master):
                </p>
                <div className="target-grid">
                  {prompt.candidates.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      className={`target-chip target-danger ${
                        prompt.targetId === c.id ? 'is-selected' : ''
                      }`}
                      onClick={() => sendNightAction('lupo', c.id)}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
                {prompt.targetName && (
                  <div className="alert alert-danger">
                    <span>
                      Vittima proposta: <strong>{prompt.targetName}</strong>
                    </span>
                  </div>
                )}
              </>
            )}
          </section>
        );
    }
  };

  return (
    <div className={`app-shell ${themeClass}`}>
      <header className="top-bar">
        <div className="top-bar-title">
          <span className="badge-moon">
            {roomState?.phase === 'night' ? (
              <Moon size={18} />
            ) : roomState?.phase === 'day' ? (
              <Sun size={18} />
            ) : (
              <Users size={18} />
            )}
          </span>
          <div>
            <h1>Lupus in Tabula</h1>
            <small>
              Giocatore {connectedCode ? `• Stanza ${connectedCode}` : ''}
            </small>
          </div>
        </div>

        {/* Nessun giocatore collegato può mai passare alla Vista Master */}
        {!lockedAsPlayer && !roomState && onExitToMaster && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onExitToMaster}
          >
            Indietro
          </button>
        )}
      </header>

      <main className="main-content">
        {!connectedCode || (!roomState && errorMsg) ? (
          <section className="card stack-md">
            <h2>Entra nella Partita</h2>
            <p className="muted">
              Inserisci il codice stanza comunicato dal Master (oppure inquadra il QR Code).
            </p>
            <div className="row gap-sm">
              <input
                type="text"
                className="input input-code"
                placeholder="ES. A7K2"
                maxLength={6}
                value={roomCodeInput}
                onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
              />
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => connectToRoom(roomCodeInput)}
              >
                Entra
              </button>
            </div>
            {errorMsg && <div className="alert alert-danger">{errorMsg}</div>}
          </section>
        ) : !roomState ? (
          <section className="card center-box stack-sm">
            <RefreshCw className="spin" size={28} />
            <p>{statusMsg}</p>
          </section>
        ) : (
          <div className="stack-md">
            <div className="status-pill-row">
              <span className="pill pill-accent">{phaseLabel}</span>
              <div className="row gap-xs">
                <span className="pill">
                  <Users size={13} /> {livingPlayers.length}/{roomState.players.length} vivi
                </span>
                <button
                  type="button"
                  className="icon-btn"
                  onClick={() => connectToRoom(roomState.roomCode)}
                  title="Aggiorna connessione"
                >
                  <RefreshCw size={14} />
                </button>
              </div>
            </div>

            {errorMsg && <div className="alert alert-danger">{errorMsg}</div>}

            {!myPlayer ? (
              <section className="card stack-md">
                <h2>Chi sei al tavolo?</h2>
                <p className="muted">
                  Seleziona il tuo nome oppure aggiungiti qui sotto per ricevere la tua carta segreta.
                </p>

                {roomState.players.length > 0 ? (
                  <div className="player-claim-grid">
                    {roomState.players.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        disabled={p.claimed}
                        className={`claim-btn ${p.claimed ? 'is-claimed' : ''}`}
                        onClick={() => handleClaimPlayer(p.id)}
                      >
                        <strong>{p.name}</strong>
                        <small className="muted-xs">
                          {p.claimed ? 'Già collegato' : 'Tocca per entrare'}
                        </small>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="muted">In attesa dei primi giocatori...</p>
                )}

                {roomState.allowSelfJoin && !roomState.rolesDealt && (
                  <form onSubmit={handleSelfRegister} className="stack-sm divider-top">
                    <label className="field-label">Non sei ancora in lista? Inserisci il tuo nome:</label>
                    <div className="row gap-sm">
                      <input
                        type="text"
                        className="input"
                        placeholder="Il tuo nome..."
                        value={selfName}
                        onChange={(e) => setSelfName(e.target.value)}
                      />
                      <button type="submit" className="btn btn-primary">
                        Unisciti
                      </button>
                    </div>
                  </form>
                )}
              </section>
            ) : (
              <>
                {/* Comunicazioni e azioni notturne private in tempo reale */}
                {roomState.nightPrompt && renderNightPrompt(roomState.nightPrompt)}

                {/* Carta Gioco da Tavolo Segreta del Giocatore */}
                <section className="card stack-md">
                  <div className="row-between">
                    <div className="row gap-sm">
                      <UserCheck size={20} className="text-accent" />
                      <div>
                        <strong>{myPlayer.name}</strong>
                        <div className="muted-xs">
                          {myPlayer.alive
                            ? 'Sei vivo in partita'
                            : 'Sei stato eliminato (Fantasma)'}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`pill ${
                        myPlayer.alive ? 'pill-success' : 'pill-danger'
                      }`}
                    >
                      {myPlayer.alive ? 'Vivo' : 'Fantasma'}
                    </span>
                  </div>

                  {!myRole ? (
                    <div className="alert alert-info">
                      <Sparkles size={18} />
                      <span>
                        Sei collegato! Attendi che il Master distribuisca le carte.
                      </span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className={`boardgame-card ${revealSecret ? 'is-faceup' : 'is-facedown'}`}
                      style={
                        revealSecret
                          ? ({ '--card-accent': myRole.color } as React.CSSProperties)
                          : undefined
                      }
                      onClick={() => setRevealSecret((v) => !v)}
                    >
                      {!revealSecret ? (
                        <div className="boardgame-card-frame center-box stack-sm">
                          <div className="card-crest-seal">
                            <Eye size={28} />
                          </div>
                          <strong className="font-display">
                            Tocca per guardare la tua carta
                          </strong>
                          <small className="muted">
                            Assicurati che nessuno guardi lo schermo
                          </small>
                        </div>
                      ) : (
                        <div className="boardgame-card-frame stack-sm">
                          <div className="row-between">
                            <span
                              className="card-faction-tag"
                              style={{ backgroundColor: myRole.color }}
                            >
                              {myRole.faction === 'lupi'
                                ? 'Fazione Lupi'
                                : myRole.faction === 'villaggio'
                                ? 'Villaggio'
                                : 'Solitario'}
                            </span>
                            <span className="card-corner-badge">{myRole.badgeText}</span>
                          </div>

                          <div className="center-box stack-xs" style={{ padding: '6px 0' }}>
                            <RoleBadgeIcon roleId={myRole.id} size="lg" />
                            <h2
                              className="boardgame-card-title"
                              style={{ color: myRole.color }}
                            >
                              {myRole.name}
                            </h2>
                          </div>

                          <div className="boardgame-card-divider" />

                          <p className="boardgame-card-text">{myRolePower}</p>

                          {roomState.wolfPackmates &&
                            roomState.wolfPackmates.length > 0 && (
                              <div className="alert alert-danger">
                                <span>
                                  Compagni Lupi:{' '}
                                  <strong>{roomState.wolfPackmates.join(', ')}</strong>
                                </span>
                              </div>
                            )}

                          <div className="row gap-xs muted-xs center-inline">
                            <EyeOff size={14} /> Tocca di nuovo per coprire la carta
                          </div>
                        </div>
                      )}
                    </button>
                  )}
                </section>

                {/* Fine Partita */}
                {roomState.phase === 'victory' && roomState.winner && (
                  <section className="card card-victory stack-md">
                    <h2>{roomState.winner.title}</h2>
                    <p className="muted">{roomState.winner.subtitle}</p>
                    <div className="stack-xs">
                      <strong className="muted-xs">RIVELAZIONE DEI RUOLI</strong>
                      {roomState.players.map((p) => {
                        const r = p.roleId ? ROLES[p.roleId] : null;
                        return (
                          <div key={p.id} className="row-between list-row">
                            <span className={!p.alive ? 'text-dead' : ''}>
                              {p.name}
                            </span>
                            <span className="pill-sm">
                              {r ? r.name : '—'}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                )}

                {/* Stato del Villaggio: SOLO Vivo / Eliminato (mai i ruoli degli altri!) */}
                <section className="card stack-sm">
                  <h3>Stato del Villaggio</h3>
                  <div className="stack-xs">
                    <strong className="muted-xs">VIVI ({livingPlayers.length})</strong>
                    {livingPlayers.map((p) => (
                      <div key={p.id} className="row-between list-row">
                        <strong>
                          {p.name}
                          {p.isMe ? ' (Tu)' : ''}
                        </strong>
                        <span className="pill-sm pill-success">Vivo</span>
                      </div>
                    ))}
                  </div>

                  {deadPlayers.length > 0 && (
                    <div className="stack-xs divider-top">
                      <strong className="muted-xs">
                        ELIMINATI / FANTASMI ({deadPlayers.length})
                      </strong>
                      {deadPlayers.map((p) => (
                        <div key={p.id} className="row-between list-row">
                          <span className="text-dead">
                            {p.name}
                            {p.isMe ? ' (Tu)' : ''}
                          </span>
                          <span className="pill-sm pill-danger">
                            <Skull size={12} /> Eliminato
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </>
            )}
          </div>
        )}
      </main>
    </div>
  );
};