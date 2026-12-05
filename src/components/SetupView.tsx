import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  CheckCircle2,
  Copy,
  Edit3,
  KeyRound,
  Play,
  Plus,
  QrCode,
  Settings2,
  Smartphone,
  Trash2,
  Unlock,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  getStandardDeckForPlayerCount,
  MIN_PLAYERS,
  ROLE_ORDER,
  ROLES,
} from '../data/roles';
import { buildDeckArray } from '../engine/storage';
import { fetchNetworkInfo, MasterRoomInfo } from '../engine/multiDeviceClient';
import { DistributionMode, GameRules, Player, RoleId } from '../types/game';
import { RoleBadgeIcon } from './RoleBadgeIcon';

interface SetupViewProps {
  setupStep: 1 | 2 | 3 | 4;
  players: Player[];
  roleCounts: Record<RoleId, number>;
  rules: GameRules;
  distributionMode: DistributionMode;
  savedRoster: string[];
  multiRoom: MasterRoomInfo | null;
  masterPin: string;
  onSaveMasterPin: (pin: string) => void;
  onChangeSetupStep: (step: 1 | 2 | 3 | 4) => void;
  onAddPlayer: (name: string) => void;
  onRemovePlayer: (id: string) => void;
  onMovePlayer: (id: string, dir: -1 | 1) => void;
  onRenamePlayer: (id: string, name: string) => void;
  onAssignManualRole: (id: string, roleId: RoleId | null) => void;
  onLoadSavedRoster: () => void;
  onSaveCurrentRoster: () => void;
  onChangeDeckMode: (mode: 'standard' | 'custom') => void;
  onChangeRoleCount: (roleId: RoleId, delta: number) => void;
  onChangeRules: (patch: Partial<GameRules>) => void;
  onChangeDistributionMode: (mode: DistributionMode) => void;
  onCreateMultiRoom: () => void;
  onUnlockMultiPlayer: (playerId: string) => void;
  onOpenCaptionsEditor: () => void;
  onStartDistribution: (mode: DistributionMode) => void;
  onOpenPlayerJoinView: () => void;
}

export const SetupView: React.FC<SetupViewProps> = ({
  setupStep,
  players,
  roleCounts,
  rules,
  distributionMode,
  savedRoster,
  multiRoom,
  masterPin,
  onSaveMasterPin,
  onChangeSetupStep,
  onAddPlayer,
  onRemovePlayer,
  onMovePlayer,
  onRenamePlayer,
  onAssignManualRole,
  onLoadSavedRoster,
  onSaveCurrentRoster,
  onChangeDeckMode,
  onChangeRoleCount,
  onChangeRules,
  onChangeDistributionMode,
  onCreateMultiRoom,
  onUnlockMultiPlayer,
  onOpenCaptionsEditor,
  onStartDistribution,
  onOpenPlayerJoinView,
}) => {
  const [newName, setNewName] = useState('');
  const [bulkNames, setBulkNames] = useState('');
  const [showBulk, setShowBulk] = useState(false);
  const [editingPlayerId, setEditingPlayerId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [lanUrls, setLanUrls] = useState<string[]>([]);
  const [selectedOrigin, setSelectedOrigin] = useState<string>(window.location.origin);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedUrl, setCopiedUrl] = useState(false);

  const effectiveCounts =
    rules.deckMode === 'standard'
      ? getStandardDeckForPlayerCount(players.length)
      : roleCounts;
  const totalRoles = buildDeckArray(effectiveCounts).length;
  const enoughPlayers = players.length >= MIN_PLAYERS;
  const countMismatch = players.length !== totalRoles;
  const manualRolesComplete =
    players.length >= MIN_PLAYERS && players.every((p) => p.roleId !== null);

  useEffect(() => {
    fetchNetworkInfo().then((info) => {
      setLanUrls(info.lanUrls);
      const isLocalhost =
        window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
      if (isLocalhost && info.lanUrls.length > 0) {
        const port = window.location.port || String(info.port);
        const lanHost = new URL(info.lanUrls[0]).hostname;
        setSelectedOrigin(`${window.location.protocol}//${lanHost}:${port}`);
      } else {
        setSelectedOrigin(window.location.origin);
      }
    });
  }, []);

  useEffect(() => {
    if (setupStep === 2 && distributionMode === 'multi_device' && !multiRoom) {
      onCreateMultiRoom();
    }
  }, [setupStep, distributionMode, multiRoom, onCreateMultiRoom]);

  const roomJoinUrl = multiRoom ? `${selectedOrigin}/?room=${multiRoom.roomCode}` : '';

  useEffect(() => {
    if (!roomJoinUrl) {
      setQrDataUrl('');
      return;
    }
    QRCode.toDataURL(roomJoinUrl, {
      width: 240,
      margin: 2,
      color: { dark: '#271a12', light: '#ffffff' },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [roomJoinUrl]);

  const handleAddSingle = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newName.trim();
    if (!clean) return;
    onAddPlayer(clean);
    setNewName('');
  };

  const handleAddBulk = () => {
    const names = bulkNames
      .split(/[\n,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    names.forEach((n) => onAddPlayer(n));
    setBulkNames('');
    setShowBulk(false);
  };

  const handleCopyUrl = async () => {
    if (!roomJoinUrl) return;
    try {
      await navigator.clipboard.writeText(roomJoinUrl);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      // ignore
    }
  };

  const canGoStep3 = enoughPlayers;
  const canGoStep4 =
    enoughPlayers &&
    (distributionMode === 'manual' ? manualRolesComplete : !countMismatch);

  const stepLabels: Array<{ num: 1 | 2 | 3 | 4; label: string }> = [
    { num: 1, label: 'Modalità' },
    { num: 2, label: 'Giocatori' },
    { num: 3, label: 'Personaggi' },
    { num: 4, label: 'Regole' },
  ];

  return (
    <div className="stack-md">
      {/* Wizard 4 Step */}
      <div className="wizard-stepper" role="tablist" aria-label="Fasi preparazione">
        {stepLabels.map((s) => {
          const isActive = setupStep === s.num;
          const isDone = setupStep > s.num;
          const disabled =
            (s.num === 3 && !canGoStep3) || (s.num === 4 && !canGoStep4);
          return (
            <button
              key={s.num}
              type="button"
              disabled={disabled}
              className={`wizard-step ${isActive ? 'is-active' : ''} ${
                isDone ? 'is-done' : ''
              }`}
              onClick={() => onChangeSetupStep(s.num)}
            >
              <span className="wizard-num">{isDone ? <Check size={12} /> : s.num}</span>
              <span>{s.label}</span>
            </button>
          );
        })}
      </div>

      {/* STEP 1: SCELTA MODALITÀ DI ASSEGNAZIONE */}
      {setupStep === 1 && (
        <section className="card stack-md">
          <div>
            <h2>1. Come vuoi gestire i ruoli?</h2>
            <p className="muted">
              Scegli subito la modalità di distribuzione e comunicazione della partita.
            </p>
          </div>

          <div className="stack-sm">
            <button
              type="button"
              className={`choice-card ${
                distributionMode === 'multi_device' ? 'is-selected' : ''
              }`}
              onClick={() => onChangeDistributionMode('multi_device')}
            >
              <span className="choice-icon">
                <QrCode size={20} />
              </span>
              <div className="stack-none">
                <strong>Multi-Dispositivo (QR Code)</strong>
                <small className="muted">
                  Ogni giocatore si collega dal proprio smartphone: riceve la propria carta segreta e, di notte, Veggente, Guardia, Medium, Gufo e Lupi interagiscono direttamente dall’app.
                </small>
              </div>
            </button>

            <button
              type="button"
              className={`choice-card ${
                distributionMode === 'pass_device' ? 'is-selected' : ''
              }`}
              onClick={() => onChangeDistributionMode('pass_device')}
            >
              <span className="choice-icon">
                <Smartphone size={20} />
              </span>
              <div className="stack-none">
                <strong>Passa la Carta (1 Telefono)</strong>
                <small className="muted">
                  L’app mescola i ruoli; passi il tuo telefono al tavolo e ogni partecipante scopre in segreto il proprio personaggio.
                </small>
              </div>
            </button>

            <button
              type="button"
              className={`choice-card ${
                distributionMode === 'manual' ? 'is-selected' : ''
              }`}
              onClick={() => onChangeDistributionMode('manual')}
            >
              <span className="choice-icon">
                <UserCheck size={20} />
              </span>
              <div className="stack-none">
                <strong>Assegnazione Manuale</strong>
                <small className="muted">
                  Inserisci i giocatori e assegni manualmente tu il personaggio che ciascuno ha pescato.
                </small>
              </div>
            </button>
          </div>

          <div className="divider-top row-between">
            <span className="muted-xs">Sei un giocatore con un codice stanza?</span>
            <button
              type="button"
              className="btn-link"
              onClick={onOpenPlayerJoinView}
            >
              Entra come Giocatore
            </button>
          </div>
        </section>
      )}

      {/* STEP 2: GIOCATORI (O ATTESA LOGIN MULTI-DISPOSITIVO) */}
      {setupStep === 2 && (
        <div className="stack-md">
          {distributionMode === 'multi_device' && (
            <section className="card stack-md">
              <div className="row-between">
                <div>
                  <h2>Stanza Multi-Dispositivo</h2>
                  <small className="muted">
                    Fai inquadrare il QR agli amici per farli accedere in autonomia
                  </small>
                </div>
                {!multiRoom && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={onCreateMultiRoom}
                  >
                    Apri Stanza
                  </button>
                )}
              </div>

              {multiRoom && (
                <div className="card-inset stack-md">
                  <div className="row-between">
                    <div>
                      <span className="muted-xs block">CODICE STANZA</span>
                      <strong className="room-code-big">{multiRoom.roomCode}</strong>
                    </div>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={handleCopyUrl}
                    >
                      <Copy size={14} /> {copiedUrl ? 'Copiato!' : 'Copia Link'}
                    </button>
                  </div>

                  {lanUrls.length > 0 && (
                    <div className="stack-xs">
                      <label className="muted-xs">Indirizzo di collegamento:</label>
                      <select
                        className="select-sm"
                        value={selectedOrigin}
                        onChange={(e) => setSelectedOrigin(e.target.value)}
                      >
                        <option value={window.location.origin}>{window.location.origin}</option>
                        {lanUrls.map((u) => {
                          const port = window.location.port || '3000';
                          const full = `${window.location.protocol}//${new URL(u).hostname}:${port}`;
                          return (
                            <option key={u} value={full}>
                              {full} (Rete Wi-Fi locale)
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  )}

                  {qrDataUrl && (
                    <div className="qr-box">
                      <img src={qrDataUrl} alt="QR Stanza" />
                      <small className="muted-xs">{roomJoinUrl}</small>
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          <section className="card stack-md">
            <div className="row-between">
              <div>
                <h2>2. Partecipanti ({players.length})</h2>
                <small className="muted">
                  Minimo {MIN_PLAYERS} giocatori (escluso il Moderatore)
                </small>
              </div>
              <div className="row gap-xs">
                {savedRoster.length > 0 && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={onLoadSavedRoster}
                  >
                    Carica ({savedRoster.length})
                  </button>
                )}
                {players.length >= MIN_PLAYERS && (
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={onSaveCurrentRoster}
                  >
                    Salva nomi
                  </button>
                )}
              </div>
            </div>

            <form onSubmit={handleAddSingle} className="row gap-sm">
              <input
                type="text"
                className="input"
                placeholder="Nome giocatore..."
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
              <button type="submit" className="btn btn-primary">
                <Plus size={18} /> Aggiungi
              </button>
            </form>

            <button
              type="button"
              className="btn-link"
              onClick={() => setShowBulk((v) => !v)}
            >
              <UserPlus size={14} />{' '}
              {showBulk ? 'Chiudi inserimento multiplo' : 'Incolla più nomi insieme'}
            </button>

            {showBulk && (
              <div className="stack-sm card-inset">
                <textarea
                  className="textarea"
                  rows={3}
                  placeholder="Nomi separati da virgola o a capo..."
                  value={bulkNames}
                  onChange={(e) => setBulkNames(e.target.value)}
                />
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleAddBulk}
                >
                  Importa lista nomi
                </button>
              </div>
            )}

            {!enoughPlayers && (
              <div className="alert alert-warning">
                Servono almeno <strong>{MIN_PLAYERS} giocatori</strong> per continuare (ne mancano ancora{' '}
                <strong>{MIN_PLAYERS - players.length}</strong>).
              </div>
            )}

            {players.length === 0 ? (
              <div className="empty-box">
                <Users size={28} />
                <p>
                  {distributionMode === 'multi_device'
                    ? 'Aggiungi i nomi qui oppure attendi che gli amici si registrino dal QR Code.'
                    : 'Aggiungi almeno 9 giocatori per comporre il villaggio.'}
                </p>
              </div>
            ) : (
              <div className="stack-xs">
                {players.map((p, idx) => {
                  const mp = multiRoom?.players.find((x) => x.id === p.id);
                  return (
                    <div key={p.id} className="player-setup-row">
                      <div className="row gap-sm flex-1">
                        <span className="index-badge">{idx + 1}</span>
                        {editingPlayerId === p.id ? (
                          <form
                            className="row gap-xs flex-1"
                            onSubmit={(e) => {
                              e.preventDefault();
                              if (editingName.trim()) {
                                onRenamePlayer(p.id, editingName.trim());
                              }
                              setEditingPlayerId(null);
                            }}
                          >
                            <input
                              type="text"
                              className="input input-sm"
                              value={editingName}
                              autoFocus
                              onChange={(e) => setEditingName(e.target.value)}
                            />
                            <button type="submit" className="btn btn-primary btn-sm">
                              OK
                            </button>
                          </form>
                        ) : (
                          <div className="row gap-xs flex-1">
                            <strong>{p.name}</strong>
                            {distributionMode === 'multi_device' && mp?.claimed && (
                              <span className="pill-sm pill-success">
                                <CheckCircle2 size={12} /> Online
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="row gap-xs">
                        {distributionMode === 'multi_device' && mp?.claimed && (
                          <button
                            type="button"
                            className="icon-btn"
                            title="Sblocca slot"
                            onClick={() => onUnlockMultiPlayer(p.id)}
                          >
                            <Unlock size={15} />
                          </button>
                        )}
                        <button
                          type="button"
                          className="icon-btn"
                          disabled={idx === 0}
                          onClick={() => onMovePlayer(p.id, -1)}
                          aria-label="Sposta su"
                        >
                          <ArrowUp size={15} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          disabled={idx === players.length - 1}
                          onClick={() => onMovePlayer(p.id, 1)}
                          aria-label="Sposta giù"
                        >
                          <ArrowDown size={15} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn"
                          onClick={() => {
                            setEditingPlayerId(p.id);
                            setEditingName(p.name);
                          }}
                          aria-label="Rinomina"
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          type="button"
                          className="icon-btn icon-btn-danger"
                          onClick={() => onRemovePlayer(p.id)}
                          aria-label="Rimuovi"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* STEP 3: REGOLE NORMALI / PERSONALIZZATE & PERSONAGGI */}
      {setupStep === 3 && (
        <div className="stack-md">
          {distributionMode === 'manual' ? (
            <section className="card stack-md">
              <div>
                <h2>3. Assegna i Personaggi Pescati</h2>
                <p className="muted">
                  Seleziona manualmente il personaggio per ciascuno dei {players.length} giocatori.
                </p>
              </div>

              {!manualRolesComplete && (
                <div className="alert alert-warning">
                  Mancano da assegnare{' '}
                  <strong>{players.filter((p) => !p.roleId).length}</strong> personaggi.
                </div>
              )}

              <div className="stack-xs">
                {players.map((p, idx) => (
                  <div key={p.id} className="player-setup-row">
                    <div className="stack-none flex-1">
                      <div className="row gap-xs">
                        <span className="index-badge">{idx + 1}</span>
                        <strong>{p.name}</strong>
                      </div>
                      <select
                        className="select-inline"
                        value={p.roleId || ''}
                        onChange={(e) =>
                          onAssignManualRole(
                            p.id,
                            (e.target.value || null) as RoleId | null
                          )
                        }
                      >
                        <option value="">-- Seleziona personaggio --</option>
                        {ROLE_ORDER.map((rId) => (
                          <option key={rId} value={rId}>
                            {ROLES[rId].name} ({ROLES[rId].badgeText})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : (
            <section className="card stack-md">
              <div>
                <h2>3. Personaggi in Partita</h2>
                <p className="muted">
                  Scegli le regole ufficiali automatiche oppure componi tu il mazzo per {players.length} giocatori.
                </p>
              </div>

              <div className="mode-toggle">
                <button
                  type="button"
                  className={`mode-btn ${rules.deckMode === 'standard' ? 'is-selected' : ''}`}
                  onClick={() => onChangeDeckMode('standard')}
                >
                  <strong>Regole Normali</strong>
                  <small className="muted-xs">Composizione ufficiale per {players.length}</small>
                </button>
                <button
                  type="button"
                  className={`mode-btn ${rules.deckMode === 'custom' ? 'is-selected' : ''}`}
                  onClick={() => onChangeDeckMode('custom')}
                >
                  <strong>Personalizzato</strong>
                  <small className="muted-xs">Scegli tu quali personaggi usare</small>
                </button>
              </div>

              {countMismatch && (
                <div className="alert alert-warning">
                  Hai <strong>{players.length} giocatori</strong> ma{' '}
                  <strong>{totalRoles} carte</strong> selezionate. Devono coincidere.
                </div>
              )}

              {rules.deckMode === 'custom' && effectiveCounts.massone === 1 && (
                <div className="alert alert-warning">
                  Per regolamento ufficiale, i <strong>Massoni</strong> vanno aggiunti sempre in coppia (2).
                </div>
              )}

              <div className="role-list">
                {ROLE_ORDER.map((rId) => {
                  const role = ROLES[rId];
                  const count = effectiveCounts[rId] || 0;
                  const stepDelta = role.mustBePair ? 2 : 1;

                  return (
                    <div key={rId} className="role-counter-row">
                      <div className="row gap-sm flex-1">
                        <RoleBadgeIcon roleId={rId} size="md" />
                        <div className="stack-none">
                          <div className="row gap-xs">
                            <strong>{role.name}</strong>
                            {role.minRecommendedPlayers > 9 && (
                              <span className="pill-sm pill-accent">
                                da {role.minRecommendedPlayers}+
                              </span>
                            )}
                          </div>
                          <small className="muted-xs">{role.shortDesc}</small>
                        </div>
                      </div>

                      <div className="counter-controls">
                        <button
                          type="button"
                          className="counter-btn"
                          disabled={rules.deckMode === 'standard' || count <= 0}
                          onClick={() =>
                            onChangeRoleCount(rId, -Math.min(count, stepDelta))
                          }
                        >
                          -
                        </button>
                        <span className="counter-val">{count}</span>
                        <button
                          type="button"
                          className="counter-btn"
                          disabled={rules.deckMode === 'standard'}
                          onClick={() => onChangeRoleCount(rId, stepDelta)}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}

      {/* STEP 4: REGOLE FINALI & PIN MASTER (Timer rimosso) */}
      {setupStep === 4 && (
        <section className="card stack-md">
          <div className="row-between">
            <div>
              <h2>4. Regole Finali</h2>
              <small className="muted">
                Verifica le opzioni del tavolo prima di iniziare
              </small>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onOpenCaptionsEditor}
            >
              <Edit3 size={14} /> Didascalie
            </button>
          </div>

          <div className="stack-sm">
            <label className="switch-row">
              <div>
                <strong>Prima notte senza sbrano</strong>
                <small className="muted-xs block">
                  Alla Notte 1 i Lupi si riconoscono ma non uccidono nessun giocatore
                </small>
              </div>
              <input
                type="checkbox"
                checked={rules.firstNightNoKill}
                onChange={(e) => onChangeRules({ firstNightNoKill: e.target.checked })}
              />
            </label>

            <label className="switch-row">
              <div>
                <strong>Chiama anche i ruoli eliminati</strong>
                <small className="muted-xs block">
                  Di notte il Master chiama comunque i ruoli già morti per non dare indizi
                </small>
              </div>
              <input
                type="checkbox"
                checked={rules.callDeadRolesAtNight}
                onChange={(e) =>
                  onChangeRules({ callDeadRolesAtNight: e.target.checked })
                }
              />
            </label>

            <label className="switch-row">
              <div>
                <strong>Guardia del Corpo dalla Notte 1</strong>
                <small className="muted-xs block">
                  Se disattivo, la Guardia inizia a proteggere dalla Notte 2 (regola ufficiale)
                </small>
              </div>
              <input
                type="checkbox"
                checked={rules.guardFromNightOne}
                onChange={(e) => onChangeRules({ guardFromNightOne: e.target.checked })}
              />
            </label>

            <label className="switch-row">
              <div>
                <strong>Guardia: mai lo stesso due notti di fila</strong>
                <small className="muted-xs block">
                  Impedisce di proteggere la stessa persona consecutivamente
                </small>
              </div>
              <input
                type="checkbox"
                checked={rules.guardNoConsecutiveSame}
                onChange={(e) =>
                  onChangeRules({ guardNoConsecutiveSame: e.target.checked })
                }
              />
            </label>

            <label className="switch-row">
              <div>
                <strong>Gufo Letale (regola 20+ giocatori)</strong>
                <small className="muted-xs block">
                  {players.length >= 20
                    ? 'Attivo automaticamente con 20+ giocatori: se il gufato non è Mannaro muore all’alba'
                    : 'Se attivo, il gufato che non è Lupo né Criceto muore all’alba'}
                </small>
              </div>
              <input
                type="checkbox"
                checked={rules.lethalOwl || players.length >= 20}
                disabled={players.length >= 20}
                onChange={(e) => onChangeRules({ lethalOwl: e.target.checked })}
              />
            </label>

            <label className="switch-row">
              <div>
                <strong>Variante “La Minaccia Fantasma”</strong>
                <small className="muted-xs block">
                  I primi 2 eliminati ricevono Spada (+1 voto) e Scudo (-1 voto) da usare come Fantasmi
                </small>
              </div>
              <input
                type="checkbox"
                checked={rules.phantomMenaceVariant}
                onChange={(e) =>
                  onChangeRules({ phantomMenaceVariant: e.target.checked })
                }
              />
            </label>

            {distributionMode === 'pass_device' && (
              <div className="row-between switch-row">
                <div>
                  <div className="row gap-xs">
                    <KeyRound size={15} className="text-accent" />
                    <strong>PIN di sicurezza Master</strong>
                  </div>
                  <small className="muted-xs block">
                    Richiesto per riaprire la plancia Master dopo aver passato il telefono
                  </small>
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  className="input input-sm"
                  style={{ width: '92px', textAlign: 'center', fontWeight: 700, letterSpacing: '0.12em' }}
                  value={masterPin}
                  onChange={(e) => onSaveMasterPin(e.target.value.replace(/\D/g, ''))}
                />
              </div>
            )}
          </div>

          <div className="card-inset stack-xs">
            <div className="row gap-xs">
              <Settings2 size={15} />
              <strong>Riepilogo Partita</strong>
            </div>
            <small className="muted">
              Modalità:{' '}
              <strong>
                {distributionMode === 'multi_device'
                  ? 'Multi-Dispositivo'
                  : distributionMode === 'pass_device'
                  ? 'Passa la Carta'
                  : 'Assegnazione Manuale'}
              </strong>{' '}
              • {players.length} giocatori • Nessuna rivelazione ruolo alla morte
            </small>
          </div>
        </section>
      )}

      {/* Sticky Bottom Navigation */}
      <div className="bottom-cta-bar row gap-sm">
        {setupStep > 1 && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onChangeSetupStep((setupStep - 1) as 1 | 2 | 3 | 4)}
          >
            <ArrowLeft size={18} /> Indietro
          </button>
        )}

        {setupStep === 1 && (
          <button
            type="button"
            className="btn btn-primary flex-1 btn-lg"
            onClick={() => onChangeSetupStep(2)}
          >
            Continua: Partecipanti <ArrowRight size={18} />
          </button>
        )}

        {setupStep === 2 && (
          <button
            type="button"
            className="btn btn-primary flex-1 btn-lg"
            disabled={!canGoStep3}
            onClick={() => onChangeSetupStep(3)}
          >
            {canGoStep3 ? (
              <>
                Continua: Personaggi <ArrowRight size={18} />
              </>
            ) : (
              `Servono almeno ${MIN_PLAYERS} giocatori (${players.length}/${MIN_PLAYERS})`
            )}
          </button>
        )}

        {setupStep === 3 && (
          <button
            type="button"
            className="btn btn-primary flex-1 btn-lg"
            disabled={!canGoStep4}
            onClick={() => onChangeSetupStep(4)}
          >
            {canGoStep4 ? (
              <>
                Continua: Regole Finali <ArrowRight size={18} />
              </>
            ) : distributionMode === 'manual' ? (
              'Assegna tutti i ruoli per continuare'
            ) : (
              `Allinea carte (${totalRoles}) e giocatori (${players.length})`
            )}
          </button>
        )}

        {setupStep === 4 && (
          <button
            type="button"
            className="btn btn-primary flex-1 btn-lg"
            disabled={!canGoStep4}
            onClick={() => onStartDistribution(distributionMode)}
          >
            <Play size={18} />
            {distributionMode === 'manual'
              ? 'Avvia Notte 1'
              : distributionMode === 'multi_device'
              ? 'Invia Ruoli ai Telefoni'
              : 'Avvia Consegna Carte'}
          </button>
        )}
      </div>
    </div>
  );
};