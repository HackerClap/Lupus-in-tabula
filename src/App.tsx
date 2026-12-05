import React, { useEffect, useRef, useState } from 'react';
import { ClipboardList, Edit3, Lock, Moon, RefreshCw, RotateCcw, Sun } from 'lucide-react';
import { AuthGate } from './components/AuthGate';
import { CaptionsEditorModal } from './components/CaptionsEditorModal';
import { DayView } from './components/DayView';
import { MasterBoardModal } from './components/MasterBoardModal';
import { NightView } from './components/NightView';
import { PlayerDeviceView } from './components/PlayerDeviceView';
import { RoleRevealView } from './components/RoleRevealView';
import { SetupView } from './components/SetupView';
import { VictoryView } from './components/VictoryView';
import { getStandardDeckForPlayerCount, ROLES } from './data/roles';
import {
  getStoredMasterRoom,
  getWsUrl,
  MasterRoomInfo,
  saveMasterRoom,
  serializePlayersForSync,
} from './engine/multiDeviceClient';
import { resolveNight } from './engine/nightResolution';
import {
  buildDeckArray,
  createInitialGameState,
  loadGameState,
  loadRosterNames,
  saveGameState,
  saveRosterNames,
  shuffleArray,
  syncDeckWithPlayers,
} from './engine/storage';
import { checkWinCondition } from './engine/winConditions';
import {
  CustomCaptions,
  DistributionMode,
  GameRules,
  GameState,
  LogEntry,
  NightActions,
  Player,
  RoleId,
} from './types/game';

function nowTime(): string {
  return new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
}

function makeLog(turn: number, phase: LogEntry['phase'], text: string): LogEntry {
  return {
    id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    turn,
    phase,
    text,
    timestamp: nowTime(),
  };
}

interface AppInnerProps {
  siteProtected: boolean;
  onLockSite: () => void;
}

const AppInner: React.FC<AppInnerProps> = ({ siteProtected, onLockSite }) => {
  const initialRoomParam = new URLSearchParams(window.location.search).get('room') || '';
  const [lockedAsPlayer] = useState<boolean>(Boolean(initialRoomParam));
  const [playerViewMode, setPlayerViewMode] = useState<boolean>(Boolean(initialRoomParam));

  const [game, setGame] = useState<GameState>(() => loadGameState() || createInitialGameState());
  const [savedRoster, setSavedRoster] = useState<string[]>(() => loadRosterNames());
  const [boardOpen, setBoardOpen] = useState(false);
  const [captionsOpen, setCaptionsOpen] = useState(false);

  const [masterPin, setMasterPin] = useState<string>(() => {
    try {
      return localStorage.getItem('lupus_master_pin_v1') || '1234';
    } catch {
      return '1234';
    }
  });

  const handleSaveMasterPin = (newPin: string) => {
    const clean = newPin.trim() || '1234';
    setMasterPin(clean);
    try {
      localStorage.setItem('lupus_master_pin_v1', clean);
    } catch {
      // ignore
    }
  };

  const [multiRoom, setMultiRoom] = useState<MasterRoomInfo | null>(null);
  const masterWsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    saveGameState(game);
  }, [game]);

  const connectMasterWs = (
    createNew: boolean,
    resumeInfo?: { roomCode: string; masterToken: string }
  ) => {
    if (masterWsRef.current) {
      masterWsRef.current.close();
    }
    const ws = new WebSocket(getWsUrl());
    masterWsRef.current = ws;

    const pingId = window.setInterval(() => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'ping' }));
      }
    }, 25000);

    ws.onclose = () => {
      window.clearInterval(pingId);
    };

    ws.onopen = () => {
      if (createNew) {
        ws.send(
          JSON.stringify({
            type: 'create_room',
            phase: game.phase,
            turn: game.turn,
            winner: game.winner,
            rolesDealt: game.phase !== 'setup',
            players: serializePlayersForSync(game.players),
          })
        );
      } else if (resumeInfo) {
        ws.send(
          JSON.stringify({
            type: 'master_resume',
            roomCode: resumeInfo.roomCode,
            masterToken: resumeInfo.masterToken,
          })
        );
      }
    };

    ws.onmessage = (evt) => {
      try {
        const msg = JSON.parse(evt.data);
        if (msg.type === 'room_created' || msg.type === 'master_room_state') {
          const info: MasterRoomInfo = {
            roomCode: msg.data.roomCode,
            masterToken: msg.data.masterToken,
            players: msg.data.players,
          };
          setMultiRoom(info);
          saveMasterRoom({ roomCode: info.roomCode, masterToken: info.masterToken });
        } else if (msg.type === 'master_player_registered' && msg.player) {
          setGame((prev) => {
            if (prev.players.some((p) => p.id === msg.player.id)) return prev;
            const nextPlayers: Player[] = [
              ...prev.players,
              { id: msg.player.id, name: msg.player.name, roleId: null, alive: true },
            ];
            return {
              ...prev,
              players: nextPlayers,
              roleCounts: syncDeckWithPlayers(
                nextPlayers.length,
                prev.roleCounts,
                prev.rules.deckMode
              ),
            };
          });
        } else if (msg.type === 'error') {
          saveMasterRoom(null);
          setMultiRoom(null);
        }
      } catch {
        // ignore
      }
    };
  };

  useEffect(() => {
    const stored = getStoredMasterRoom();
    if (stored && !playerViewMode) {
      connectMasterWs(false, stored);
    }
    return () => {
      masterWsRef.current?.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sincronizzazione stato verso i dispositivi collegati (solo in multi-dispositivo)
  useEffect(() => {
    const ws = masterWsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN || !multiRoom) return;
    ws.send(
      JSON.stringify({
        type: 'master_sync',
        roomCode: multiRoom.roomCode,
        masterToken: multiRoom.masterToken,
        phase: game.phase,
        turn: game.turn,
        winner: game.winner,
        rolesDealt: game.phase !== 'setup',
        allowSelfJoin: game.phase === 'setup',
        players: serializePlayersForSync(game.players),
      })
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.phase, game.turn, game.players, game.winner]);

  if (playerViewMode) {
    return (
      <PlayerDeviceView
        initialRoomCode={initialRoomParam}
        lockedAsPlayer={lockedAsPlayer}
        onExitToMaster={
          lockedAsPlayer
            ? undefined
            : () => {
                const url = new URL(window.location.href);
                url.searchParams.delete('room');
                window.history.replaceState({}, '', url.toString());
                setPlayerViewMode(false);
              }
        }
      />
    );
  }

  // --- Azioni Setup ---
  const handleAddPlayer = (name: string) => {
    setGame((prev) => {
      const nextPlayers: Player[] = [
        ...prev.players,
        {
          id: `p_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name,
          roleId: null,
          alive: true,
        },
      ];
      return {
        ...prev,
        players: nextPlayers,
        roleCounts: syncDeckWithPlayers(
          nextPlayers.length,
          prev.roleCounts,
          prev.rules.deckMode
        ),
      };
    });
  };

  const handleRemovePlayer = (id: string) => {
    setGame((prev) => {
      const nextPlayers = prev.players.filter((p) => p.id !== id);
      return {
        ...prev,
        players: nextPlayers,
        roleCounts: syncDeckWithPlayers(
          nextPlayers.length,
          prev.roleCounts,
          prev.rules.deckMode
        ),
      };
    });
  };

  const handleMovePlayer = (id: string, dir: -1 | 1) => {
    setGame((prev) => {
      const idx = prev.players.findIndex((p) => p.id === id);
      const target = idx + dir;
      if (idx < 0 || target < 0 || target >= prev.players.length) return prev;
      const arr = [...prev.players];
      [arr[idx], arr[target]] = [arr[target], arr[idx]];
      return { ...prev, players: arr };
    });
  };

  const handleRenamePlayer = (id: string, name: string) => {
    setGame((prev) => ({
      ...prev,
      players: prev.players.map((p) => (p.id === id ? { ...p, name } : p)),
    }));
  };

  const handleAssignManualRole = (id: string, roleId: RoleId | null) => {
    setGame((prev) => ({
      ...prev,
      players: prev.players.map((p) =>
        p.id === id ? { ...p, roleId, originalRoleId: roleId } : p
      ),
    }));
  };

  const handleSaveRoster = () => {
    const names = game.players.map((p) => p.name);
    saveRosterNames(names);
    setSavedRoster(names);
  };

  const handleLoadRoster = () => {
    if (savedRoster.length === 0) return;
    setGame((prev) => {
      const nextPlayers: Player[] = savedRoster.map((name, idx) => ({
        id: `p_${Date.now()}_${idx}`,
        name,
        roleId: null,
        alive: true,
      }));
      return {
        ...prev,
        players: nextPlayers,
        roleCounts: syncDeckWithPlayers(
          nextPlayers.length,
          prev.roleCounts,
          prev.rules.deckMode
        ),
      };
    });
  };

  const handleChangeDeckMode = (deckMode: 'standard' | 'custom') => {
    setGame((prev) => ({
      ...prev,
      rules: { ...prev.rules, deckMode },
      roleCounts: getStandardDeckForPlayerCount(prev.players.length),
    }));
  };

  const handleChangeRoleCount = (roleId: RoleId, delta: number) => {
    setGame((prev) => ({
      ...prev,
      roleCounts: {
        ...prev.roleCounts,
        [roleId]: Math.max(0, (prev.roleCounts[roleId] || 0) + delta),
      },
    }));
  };

  const handleChangeRules = (patch: Partial<GameRules>) => {
    setGame((prev) => ({
      ...prev,
      rules: { ...prev.rules, ...patch },
    }));
  };

  const handleUnlockMultiPlayer = (playerId: string) => {
    if (!multiRoom || !masterWsRef.current) return;
    masterWsRef.current.send(
      JSON.stringify({
        type: 'master_unlock_player',
        roomCode: multiRoom.roomCode,
        masterToken: multiRoom.masterToken,
        playerId,
      })
    );
  };

  // --- Avvio Distribuzione / Partita ---
  const dealRolesAndPrepare = (mode: DistributionMode) => {
    setGame((prev) => {
      if (mode === 'manual') {
        return {
          ...prev,
          distributionMode: 'manual',
          phase: 'night',
          turn: 1,
          nightStepIndex: 0,
          nightActions: {},
          players: prev.players.map((p) => ({
            ...p,
            alive: true,
            originalRoleId: p.roleId,
          })),
          logs: [
            makeLog(0, 'setup', `Partita avviata con ${prev.players.length} giocatori (ruoli manuali).`),
          ],
          winner: null,
        };
      }

      const effectiveCounts =
        prev.rules.deckMode === 'standard'
          ? getStandardDeckForPlayerCount(prev.players.length)
          : prev.roleCounts;
      const shuffledDeck = shuffleArray(buildDeckArray(effectiveCounts));
      const dealtPlayers: Player[] = prev.players.map((p, idx) => ({
        ...p,
        roleId: shuffledDeck[idx],
        originalRoleId: shuffledDeck[idx],
        alive: true,
        deathPhase: undefined,
        deathReason: undefined,
        deathTurn: undefined,
      }));

      return {
        ...prev,
        distributionMode: mode,
        roleCounts: effectiveCounts,
        players: dealtPlayers,
        phase: 'reveal',
        revealIndex: 0,
        turn: 0,
        nightStepIndex: 0,
        nightActions: {},
        lastGuardTargetId: undefined,
        lastLynchedPlayerId: undefined,
        lastNightSummary: undefined,
        nominatedIds: [],
        logs: [
          makeLog(
            0,
            'setup',
            `Ruoli distribuiti a ${dealtPlayers.length} giocatori (${
              mode === 'multi_device' ? 'Multi-Dispositivo' : 'Passa la Carta'
            }).`
          ),
        ],
        winner: null,
      };
    });

    if (mode === 'multi_device' && !multiRoom) {
      connectMasterWs(true);
    }
  };

  const handleReshuffleRoles = () => {
    dealRolesAndPrepare(game.distributionMode);
  };

  const handleProceedToNightOne = () => {
    setGame((prev) => ({
      ...prev,
      phase: 'night',
      turn: 1,
      nightStepIndex: 0,
      nightActions: {},
    }));
  };

  // --- Azioni Notte ---
  const handleUpdateNightActions = (patch: Partial<NightActions>) => {
    setGame((prev) => ({
      ...prev,
      nightActions: { ...prev.nightActions, ...patch },
    }));
  };

  const handleFinishNight = () => {
    setGame((prev) => {
      const res = resolveNight(prev.turn, prev.players, prev.nightActions, prev.rules);
      const newLogs = res.logs.map((txt) => makeLog(prev.turn, 'night', txt));
      const winner = checkWinCondition(res.updatedPlayers);

      const initialNominees: string[] = [];
      if (
        prev.rules.owlForcesSuspect &&
        res.summary.owlMarkedId &&
        res.updatedPlayers.some((p) => p.id === res.summary.owlMarkedId && p.alive)
      ) {
        initialNominees.push(res.summary.owlMarkedId);
      }

      if (winner) {
        return {
          ...prev,
          players: res.updatedPlayers,
          lastNightSummary: res.summary,
          lastGuardTargetId: res.newLastGuardTargetId ?? prev.lastGuardTargetId,
          phase: 'victory',
          winner,
          logs: [...prev.logs, ...newLogs, makeLog(prev.turn, 'night', `🏆 ${winner.title}`)],
        };
      }

      return {
        ...prev,
        players: res.updatedPlayers,
        lastNightSummary: res.summary,
        lastGuardTargetId: res.newLastGuardTargetId ?? prev.lastGuardTargetId,
        phase: 'day',
        daySubphase: 'dawn',
        nominatedIds: initialNominees,
        logs: [...prev.logs, ...newLogs],
      };
    });
  };

  // --- Azioni Giorno ---
  const handleSetNominees = (ids: string[]) => {
    setGame((prev) => ({
      ...prev,
      nominatedIds: ids,
    }));
  };

  const handleConfirmLynch = (playerId: string | null) => {
    setGame((prev) => {
      let updatedPlayers = prev.players;
      let lynchedId: string | undefined = undefined;
      const addedLogs: LogEntry[] = [];

      if (playerId) {
        const target = prev.players.find((p) => p.id === playerId);
        if (target) {
          lynchedId = target.id;
          updatedPlayers = prev.players.map((p) =>
            p.id === playerId
              ? {
                  ...p,
                  alive: false,
                  deathTurn: prev.turn,
                  deathPhase: 'day',
                  deathReason: 'Mandato al rogo dal villaggio',
                }
              : p
          );
          addedLogs.push(
            makeLog(prev.turn, 'day', `🔥 ${target.name} è stato mandato al rogo.`)
          );
        }
      } else {
        addedLogs.push(makeLog(prev.turn, 'day', `⚖️ Nessun giocatore mandato al rogo oggi.`));
      }

      const winner = checkWinCondition(updatedPlayers);
      if (winner) {
        return {
          ...prev,
          players: updatedPlayers,
          lastLynchedPlayerId: lynchedId ?? prev.lastLynchedPlayerId,
          phase: 'victory',
          winner,
          logs: [...prev.logs, ...addedLogs, makeLog(prev.turn, 'day', `🏆 ${winner.title}`)],
        };
      }

      return {
        ...prev,
        players: updatedPlayers,
        lastLynchedPlayerId: lynchedId ?? prev.lastLynchedPlayerId,
        phase: 'night',
        turn: prev.turn + 1,
        nightStepIndex: 0,
        nightActions: {},
        nominatedIds: [],
        logs: [...prev.logs, ...addedLogs],
      };
    });
  };

  // --- Plancia Master Manuale ---
  const handleKillManual = (playerId: string) => {
    setGame((prev) => {
      const target = prev.players.find((p) => p.id === playerId);
      if (!target) return prev;
      const updated = prev.players.map((p) =>
        p.id === playerId
          ? {
              ...p,
              alive: false,
              deathTurn: prev.turn,
              deathPhase: 'manual' as const,
              deathReason: 'Eliminato dal Master',
            }
          : p
      );
      const winner =
        prev.phase === 'night' || prev.phase === 'day'
          ? checkWinCondition(updated)
          : null;

      return {
        ...prev,
        players: updated,
        phase: winner ? 'victory' : prev.phase,
        winner: winner || prev.winner,
        logs: [
          ...prev.logs,
          makeLog(prev.turn, 'manual', `💀 Il Master ha eliminato manualmente ${target.name}.`),
        ],
      };
    });
  };

  const handleReviveManual = (playerId: string) => {
    setGame((prev) => {
      const target = prev.players.find((p) => p.id === playerId);
      if (!target) return prev;
      return {
        ...prev,
        players: prev.players.map((p) =>
          p.id === playerId
            ? {
                ...p,
                alive: true,
                deathTurn: undefined,
                deathPhase: undefined,
                deathReason: undefined,
              }
            : p
        ),
        winner: null,
        phase: prev.phase === 'victory' ? 'day' : prev.phase,
        logs: [
          ...prev.logs,
          makeLog(prev.turn, 'manual', `❤️ Il Master ha riportato in vita ${target.name}.`),
        ],
      };
    });
  };

  const handleChangePlayerRole = (playerId: string, newRole: RoleId) => {
    setGame((prev) => {
      const target = prev.players.find((p) => p.id === playerId);
      if (!target) return prev;
      return {
        ...prev,
        players: prev.players.map((p) =>
          p.id === playerId ? { ...p, roleId: newRole } : p
        ),
        logs: [
          ...prev.logs,
          makeLog(
            prev.turn,
            'manual',
            `🛠️ Ruolo di ${target.name} cambiato in ${ROLES[newRole].name}.`
          ),
        ],
      };
    });
  };

  const handlePlayAgainSamePlayers = () => {
    setGame((prev) => ({
      ...createInitialGameState(),
      players: prev.players.map((p) => ({
        id: p.id,
        name: p.name,
        roleId: null,
        alive: true,
      })),
      rules: prev.rules,
      captions: prev.captions,
      distributionMode: prev.distributionMode,
      roleCounts: syncDeckWithPlayers(
        prev.players.length,
        prev.roleCounts,
        prev.rules.deckMode
      ),
    }));
  };

  const handleResetAll = () => {
    if (
      game.phase !== 'setup' &&
      !window.confirm('Vuoi davvero interrompere la partita attuale e tornare al Setup?')
    ) {
      return;
    }
    setGame((prev) => ({
      ...createInitialGameState(),
      captions: prev.captions,
      rules: prev.rules,
    }));
  };

  // Tema dinamico: Pergamena ufficiale durante Setup/Consegna, Scuro di Notte, Chiaro di Giorno
  const themeClass =
    game.phase === 'night'
      ? 'theme-night'
      : game.phase === 'day'
      ? 'theme-day'
      : 'theme-parchment';

  const livingCount = game.players.filter((p) => p.alive).length;

  return (
    <div className={`app-shell ${themeClass}`}>
      <header className="top-bar">
        <div className="top-bar-title">
          <span className="badge-moon">
            {game.phase === 'day' ? <Sun size={18} /> : <Moon size={18} />}
          </span>
          <div>
            <h1>Lupus in Tabula</h1>
            <small>
              {game.phase === 'setup'
                ? 'Master • Preparazione Tavolo'
                : game.phase === 'reveal'
                ? 'Master • Consegna Carte'
                : game.phase === 'night'
                ? `Master • Notte ${game.turn} (${livingCount}/${game.players.length} vivi)`
                : game.phase === 'day'
                ? `Master • Giorno ${game.turn} (${livingCount}/${game.players.length} vivi)`
                : 'Master • Fine Partita'}
            </small>
          </div>
        </div>

        <div className="row gap-xs">
          {game.phase !== 'setup' && (
            <>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setBoardOpen(true)}
              >
                <ClipboardList size={16} /> Plancia
              </button>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setCaptionsOpen(true)}
                title="Modifica didascalie"
              >
                <Edit3 size={16} />
              </button>
              <button
                type="button"
                className="icon-btn"
                onClick={handleResetAll}
                title="Torna al Setup"
              >
                <RotateCcw size={16} />
              </button>
            </>
          )}
          {siteProtected && (
            <button
              type="button"
              className="icon-btn"
              onClick={onLockSite}
              title="Blocca accesso (Esci)"
            >
              <Lock size={16} />
            </button>
          )}
        </div>
      </header>

      <main className="main-content">
        {game.phase === 'setup' && (
          <SetupView
            setupStep={game.setupStep}
            players={game.players}
            roleCounts={game.roleCounts}
            rules={game.rules}
            distributionMode={game.distributionMode}
            savedRoster={savedRoster}
            multiRoom={multiRoom}
            masterPin={masterPin}
            onSaveMasterPin={handleSaveMasterPin}
            onChangeSetupStep={(step) =>
              setGame((prev) => ({ ...prev, setupStep: step }))
            }
            onAddPlayer={handleAddPlayer}
            onRemovePlayer={handleRemovePlayer}
            onMovePlayer={handleMovePlayer}
            onRenamePlayer={handleRenamePlayer}
            onAssignManualRole={handleAssignManualRole}
            onLoadSavedRoster={handleLoadRoster}
            onSaveCurrentRoster={handleSaveRoster}
            onChangeDeckMode={handleChangeDeckMode}
            onChangeRoleCount={handleChangeRoleCount}
            onChangeRules={handleChangeRules}
            onChangeDistributionMode={(mode) =>
              setGame((prev) => ({ ...prev, distributionMode: mode }))
            }
            onCreateMultiRoom={() => connectMasterWs(true)}
            onUnlockMultiPlayer={handleUnlockMultiPlayer}
            onOpenCaptionsEditor={() => setCaptionsOpen(true)}
            onStartDistribution={dealRolesAndPrepare}
            onOpenPlayerJoinView={() => setPlayerViewMode(true)}
          />
        )}

        {game.phase === 'reveal' && (
          <RoleRevealView
            players={game.players}
            revealIndex={game.revealIndex}
            distributionMode={game.distributionMode}
            captions={game.captions}
            multiRoom={multiRoom}
            masterPin={masterPin}
            onNextPassPlayer={() =>
              setGame((prev) => ({ ...prev, revealIndex: prev.revealIndex + 1 }))
            }
            onReshuffleRoles={handleReshuffleRoles}
            onUnlockMultiPlayer={handleUnlockMultiPlayer}
            onProceedToNightOne={handleProceedToNightOne}
            onBackToSetup={() =>
              setGame((prev) => ({ ...prev, phase: 'setup', revealIndex: 0 }))
            }
          />
        )}

        {game.phase === 'night' && (
          <NightView
            turn={game.turn}
            players={game.players}
            rules={game.rules}
            captions={game.captions}
            stepIndex={game.nightStepIndex}
            nightActions={game.nightActions}
            lastGuardTargetId={game.lastGuardTargetId}
            lastLynchedPlayerId={game.lastLynchedPlayerId}
            onUpdateActions={handleUpdateNightActions}
            onChangeStep={(next) =>
              setGame((prev) => ({ ...prev, nightStepIndex: next }))
            }
            onFinishNight={handleFinishNight}
          />
        )}

        {game.phase === 'day' && (
          <DayView
            turn={game.turn}
            players={game.players}
            rules={game.rules}
            captions={game.captions}
            daySubphase={game.daySubphase}
            lastNightSummary={game.lastNightSummary}
            nominatedIds={game.nominatedIds}
            onSetSubphase={(sub) =>
              setGame((prev) => ({ ...prev, daySubphase: sub }))
            }
            onSetNominees={handleSetNominees}
            onConfirmLynch={handleConfirmLynch}
          />
        )}

        {game.phase === 'victory' && game.winner && (
          <VictoryView
            winner={game.winner}
            players={game.players}
            logs={game.logs}
            onPlayAgainSamePlayers={handlePlayAgainSamePlayers}
            onResetAll={() =>
              setGame((prev) => ({
                ...createInitialGameState(),
                captions: prev.captions,
                rules: prev.rules,
              }))
            }
          />
        )}
      </main>

      <MasterBoardModal
        isOpen={boardOpen}
        players={game.players}
        logs={game.logs}
        onClose={() => setBoardOpen(false)}
        onKillPlayerManual={handleKillManual}
        onRevivePlayerManual={handleReviveManual}
        onChangePlayerRole={handleChangePlayerRole}
      />

      <CaptionsEditorModal
        isOpen={captionsOpen}
        captions={game.captions}
        onChange={(next: CustomCaptions) =>
          setGame((prev) => ({ ...prev, captions: next }))
        }
        onClose={() => setCaptionsOpen(false)}
      />
    </div>
  );
};

export const App: React.FC = () => {
  const [auth, setAuth] = useState<{
    loading: boolean;
    protected: boolean;
    authenticated: boolean;
  }>({ loading: true, protected: false, authenticated: false });

  useEffect(() => {
    fetch('/api/auth/status')
      .then((r) => r.json())
      .then((d) => {
        setAuth({
          loading: false,
          protected: Boolean(d.protected),
          authenticated: Boolean(d.authenticated),
        });
      })
      .catch(() => {
        setAuth({ loading: false, protected: false, authenticated: true });
      });
  }, []);

  if (auth.loading) {
    return (
      <div className="app-shell theme-parchment">
        <main className="main-content center-box" style={{ justifyContent: 'center' }}>
          <RefreshCw className="spin" size={28} />
        </main>
      </div>
    );
  }

  if (auth.protected && !auth.authenticated) {
    return (
      <AuthGate
        onSuccess={() =>
          setAuth((prev) => ({ ...prev, authenticated: true }))
        }
      />
    );
  }

  const handleLock = async () => {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    setAuth((prev) => ({ ...prev, authenticated: false }));
  };

  return <AppInner siteProtected={auth.protected} onLockSite={handleLock} />;
};

export default App;