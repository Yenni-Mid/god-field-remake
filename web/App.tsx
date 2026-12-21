import { useMemo, useState } from "react";
import { loadFullRegistry } from "../cards/index";
import type { BgmTheme } from "./utils/bgm";
import { useGameSocket } from "./hooks/useGameSocket";
import { LobbyScreen } from "./components/LobbyScreen";
import { GameBoard } from "./components/GameBoard";
import { BibleView } from "./components/RulesModal";

export function App() {
  const registry = useMemo(() => loadFullRegistry(), []);
  const socket = useGameSocket();
  const [showBible, setShowBible] = useState(false);

  const bibleContent = <BibleView registry={registry} />;
  const openBible = () => setShowBible(true);
  const closeBible = () => setShowBible(false);

  const inActiveMatch =
    Boolean(socket.room && socket.game && socket.selfId && socket.room.status !== "lobby");

  const bgmTheme: BgmTheme = useMemo(() => {
    if (!inActiveMatch || !socket.game) return "lobby";
    const apocOn =
      socket.game.apocalypseTurn !== null &&
      socket.game.turnNumber >= socket.game.apocalypseTurn;
    const bossEnraged = socket.game.players.some(
      (p) => p.isBoss && p.alive && p.bossPhase === 2
    );
    return apocOn || bossEnraged ? "apocalypse" : "battle";
  }, [inActiveMatch, socket.game]);

  return (
    <>
      {socket.error && (
        <div className="gf-error-toast" role="alert">
          <span>{socket.error}</span>
          <button type="button" onClick={socket.clearError} aria-label="Fechar aviso">
            ✕
          </button>
        </div>
      )}

      {!inActiveMatch ? (
        <LobbyScreen
          connection={socket.connection}
          selfId={socket.selfId}
          room={socket.room}
          bgmTheme={bgmTheme}
          onCreateRoom={socket.createRoom}
          onUpdateRoomSettings={socket.updateRoomSettings}
          onSetTeam={socket.setTeam}
          onJoinRoom={socket.joinRoom}
          onAddBot={socket.addBot}
          onRemoveBot={socket.removeBot}
          onStartGame={socket.startGame}
          onLeaveRoom={socket.leaveRoom}
          isBibleOpen={showBible}
          onOpenBible={openBible}
          onCloseBible={closeBible}
          bibleContent={bibleContent}
          chatMessages={socket.chatMessages}
          floatingChats={socket.floatingChats}
          onSendChat={socket.sendChat}
        />
      ) : (
        <GameBoard
          room={socket.room!}
          game={socket.game!}
          selfId={socket.selfId!}
          isSpectator={socket.isSpectator}
          bgmTheme={bgmTheme}
          registry={registry}
          onAction={socket.sendAction}
          onUpdateRoomSettings={socket.updateRoomSettings}
          onRestart={socket.restartGame}
          onReturnToLobby={socket.returnToLobby}
          onLeave={socket.leaveRoom}
          isBibleOpen={showBible}
          onOpenBible={openBible}
          onCloseBible={closeBible}
          bibleContent={bibleContent}
          chatMessages={socket.chatMessages}
          floatingChats={socket.floatingChats}
          onSendChat={socket.sendChat}
        />
      )}
    </>
  );
}
