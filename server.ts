import express from 'express';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';
import type {
  ClientMessage,
  GameMode,
  MinigameType,
  NoteId,
  NoteLetter,
  PlayerAvatar,
  PublicPlayer,
  PublicRoomState,
  QuestionPublic,
  RoomPhase,
  ServerMessage,
} from './src/shared/types.ts';
import { NOTE_LETTERS, PLAYER_COLORS } from './src/shared/types.ts';
import type { RoadSignCode, RoadSignDef } from './src/shared/roadSigns.ts';
import { POLISH_ROAD_SIGNS } from './src/shared/roadSigns.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;

interface NoteDefinition {
  id: NoteId;
  letter: NoteLetter;
  frequencyHz: number;
}

const C_MAJOR_TWO_OCTAVES: NoteDefinition[] = [
  { id: 'C4', letter: 'C', frequencyHz: 261.63 },
  { id: 'D4', letter: 'D', frequencyHz: 293.66 },
  { id: 'E4', letter: 'E', frequencyHz: 329.63 },
  { id: 'F4', letter: 'F', frequencyHz: 349.23 },
  { id: 'G4', letter: 'G', frequencyHz: 392.0 },
  { id: 'A4', letter: 'A', frequencyHz: 440.0 },
  { id: 'H4', letter: 'H', frequencyHz: 493.88 },
  { id: 'C5', letter: 'C', frequencyHz: 523.25 },
  { id: 'D5', letter: 'D', frequencyHz: 587.33 },
  { id: 'E5', letter: 'E', frequencyHz: 659.25 },
  { id: 'F5', letter: 'F', frequencyHz: 698.46 },
  { id: 'G5', letter: 'G', frequencyHz: 783.99 },
  { id: 'A5', letter: 'A', frequencyHz: 880.0 },
  { id: 'H5', letter: 'H', frequencyHz: 987.77 },
];

type InternalQuestion =
  | {
      index: number;
      total: number;
      minigame: 'MULTIPLICATION';
      durationMs: number;
      a: number;
      b: number;
      options: number[];
      correctAnswer: number;
    }
  | {
      index: number;
      total: number;
      minigame: 'MUSIC_NOTES';
      durationMs: number;
      noteId: NoteId;
      frequencyHz: number;
      options: NoteLetter[];
      correctAnswer: NoteLetter;
    }
  | {
      index: number;
      total: number;
      minigame: 'ROAD_SIGNS';
      durationMs: number;
      signCode: RoadSignCode;
      options: string[];
      correctAnswer: string;
    };

interface InternalPlayer {
  id: string;
  token: string;
  name: string;
  avatar: PlayerAvatar;
  color: string;
  score: number;
  lastDelta: number;
  lastCorrect: boolean | null;
  lastAnswer: string | number | null;
  answeredCurrent: boolean;
  connected: boolean;
  joinedAt: number;
  ws: WebSocket | null;
  hostGraceTimer: NodeJS.Timeout | null;
}

interface InternalRoom {
  code: string;
  tvToken: string;
  tvWs: WebSocket | null;
  phase: RoomPhase;
  selectedMode: GameMode;
  activeMinigame: MinigameType | null;
  tournamentStage: 1 | 2 | 3 | null;
  hostPlayerId: string | null;
  expectedPlayers: number | null;
  players: Map<string, InternalPlayer>;
  questions: InternalQuestion[];
  currentQuestionIndex: number;
  questionStartedAt: number;
  questionEndsAt: number;
  firstCorrectPlayerId: string | null;
  firstCorrectElapsedMs: number | null;
  questionTimer: NodeJS.Timeout | null;
  advanceTimer: NodeJS.Timeout | null;
  earlyFinishTimer: NodeJS.Timeout | null;
  lastActivityAt: number;
}

interface SocketContext {
  role: 'tv' | 'player' | null;
  roomCode: string | null;
  playerId: string | null;
}

const rooms = new Map<string, InternalRoom>();
const socketContexts = new WeakMap<WebSocket, SocketContext>();

const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateRoomCode(): string {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    let code = '';
    for (let i = 0; i < 4; i += 1) {
      code += ROOM_ALPHABET[Math.floor(Math.random() * ROOM_ALPHABET.length)];
    }
    if (!rooms.has(code)) {
      return code;
    }
  }
  return crypto.randomBytes(2).toString('hex').toUpperCase();
}

function generateToken(): string {
  return crypto.randomBytes(16).toString('hex');
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function buildMultiplicationDistractors(a: number, b: number, correct: number): number[] {
  const candidates = new Set<number>();
  const potential = [
    (a - 1) * b,
    (a + 1) * b,
    a * (b - 1),
    a * (b + 1),
    (a - 1) * (b + 1),
    (a + 1) * (b - 1),
    correct + 2,
    correct - 2,
    correct + 10,
    correct - 10,
    correct + 4,
    correct - 4,
  ];

  // Swapped digits distractor if 2-digit number
  if (correct >= 12 && correct <= 99) {
    const tens = Math.floor(correct / 10);
    const ones = correct % 10;
    if (tens !== ones && ones !== 0) {
      potential.push(ones * 10 + tens);
    }
  }

  for (const val of shuffle(potential)) {
    if (val !== correct && val >= 4 && val <= 99) {
      candidates.add(val);
      if (candidates.size === 3) break;
    }
  }

  while (candidates.size < 3) {
    const offset = Math.floor(Math.random() * 15) - 7;
    const val = correct + offset;
    if (val !== correct && val >= 4 && val <= 99) {
      candidates.add(val);
    }
  }

  return shuffle([correct, ...Array.from(candidates)]);
}

function generateMultiplicationQuestions(): InternalQuestion[] {
  const pairs: { a: number; b: number }[] = [];
  // Factors strictly 2..9: excludes 1*x, x*1, 10*x, x*10; max product 81 <= 100
  for (let a = 2; a <= 9; a += 1) {
    for (let b = 2; b <= 9; b += 1) {
      pairs.push({ a, b });
    }
  }

  const chosen = shuffle(pairs).slice(0, 10);
  return chosen.map((pair, idx) => {
    const correctAnswer = pair.a * pair.b;
    return {
      index: idx + 1,
      total: 10,
      minigame: 'MULTIPLICATION',
      durationMs: 10_000,
      a: pair.a,
      b: pair.b,
      options: buildMultiplicationDistractors(pair.a, pair.b, correctAnswer),
      correctAnswer,
    };
  });
}

function generateMusicQuestions(): InternalQuestion[] {
  const chosen = shuffle(C_MAJOR_TWO_OCTAVES).slice(0, 10);
  return chosen.map((note, idx) => ({
    index: idx + 1,
    total: 10,
    minigame: 'MUSIC_NOTES',
    durationMs: 15_000,
    noteId: note.id,
    frequencyHz: note.frequencyHz,
    options: [...NOTE_LETTERS],
    correctAnswer: note.letter,
  }));
}

function buildRoadSignDistractors(target: RoadSignDef): string[] {
  const sameCategory = shuffle(
    POLISH_ROAD_SIGNS.filter(
      (s) => s.code !== target.code && s.category === target.category,
    ),
  );
  const otherCategory = shuffle(
    POLISH_ROAD_SIGNS.filter(
      (s) => s.code !== target.code && s.category !== target.category,
    ),
  );
  const distractors: string[] = [];
  for (const candidate of [...sameCategory, ...otherCategory]) {
    if (candidate.name !== target.name && !distractors.includes(candidate.name)) {
      distractors.push(candidate.name);
      if (distractors.length === 3) break;
    }
  }
  return shuffle([target.name, ...distractors]);
}

function generateRoadSignsQuestions(): InternalQuestion[] {
  const chosen = shuffle(POLISH_ROAD_SIGNS).slice(0, 10);
  return chosen.map((sign, idx) => ({
    index: idx + 1,
    total: 10,
    minigame: 'ROAD_SIGNS',
    durationMs: 12_000,
    signCode: sign.code,
    options: buildRoadSignDistractors(sign),
    correctAnswer: sign.name,
  }));
}

function clearRoomTimers(room: InternalRoom): void {
  if (room.questionTimer) {
    clearTimeout(room.questionTimer);
    room.questionTimer = null;
  }
  if (room.advanceTimer) {
    clearTimeout(room.advanceTimer);
    room.advanceTimer = null;
  }
  if (room.earlyFinishTimer) {
    clearTimeout(room.earlyFinishTimer);
    room.earlyFinishTimer = null;
  }
}

function toPublicState(room: InternalRoom): PublicRoomState {
  const players: PublicPlayer[] = Array.from(room.players.values())
    .sort((p1, p2) => p2.score - p1.score || p1.joinedAt - p2.joinedAt)
    .map((p) => ({
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      color: p.color,
      score: p.score,
      lastDelta: p.lastDelta,
      lastCorrect: p.lastCorrect,
      lastAnswer: room.phase === 'QUESTION_RESULT' ? p.lastAnswer : null,
      answeredCurrent: p.answeredCurrent,
      connected: p.connected,
      isHost: p.id === room.hostPlayerId,
    }));

  let currentQuestion: QuestionPublic | null = null;
  if (
    (room.phase === 'QUESTION' || room.phase === 'QUESTION_RESULT') &&
    room.currentQuestionIndex >= 0 &&
    room.currentQuestionIndex < room.questions.length
  ) {
    const q = room.questions[room.currentQuestionIndex];
    const reveal = room.phase === 'QUESTION_RESULT';
    const firstPlayer =
      reveal && room.firstCorrectPlayerId
        ? room.players.get(room.firstCorrectPlayerId) ?? null
        : null;
    const revealMeta = reveal
      ? {
          firstCorrectPlayerId: firstPlayer?.id ?? null,
          firstCorrectPlayerName: firstPlayer?.name ?? null,
          firstCorrectElapsedMs: firstPlayer ? room.firstCorrectElapsedMs : null,
        }
      : {};
    if (q.minigame === 'MULTIPLICATION') {
      currentQuestion = {
        index: q.index,
        total: q.total,
        minigame: 'MULTIPLICATION',
        durationMs: q.durationMs,
        startedAt: room.questionStartedAt,
        endsAt: room.questionEndsAt,
        a: q.a,
        b: q.b,
        options: q.options,
        ...(reveal ? { correctAnswer: q.correctAnswer } : {}),
        ...revealMeta,
      };
    } else if (q.minigame === 'MUSIC_NOTES') {
      currentQuestion = {
        index: q.index,
        total: q.total,
        minigame: 'MUSIC_NOTES',
        durationMs: q.durationMs,
        startedAt: room.questionStartedAt,
        endsAt: room.questionEndsAt,
        noteId: q.noteId,
        frequencyHz: q.frequencyHz,
        options: q.options,
        ...(reveal ? { correctAnswer: q.correctAnswer, correctNoteId: q.noteId } : {}),
        ...revealMeta,
      };
    } else {
      currentQuestion = {
        index: q.index,
        total: q.total,
        minigame: 'ROAD_SIGNS',
        durationMs: q.durationMs,
        startedAt: room.questionStartedAt,
        endsAt: room.questionEndsAt,
        signCode: q.signCode,
        options: q.options,
        ...(reveal ? { correctAnswer: q.correctAnswer } : {}),
        ...revealMeta,
      };
    }
  }

  const connectedCount = Array.from(room.players.values()).filter((p) => p.connected).length;
  const allPlayersJoined =
    room.expectedPlayers !== null && connectedCount >= room.expectedPlayers;

  return {
    code: room.code,
    phase: room.phase,
    selectedMode: room.selectedMode,
    activeMinigame: room.activeMinigame,
    tournamentStage: room.tournamentStage,
    hostPlayerId: room.hostPlayerId,
    expectedPlayers: room.expectedPlayers,
    allPlayersJoined,
    tvConnected: room.tvWs !== null && room.tvWs.readyState === WebSocket.OPEN,
    players,
    currentQuestion,
    serverNow: Date.now(),
  };
}

function sendJson(ws: WebSocket | null, payload: ServerMessage): void {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function broadcastRoomState(room: InternalRoom): void {
  room.lastActivityAt = Date.now();
  const message: ServerMessage = {
    type: 'room:state',
    state: toPublicState(room),
  };
  const serialized = JSON.stringify(message);
  if (room.tvWs && room.tvWs.readyState === WebSocket.OPEN) {
    room.tvWs.send(serialized);
  }
  for (const player of room.players.values()) {
    if (player.ws && player.ws.readyState === WebSocket.OPEN) {
      player.ws.send(serialized);
    }
  }
}

function startQuestion(room: InternalRoom, index: number): void {
  clearRoomTimers(room);
  room.currentQuestionIndex = index;
  const q = room.questions[index];
  if (!q) {
    finishMinigameStage(room);
    return;
  }

  for (const player of room.players.values()) {
    player.answeredCurrent = false;
    player.lastDelta = 0;
    player.lastCorrect = null;
    player.lastAnswer = null;
  }

  const now = Date.now();
  room.phase = 'QUESTION';
  room.questionStartedAt = now;
  room.questionEndsAt = now + q.durationMs;
  room.firstCorrectPlayerId = null;
  room.firstCorrectElapsedMs = null;

  room.questionTimer = setTimeout(() => {
    finishQuestion(room);
  }, q.durationMs);

  broadcastRoomState(room);
}

function finishQuestion(room: InternalRoom): void {
  if (room.phase !== 'QUESTION') return;
  clearRoomTimers(room);
  room.phase = 'QUESTION_RESULT';

  for (const player of room.players.values()) {
    if (!player.answeredCurrent) {
      player.lastDelta = 0;
      player.lastCorrect = false;
      player.lastAnswer = null;
    }
  }

  broadcastRoomState(room);

  room.advanceTimer = setTimeout(() => {
    const nextIndex = room.currentQuestionIndex + 1;
    if (nextIndex < room.questions.length) {
      startQuestion(room, nextIndex);
    } else {
      finishMinigameStage(room);
    }
  }, 4000);
}

function finishMinigameStage(room: InternalRoom): void {
  clearRoomTimers(room);
  if (
    room.selectedMode === 'TOURNAMENT' &&
    (room.tournamentStage === 1 || room.tournamentStage === 2)
  ) {
    room.phase = 'ROUND_SUMMARY';
  } else {
    room.phase = 'FINAL_PODIUM';
  }
  broadcastRoomState(room);
}

function startMinigameStage(
  room: InternalRoom,
  minigame: MinigameType,
  stage: 1 | 2 | 3 | null,
): void {
  clearRoomTimers(room);
  room.activeMinigame = minigame;
  room.tournamentStage = stage;
  room.questions =
    minigame === 'MULTIPLICATION'
      ? generateMultiplicationQuestions()
      : minigame === 'MUSIC_NOTES'
        ? generateMusicQuestions()
        : generateRoadSignsQuestions();
  startQuestion(room, 0);
}

function resetRoomToLobby(room: InternalRoom, resetScores: boolean): void {
  clearRoomTimers(room);
  room.phase = 'LOBBY';
  room.activeMinigame = null;
  room.tournamentStage = null;
  room.questions = [];
  room.currentQuestionIndex = -1;
  room.firstCorrectPlayerId = null;
  room.firstCorrectElapsedMs = null;
  if (resetScores) {
    for (const p of room.players.values()) {
      p.score = 0;
    }
  }
  for (const p of room.players.values()) {
    p.lastDelta = 0;
    p.lastCorrect = null;
    p.lastAnswer = null;
    p.answeredCurrent = false;
  }
  broadcastRoomState(room);
}

function ensureValidHost(room: InternalRoom): void {
  const currentHost = room.hostPlayerId ? room.players.get(room.hostPlayerId) : null;
  if (currentHost && currentHost.connected) {
    return;
  }
  const connectedSorted = Array.from(room.players.values())
    .filter((p) => p.connected)
    .sort((a, b) => a.joinedAt - b.joinedAt);
  room.hostPlayerId = connectedSorted.length > 0 ? connectedSorted[0].id : null;
}

function handleMessage(ws: WebSocket, raw: string): void {
  let msg: ClientMessage;
  try {
    msg = JSON.parse(raw) as ClientMessage;
  } catch {
    return;
  }

  const ctx = socketContexts.get(ws) ?? { role: null, roomCode: null, playerId: null };

  if (msg.type === 'ping') {
    sendJson(ws, { type: 'pong', serverNow: Date.now() });
    return;
  }

  if (msg.type === 'tv:create_or_join') {
    const requestedCode = msg.roomCode?.trim().toUpperCase();
    let room: InternalRoom | undefined;

    if (requestedCode && rooms.has(requestedCode)) {
      const existing = rooms.get(requestedCode)!;
      if (msg.tvToken && existing.tvToken === msg.tvToken) {
        room = existing;
      }
    }

    if (!room) {
      const code = generateRoomCode();
      room = {
        code,
        tvToken: generateToken(),
        tvWs: ws,
        phase: 'LOBBY',
        selectedMode: 'MULTIPLICATION',
        activeMinigame: null,
        tournamentStage: null,
        hostPlayerId: null,
        expectedPlayers: null,
        players: new Map(),
        questions: [],
        currentQuestionIndex: -1,
        questionStartedAt: 0,
        questionEndsAt: 0,
        firstCorrectPlayerId: null,
        firstCorrectElapsedMs: null,
        questionTimer: null,
        advanceTimer: null,
        earlyFinishTimer: null,
        lastActivityAt: Date.now(),
      };
      rooms.set(code, room);
    } else {
      room.tvWs = ws;
      room.lastActivityAt = Date.now();
    }

    socketContexts.set(ws, { role: 'tv', roomCode: room.code, playerId: null });
    sendJson(ws, {
      type: 'tv:joined',
      roomCode: room.code,
      tvToken: room.tvToken,
      state: toPublicState(room),
    });
    broadcastRoomState(room);
    return;
  }

  if (msg.type === 'tv:reset_game') {
    if (ctx.role !== 'tv' || !ctx.roomCode) return;
    const room = rooms.get(ctx.roomCode);
    if (!room) return;
    resetRoomToLobby(room, true);
    return;
  }

  if (msg.type === 'player:reconnect') {
    const code = msg.roomCode.trim().toUpperCase();
    const room = rooms.get(code);
    if (!room) {
      sendJson(ws, { type: 'room:error', message: 'Pokój nie został znaleziony lub wygasł.' });
      return;
    }
    const existing = Array.from(room.players.values()).find((p) => p.token === msg.playerToken);
    if (!existing) {
      sendJson(ws, { type: 'room:error', message: 'Sesja gracza wygasła. Dołącz ponownie.' });
      return;
    }

    if (existing.hostGraceTimer) {
      clearTimeout(existing.hostGraceTimer);
      existing.hostGraceTimer = null;
    }
    existing.connected = true;
    existing.ws = ws;
    if (!room.hostPlayerId) {
      room.hostPlayerId = existing.id;
    }

    socketContexts.set(ws, { role: 'player', roomCode: room.code, playerId: existing.id });
    sendJson(ws, {
      type: 'player:joined',
      playerId: existing.id,
      playerToken: existing.token,
      state: toPublicState(room),
    });
    broadcastRoomState(room);
    return;
  }

  if (msg.type === 'player:join') {
    const code = msg.roomCode.trim().toUpperCase();
    const room = rooms.get(code);
    if (!room) {
      sendJson(ws, { type: 'room:error', message: `Nie znaleziono pokoju o kodzie ${code}. Sprawdź kod na telewizorze.` });
      return;
    }

    const cleanName = msg.name.trim().slice(0, 18);
    if (cleanName.length < 1) {
      sendJson(ws, { type: 'room:error', message: 'Wpisz swoje imię przed dołączeniem.' });
      return;
    }

    // Check reconnect via token first
    if (msg.playerToken) {
      const existingByToken = Array.from(room.players.values()).find(
        (p) => p.token === msg.playerToken,
      );
      if (existingByToken) {
        if (existingByToken.hostGraceTimer) {
          clearTimeout(existingByToken.hostGraceTimer);
          existingByToken.hostGraceTimer = null;
        }
        existingByToken.name = cleanName;
        existingByToken.avatar = msg.avatar;
        existingByToken.connected = true;
        existingByToken.ws = ws;
        if (!room.hostPlayerId) {
          room.hostPlayerId = existingByToken.id;
        }
        socketContexts.set(ws, {
          role: 'player',
          roomCode: room.code,
          playerId: existingByToken.id,
        });
        sendJson(ws, {
          type: 'player:joined',
          playerId: existingByToken.id,
          playerToken: existingByToken.token,
          state: toPublicState(room),
        });
        broadcastRoomState(room);
        return;
      }
    }

    if (room.phase !== 'LOBBY') {
      sendJson(ws, {
        type: 'room:error',
        message: 'Gra już trwa. Poczekaj na powrót do poczekalni.',
      });
      return;
    }

    const connectedCount = Array.from(room.players.values()).filter((p) => p.connected).length;
    if (
      room.expectedPlayers !== null &&
      connectedCount >= room.expectedPlayers
    ) {
      sendJson(ws, {
        type: 'room:error',
        message: `Komplet graczy (${room.expectedPlayers}/${room.expectedPlayers}) już dołączył. Gospodarz może zwiększyć limit graczy.`,
      });
      return;
    }

    if (room.players.size >= 16) {
      sendJson(ws, { type: 'room:error', message: 'Pokój jest pełny (maksymalnie 16 graczy).' });
      return;
    }

    const playerId = generateToken().slice(0, 12);
    const playerToken = generateToken();
    const color = PLAYER_COLORS[room.players.size % PLAYER_COLORS.length];

    const player: InternalPlayer = {
      id: playerId,
      token: playerToken,
      name: cleanName,
      avatar: msg.avatar,
      color,
      score: 0,
      lastDelta: 0,
      lastCorrect: null,
      lastAnswer: null,
      answeredCurrent: false,
      connected: true,
      joinedAt: Date.now(),
      ws,
      hostGraceTimer: null,
    };

    room.players.set(playerId, player);
    if (!room.hostPlayerId) {
      room.hostPlayerId = playerId;
    } else {
      const currentHost = room.players.get(room.hostPlayerId);
      if (!currentHost || !currentHost.connected) {
        room.hostPlayerId = playerId;
      }
    }

    socketContexts.set(ws, { role: 'player', roomCode: room.code, playerId });
    sendJson(ws, {
      type: 'player:joined',
      playerId,
      playerToken,
      state: toPublicState(room),
    });
    broadcastRoomState(room);
    return;
  }

  // Remaining actions require valid room and player context
  if (ctx.role !== 'player' || !ctx.roomCode || !ctx.playerId) {
    return;
  }
  const room = rooms.get(ctx.roomCode);
  if (!room) return;
  const player = room.players.get(ctx.playerId);
  if (!player) return;

  if (msg.type === 'player:leave') {
    if (player.hostGraceTimer) {
      clearTimeout(player.hostGraceTimer);
      player.hostGraceTimer = null;
    }
    if (room.phase === 'LOBBY') {
      room.players.delete(player.id);
    } else {
      player.connected = false;
      player.ws = null;
    }
    if (room.hostPlayerId === player.id) {
      ensureValidHost(room);
    }
    socketContexts.set(ws, { role: null, roomCode: null, playerId: null });
    broadcastRoomState(room);
    return;
  }

  if (msg.type === 'host:set_expected_players') {
    if (room.hostPlayerId !== player.id) return;
    if (room.phase !== 'LOBBY') return;
    const count = Math.max(1, Math.min(16, Math.round(Number(msg.count) || 1)));
    room.expectedPlayers = count;
    broadcastRoomState(room);
    return;
  }

  if (msg.type === 'host:select_mode') {
    if (room.hostPlayerId !== player.id) return;
    if (room.phase !== 'LOBBY' && room.phase !== 'FINAL_PODIUM') return;
    room.selectedMode = msg.mode;
    broadcastRoomState(room);
    return;
  }

  if (msg.type === 'host:start_game') {
    if (room.hostPlayerId !== player.id) return;
    if (room.phase !== 'LOBBY' && room.phase !== 'FINAL_PODIUM') return;

    if (room.phase === 'LOBBY') {
      const connectedCount = Array.from(room.players.values()).filter((p) => p.connected).length;
      if (room.expectedPlayers === null) {
        sendJson(ws, {
          type: 'room:error',
          message: 'Najpierw podaj liczbę graczy, którzy mają dołączyć do gry.',
        });
        return;
      }
      if (connectedCount < room.expectedPlayers) {
        sendJson(ws, {
          type: 'room:error',
          message: `Czekamy aż wszyscy dołączą (${connectedCount} z ${room.expectedPlayers} graczy).`,
        });
        return;
      }
    }

    if (msg.resetScores) {
      for (const p of room.players.values()) {
        p.score = 0;
        p.lastDelta = 0;
        p.lastCorrect = null;
        p.lastAnswer = null;
      }
    }

    if (room.selectedMode === 'MULTIPLICATION') {
      startMinigameStage(room, 'MULTIPLICATION', null);
    } else if (room.selectedMode === 'MUSIC_NOTES') {
      startMinigameStage(room, 'MUSIC_NOTES', null);
    } else if (room.selectedMode === 'ROAD_SIGNS') {
      startMinigameStage(room, 'ROAD_SIGNS', null);
    } else {
      startMinigameStage(room, 'MULTIPLICATION', 1);
    }
    return;
  }

  if (msg.type === 'host:next_stage') {
    if (room.hostPlayerId !== player.id) return;
    if (room.phase !== 'ROUND_SUMMARY') return;
    if (room.tournamentStage === 1) {
      startMinigameStage(room, 'MUSIC_NOTES', 2);
    } else if (room.tournamentStage === 2) {
      startMinigameStage(room, 'ROAD_SIGNS', 3);
    }
    return;
  }

  if (msg.type === 'host:return_to_lobby') {
    if (room.hostPlayerId !== player.id) return;
    resetRoomToLobby(room, Boolean(msg.resetScores));
    return;
  }

  if (msg.type === 'player:answer') {
    if (room.phase !== 'QUESTION') return;
    const q = room.questions[room.currentQuestionIndex];
    if (!q || q.index !== msg.questionIndex) return;
    if (player.answeredCurrent) return;

    const now = Date.now();
    if (now > room.questionEndsAt) return;

    player.answeredCurrent = true;
    player.lastAnswer = msg.answer;

    let isCorrect = false;
    if (q.minigame === 'MULTIPLICATION') {
      isCorrect = Number(msg.answer) === q.correctAnswer;
    } else if (q.minigame === 'MUSIC_NOTES') {
      isCorrect = String(msg.answer).toUpperCase() === q.correctAnswer;
    } else {
      isCorrect = String(msg.answer) === q.correctAnswer;
    }

    player.lastCorrect = isCorrect;
    if (isCorrect) {
      const elapsedMs = Math.max(0, now - room.questionStartedAt);
      if (room.firstCorrectPlayerId === null) {
        room.firstCorrectPlayerId = player.id;
        room.firstCorrectElapsedMs = elapsedMs;
      }
      const remainingRatio = Math.max(0, Math.min(1, (q.durationMs - elapsedMs) / q.durationMs));
      const points = 500 + Math.round(500 * remainingRatio);
      player.lastDelta = points;
      player.score += points;
    } else {
      player.lastDelta = 0;
    }

    broadcastRoomState(room);

    // Check if all connected players have answered
    const connectedPlayers = Array.from(room.players.values()).filter((p) => p.connected);
    const allAnswered =
      connectedPlayers.length > 0 && connectedPlayers.every((p) => p.answeredCurrent);
    if (allAnswered && !room.earlyFinishTimer) {
      room.earlyFinishTimer = setTimeout(() => {
        finishQuestion(room);
      }, 300);
    }
  }
}

function handleDisconnect(ws: WebSocket): void {
  const ctx = socketContexts.get(ws);
  if (!ctx || !ctx.roomCode) return;
  const room = rooms.get(ctx.roomCode);
  if (!room) return;

  if (ctx.role === 'tv' && room.tvWs === ws) {
    room.tvWs = null;
    broadcastRoomState(room);
    return;
  }

  if (ctx.role === 'player' && ctx.playerId) {
    const player = room.players.get(ctx.playerId);
    if (!player || player.ws !== ws) return;

    player.connected = false;
    player.ws = null;

    if (room.hostPlayerId === player.id) {
      if (player.hostGraceTimer) clearTimeout(player.hostGraceTimer);
      player.hostGraceTimer = setTimeout(() => {
        if (!player.connected && room.hostPlayerId === player.id) {
          ensureValidHost(room);
          broadcastRoomState(room);
        }
      }, 12_000);
    }

    broadcastRoomState(room);
  }
}

function getLocalLanAddress(): string | null {
  const interfaces = os.networkInterfaces();
  const candidates: string[] = [];
  for (const name of Object.keys(interfaces)) {
    const entries = interfaces[name] ?? [];
    for (const entry of entries) {
      if (
        entry.family === 'IPv4' &&
        !entry.internal &&
        !entry.address.startsWith('169.254.')
      ) {
        candidates.push(entry.address);
      }
    }
  }
  const preferred = candidates.find(
    (ip) => ip.startsWith('192.168.') || ip.startsWith('10.'),
  );
  return preferred ?? candidates[0] ?? null;
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.size });
  });

  app.get('/api/network-info', (_req, res) => {
    res.json({
      lanIp: getLocalLanAddress(),
      port: PORT,
    });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    socketContexts.set(ws, { role: null, roomCode: null, playerId: null });

    ws.on('message', (data) => {
      handleMessage(ws, data.toString());
    });

    ws.on('close', () => {
      handleDisconnect(ws);
    });
  });

  // Periodic WebSocket heartbeat to keep connections alive behind cloud proxies
  setInterval(() => {
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.ping();
      }
    }
  }, 25_000);

  // Periodic stale room cleanup (2 hours inactivity)
  setInterval(() => {
    const cutoff = Date.now() - 2 * 60 * 60 * 1000;
    for (const [code, room] of rooms.entries()) {
      if (room.lastActivityAt < cutoff) {
        clearRoomTimers(room);
        rooms.delete(code);
      }
    }
  }, 15 * 60 * 1000);

  const distDir = path.resolve(__dirname, 'dist');
  const isProd =
    (process.env.NODE_ENV === 'production' ||
      process.env.npm_lifecycle_event === 'start') &&
    fs.existsSync(distDir);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Rodzinna Arena TV listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
