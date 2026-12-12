import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ClientMessage,
  GameMode,
  NoteLetter,
  PlayerAvatar,
  PublicRoomState,
  ServerMessage,
} from '../shared/types.ts';

type ConnectionStatus = 'connecting' | 'connected' | 'reconnecting';

interface UseGameSocketOptions {
  mode: 'tv' | 'player';
  initialRoomCode?: string;
}

const TV_ROOM_KEY = 'rodzinna_arena_tv_room';
const TV_TOKEN_KEY = 'rodzinna_arena_tv_token';
const PLAYER_TOKEN_KEY = 'rodzinna_arena_player_token';
const PLAYER_ROOM_KEY = 'rodzinna_arena_player_room';
const PLAYER_ID_KEY = 'rodzinna_arena_player_id';

export function useGameSocket({ mode, initialRoomCode }: UseGameSocketOptions) {
  const [status, setStatus] = useState<ConnectionStatus>('connecting');
  const [roomState, setRoomState] = useState<PublicRoomState | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem(PLAYER_ID_KEY);
    } catch {
      return null;
    }
  });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [clockOffsetMs, setClockOffsetMs] = useState<number>(0);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const shouldReconnectRef = useRef(true);
  const modeRef = useRef(mode);
  const initialCodeRef = useRef(initialRoomCode);
  modeRef.current = mode;
  initialCodeRef.current = initialRoomCode;

  const send = useCallback((msg: ClientMessage) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    }
  }, []);

  const connect = useCallback(() => {
    if (!shouldReconnectRef.current) return;
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) return;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      setStatus('connected');
      setErrorMessage(null);

      if (modeRef.current === 'tv') {
        let savedRoom: string | undefined;
        let savedToken: string | undefined;
        try {
          savedRoom = sessionStorage.getItem(TV_ROOM_KEY) ?? undefined;
          savedToken = sessionStorage.getItem(TV_TOKEN_KEY) ?? undefined;
        } catch {
          // ignore storage errors
        }
        send({
          type: 'tv:create_or_join',
          roomCode: savedRoom,
          tvToken: savedToken,
        });
      } else {
        let savedRoom: string | null = null;
        let savedToken: string | null = null;
        try {
          savedRoom = sessionStorage.getItem(PLAYER_ROOM_KEY);
          savedToken = sessionStorage.getItem(PLAYER_TOKEN_KEY);
        } catch {
          // ignore
        }
        const targetRoom = initialCodeRef.current?.toUpperCase() || savedRoom;
        if (targetRoom && savedToken && (!savedRoom || savedRoom === targetRoom)) {
          send({
            type: 'player:reconnect',
            roomCode: targetRoom,
            playerToken: savedToken,
          });
        }
      }
    };

    ws.onmessage = (event) => {
      let msg: ServerMessage;
      try {
        msg = JSON.parse(String(event.data)) as ServerMessage;
      } catch {
        return;
      }

      if (msg.type === 'pong') {
        setClockOffsetMs(msg.serverNow - Date.now());
        return;
      }

      if (msg.type === 'room:error') {
        setErrorMessage(msg.message);
        return;
      }

      if (msg.type === 'tv:joined') {
        try {
          sessionStorage.setItem(TV_ROOM_KEY, msg.roomCode);
          sessionStorage.setItem(TV_TOKEN_KEY, msg.tvToken);
        } catch {
          // ignore
        }
        setClockOffsetMs(msg.state.serverNow - Date.now());
        setRoomState(msg.state);
        return;
      }

      if (msg.type === 'player:joined') {
        try {
          sessionStorage.setItem(PLAYER_ROOM_KEY, msg.state.code);
          sessionStorage.setItem(PLAYER_TOKEN_KEY, msg.playerToken);
          sessionStorage.setItem(PLAYER_ID_KEY, msg.playerId);
        } catch {
          // ignore
        }
        setPlayerId(msg.playerId);
        setErrorMessage(null);
        setClockOffsetMs(msg.state.serverNow - Date.now());
        setRoomState(msg.state);
        return;
      }

      if (msg.type === 'room:state') {
        setClockOffsetMs(msg.state.serverNow - Date.now());
        setRoomState(msg.state);
      }
    };

    ws.onclose = () => {
      wsRef.current = null;
      if (!shouldReconnectRef.current) return;
      setStatus('reconnecting');
      if (reconnectTimerRef.current) {
        window.clearTimeout(reconnectTimerRef.current);
      }
      reconnectTimerRef.current = window.setTimeout(() => {
        connect();
      }, 1500);
    };

    ws.onerror = () => {
      // onclose handles reconnect
    };
  }, [send]);

  useEffect(() => {
    shouldReconnectRef.current = true;
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    connect();
    const heartbeat = window.setInterval(() => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'ping' }));
      }
    }, 25_000);
    return () => {
      shouldReconnectRef.current = false;
      window.clearInterval(heartbeat);
      if (reconnectTimerRef.current) {
        window.clearTimeout(reconnectTimerRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [connect, mode]);

  const joinAsPlayer = useCallback(
    (roomCode: string, name: string, avatar: PlayerAvatar) => {
      setErrorMessage(null);
      let existingToken: string | undefined;
      try {
        const savedRoom = sessionStorage.getItem(PLAYER_ROOM_KEY);
        if (savedRoom === roomCode.trim().toUpperCase()) {
          existingToken = sessionStorage.getItem(PLAYER_TOKEN_KEY) ?? undefined;
        }
      } catch {
        // ignore
      }
      send({
        type: 'player:join',
        roomCode: roomCode.trim().toUpperCase(),
        name,
        avatar,
        playerToken: existingToken,
      });
    },
    [send],
  );

  const setExpectedPlayers = useCallback(
    (count: number) => {
      send({ type: 'host:set_expected_players', count });
    },
    [send],
  );

  const selectMode = useCallback(
    (selectedMode: GameMode) => {
      send({ type: 'host:select_mode', mode: selectedMode });
    },
    [send],
  );

  const startGame = useCallback(
    (resetScores = false) => {
      send({ type: 'host:start_game', resetScores });
    },
    [send],
  );

  const nextStage = useCallback(() => {
    send({ type: 'host:next_stage' });
  }, [send]);

  const returnToLobby = useCallback(
    (resetScores = false) => {
      send({ type: 'host:return_to_lobby', resetScores });
    },
    [send],
  );

  const resetGameFromTv = useCallback(() => {
    send({ type: 'tv:reset_game' });
  }, [send]);

  const submitAnswer = useCallback(
    (questionIndex: number, answer: number | NoteLetter) => {
      send({ type: 'player:answer', questionIndex, answer });
    },
    [send],
  );

  const leavePlayerSession = useCallback(() => {
    send({ type: 'player:leave' });
    try {
      sessionStorage.removeItem(PLAYER_ROOM_KEY);
      sessionStorage.removeItem(PLAYER_TOKEN_KEY);
      sessionStorage.removeItem(PLAYER_ID_KEY);
    } catch {
      // ignore
    }
    setPlayerId(null);
    setRoomState(null);
  }, [send]);

  const clearError = useCallback(() => setErrorMessage(null), []);

  return {
    status,
    roomState,
    playerId,
    errorMessage,
    clockOffsetMs,
    joinAsPlayer,
    setExpectedPlayers,
    selectMode,
    startGame,
    nextStage,
    returnToLobby,
    resetGameFromTv,
    submitAnswer,
    leavePlayerSession,
    clearError,
  };
}
