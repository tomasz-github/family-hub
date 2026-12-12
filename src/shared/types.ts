import type { RoadSignCode } from './roadSigns.ts';

export type GameMode =
  | 'MULTIPLICATION'
  | 'MUSIC_NOTES'
  | 'ROAD_SIGNS'
  | 'TOURNAMENT';
export type MinigameType = 'MULTIPLICATION' | 'MUSIC_NOTES' | 'ROAD_SIGNS';
export type RoomPhase =
  | 'LOBBY'
  | 'QUESTION'
  | 'QUESTION_RESULT'
  | 'ROUND_SUMMARY'
  | 'FINAL_PODIUM';

export type NoteLetter = 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'H';

export type NoteId =
  | 'C4'
  | 'D4'
  | 'E4'
  | 'F4'
  | 'G4'
  | 'A4'
  | 'H4'
  | 'C5'
  | 'D5'
  | 'E5'
  | 'F5'
  | 'G5'
  | 'A5'
  | 'H5';

export type PlayerAvatar =
  | 'fox'
  | 'owl'
  | 'bear'
  | 'cat'
  | 'frog'
  | 'lion'
  | 'panda'
  | 'rabbit';

export interface PublicPlayer {
  id: string;
  name: string;
  avatar: PlayerAvatar;
  color: string;
  score: number;
  lastDelta: number;
  lastCorrect: boolean | null;
  lastAnswer: string | number | null;
  answeredCurrent: boolean;
  connected: boolean;
  isHost: boolean;
}

export interface MultiplicationQuestionPublic {
  index: number;
  total: number;
  minigame: 'MULTIPLICATION';
  durationMs: number;
  startedAt: number;
  endsAt: number;
  a: number;
  b: number;
  options: number[];
  correctAnswer?: number;
  firstCorrectPlayerId?: string | null;
  firstCorrectPlayerName?: string | null;
  firstCorrectElapsedMs?: number | null;
}

export interface MusicNoteQuestionPublic {
  index: number;
  total: number;
  minigame: 'MUSIC_NOTES';
  durationMs: number;
  startedAt: number;
  endsAt: number;
  noteId: NoteId;
  frequencyHz: number;
  options: NoteLetter[];
  correctAnswer?: NoteLetter;
  correctNoteId?: NoteId;
  firstCorrectPlayerId?: string | null;
  firstCorrectPlayerName?: string | null;
  firstCorrectElapsedMs?: number | null;
}

export interface RoadSignQuestionPublic {
  index: number;
  total: number;
  minigame: 'ROAD_SIGNS';
  durationMs: number;
  startedAt: number;
  endsAt: number;
  signCode: RoadSignCode;
  options: string[];
  correctAnswer?: string;
  firstCorrectPlayerId?: string | null;
  firstCorrectPlayerName?: string | null;
  firstCorrectElapsedMs?: number | null;
}

export type QuestionPublic =
  | MultiplicationQuestionPublic
  | MusicNoteQuestionPublic
  | RoadSignQuestionPublic;

export interface PublicRoomState {
  code: string;
  phase: RoomPhase;
  selectedMode: GameMode;
  activeMinigame: MinigameType | null;
  tournamentStage: 1 | 2 | 3 | null;
  hostPlayerId: string | null;
  expectedPlayers: number | null;
  allPlayersJoined: boolean;
  tvConnected: boolean;
  players: PublicPlayer[];
  currentQuestion: QuestionPublic | null;
  serverNow: number;
}

export type ClientMessage =
  | { type: 'tv:create_or_join'; roomCode?: string; tvToken?: string }
  | { type: 'tv:reset_game' }
  | { type: 'player:join'; roomCode: string; name: string; avatar: PlayerAvatar; playerToken?: string }
  | { type: 'player:reconnect'; roomCode: string; playerToken: string }
  | { type: 'player:leave' }
  | { type: 'host:set_expected_players'; count: number }
  | { type: 'host:select_mode'; mode: GameMode }
  | { type: 'host:start_game'; resetScores?: boolean }
  | { type: 'host:next_stage' }
  | { type: 'host:return_to_lobby'; resetScores?: boolean }
  | { type: 'player:answer'; questionIndex: number; answer: number | string }
  | { type: 'ping' };

export type ServerMessage =
  | { type: 'tv:joined'; roomCode: string; tvToken: string; state: PublicRoomState }
  | { type: 'player:joined'; playerId: string; playerToken: string; state: PublicRoomState }
  | { type: 'room:state'; state: PublicRoomState }
  | { type: 'room:error'; message: string }
  | { type: 'pong'; serverNow: number };

export const PLAYER_COLORS: string[] = [
  '#EF4444', // Coral Red
  '#0EA5E9', // Sky Blue
  '#10B981', // Emerald Green
  '#F59E0B', // Sunny Amber
  '#8B5CF6', // Playful Violet
  '#EC4899', // Berry Pink
  '#14B8A6', // Teal
  '#F97316', // Tangerine
];

export const PLAYER_AVATARS: { id: PlayerAvatar; label: string }[] = [
  { id: 'fox', label: 'Lisek' },
  { id: 'owl', label: 'Sowa' },
  { id: 'bear', label: 'Miś' },
  { id: 'cat', label: 'Kotek' },
  { id: 'frog', label: 'Żabka' },
  { id: 'lion', label: 'Lew' },
  { id: 'panda', label: 'Panda' },
  { id: 'rabbit', label: 'Królik' },
];

export const NOTE_LETTERS: NoteLetter[] = ['C', 'D', 'E', 'F', 'G', 'A', 'H'];
