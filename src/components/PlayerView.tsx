import { useEffect, useState, type FormEvent } from 'react';
import {
  Calculator,
  CheckCircle2,
  Clock,
  Crown,
  LogOut,
  Minus,
  Music,
  Play,
  Plus,
  RotateCcw,
  Signpost,
  Sparkles,
  Trophy,
  Tv,
  Users,
  XCircle,
} from 'lucide-react';
import type {
  GameMode,
  PlayerAvatar,
  PublicRoomState,
} from '../shared/types.ts';
import {
  NOTE_LETTERS,
  PLAYER_AVATARS,
  PLAYER_COLORS,
} from '../shared/types.ts';
import { useCountdown } from '../hooks/useCountdown.ts';
import { PlayerAvatarIcon } from './PlayerAvatarIcon.tsx';

interface PlayerViewProps {
  initialRoomCode: string;
  roomState: PublicRoomState | null;
  playerId: string | null;
  status: 'connecting' | 'connected' | 'reconnecting';
  errorMessage: string | null;
  clockOffsetMs: number;
  onJoin: (roomCode: string, name: string, avatar: PlayerAvatar) => void;
  onSetExpectedPlayers: (count: number) => void;
  onSelectMode: (mode: GameMode) => void;
  onStartGame: (resetScores?: boolean) => void;
  onNextStage: () => void;
  onReturnToLobby: (resetScores?: boolean) => void;
  onSubmitAnswer: (questionIndex: number, answer: number | string) => void;
  onLeave: () => void;
  onSwitchToTv: () => void;
  onClearError: () => void;
}

const MODE_OPTIONS: {
  id: GameMode;
  title: string;
  desc: string;
  icon: 'math' | 'music' | 'signs' | 'tournament';
}[] = [
  {
    id: 'MULTIPLICATION',
    title: 'Tabliczka mnożenia do 100',
    desc: '10 pytań · czynniki 2–9 (bez 1× i 10×) · 10 s',
    icon: 'math',
  },
  {
    id: 'MUSIC_NOTES',
    title: 'Zgadnij nutę (C-dur)',
    desc: '10 pytań · pięciolinia C4–H5 · 15 s',
    icon: 'music',
  },
  {
    id: 'ROAD_SIGNS',
    title: 'Znaki drogowe (30 najważniejszych)',
    desc: '10 pytań · znaki ostrzegawcze, zakazu, nakazu, info · 12 s',
    icon: 'signs',
  },
  {
    id: 'TOURNAMENT',
    title: 'Wielki Turniej (3 gry)',
    desc: 'Tabliczka mnożenia, Nuty C-dur oraz Znaki drogowe',
    icon: 'tournament',
  },
];

export function PlayerView({
  initialRoomCode,
  roomState,
  playerId,
  status,
  errorMessage,
  clockOffsetMs,
  onJoin,
  onSetExpectedPlayers,
  onSelectMode,
  onStartGame,
  onNextStage,
  onReturnToLobby,
  onSubmitAnswer,
  onLeave,
  onSwitchToTv,
  onClearError,
}: PlayerViewProps) {
  const [roomInput, setRoomInput] = useState(initialRoomCode.toUpperCase());
  const [nameInput, setNameInput] = useState('');
  const [avatarInput, setAvatarInput] = useState<PlayerAvatar>('fox');
  const [confirmReset, setConfirmReset] = useState(false);
  const [localSelectedQuestion, setLocalSelectedQuestion] = useState<{
    index: number;
    answer: number | string;
  } | null>(null);

  useEffect(() => {
    if (initialRoomCode) {
      setRoomInput(initialRoomCode.toUpperCase());
    }
  }, [initialRoomCode]);

  const currentQuestion = roomState?.currentQuestion ?? null;
  const me = roomState?.players.find((p) => p.id === playerId) ?? null;
  const isJoined = Boolean(roomState && me);
  const myRank =
    roomState && me
      ? roomState.players.findIndex((p) => p.id === me.id) + 1
      : 0;
  const hostPlayer = roomState?.players.find((p) => p.isHost) ?? null;

  useEffect(() => {
    if (
      currentQuestion &&
      localSelectedQuestion &&
      localSelectedQuestion.index !== currentQuestion.index
    ) {
      setLocalSelectedQuestion(null);
    }
    if (!currentQuestion && localSelectedQuestion) {
      setLocalSelectedQuestion(null);
    }
  }, [currentQuestion, localSelectedQuestion]);

  useEffect(() => {
    if (roomState?.phase === 'LOBBY') {
      setConfirmReset(false);
    }
  }, [roomState?.phase]);

  const { secondsLeft, progress } = useCountdown(
    currentQuestion?.endsAt ?? null,
    currentQuestion?.durationMs ?? null,
    clockOffsetMs,
    Boolean(roomState?.phase === 'QUESTION' && currentQuestion),
  );

  const handleJoinSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!roomInput.trim() || !nameInput.trim()) return;
    onJoin(roomInput.trim().toUpperCase(), nameInput.trim(), avatarInput);
  };

  const handlePickAnswer = (answer: number | string) => {
    if (!currentQuestion || roomState?.phase !== 'QUESTION') return;
    if (me?.answeredCurrent) return;
    if (
      localSelectedQuestion &&
      localSelectedQuestion.index === currentQuestion.index
    ) {
      return;
    }
    setLocalSelectedQuestion({ index: currentQuestion.index, answer });
    onSubmitAnswer(currentQuestion.index, answer);
  };

  // Join Form View
  if (!isJoined) {
    return (
      <div className="min-h-screen bg-[#FFFBF2] text-slate-900 flex flex-col">
        <header className="w-full max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between border-b border-amber-200/70">
          <span className="font-display text-lg font-extrabold text-slate-900 whitespace-nowrap">
            Rodzinna Arena TV
          </span>
          <button
            type="button"
            onClick={onSwitchToTv}
            className="min-h-[44px] px-3 text-sm font-semibold text-slate-600 hover:text-slate-900 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Tv className="w-4 h-4" />
            <span>Tryb Telewizora</span>
          </button>
        </header>

        <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 flex items-center justify-center">
          <form
            onSubmit={handleJoinSubmit}
            className="w-full max-w-lg bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6"
          >
            <div>
              <p className="text-xs font-semibold text-amber-700 mb-1">
                Kontroler gracza
              </p>
              <h1 className="font-display text-3xl font-extrabold text-slate-900">
                Dołącz do gry na TV
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Wpisz kod z ekranu telewizora i wybierz swój symbol.
              </p>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium flex items-start justify-between gap-3"
              >
                <span>{errorMessage}</span>
                <button
                  type="button"
                  onClick={onClearError}
                  className="text-xs font-bold underline shrink-0 cursor-pointer"
                >
                  Zamknij
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="room-code"
                  className="block text-sm font-semibold text-slate-700 mb-1.5"
                >
                  Kod pokoju
                </label>
                <input
                  id="room-code"
                  type="text"
                  maxLength={6}
                  value={roomInput}
                  onChange={(e) => {
                    onClearError();
                    setRoomInput(e.target.value.toUpperCase());
                  }}
                  placeholder="np. KOTE"
                  required
                  className="w-full h-12 px-4 rounded-xl border border-slate-300 bg-white font-mono-num text-xl font-bold tracking-widest uppercase text-slate-900 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label
                  htmlFor="player-name"
                  className="block text-sm font-semibold text-slate-700 mb-1.5"
                >
                  Twoje imię
                </label>
                <input
                  id="player-name"
                  type="text"
                  maxLength={18}
                  value={nameInput}
                  onChange={(e) => {
                    onClearError();
                    setNameInput(e.target.value);
                  }}
                  placeholder="np. Ania"
                  required
                  autoFocus={Boolean(initialRoomCode)}
                  className="w-full h-12 px-4 rounded-xl border border-slate-300 bg-white text-base font-semibold text-slate-900 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div>
              <span className="block text-sm font-semibold text-slate-700 mb-2">
                Wybierz postać
              </span>
              <div className="grid grid-cols-4 gap-2.5">
                {PLAYER_AVATARS.map((av, idx) => {
                  const selected = avatarInput === av.id;
                  const color = PLAYER_COLORS[idx % PLAYER_COLORS.length];
                  return (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => setAvatarInput(av.id)}
                      className={`min-h-[68px] p-2 rounded-2xl border-2 flex flex-col items-center justify-center gap-1 transition-transform active:scale-95 cursor-pointer ${
                        selected
                          ? 'border-slate-900 bg-amber-50'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <PlayerAvatarIcon
                        avatar={av.id}
                        color={color}
                        size={36}
                      />
                      <span className="text-[11px] font-semibold text-slate-700">
                        {av.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="submit"
              disabled={status !== 'connected' || !roomInput.trim() || !nameInput.trim()}
              className="w-full min-h-[54px] rounded-2xl bg-amber-500 hover:bg-amber-600 disabled:bg-slate-300 text-white font-display text-lg font-bold transition-colors cursor-pointer"
            >
              {status === 'connected' ? 'Dołącz do gry' : 'Łączenie z serwerem…'}
            </button>
          </form>
        </main>
      </div>
    );
  }

  // Joined Controller View
  const activeSelection =
    currentQuestion &&
    localSelectedQuestion?.index === currentQuestion.index
      ? localSelectedQuestion.answer
      : null;
  const hasAnswered = Boolean(me?.answeredCurrent || activeSelection !== null);

  return (
    <div className="min-h-screen bg-[#FFFBF2] text-slate-900 flex flex-col">
      {/* Compact Mobile/Desktop Top Bar (<= 56px) */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-amber-200/70">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <PlayerAvatarIcon avatar={me!.avatar} color={me!.color} size={34} />
            <div className="min-w-0">
              <div className="font-bold text-sm text-slate-900 truncate flex items-center gap-1">
                <span className="truncate">{me!.name}</span>
                {me!.isHost && (
                  <Crown className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                )}
              </div>
              <div className="text-[11px] text-slate-500 truncate">
                Pokój {roomState!.code} · {me!.isHost ? 'Gospodarz' : `Miejsce ${myRank}.`}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="font-mono-num text-base font-extrabold text-slate-900">
              {me!.score} pkt
            </div>
            {me!.isHost && roomState!.phase !== 'LOBBY' && (
              <button
                type="button"
                onClick={() => setConfirmReset((prev) => !prev)}
                title="Zresetuj grę"
                className="min-h-[40px] px-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
            <button
              type="button"
              onClick={onLeave}
              title="Opuść pokój"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {confirmReset && me!.isHost && roomState!.phase !== 'LOBBY' && (
          <div className="border-t border-rose-200 bg-rose-50 px-4 py-2.5">
            <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs sm:text-sm font-semibold text-rose-900">
                Przerwać obecną grę i zresetować punkty do poczekalni?
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onReturnToLobby(true);
                    setConfirmReset(false);
                  }}
                  className="min-h-[38px] px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                >
                  Tak, resetuj grę
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[38px] px-3 rounded-lg border border-rose-200 bg-white text-slate-700 text-xs font-semibold cursor-pointer"
                >
                  Anuluj
                </button>
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 py-5 flex flex-col justify-between gap-5">
        {errorMessage && (
          <div
            role="alert"
            className="max-w-2xl mx-auto w-full p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium flex items-center justify-between gap-3"
          >
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={onClearError}
              className="text-xs font-bold underline shrink-0 cursor-pointer"
            >
              Zamknij
            </button>
          </div>
        )}
        {roomState!.phase === 'LOBBY' && (
          <div className="flex-1 flex flex-col justify-between gap-6 max-w-2xl mx-auto w-full">
            <div className="space-y-4">
              {me!.isHost ? (
                <>
                  <div>
                    <p className="text-xs font-semibold text-amber-700 mb-1">
                      Panel Gospodarza
                    </p>
                    <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
                      Ustaw grę i poczekaj na graczy
                    </h1>
                  </div>

                  {/* Step 1: Expected player count */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 font-display text-base font-bold text-slate-900">
                        <Users className="w-5 h-5 text-amber-600" />
                        <span>1. Podaj liczbę graczy</span>
                      </div>
                      <span className="font-mono-num text-sm font-bold text-slate-700">
                        {roomState!.expectedPlayers !== null
                          ? `Dołączyło: ${roomState!.players.filter((p) => p.connected).length} / ${roomState!.expectedPlayers}`
                          : 'Nie ustawiono'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {[2, 3, 4, 5, 6].map((cnt) => {
                        const selected = roomState!.expectedPlayers === cnt;
                        return (
                          <button
                            key={cnt}
                            type="button"
                            onClick={() => {
                              onClearError();
                              onSetExpectedPlayers(cnt);
                            }}
                            className={`min-h-[44px] min-w-[48px] px-3 rounded-xl border-2 font-mono-num text-base font-bold cursor-pointer transition-colors ${
                              selected
                                ? 'border-amber-500 bg-amber-500 text-white'
                                : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300'
                            }`}
                          >
                            {cnt}
                          </button>
                        );
                      })}

                      <div className="flex items-center gap-1 ml-auto">
                        <button
                          type="button"
                          onClick={() => {
                            const current = roomState!.expectedPlayers ?? 2;
                            onSetExpectedPlayers(Math.max(1, current - 1));
                          }}
                          aria-label="Zmniejsz liczbę graczy"
                          className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-700 cursor-pointer"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="font-mono-num text-lg font-extrabold w-10 text-center text-slate-900">
                          {roomState!.expectedPlayers ?? '-'}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const current = roomState!.expectedPlayers ?? 1;
                            onSetExpectedPlayers(Math.min(16, current + 1));
                          }}
                          aria-label="Zwiększ liczbę graczy"
                          className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-700 cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {roomState!.expectedPlayers === null ? (
                      <p className="text-xs font-medium text-amber-800 bg-amber-50 rounded-xl px-3 py-2">
                        Wybierz, ile osób ma dołączyć, zanim rozpoczniesz grę.
                      </p>
                    ) : roomState!.allPlayersJoined ? (
                      <p className="text-xs font-semibold text-emerald-800 bg-emerald-50 rounded-xl px-3 py-2 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>
                          Potwierdzono: wszyscy gracze dołączyli (
                          {roomState!.players.filter((p) => p.connected).length}/
                          {roomState!.expectedPlayers}).
                        </span>
                      </p>
                    ) : (
                      <p className="text-xs font-semibold text-amber-900 bg-amber-50 rounded-xl px-3 py-2 flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                        <span>
                          Oczekiwanie na pozostałych graczy:{' '}
                          {roomState!.players.filter((p) => p.connected).length} z{' '}
                          {roomState!.expectedPlayers}.
                        </span>
                      </p>
                    )}
                  </div>

                  {/* Step 2: Minigame picker */}
                  <div className="space-y-2.5">
                    <div className="font-display text-base font-bold text-slate-900 px-1">
                      2. Wybierz minigrę
                    </div>
                    {MODE_OPTIONS.map((opt) => {
                      const active = roomState!.selectedMode === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onSelectMode(opt.id)}
                          className={`w-full text-left p-4 rounded-2xl border-2 flex items-center gap-4 transition-colors cursor-pointer ${
                            active
                              ? 'border-amber-500 bg-amber-50/70'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                          }`}
                        >
                          <div
                            className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                              active
                                ? 'bg-amber-500 text-white'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {opt.icon === 'math' ? (
                              <Calculator className="w-6 h-6" />
                            ) : opt.icon === 'music' ? (
                              <Music className="w-6 h-6" />
                            ) : opt.icon === 'signs' ? (
                              <Signpost className="w-6 h-6" />
                            ) : (
                              <Sparkles className="w-6 h-6" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="font-display text-lg font-bold text-slate-900">
                              {opt.title}
                            </div>
                            <div className="text-xs sm:text-sm text-slate-600 mt-0.5">
                              {opt.desc}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className="bg-white rounded-3xl border border-slate-200 p-6 text-center space-y-3">
                  <div
                    className={`w-12 h-12 rounded-2xl mx-auto flex items-center justify-center ${
                      roomState!.allPlayersJoined
                        ? 'bg-emerald-50 text-emerald-600'
                        : 'bg-sky-50 text-sky-600'
                    }`}
                  >
                    {roomState!.allPlayersJoined ? (
                      <CheckCircle2 className="w-6 h-6" />
                    ) : (
                      <Clock className="w-6 h-6" />
                    )}
                  </div>
                  <h1 className="font-display text-2xl font-bold text-slate-900">
                    {roomState!.allPlayersJoined
                      ? 'Wszyscy gracze dołączyli!'
                      : 'Jesteś w grze!'}
                  </h1>
                  <p className="text-sm text-slate-600">
                    {roomState!.expectedPlayers === null
                      ? `Gospodarz ${hostPlayer?.name ?? ''} ustawia liczbę graczy i wybiera grę.`
                      : roomState!.allPlayersJoined
                        ? `Komplet (${roomState!.players.filter((p) => p.connected).length}/${roomState!.expectedPlayers}) gotowy — czekamy aż Gospodarz ${hostPlayer?.name ?? ''} kliknie Start.`
                        : `Dołączyło ${roomState!.players.filter((p) => p.connected).length} z ${roomState!.expectedPlayers} graczy. Czekamy na pozostałych…`}
                  </p>
                  <div className="pt-3 border-t border-slate-100 text-sm font-semibold text-slate-800">
                    Wybrana gra:{' '}
                    {
                      MODE_OPTIONS.find((m) => m.id === roomState!.selectedMode)
                        ?.title
                    }
                  </div>
                </div>
              )}

              {/* Connected players list */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4">
                <div className="text-xs font-semibold text-slate-500 mb-3">
                  Gracze w pokoju (
                  {roomState!.expectedPlayers !== null
                    ? `${roomState!.players.filter((p) => p.connected).length}/${roomState!.expectedPlayers}`
                    : roomState!.players.length}
                  )
                </div>
                <div className="flex flex-wrap gap-3">
                  {roomState!.players.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center gap-2 text-sm font-semibold text-slate-800"
                    >
                      <PlayerAvatarIcon
                        avatar={p.avatar}
                        color={p.color}
                        size={28}
                      />
                      <span>{p.name}</span>
                      {p.isHost && (
                        <Crown className="w-3.5 h-3.5 text-amber-500" />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {me!.isHost && (
              <button
                type="button"
                disabled={!roomState!.allPlayersJoined}
                onClick={() => onStartGame(false)}
                className="w-full min-h-[56px] rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:text-slate-600 text-white font-display text-lg font-bold inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:cursor-not-allowed active:scale-[0.99] transition-transform"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>
                  {roomState!.expectedPlayers === null
                    ? 'Najpierw podaj liczbę graczy'
                    : !roomState!.allPlayersJoined
                      ? `Czekamy na graczy (${roomState!.players.filter((p) => p.connected).length}/${roomState!.expectedPlayers})`
                      : 'Rozpocznij grę'}
                </span>
              </button>
            )}
          </div>
        )}

        {(roomState!.phase === 'QUESTION' ||
          roomState!.phase === 'QUESTION_RESULT') &&
          currentQuestion && (
            <div className="flex-1 flex flex-col justify-between gap-4 max-w-2xl mx-auto w-full">
              {/* Top Question Info & Countdown */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
                <div className="flex items-center justify-between text-sm font-semibold text-slate-700">
                  <span className="font-mono-num">
                    Pytanie {currentQuestion.index}/{currentQuestion.total}
                  </span>
                  <span
                    className={`font-mono-num font-bold ${
                      roomState!.phase === 'QUESTION' && secondsLeft <= 3
                        ? 'text-red-600'
                        : 'text-slate-900'
                    }`}
                  >
                    {roomState!.phase === 'QUESTION'
                      ? `${secondsLeft} s`
                      : 'Wyniki'}
                  </span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full origin-left transition-transform duration-100 ${
                      roomState!.phase === 'QUESTION_RESULT'
                        ? 'bg-emerald-500'
                        : secondsLeft <= 3
                          ? 'bg-red-500'
                          : 'bg-amber-500'
                    }`}
                    style={{
                      transform: `scaleX(${
                        roomState!.phase === 'QUESTION_RESULT' ? 1 : progress
                      })`,
                    }}
                  />
                </div>
              </div>

              {/* Middle Prompt */}
              <div className="text-center py-2">
                {currentQuestion.minigame === 'MULTIPLICATION' ? (
                  <div>
                    <p className="text-xs font-semibold text-slate-500 mb-1">
                      Im szybciej trafisz, tym więcej punktów!
                    </p>
                    <div className="font-mono-num text-4xl sm:text-5xl font-extrabold text-slate-900">
                      {currentQuestion.a} × {currentQuestion.b} ={' '}
                      {roomState!.phase === 'QUESTION_RESULT'
                        ? currentQuestion.correctAnswer
                        : '?'}
                    </div>
                  </div>
                ) : currentQuestion.minigame === 'MUSIC_NOTES' ? (
                  <div>
                    <p className="text-sm font-semibold text-slate-700">
                      Spójrz na pięciolinię na telewizorze
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      Wybierz odpowiednią nutę w tonacji C-dur (C–H)
                    </p>
                  </div>
                ) : (
                  <div>
                    <p className="text-sm font-semibold text-slate-700">
                      Spójrz na znak drogowy na telewizorze
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      Wybierz właściwe znaczenie znaku (im szybciej, tym więcej pkt)
                    </p>
                  </div>
                )}
              </div>

              {/* Result Feedback OR Touch Answer Zone in Bottom Thumb Area */}
              {roomState!.phase === 'QUESTION_RESULT' ? (
                <div
                  className={`rounded-3xl border-2 p-6 text-center space-y-2 ${
                    me!.lastCorrect
                      ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
                      : 'bg-rose-50 border-rose-300 text-rose-950'
                  }`}
                >
                  <div className="flex justify-center">
                    {me!.lastCorrect ? (
                      <CheckCircle2 className="w-12 h-12 text-emerald-600" />
                    ) : (
                      <XCircle className="w-12 h-12 text-rose-600" />
                    )}
                  </div>
                  <div className="font-display text-2xl font-extrabold">
                    {me!.lastCorrect
                      ? `Brawo! +${me!.lastDelta} pkt`
                      : me!.lastAnswer === null
                        ? 'Czas minął'
                        : 'Niestety błędna odpowiedź'}
                  </div>
                  <p className="text-sm font-semibold">
                    Poprawna odpowiedź:{' '}
                    <span className="font-mono-num">
                      {currentQuestion.minigame === 'MULTIPLICATION'
                        ? currentQuestion.correctAnswer
                        : currentQuestion.minigame === 'MUSIC_NOTES'
                          ? `${currentQuestion.correctAnswer} (${currentQuestion.correctNoteId})`
                          : `${currentQuestion.correctAnswer} (${currentQuestion.signCode})`}
                    </span>
                  </p>
                  <p className="text-xs text-slate-600 pt-1">
                    Masz łącznie {me!.score} pkt · Aktualnie {myRank}. miejsce
                  </p>
                </div>
              ) : hasAnswered ? (
                <div className="bg-sky-50 border-2 border-sky-200 rounded-3xl p-8 text-center space-y-2">
                  <div className="font-display text-xl font-bold text-slate-900">
                    Odpowiedź zapisana!
                  </div>
                  <p className="text-sm text-slate-600">
                    Twój wybór:{' '}
                    <strong className="font-mono-num text-slate-900">
                      {activeSelection ?? me!.lastAnswer ?? 'Wysłano'}
                    </strong>
                    . Czekamy na resztę graczy…
                  </p>
                </div>
              ) : currentQuestion.minigame === 'MULTIPLICATION' ? (
                <div className="grid grid-cols-2 gap-3 pb-2">
                  {currentQuestion.options.map((opt, idx) => {
                    const palette = [
                      'bg-sky-500 hover:bg-sky-600 text-white',
                      'bg-amber-500 hover:bg-amber-600 text-white',
                      'bg-violet-500 hover:bg-violet-600 text-white',
                      'bg-rose-500 hover:bg-rose-600 text-white',
                    ];
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => handlePickAnswer(opt)}
                        className={`min-h-[96px] sm:min-h-[112px] rounded-2xl font-mono-num text-4xl font-extrabold shadow-sm active:scale-95 transition-transform cursor-pointer ${
                          palette[idx % palette.length]
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              ) : currentQuestion.minigame === 'MUSIC_NOTES' ? (
                <div className="space-y-3 pb-2">
                  <div className="grid grid-cols-4 gap-2.5">
                    {NOTE_LETTERS.slice(0, 4).map((note) => (
                      <button
                        key={note}
                        type="button"
                        onClick={() => handlePickAnswer(note)}
                        className="min-h-[76px] rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-display text-2xl font-extrabold shadow-sm active:scale-95 transition-transform cursor-pointer"
                      >
                        {note}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-3 gap-2.5 max-w-[85%] mx-auto">
                    {NOTE_LETTERS.slice(4).map((note) => (
                      <button
                        key={note}
                        type="button"
                        onClick={() => handlePickAnswer(note)}
                        className="min-h-[76px] rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-display text-2xl font-extrabold shadow-sm active:scale-95 transition-transform cursor-pointer"
                      >
                        {note}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-2">
                  {currentQuestion.options.map((opt, idx) => {
                    const palette = [
                      'bg-sky-600 hover:bg-sky-700 text-white',
                      'bg-amber-500 hover:bg-amber-600 text-white',
                      'bg-violet-600 hover:bg-violet-700 text-white',
                      'bg-rose-600 hover:bg-rose-700 text-white',
                    ];
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => handlePickAnswer(opt)}
                        className={`min-h-[68px] px-4 py-3 rounded-2xl font-display text-base sm:text-lg font-bold leading-snug text-left shadow-sm active:scale-95 transition-transform cursor-pointer ${
                          palette[idx % palette.length]
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

        {(roomState!.phase === 'ROUND_SUMMARY' ||
          roomState!.phase === 'FINAL_PODIUM') && (
          <div className="flex-1 flex flex-col justify-between gap-6 max-w-2xl mx-auto w-full">
            <div className="bg-white rounded-3xl border border-slate-200 p-6 text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-600 mx-auto flex items-center justify-center">
                <Trophy className="w-8 h-8" />
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
                {roomState!.phase === 'ROUND_SUMMARY'
                  ? roomState!.tournamentStage === 1
                    ? 'Koniec 1. etapu!'
                    : 'Koniec 2. etapu!'
                  : myRank === 1
                    ? 'Gratulacje! Wygrywasz grę!'
                    : `Zajmujesz ${myRank}. miejsce!`}
              </h1>
              <div className="font-mono-num text-3xl font-extrabold text-amber-600">
                {me!.score} pkt
              </div>
              {!me!.isHost && (
                <p className="text-sm text-slate-600">
                  {hostPlayer
                    ? `Gospodarz ${hostPlayer.name} zdecyduje teraz o kolejnej grze.`
                    : 'Czekamy na decyzję gospodarza.'}
                </p>
              )}
            </div>

            {me!.isHost && roomState!.phase === 'ROUND_SUMMARY' && (
              <button
                type="button"
                onClick={onNextStage}
                className="w-full min-h-[56px] rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-display text-lg font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {roomState!.tournamentStage === 1 ? (
                  <>
                    <Music className="w-5 h-5" />
                    <span>Rozpocznij 2. etap: Zgadnij nutę</span>
                  </>
                ) : (
                  <>
                    <Signpost className="w-5 h-5" />
                    <span>Rozpocznij 3. etap: Znaki drogowe</span>
                  </>
                )}
              </button>
            )}

            {me!.isHost && roomState!.phase === 'FINAL_PODIUM' && (
              <div className="space-y-4">
                <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2.5">
                  <div className="text-xs font-semibold text-slate-500">
                    Wybierz następną minigrę
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {MODE_OPTIONS.map((opt) => {
                      const active = roomState!.selectedMode === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onSelectMode(opt.id)}
                          className={`min-h-[48px] px-3 py-2 rounded-xl border text-sm font-bold text-left cursor-pointer ${
                            active
                              ? 'border-amber-500 bg-amber-50 text-amber-950'
                              : 'border-slate-200 bg-white text-slate-700'
                          }`}
                        >
                          {opt.title}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => onStartGame(false)}
                    className="min-h-[54px] rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-display text-base font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Play className="w-5 h-5 fill-current" />
                    <span>Graj dalej (z obecnymi pkt)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartGame(true)}
                    className="min-h-[54px] rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-display text-base font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <RotateCcw className="w-5 h-5" />
                    <span>Nowa gra (zeruj punkty)</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => onReturnToLobby(false)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-semibold cursor-pointer"
                >
                  Wróć do poczekalni z kodem QR
                </button>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
