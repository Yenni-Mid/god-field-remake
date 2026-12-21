import { useCallback, useEffect, useRef, useState } from "react";
import type {
  BotSpeed,
  ClientGameAction,
  GameMode,
  PublicGameView,
  RulePreset,
  TeamId
} from "../../engine/types";
import type {
  ChatMessage,
  PublicRoomMember,
  PublicRoomSpectator,
  RoomSettingsInput,
  ScoreboardEntry
} from "../../server/roomManager";

export interface ClientRoomState {
  code: string;
  hostId: string;
  status: "lobby" | "playing" | "finished";
  mode: GameMode;
  preset: RulePreset;
  enableCustomCards: boolean;
  apocalypseTurn: number | null;
  turnTimerSec: number | null;
  botSpeed: BotSpeed;
  members: PublicRoomMember[];
  spectators: PublicRoomSpectator[];
  scoreboard: ScoreboardEntry[];
  chatLog: ChatMessage[];
}

const TOKEN_KEY = "gf_client_token";
const LAST_ROOM_KEY = "gf_last_room_code";

function getOrCreateToken(): string {
  try {
    const existing = window.sessionStorage.getItem(TOKEN_KEY);
    if (existing) return existing;
    const generated = `t_${Math.random().toString(36).slice(2)}_${Date.now().toString(36)}`;
    window.sessionStorage.setItem(TOKEN_KEY, generated);
    return generated;
  } catch {
    return `t_${Math.random().toString(36).slice(2)}`;
  }
}

function saveLastRoom(code: string | null): void {
  try {
    if (code) window.sessionStorage.setItem(LAST_ROOM_KEY, code);
    else window.sessionStorage.removeItem(LAST_ROOM_KEY);
  } catch {
    // Ignore storage error
  }
}

function getLastRoom(): string | null {
  try {
    return window.sessionStorage.getItem(LAST_ROOM_KEY);
  } catch {
    return null;
  }
}

export function useGameSocket() {
  const wsRef = useRef<WebSocket | null>(null);
  const tokenRef = useRef<string>(getOrCreateToken());
  const floatTimersRef = useRef<number[]>([]);
  const [connection, setConnection] = useState<"connecting" | "connected" | "disconnected">(
    "connecting"
  );
  const [selfId, setSelfId] = useState<string | null>(null);
  const [isSpectator, setIsSpectator] = useState(false);
  const [room, setRoom] = useState<ClientRoomState | null>(null);
  const [game, setGame] = useState<PublicGameView | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [floatingChats, setFloatingChats] = useState<ChatMessage[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const url = `${protocol}//${window.location.host}/ws`;
    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnection("connected");
      const lastCode = getLastRoom();
      if (lastCode) {
        ws.send(
          JSON.stringify({
            type: "reconnect_room",
            code: lastCode,
            token: tokenRef.current
          })
        );
      }
    };

    ws.onclose = () => {
      setConnection("disconnected");
    };

    ws.onerror = () => {
      setError("Falha na conexão WebSocket com o servidor.");
    };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(String(event.data));
        if (msg.type === "room_state") {
          setSelfId(msg.selfId);
          setIsSpectator(Boolean(msg.isSpectator));
          setRoom(msg.room);
          setGame(msg.game);
          if (msg.room?.code) {
            saveLastRoom(msg.room.code);
          }
          if (Array.isArray(msg.room?.chatLog)) {
            setChatMessages(msg.room.chatLog as ChatMessage[]);
          }
          setError(null);
        } else if (msg.type === "chat_event" && msg.message) {
          const incoming = msg.message as ChatMessage;
          setChatMessages((prev) => [...prev.slice(-79), incoming]);
          setFloatingChats((prev) => [...prev, incoming]);
          const timer = window.setTimeout(() => {
            setFloatingChats((prev) => prev.filter((item) => item.id !== incoming.id));
            floatTimersRef.current = floatTimersRef.current.filter((id) => id !== timer);
          }, 6800);
          floatTimersRef.current.push(timer);
        } else if (msg.type === "left_room") {
          saveLastRoom(null);
          setRoom(null);
          setGame(null);
          setIsSpectator(false);
          setChatMessages([]);
          setFloatingChats([]);
        } else if (msg.type === "reconnect_failed") {
          saveLastRoom(null);
        } else if (msg.type === "error") {
          setError(msg.message ?? "Erro desconhecido.");
        }
      } catch {
        setError("Resposta inválida do servidor.");
      }
    };

    return () => {
      for (const timer of floatTimersRef.current) {
        window.clearTimeout(timer);
      }
      floatTimersRef.current = [];
      ws.close();
      wsRef.current = null;
    };
  }, []);

  const send = useCallback((payload: unknown) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      setError("Servidor desconectado.");
      return;
    }
    ws.send(JSON.stringify(payload));
  }, []);

  const createRoom = useCallback(
    (name: string, quickBot = false, botCount = 1, settings?: RoomSettingsInput) =>
      send({
        type: "create_room",
        name,
        quickBot,
        botCount,
        token: tokenRef.current,
        mode: settings?.mode ?? "ffa",
        preset: settings?.preset ?? "classic",
        enableCustomCards: settings?.enableCustomCards ?? true,
        apocalypseTurn: settings?.apocalypseTurn === undefined ? 100 : settings.apocalypseTurn,
        turnTimerSec: settings?.turnTimerSec === undefined ? null : settings.turnTimerSec,
        botSpeed: settings?.botSpeed ?? "normal"
      }),
    [send]
  );

  const updateRoomSettings = useCallback(
    (settings: RoomSettingsInput) => send({ type: "update_room_settings", ...settings }),
    [send]
  );

  const joinRoom = useCallback(
    (code: string, name: string) =>
      send({ type: "join_room", code, name, token: tokenRef.current }),
    [send]
  );

  const setTeam = useCallback(
    (targetMemberId: string, team: TeamId) =>
      send({ type: "set_team", targetMemberId, team }),
    [send]
  );

  const addBot = useCallback(() => send({ type: "add_bot" }), [send]);
  const removeBot = useCallback((botId: string) => send({ type: "remove_bot", botId }), [send]);
  const startGame = useCallback(() => send({ type: "start_game" }), [send]);
  const restartGame = useCallback(() => send({ type: "restart_game" }), [send]);
  const returnToLobby = useCallback(() => send({ type: "return_to_lobby" }), [send]);
  const leaveRoom = useCallback(() => send({ type: "leave_room" }), [send]);

  const sendChat = useCallback(
    (text: string) => {
      const clean = text.trim().slice(0, 50);
      if (clean.length === 0) return;
      send({ type: "chat_message", text: clean });
    },
    [send]
  );

  const sendAction = useCallback(
    (action: ClientGameAction) => send({ type: "game_action", action }),
    [send]
  );

  const clearError = useCallback(() => setError(null), []);

  return {
    connection,
    selfId,
    isSpectator,
    room,
    game,
    chatMessages,
    floatingChats,
    error,
    clearError,
    createRoom,
    updateRoomSettings,
    joinRoom,
    setTeam,
    addBot,
    removeBot,
    startGame,
    restartGame,
    returnToLobby,
    leaveRoom,
    sendChat,
    sendAction
  };
}
