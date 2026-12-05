import { GamePhase, Player, RoleId, WinnerInfo } from '../types/game';

export interface MasterRoomInfo {
  roomCode: string;
  masterToken: string;
  players: Array<{
    id: string;
    name: string;
    claimed: boolean;
  }>;
}

export type PlayerNightPrompt =
  | {
      kind: 'medium';
      lynchedName: string | null;
      result: 'lupo' | 'non_lupo' | null;
    }
  | {
      kind: 'massone';
      partners: string[];
    }
  | {
      kind: 'veggente';
      targetId: string | null;
      targetName: string | null;
      result: 'lupo' | 'non_lupo' | null;
      candidates: Array<{ id: string; name: string }>;
    }
  | {
      kind: 'guardia';
      targetId: string | null;
      targetName: string | null;
      blockedTargetId: string | null;
      candidates: Array<{ id: string; name: string }>;
    }
  | {
      kind: 'gufo';
      targetId: string | null;
      targetName: string | null;
      candidates: Array<{ id: string; name: string }>;
    }
  | {
      kind: 'mitomane';
      targetId: string | null;
      targetName: string | null;
      copiedRole: RoleId | null;
      candidates: Array<{ id: string; name: string }>;
    }
  | {
      kind: 'lupo';
      wolvesMeetOnly: boolean;
      packmates: string[];
      targetId: string | null;
      targetName: string | null;
      candidates: Array<{ id: string; name: string }>;
    };

export interface PlayerRoomViewState {
  roomCode: string;
  phase: GamePhase;
  turn: number;
  winner: WinnerInfo | null;
  rolesDealt: boolean;
  allowSelfJoin: boolean;
  myPlayerId: string | null;
  myRoleId: RoleId | null;
  rolePowerOverrides?: Partial<Record<RoleId, string>>;
  wolfPackmates?: string[];
  nightPrompt?: PlayerNightPrompt | null;
  players: Array<{
    id: string;
    name: string;
    alive: boolean;
    claimed: boolean;
    isMe: boolean;
    roleId: RoleId | null;
  }>;
}

export function getWsUrl(): string {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}/ws`;
}

export async function fetchNetworkInfo(): Promise<{ port: number; lanUrls: string[] }> {
  try {
    const res = await fetch('/api/network-info');
    if (!res.ok) return { port: 3000, lanUrls: [] };
    return await res.json();
  } catch {
    return { port: 3000, lanUrls: [] };
  }
}

export function getStoredMasterRoom(): { roomCode: string; masterToken: string } | null {
  try {
    const raw = localStorage.getItem('lupus_master_room_v1');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveMasterRoom(info: { roomCode: string; masterToken: string } | null): void {
  try {
    if (!info) localStorage.removeItem('lupus_master_room_v1');
    else localStorage.setItem('lupus_master_room_v1', JSON.stringify(info));
  } catch {
    // ignore
  }
}

export function getStoredPlayerClaimToken(roomCode: string): string | null {
  try {
    return localStorage.getItem(`lupus_claim_${roomCode.toUpperCase()}`);
  } catch {
    return null;
  }
}

export function savePlayerClaimToken(roomCode: string, token: string): void {
  try {
    localStorage.setItem(`lupus_claim_${roomCode.toUpperCase()}`, token);
  } catch {
    // ignore
  }
}

export function serializePlayersForSync(players: Player[]) {
  return players.map((p) => ({
    id: p.id,
    name: p.name,
    roleId: p.roleId,
    alive: p.alive,
  }));
}
