import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '..', 'dist');
const PORT = Number(process.env.PORT || 3000);
const SITE_PASSWORD = process.env.SITE_PASSWORD || '';
const AUTH_SECRET =
  process.env.AUTH_SECRET ||
  crypto
    .createHash('sha256')
    .update(`lupus-auth:${SITE_PASSWORD || 'dev'}`)
    .digest('hex');
const AUTH_COOKIE_NAME = 'lupus_auth';
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function parseCookies(cookieHeader) {
  const result = {};
  if (!cookieHeader) return result;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    result[key] = decodeURIComponent(val);
  }
  return result;
}

function createAuthToken() {
  const exp = Date.now() + SESSION_TTL_MS;
  const sig = crypto
    .createHmac('sha256', AUTH_SECRET)
    .update(String(exp))
    .digest('hex');
  return `${exp}.${sig}`;
}

function isRequestAuthenticated(req) {
  if (!SITE_PASSWORD) return true;
  const cookies = parseCookies(req.headers.cookie);
  const raw = cookies[AUTH_COOKIE_NAME];
  if (!raw) return false;
  const [expStr, sig] = raw.split('.');
  const exp = Number(expStr);
  if (!exp || !sig || exp < Date.now()) return false;
  const expected = crypto
    .createHmac('sha256', AUTH_SECRET)
    .update(String(exp))
    .digest('hex');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

function verifyPassword(candidate) {
  if (!SITE_PASSWORD) return true;
  const a = crypto.createHash('sha256').update(String(candidate || '')).digest();
  const b = crypto.createHash('sha256').update(SITE_PASSWORD).digest();
  return crypto.timingSafeEqual(a, b);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 4096) {
        reject(new Error('Body too large'));
      }
    });
    req.on('end', () => {
      try {
        resolve(data ? JSON.parse(data) : {});
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

/** @type {Map<string, any>} */
const rooms = new Map();

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? generateRoomCode() : code;
}

function generateToken() {
  return crypto.randomBytes(16).toString('hex');
}

function getLanUrls(port) {
  const nets = os.networkInterfaces();
  const urls = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        urls.push(`http://${net.address}:${port}`);
      }
    }
  }
  return urls;
}

function isWolfSeenRole(roleId) {
  return roleId === 'lupo';
}

function buildPrivateNightPrompt(room, myPlayer) {
  if (!myPlayer || !myPlayer.alive || room.phase !== 'night' || !room.nightStep) {
    return null;
  }
  const step = room.nightStep;
  if (step.allDeadBluff || myPlayer.roleId !== step.roleId) {
    return null;
  }

  const actions = room.nightActions || {};
  const living = room.players.filter((p) => p.alive);

  if (step.kind === 'medium') {
    return {
      kind: 'medium',
      lynchedName: step.lastLynchedName || null,
      result: step.lastLynchedResult || null,
    };
  }

  if (step.kind === 'massone') {
    const partners = living
      .filter((p) => p.roleId === 'massone' && p.id !== myPlayer.id)
      .map((p) => p.name);
    return { kind: 'massone', partners };
  }

  if (step.kind === 'veggente') {
    const target = actions.seerTargetId
      ? room.players.find((p) => p.id === actions.seerTargetId)
      : null;
    return {
      kind: 'veggente',
      targetId: actions.seerTargetId || null,
      targetName: target ? target.name : null,
      result: actions.seerResult || null,
      candidates: living
        .filter((p) => p.id !== myPlayer.id)
        .map((p) => ({ id: p.id, name: p.name })),
    };
  }

  if (step.kind === 'guardia') {
    const blockedId = step.guardNoConsecutiveSame ? step.lastGuardTargetId || null : null;
    const target = actions.guardTargetId
      ? room.players.find((p) => p.id === actions.guardTargetId)
      : null;
    return {
      kind: 'guardia',
      targetId: actions.guardTargetId || null,
      targetName: target ? target.name : null,
      blockedTargetId: blockedId,
      candidates: living
        .filter((p) => p.id !== myPlayer.id)
        .map((p) => ({ id: p.id, name: p.name })),
    };
  }

  if (step.kind === 'gufo') {
    const target = actions.owlTargetId
      ? room.players.find((p) => p.id === actions.owlTargetId)
      : null;
    return {
      kind: 'gufo',
      targetId: actions.owlTargetId || null,
      targetName: target ? target.name : null,
      candidates: living.map((p) => ({ id: p.id, name: p.name })),
    };
  }

  if (step.kind === 'mitomane') {
    const target = actions.mythomaniacTargetId
      ? room.players.find((p) => p.id === actions.mythomaniacTargetId)
      : null;
    return {
      kind: 'mitomane',
      targetId: actions.mythomaniacTargetId || null,
      targetName: target ? target.name : null,
      copiedRole: actions.mythomaniacCopiedRole || null,
      candidates: living
        .filter((p) => p.id !== myPlayer.id)
        .map((p) => ({ id: p.id, name: p.name })),
    };
  }

  if (step.kind === 'lupo') {
    const packmates = living
      .filter((p) => p.roleId === 'lupo' && p.id !== myPlayer.id)
      .map((p) => p.name);
    const target = actions.wolvesTargetId
      ? room.players.find((p) => p.id === actions.wolvesTargetId)
      : null;
    return {
      kind: 'lupo',
      wolvesMeetOnly: Boolean(step.wolvesMeetOnly),
      packmates,
      targetId: actions.wolvesTargetId || null,
      targetName: target ? target.name : null,
      candidates: living
        .filter((p) => p.roleId !== 'lupo')
        .map((p) => ({ id: p.id, name: p.name })),
    };
  }

  return null;
}

function sanitizeStateForPlayer(room, claimToken) {
  const isVictory = room.phase === 'victory';
  const myPlayer = room.players.find((p) => p.claimToken && p.claimToken === claimToken) || null;
  const nightPrompt = buildPrivateNightPrompt(room, myPlayer);

  const wolfPackmates =
    myPlayer && myPlayer.roleId === 'lupo' && room.turn >= 1
      ? room.players
          .filter((p) => p.roleId === 'lupo' && p.id !== myPlayer.id)
          .map((p) => p.name)
      : [];

  return {
    roomCode: room.code,
    phase: room.phase,
    turn: room.turn,
    winner: room.winner || null,
    rolesDealt: room.rolesDealt,
    allowSelfJoin: room.allowSelfJoin,
    myPlayerId: myPlayer ? myPlayer.id : null,
    myRoleId: myPlayer ? myPlayer.roleId : null,
    rolePowerOverrides: room.rolePowerOverrides || {},
    wolfPackmates,
    nightPrompt,
    players: room.players.map((p) => ({
      id: p.id,
      name: p.name,
      alive: p.alive,
      claimed: Boolean(p.claimToken),
      isMe: Boolean(myPlayer && p.id === myPlayer.id),
      roleId: isVictory || (myPlayer && p.id === myPlayer.id) ? p.roleId : null,
    })),
  };
}

function sanitizeStateForMaster(room) {
  return {
    roomCode: room.code,
    masterToken: room.masterToken,
    phase: room.phase,
    turn: room.turn,
    rolesDealt: room.rolesDealt,
    allowSelfJoin: room.allowSelfJoin,
    players: room.players.map((p) => ({
      id: p.id,
      name: p.name,
      claimed: Boolean(p.claimToken),
    })),
  };
}

function broadcastRoom(room) {
  for (const client of room.clients) {
    if (client.ws.readyState !== 1) continue;
    if (client.isMaster) {
      client.ws.send(
        JSON.stringify({
          type: 'master_room_state',
          data: sanitizeStateForMaster(room),
        })
      );
    } else {
      client.ws.send(
        JSON.stringify({
          type: 'player_room_state',
          data: sanitizeStateForPlayer(room, client.claimToken),
        })
      );
    }
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  if (url.pathname === '/api/health') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ ok: true, rooms: rooms.size, protected: Boolean(SITE_PASSWORD) }));
    return;
  }

  if (url.pathname === '/api/auth/status') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(
      JSON.stringify({
        protected: Boolean(SITE_PASSWORD),
        authenticated: isRequestAuthenticated(req),
      })
    );
    return;
  }

  if (url.pathname === '/api/auth/login' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      if (!verifyPassword(body.password)) {
        res.writeHead(401, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ error: 'Password non corretta.' }));
        return;
      }
      const token = createAuthToken();
      const isHttps = req.headers['x-forwarded-proto'] === 'https';
      const cookieFlags = [
        `${AUTH_COOKIE_NAME}=${encodeURIComponent(token)}`,
        'Path=/',
        'HttpOnly',
        'SameSite=Lax',
        `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
        ...(isHttps ? ['Secure'] : []),
      ].join('; ');
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Set-Cookie': cookieFlags,
      });
      res.end(JSON.stringify({ ok: true }));
    } catch {
      res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: 'Richiesta non valida.' }));
    }
    return;
  }

  if (url.pathname === '/api/auth/logout' && req.method === 'POST') {
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Set-Cookie': `${AUTH_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`,
    });
    res.end(JSON.stringify({ ok: true }));
    return;
  }

  if (url.pathname === '/api/network-info') {
    if (!isRequestAuthenticated(req)) {
      res.writeHead(401, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: 'Unauthorized' }));
      return;
    }
    const lanUrls = getLanUrls(PORT);
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ port: PORT, lanUrls }));
    return;
  }

  // Serve static built frontend if dist/ exists
  if (fs.existsSync(DIST_DIR)) {
    let filePath = path.join(DIST_DIR, url.pathname === '/' ? 'index.html' : url.pathname);
    if (!filePath.startsWith(DIST_DIR) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      filePath = path.join(DIST_DIR, 'index.html');
    }
    const ext = path.extname(filePath);
    const mime = MIME_TYPES[ext] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': mime });
    fs.createReadStream(filePath).pipe(res);
    return;
  }

  res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Lupus in Tabula WebSocket server active. Run Vite dev server or build dist/.');
});

const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws, req) => {
  if (!isRequestAuthenticated(req)) {
    ws.close(4401, 'Unauthorized');
    return;
  }

  const clientInfo = {
    ws,
    roomCode: null,
    isMaster: false,
    claimToken: null,
    isAlive: true,
  };

  ws.on('pong', () => {
    clientInfo.isAlive = true;
  });

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }

    if (msg.type === 'ping') {
      clientInfo.isAlive = true;
      if (ws.readyState === 1) {
        ws.send(JSON.stringify({ type: 'pong' }));
      }
      return;
    }

    if (msg.type === 'create_room') {
      const code = generateRoomCode();
      const masterToken = generateToken();
      const room = {
        code,
        masterToken,
        phase: msg.phase || 'setup',
        turn: msg.turn || 0,
        winner: msg.winner || null,
        rolesDealt: Boolean(msg.rolesDealt),
        allowSelfJoin: msg.allowSelfJoin !== false,
        rolePowerOverrides: msg.rolePowerOverrides || {},
        nightStep: msg.nightStep || null,
        nightActions: msg.nightActions || {},
        players: Array.isArray(msg.players)
          ? msg.players.map((p) => ({
              id: p.id,
              name: p.name,
              roleId: p.roleId || null,
              alive: p.alive !== false,
              deathReason: p.deathReason || null,
              claimToken: null,
            }))
          : [],
        clients: new Set(),
      };
      rooms.set(code, room);
      clientInfo.roomCode = code;
      clientInfo.isMaster = true;
      room.clients.add(clientInfo);
      ws.send(JSON.stringify({ type: 'room_created', data: sanitizeStateForMaster(room) }));
      return;
    }

    if (msg.type === 'master_resume') {
      const room = rooms.get(String(msg.roomCode || '').toUpperCase());
      if (!room || room.masterToken !== msg.masterToken) {
        ws.send(JSON.stringify({ type: 'error', message: 'Stanza non trovata o token Master non valido.' }));
        return;
      }
      clientInfo.roomCode = room.code;
      clientInfo.isMaster = true;
      room.clients.add(clientInfo);
      ws.send(JSON.stringify({ type: 'master_room_state', data: sanitizeStateForMaster(room) }));
      return;
    }

    if (msg.type === 'master_sync') {
      const room = rooms.get(String(msg.roomCode || '').toUpperCase());
      if (!room || room.masterToken !== msg.masterToken) return;

      const prevClaims = new Map(room.players.map((p) => [p.id, p.claimToken]));
      room.phase = msg.phase || room.phase;
      room.turn = typeof msg.turn === 'number' ? msg.turn : room.turn;
      room.winner = msg.winner ?? null;
      room.rolesDealt = Boolean(msg.rolesDealt);
      if (typeof msg.allowSelfJoin === 'boolean') {
        room.allowSelfJoin = msg.allowSelfJoin;
      }
      if (msg.rolePowerOverrides && typeof msg.rolePowerOverrides === 'object') {
        room.rolePowerOverrides = msg.rolePowerOverrides;
      }
      if ('nightStep' in msg) {
        room.nightStep = msg.nightStep || null;
      }
      if ('nightActions' in msg) {
        room.nightActions = msg.nightActions || {};
      }
      if (Array.isArray(msg.players)) {
        room.players = msg.players.map((p) => ({
          id: p.id,
          name: p.name,
          roleId: p.roleId || null,
          alive: p.alive !== false,
          deathReason: p.deathReason || null,
          claimToken: p.resetClaim ? null : prevClaims.get(p.id) || null,
        }));
      }
      broadcastRoom(room);
      return;
    }

    if (msg.type === 'master_unlock_player') {
      const room = rooms.get(String(msg.roomCode || '').toUpperCase());
      if (!room || room.masterToken !== msg.masterToken) return;
      const target = room.players.find((p) => p.id === msg.playerId);
      if (target) {
        target.claimToken = null;
        broadcastRoom(room);
      }
      return;
    }

    if (msg.type === 'player_join') {
      const code = String(msg.roomCode || '').toUpperCase().trim();
      const room = rooms.get(code);
      if (!room) {
        ws.send(JSON.stringify({ type: 'error', message: 'Codice stanza non trovato. Controlla il codice del Master.' }));
        return;
      }
      clientInfo.roomCode = code;
      clientInfo.isMaster = false;
      clientInfo.claimToken = msg.claimToken || null;
      room.clients.add(clientInfo);
      ws.send(JSON.stringify({ type: 'player_room_state', data: sanitizeStateForPlayer(room, clientInfo.claimToken) }));
      return;
    }

    if (msg.type === 'player_claim') {
      const room = rooms.get(clientInfo.roomCode);
      if (!room) return;
      const player = room.players.find((p) => p.id === msg.playerId);
      if (!player) return;

      if (player.claimToken && player.claimToken !== clientInfo.claimToken) {
        ws.send(JSON.stringify({ type: 'error', message: 'Questo nome è già stato preso da un altro dispositivo. Chiedi al Master di sbloccarlo se è un errore.' }));
        return;
      }

      // Release any previous claim by this client in this room
      if (clientInfo.claimToken) {
        for (const p of room.players) {
          if (p.claimToken === clientInfo.claimToken && p.id !== player.id) {
            p.claimToken = null;
          }
        }
      }

      const token = clientInfo.claimToken || generateToken();
      player.claimToken = token;
      clientInfo.claimToken = token;
      ws.send(JSON.stringify({ type: 'claim_confirmed', claimToken: token, playerId: player.id }));
      broadcastRoom(room);
      return;
    }

    if (msg.type === 'player_night_action') {
      const room = rooms.get(clientInfo.roomCode);
      if (!room || room.phase !== 'night' || !room.nightStep) return;
      const myPlayer = room.players.find(
        (p) => p.claimToken && p.claimToken === clientInfo.claimToken
      );
      if (!myPlayer || !myPlayer.alive) return;

      const step = room.nightStep;
      if (step.allDeadBluff || myPlayer.roleId !== step.roleId || step.kind !== msg.kind) {
        return;
      }

      const target = room.players.find((p) => p.id === msg.targetId && p.alive);
      if (!target) return;

      const actions = room.nightActions || {};
      const patch = {};

      if (msg.kind === 'veggente' && target.id !== myPlayer.id) {
        patch.seerTargetId = target.id;
        patch.seerResult = isWolfSeenRole(target.roleId) ? 'lupo' : 'non_lupo';
      } else if (msg.kind === 'guardia' && target.id !== myPlayer.id) {
        if (step.guardNoConsecutiveSame && step.lastGuardTargetId === target.id) {
          return;
        }
        patch.guardTargetId = target.id;
      } else if (msg.kind === 'gufo') {
        patch.owlTargetId = target.id;
      } else if (msg.kind === 'mitomane' && target.id !== myPlayer.id) {
        patch.mythomaniacTargetId = target.id;
        patch.mythomaniacCopiedRole =
          target.roleId === 'lupo'
            ? 'lupo'
            : target.roleId === 'veggente'
            ? 'veggente'
            : 'villico';
      } else if (msg.kind === 'lupo' && !step.wolvesMeetOnly && target.roleId !== 'lupo') {
        patch.wolvesTargetId = target.id;
      } else {
        return;
      }

      room.nightActions = { ...actions, ...patch };

      for (const client of room.clients) {
        if (client.isMaster && client.ws.readyState === 1) {
          client.ws.send(
            JSON.stringify({
              type: 'master_night_action',
              actorName: myPlayer.name,
              kind: msg.kind,
              patch,
            })
          );
        }
      }
      broadcastRoom(room);
      return;
    }

    if (msg.type === 'player_self_register') {
      const room = rooms.get(clientInfo.roomCode);
      if (!room || !room.allowSelfJoin || room.rolesDealt) {
        ws.send(JSON.stringify({ type: 'error', message: 'Le iscrizioni autonome sono chiuse.' }));
        return;
      }
      const cleanName = String(msg.name || '').trim().slice(0, 24);
      if (!cleanName) return;

      const newPlayer = {
        id: `p_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: cleanName,
        roleId: null,
        alive: true,
        deathReason: null,
        claimToken: clientInfo.claimToken || generateToken(),
      };
      clientInfo.claimToken = newPlayer.claimToken;
      room.players.push(newPlayer);

      ws.send(JSON.stringify({ type: 'claim_confirmed', claimToken: newPlayer.claimToken, playerId: newPlayer.id }));
      for (const client of room.clients) {
        if (client.isMaster && client.ws.readyState === 1) {
          client.ws.send(
            JSON.stringify({
              type: 'master_player_registered',
              player: { id: newPlayer.id, name: newPlayer.name },
            })
          );
        }
      }
      broadcastRoom(room);
    }
  });

  ws.on('close', () => {
    if (clientInfo.roomCode) {
      const room = rooms.get(clientInfo.roomCode);
      if (room) {
        room.clients.delete(clientInfo);
      }
    }
  });
});

server.listen(PORT, '0.0.0.0', () => {
  const lanUrls = getLanUrls(PORT);
  console.log(`Lupus in Tabula Server in ascolto su http://localhost:${PORT}`);
  if (lanUrls.length > 0) {
    console.log(`Indirizzi rete locale (per smartphone): ${lanUrls.join(', ')}`);
  }
});
