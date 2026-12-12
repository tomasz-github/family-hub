import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  Crown,
  Music,
  RotateCcw,
  Smartphone,
  Trophy,
  Volume2,
  VolumeX,
  XCircle,
  Zap,
} from 'lucide-react';
import type { GameMode, PublicRoomState } from '../shared/types.ts';
import { useCountdown } from '../hooks/useCountdown.ts';
import { playMusicalNote, playRevealChime, unlockAudio } from '../utils/sound.ts';
import { MusicStaff } from './MusicStaff.tsx';
import { PlayerAvatarIcon } from './PlayerAvatarIcon.tsx';
import { QrCodeSvg } from './QrCodeSvg.tsx';
import { RoadSignSvg } from './RoadSignSvg.tsx';

interface TvViewProps {
  roomState: PublicRoomState | null;
  status: 'connecting' | 'connected' | 'reconnecting';
  clockOffsetMs: number;
  onSwitchToPlayer: (roomCode?: string) => void;
  onResetGame: () => void;
}

const MODE_LABELS: Record<GameMode, { title: string; subtitle: string }> = {
  MULTIPLICATION: {
    title: 'Tabliczka mnożenia do 100',
    subtitle: '10 pytań · czynniki 2–9 (bez 1× i 10×) · 10 s na odpowiedź',
  },
  MUSIC_NOTES: {
    title: 'Zgadnij nutę (C-dur)',
    subtitle: '10 pytań · pięciolinia C4–H5 · 15 s na odpowiedź',
  },
  ROAD_SIGNS: {
    title: 'Znaki drogowe (30 najważniejszych)',
    subtitle: '10 pytań · znaki A, B, C, D · 12 s na odpowiedź',
  },
  TOURNAMENT: {
    title: 'Wielki Turniej (3 gry)',
    subtitle: 'Etap 1: Mnożenie · Etap 2: Nuty C-dur · Etap 3: Znaki drogowe',
  },
};

export function TvView({
  roomState,
  status,
  clockOffsetMs,
  onSwitchToPlayer,
  onResetGame,
}: TvViewProps) {
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [confirmReset, setConfirmReset] = useState(false);
  const [lanOrigin, setLanOrigin] = useState<string | null>(null);
  const lastPlayedQuestionKeyRef = useRef<string>('');
  const lastRevealedKeyRef = useRef<string>('');

  // If opened on localhost, resolve local Wi-Fi IP so phones can scan the QR
  useEffect(() => {
    const host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1') {
      fetch('/api/network-info')
        .then((res) => res.json())
        .then((data: { lanIp?: string | null; port?: number }) => {
          if (data.lanIp) {
            const portSuffix = data.port && data.port !== 80 ? `:${data.port}` : '';
            setLanOrigin(`${window.location.protocol}//${data.lanIp}${portSuffix}`);
          }
        })
        .catch(() => {});
    }
  }, []);

  const joinUrl = useMemo(() => {
    if (!roomState) return '';
    const base = lanOrigin ?? window.location.origin;
    return `${base}/?join=${roomState.code}`;
  }, [roomState, lanOrigin]);

  const currentQuestion = roomState?.currentQuestion ?? null;
  const isQuestionPhase = roomState?.phase === 'QUESTION';
  const isResultPhase = roomState?.phase === 'QUESTION_RESULT';

  const { secondsLeft, progress } = useCountdown(
    currentQuestion?.endsAt ?? null,
    currentQuestion?.durationMs ?? null,
    clockOffsetMs,
    Boolean(isQuestionPhase && currentQuestion),
  );

  // Play musical note automatically on TV when a music question starts
  useEffect(() => {
    if (
      roomState?.phase === 'QUESTION' &&
      currentQuestion?.minigame === 'MUSIC_NOTES'
    ) {
      const key = `${roomState.code}-${currentQuestion.index}-${currentQuestion.noteId}`;
      if (lastPlayedQuestionKeyRef.current !== key) {
        lastPlayedQuestionKeyRef.current = key;
        playMusicalNote(currentQuestion.frequencyHz, soundEnabled);
      }
    }
  }, [roomState?.code, roomState?.phase, currentQuestion, soundEnabled]);

  // Play reveal chime when question ends
  useEffect(() => {
    if (roomState?.phase === 'QUESTION_RESULT' && currentQuestion) {
      const key = `${roomState.code}-${currentQuestion.index}-reveal`;
      if (lastRevealedKeyRef.current !== key) {
        lastRevealedKeyRef.current = key;
        const anyWinner = roomState.players.some((p) => p.lastCorrect === true);
        playRevealChime(anyWinner, soundEnabled);
      }
    }
  }, [roomState?.code, roomState?.phase, roomState?.players, currentQuestion, soundEnabled]);

  const toggleSound = () => {
    unlockAudio();
    setSoundEnabled((prev) => !prev);
  };

  const hostPlayer = roomState?.players.find((p) => p.isHost) ?? null;
  const connectedCount = roomState?.players.filter((p) => p.connected).length ?? 0;

  useEffect(() => {
    if (roomState?.phase === 'LOBBY') {
      setConfirmReset(false);
    }
  }, [roomState?.phase]);

  return (
    <div
      className="min-h-screen bg-[#FFFBF2] text-slate-900 flex flex-col"
      onClick={() => unlockAudio()}
    >
      {/* Clean 3-zone TV Header */}
      <header className="w-full max-w-[1360px] mx-auto px-8 py-5 flex items-center justify-between gap-8 border-b border-amber-200/70">
        <span className="font-display text-2xl font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          Rodzinna Arena TV
        </span>

        <div className="hidden md:flex items-center gap-4 text-sm font-medium text-slate-600 whitespace-nowrap">
          <span>
            Pokój: <strong className="font-mono-num text-slate-900">{roomState?.code ?? '----'}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Gracze:{' '}
            <strong className="font-mono-num text-slate-900">
              {roomState?.expectedPlayers !== null && roomState?.expectedPlayers !== undefined
                ? `${connectedCount}/${roomState.expectedPlayers}`
                : connectedCount}
            </strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {status === 'connected'
              ? 'Połączono na żywo'
              : status === 'reconnecting'
                ? 'Wznawianie połączenia…'
                : 'Łączenie…'}
          </span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {roomState && roomState.phase !== 'LOBBY' && (
            confirmReset ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetGame();
                    setConfirmReset(false);
                  }}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Potwierdź reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Anuluj
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Resetuj grę</span>
              </button>
            )
          )}

          <button
            type="button"
            onClick={toggleSound}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title={soundEnabled ? 'Wycisz dźwięk na TV' : 'Włącz dźwięk na TV'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-amber-600" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
            <span>{soundEnabled ? 'Dźwięk włączony' : 'Wyciszono'}</span>
          </button>

          <button
            type="button"
            onClick={() => onSwitchToPlayer(roomState?.code)}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Smartphone className="w-4 h-4" />
            <span>Dołącz z tego ekranu</span>
          </button>
        </div>
      </header>

      {/* Main Stage */}
      <main className="flex-1 w-full max-w-[1360px] mx-auto px-8 py-8 flex flex-col justify-center">
        {!roomState ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center max-w-xl mx-auto shadow-sm">
            <h1 className="font-display text-3xl font-bold text-slate-900 mb-3">
              Przygotowuję pokój gry…
            </h1>
            <p className="text-slate-600 text-base">
              Łączenie z serwerem rozgrywki na żywo.
            </p>
          </div>
        ) : roomState.phase === 'LOBBY' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Left Column: QR Code & Join Instructions */}
            <section className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-8 shadow-sm flex flex-col items-center justify-between text-center">
              <div className="w-full">
                <p className="text-sm font-semibold text-amber-700 mb-2">
                  Dołącz bez instalowania aplikacji
                </p>
                <h1 className="font-display text-4xl font-extrabold text-slate-900 leading-tight mb-3">
                  Zeskanuj kod QR telefonem
                </h1>
                <p className="text-slate-600 text-base mb-6">
                  Otwórz aparat w telefonie w tej samej sieci Wi-Fi i najedź na kod poniżej.
                </p>
              </div>

              <div className="my-2">
                <QrCodeSvg value={joinUrl} size={270} />
              </div>

              <div className="w-full mt-6 pt-6 border-t border-slate-100 space-y-2">
                <div className="text-sm text-slate-500">
                  Kod pokoju do wpisania ręcznego
                </div>
                <div className="font-mono-num text-5xl font-extrabold tracking-[0.22em] text-slate-900">
                  {roomState.code}
                </div>
                <p className="text-xs text-slate-500 break-all pt-1">
                  {joinUrl}
                </p>
              </div>
            </section>

            {/* Right Column: Players & Selected Game */}
            <section className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-8 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-4 pb-5 border-b border-slate-100">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-slate-900">
                      Gracze w poczekalni
                    </h2>
                    <p className="text-sm text-slate-600 mt-1">
                      {!hostPlayer
                        ? 'Pierwszy gracz, który zeskanuje kod QR, poda liczbę uczestników i wybierze grę.'
                        : roomState.expectedPlayers === null
                          ? `Gospodarz ${hostPlayer.name} podaje teraz na telefonie liczbę graczy.`
                          : roomState.allPlayersJoined
                            ? `Wszyscy gracze dołączyli — ${hostPlayer.name} może uruchomić grę.`
                            : `Oczekiwanie na pozostałych graczy (${connectedCount} z ${roomState.expectedPlayers}).`}
                    </p>
                  </div>
                  <div className="font-mono-num text-lg font-bold text-slate-800">
                    {roomState.expectedPlayers !== null
                      ? `${connectedCount} / ${roomState.expectedPlayers} graczy`
                      : `${connectedCount} ${connectedCount === 1 ? 'gracz' : 'graczy'}`}
                  </div>
                </div>

                {/* Confirmation banner once expected count is met */}
                {roomState.expectedPlayers !== null && (
                  <div
                    className={`mt-5 rounded-2xl border p-4 flex items-center gap-3 ${
                      roomState.allPlayersJoined
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                        : 'bg-amber-50/70 border-amber-200 text-amber-900'
                    }`}
                  >
                    {roomState.allPlayersJoined ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    ) : (
                      <Clock className="w-5 h-5 text-amber-600 shrink-0" />
                    )}
                    <span className="text-sm font-semibold">
                      {roomState.allPlayersJoined
                        ? `Potwierdzono: wszyscy gracze są gotowi (${connectedCount}/${roomState.expectedPlayers}). Gospodarz może kliknąć „Rozpocznij grę”.`
                        : `Czekamy aż wszyscy zeskanują kod QR: dołączyło ${connectedCount} z ${roomState.expectedPlayers} osób.`}
                    </span>
                  </div>
                )}

                {roomState.players.length === 0 ? (
                  <div className="py-14 text-center">
                    <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-600 mx-auto mb-4 flex items-center justify-center">
                      <Smartphone className="w-8 h-8" />
                    </div>
                    <p className="font-display text-xl font-bold text-slate-800 mb-2">
                      Czekamy na pierwszego gracza
                    </p>
                    <p className="text-slate-600 max-w-md mx-auto">
                      Po zeskanowaniu kodu QR pierwsza osoba poda liczbę graczy, wybierze minigrę i rozpocznie rozgrywkę.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-6">
                    {roomState.players.map((player) => (
                      <div
                        key={player.id}
                        className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-[#FFFBF2] border border-amber-200/70"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <PlayerAvatarIcon
                            avatar={player.avatar}
                            color={player.color}
                            size={48}
                          />
                          <div className="min-w-0">
                            <div className="font-bold text-lg text-slate-900 truncate flex items-center gap-2">
                              <span className="truncate">{player.name}</span>
                              {player.isHost && (
                                <Crown
                                  className="w-4 h-4 text-amber-500 shrink-0"
                                  aria-label="Gospodarz"
                                />
                              )}
                            </div>
                            <div className="text-xs text-slate-600">
                              {player.isHost ? 'Gospodarz · Wybiera grę' : 'Gotowy do gry'}
                              {!player.connected ? ' · Ponowne łączenie…' : ''}
                            </div>
                          </div>
                        </div>
                        <div className="font-mono-num text-base font-bold text-slate-700 shrink-0">
                          {player.score} pkt
                        </div>
                      </div>
                    ))}

                    {roomState.expectedPlayers !== null &&
                      Array.from({
                        length: Math.max(
                          0,
                          roomState.expectedPlayers - roomState.players.length,
                        ),
                      }).map((_, slotIdx) => (
                        <div
                          key={`waiting-slot-${slotIdx}`}
                          className="flex items-center gap-3 p-4 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/60 text-slate-400"
                        >
                          <div className="w-12 h-12 rounded-2xl bg-slate-200/70 flex items-center justify-center shrink-0">
                            <Smartphone className="w-5 h-5 text-slate-400" />
                          </div>
                          <div>
                            <div className="font-bold text-base text-slate-500">
                              Gracz {roomState.players.length + slotIdx + 1}
                            </div>
                            <div className="text-xs text-slate-400">
                              Oczekiwanie na dołączenie…
                            </div>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>

              {/* Selected Minigame Preview Box */}
              <div className="mt-4 pt-6 border-t border-slate-100">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-sky-50/70 border border-sky-200 rounded-2xl p-5">
                  <div>
                    <div className="text-xs font-semibold text-sky-800 mb-1">
                      Wybrana rozgrywka przez Gospodarza
                    </div>
                    <div className="font-display text-2xl font-bold text-slate-900">
                      {MODE_LABELS[roomState.selectedMode].title}
                    </div>
                    <div className="text-sm text-slate-600 mt-1">
                      {MODE_LABELS[roomState.selectedMode].subtitle}
                    </div>
                  </div>
                  <div className="text-sm font-semibold text-slate-700 shrink-0">
                    {hostPlayer
                      ? `Steruje: ${hostPlayer.name}`
                      : 'Oczekiwanie na gracza'}
                  </div>
                </div>
              </div>
            </section>
          </div>
        ) : (isQuestionPhase || isResultPhase) && currentQuestion ? (
          <div className="space-y-6">
            {/* Top Question Progress & Timer */}
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                <div className="flex items-center gap-3 text-base font-semibold text-slate-700">
                  <span>
                    {currentQuestion.minigame === 'MULTIPLICATION'
                      ? 'Tabliczka mnożenia'
                      : currentQuestion.minigame === 'MUSIC_NOTES'
                        ? 'Zgadnij nutę (C-dur)'
                        : 'Znaki drogowe'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num text-slate-900">
                    Pytanie {currentQuestion.index} z {currentQuestion.total}
                  </span>
                  {roomState.tournamentStage && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Etap {roomState.tournamentStage} z 3</span>
                    </>
                  )}
                </div>

                <div className="flex items-center gap-2 font-mono-num text-2xl font-bold text-slate-900">
                  <Clock
                    className={`w-6 h-6 ${
                      isQuestionPhase && secondsLeft <= 3
                        ? 'text-red-500'
                        : 'text-amber-500'
                    }`}
                  />
                  <span>
                    {isResultPhase ? 'Czas minął' : `${secondsLeft} s`}
                  </span>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="w-full h-3.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-transform duration-100 origin-left ${
                    isResultPhase
                      ? 'bg-emerald-500'
                      : secondsLeft <= 3
                        ? 'bg-red-500'
                        : 'bg-amber-500'
                  }`}
                  style={{
                    transform: `scaleX(${isResultPhase ? 1 : progress})`,
                  }}
                />
              </div>
            </div>

            {/* Central Question Anchor */}
            <div className="bg-white rounded-3xl border border-slate-200 p-8 md:p-10 shadow-sm text-center">
              {currentQuestion.minigame === 'MULTIPLICATION' ? (
                <div className="space-y-8">
                  <div>
                    <p className="text-base font-medium text-slate-500 mb-3">
                      Oblicz wynik działania i wybierz odpowiedź na telefonie
                    </p>
                    <div className="font-mono-num text-6xl sm:text-8xl font-extrabold tracking-tight text-slate-900">
                      {currentQuestion.a} × {currentQuestion.b} ={' '}
                      <span
                        className={
                          isResultPhase ? 'text-emerald-600' : 'text-amber-500'
                        }
                      >
                        {isResultPhase ? currentQuestion.correctAnswer : '?'}
                      </span>
                    </div>
                  </div>

                  {/* 4 Option Cards visible on TV */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-4xl mx-auto">
                    {currentQuestion.options.map((opt, idx) => {
                      const isCorrect =
                        isResultPhase && opt === currentQuestion.correctAnswer;
                      const isDimmed =
                        isResultPhase && opt !== currentQuestion.correctAnswer;
                      const bgAccents = [
                        'bg-sky-50 border-sky-200 text-sky-900',
                        'bg-amber-50 border-amber-200 text-amber-900',
                        'bg-violet-50 border-violet-200 text-violet-900',
                        'bg-rose-50 border-rose-200 text-rose-900',
                      ];
                      return (
                        <div
                          key={opt}
                          className={`rounded-2xl border-2 py-6 px-4 flex flex-col items-center justify-center transition-opacity ${
                            isCorrect
                              ? 'bg-emerald-50 border-emerald-500 text-emerald-900'
                              : isDimmed
                                ? 'bg-slate-50 border-slate-200 text-slate-400 opacity-50'
                                : bgAccents[idx % bgAccents.length]
                          }`}
                        >
                          <span className="font-mono-num text-4xl sm:text-5xl font-extrabold">
                            {opt}
                          </span>
                          {isCorrect && (
                            <span className="mt-2 inline-flex items-center gap-1 text-sm font-bold text-emerald-700">
                              <CheckCircle2 className="w-4 h-4" />
                              Poprawna
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : currentQuestion.minigame === 'MUSIC_NOTES' ? (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                    <p className="text-lg font-semibold text-slate-700">
                      Jaka to nuta na pięciolinii w tonacji C-dur?
                    </p>
                    {soundEnabled && (
                      <button
                        type="button"
                        onClick={() =>
                          playMusicalNote(currentQuestion.frequencyHz, true)
                        }
                        className="min-h-[44px] px-4 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-800 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                      >
                        <Music className="w-4 h-4" />
                        <span>Zagraj dźwięk ponownie</span>
                      </button>
                    )}
                  </div>

                  <MusicStaff
                    noteId={currentQuestion.noteId}
                    revealedLabel={
                      isResultPhase ? currentQuestion.noteId : null
                    }
                    isCorrectHighlight={isResultPhase}
                  />

                  {isResultPhase && currentQuestion.correctAnswer && (
                    <div className="inline-flex items-center gap-2 text-2xl font-bold text-emerald-700">
                      <CheckCircle2 className="w-6 h-6" />
                      <span>
                        Poprawna nuta: {currentQuestion.correctAnswer} (
                        {currentQuestion.noteId})
                      </span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="flex flex-col items-center gap-2">
                    <p className="text-base font-medium text-slate-500">
                      Co oznacza ten polski znak drogowy? Wybierz odpowiedź na telefonie
                    </p>
                    {isResultPhase && (
                      <div className="font-mono-num text-sm font-bold text-emerald-700">
                        Znak {currentQuestion.signCode}
                      </div>
                    )}
                  </div>

                  <RoadSignSvg code={currentQuestion.signCode} size={220} />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 max-w-4xl mx-auto">
                    {currentQuestion.options.map((opt, idx) => {
                      const isCorrect =
                        isResultPhase && opt === currentQuestion.correctAnswer;
                      const isDimmed =
                        isResultPhase && opt !== currentQuestion.correctAnswer;
                      const bgAccents = [
                        'bg-sky-50 border-sky-200 text-sky-900',
                        'bg-amber-50 border-amber-200 text-amber-900',
                        'bg-violet-50 border-violet-200 text-violet-900',
                        'bg-rose-50 border-rose-200 text-rose-900',
                      ];
                      return (
                        <div
                          key={opt}
                          className={`rounded-2xl border-2 py-4 px-5 flex items-center justify-between gap-3 text-left transition-opacity ${
                            isCorrect
                              ? 'bg-emerald-50 border-emerald-500 text-emerald-900'
                              : isDimmed
                                ? 'bg-slate-50 border-slate-200 text-slate-400 opacity-50'
                                : bgAccents[idx % bgAccents.length]
                          }`}
                        >
                          <span className="font-display text-xl sm:text-2xl font-bold leading-snug">
                            {opt}
                          </span>
                          {isCorrect && (
                            <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* First Correct Player Banner */}
              {isResultPhase && (
                <div className="mt-7 pt-6 border-t border-slate-100 flex justify-center">
                  {currentQuestion.firstCorrectPlayerName ? (
                    (() => {
                      const firstPlayer = roomState.players.find(
                        (p) => p.id === currentQuestion.firstCorrectPlayerId,
                      );
                      const secondsText =
                        currentQuestion.firstCorrectElapsedMs !== null &&
                        currentQuestion.firstCorrectElapsedMs !== undefined
                          ? `${(currentQuestion.firstCorrectElapsedMs / 1000).toFixed(1)} s`
                          : null;
                      return (
                        <div className="inline-flex flex-wrap items-center justify-center gap-3 px-6 py-3.5 rounded-2xl bg-amber-50 border-2 border-amber-300 text-slate-900">
                          <Zap className="w-6 h-6 text-amber-500 shrink-0" />
                          {firstPlayer && (
                            <PlayerAvatarIcon
                              avatar={firstPlayer.avatar}
                              color={firstPlayer.color}
                              size={36}
                            />
                          )}
                          <span className="font-display text-xl sm:text-2xl font-extrabold">
                            Pierwszy poprawnie: {currentQuestion.firstCorrectPlayerName}
                          </span>
                          {secondsText && (
                            <span className="font-mono-num text-base font-bold text-amber-800">
                              · {secondsText}
                            </span>
                          )}
                        </div>
                      );
                    })()
                  ) : (
                    <div className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-slate-600 text-base font-semibold">
                      <XCircle className="w-5 h-5 text-slate-400" />
                      <span>Nikt nie odpowiedział poprawnie w tym pytaniu</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Players Live Response Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
              {roomState.players.map((player) => {
                const isFirstCorrect =
                  isResultPhase &&
                  currentQuestion.firstCorrectPlayerId === player.id;
                return (
                  <div
                    key={player.id}
                    className={`rounded-2xl border p-3.5 bg-white flex items-center gap-3 ${
                      isFirstCorrect
                        ? 'border-amber-400 bg-amber-50/70'
                        : isResultPhase
                          ? player.lastCorrect
                            ? 'border-emerald-400 bg-emerald-50/50'
                            : 'border-slate-200'
                          : player.answeredCurrent
                            ? 'border-sky-400 bg-sky-50/50'
                            : 'border-slate-200'
                    }`}
                  >
                    <PlayerAvatarIcon
                      avatar={player.avatar}
                      color={player.color}
                      size={40}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-sm text-slate-900 truncate flex items-center gap-1">
                        <span className="truncate">{player.name}</span>
                        {isFirstCorrect && (
                          <Zap
                            className="w-3.5 h-3.5 text-amber-500 shrink-0"
                            aria-label="Pierwszy poprawnie"
                          />
                        )}
                      </div>
                      <div className="font-mono-num text-xs font-semibold text-slate-600">
                        {player.score} pkt
                      </div>
                      <div className="text-xs font-semibold mt-0.5 flex items-center gap-1">
                        {isResultPhase ? (
                          player.lastCorrect ? (
                            <span
                              className={`${
                                isFirstCorrect ? 'text-amber-700' : 'text-emerald-700'
                              } inline-flex items-center gap-1`}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              {isFirstCorrect ? '1.! ' : ''}+{player.lastDelta}
                            </span>
                          ) : (
                            <span className="text-rose-600 inline-flex items-center gap-1">
                              <XCircle className="w-3.5 h-3.5" />
                              {player.lastAnswer === null ? 'Czas' : 'Błąd'}
                            </span>
                          )
                        ) : player.answeredCurrent ? (
                          <span className="text-sky-700">Odpowiedział</span>
                        ) : (
                          <span className="text-slate-400">Myśli…</span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* ROUND_SUMMARY or FINAL_PODIUM */
          <div className="bg-white rounded-3xl border border-slate-200 p-8 md:p-10 shadow-sm space-y-8">
            <div className="text-center space-y-2">
              <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-600 mx-auto flex items-center justify-center mb-3">
                {roomState.phase === 'FINAL_PODIUM' ? (
                  <Trophy className="w-9 h-9" />
                ) : (
                  <Award className="w-9 h-9" />
                )}
              </div>
              <h1 className="font-display text-4xl font-extrabold text-slate-900">
                {roomState.phase === 'FINAL_PODIUM'
                  ? 'Wielki Finał — Wyniki gry'
                  : roomState.tournamentStage === 1
                    ? 'Koniec 1. etapu — Tabliczka mnożenia'
                    : 'Koniec 2. etapu — Zgadnij nutę'}
              </h1>
              <p className="text-slate-600 text-base">
                {roomState.phase === 'FINAL_PODIUM'
                  ? hostPlayer
                    ? `Gospodarz ${hostPlayer.name} może wybrać kolejną grę na swoim telefonie.`
                    : 'Dziękujemy za wspólną rozgrywkę.'
                  : hostPlayer
                    ? roomState.tournamentStage === 1
                      ? `Gospodarz ${hostPlayer.name} może uruchomić 2. etap (Zgadnij nutę C-dur) na swoim telefonie.`
                      : `Gospodarz ${hostPlayer.name} może uruchomić 3. etap (Znaki drogowe) na swoim telefonie.`
                    : 'Przygotowanie do kolejnego etapu…'}
              </p>
            </div>

            {/* Podium Top 3 */}
            {roomState.players.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 max-w-4xl mx-auto">
                {roomState.players.slice(0, 3).map((player, idx) => {
                  const placeStyles = [
                    'bg-amber-50 border-amber-400 order-1 md:order-2 md:-translate-y-2',
                    'bg-slate-50 border-slate-300 order-2 md:order-1',
                    'bg-orange-50/70 border-orange-300 order-3',
                  ];
                  const medals = ['1. miejsce', '2. miejsce', '3. miejsce'];
                  return (
                    <div
                      key={player.id}
                      className={`rounded-2xl border-2 p-6 text-center flex flex-col items-center ${placeStyles[idx]}`}
                    >
                      <span className="text-sm font-bold text-slate-700 mb-3">
                        {medals[idx]}
                      </span>
                      <PlayerAvatarIcon
                        avatar={player.avatar}
                        color={player.color}
                        size={64}
                      />
                      <div className="font-display text-2xl font-bold text-slate-900 mt-3 truncate max-w-full">
                        {player.name}
                      </div>
                      <div className="font-mono-num text-3xl font-extrabold text-slate-900 mt-2">
                        {player.score} pkt
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Full Leaderboard if more than 3 players */}
            {roomState.players.length > 3 && (
              <div className="max-w-3xl mx-auto border-t border-slate-100 pt-6 space-y-2">
                {roomState.players.slice(3).map((player, idx) => (
                  <div
                    key={player.id}
                    className="flex items-center justify-between px-4 py-3 rounded-xl bg-slate-50"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono-num font-bold text-slate-500 w-7">
                        {idx + 4}.
                      </span>
                      <PlayerAvatarIcon
                        avatar={player.avatar}
                        color={player.color}
                        size={36}
                      />
                      <span className="font-semibold text-slate-900">
                        {player.name}
                      </span>
                    </div>
                    <span className="font-mono-num font-bold text-slate-900">
                      {player.score} pkt
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
