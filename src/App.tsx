/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useMemo, useState } from 'react';
import { TvView } from './components/TvView.tsx';
import { PlayerView } from './components/PlayerView.tsx';
import { useGameSocket } from './hooks/useGameSocket.ts';

function getInitialRoute(): { mode: 'tv' | 'player'; roomCode: string } {
  if (typeof window === 'undefined') {
    return { mode: 'tv', roomCode: '' };
  }
  const params = new URLSearchParams(window.location.search);
  const joinCode = params.get('join')?.trim().toUpperCase() ?? '';
  if (joinCode) {
    return { mode: 'player', roomCode: joinCode };
  }
  return { mode: 'tv', roomCode: '' };
}

export default function App() {
  const initial = useMemo(() => getInitialRoute(), []);
  const [viewMode, setViewMode] = useState<'tv' | 'player'>(initial.mode);
  const [prefillRoomCode, setPrefillRoomCode] = useState<string>(initial.roomCode);

  const socket = useGameSocket({
    mode: viewMode,
    initialRoomCode: prefillRoomCode,
  });

  const switchToPlayer = (roomCode?: string) => {
    if (roomCode) {
      setPrefillRoomCode(roomCode);
    }
    setViewMode('player');
  };

  const switchToTv = () => {
    // Clear ?join= from URL when switching back to TV view
    if (window.location.search) {
      window.history.replaceState({}, '', window.location.pathname);
    }
    setViewMode('tv');
  };

  if (viewMode === 'player') {
    return (
      <PlayerView
        initialRoomCode={prefillRoomCode}
        roomState={socket.roomState}
        playerId={socket.playerId}
        status={socket.status}
        errorMessage={socket.errorMessage}
        clockOffsetMs={socket.clockOffsetMs}
        onJoin={socket.joinAsPlayer}
        onSetExpectedPlayers={socket.setExpectedPlayers}
        onSelectMode={socket.selectMode}
        onStartGame={socket.startGame}
        onNextStage={socket.nextStage}
        onReturnToLobby={socket.returnToLobby}
        onSubmitAnswer={socket.submitAnswer}
        onLeave={socket.leavePlayerSession}
        onSwitchToTv={switchToTv}
        onClearError={socket.clearError}
      />
    );
  }

  return (
    <TvView
      roomState={socket.roomState}
      status={socket.status}
      clockOffsetMs={socket.clockOffsetMs}
      onSwitchToPlayer={switchToPlayer}
      onResetGame={socket.resetGameFromTv}
    />
  );
}
