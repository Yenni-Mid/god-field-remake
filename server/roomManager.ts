import { loadFullRegistry, loadOfficialRegistry } from "../cards/index";
import { chooseBotAction } from "../engine/bot";
import { appendLog } from "../engine/deck";
import { applyAction, createGame, getPlayerView } from "../engine/game";
import { defaultRng } from "../engine/rng";
import {
  PRESET_STATS,
  type BotSpeed,
  type CardRegistry,
  type ClientGameAction,
  type GameAction,
  type GameMode,
  type GameState,
  type PlayerInput,
  type PublicGameView,
  type Rng,
  type RulePreset,
  type TeamId
} from "../engine/types";

export interface PublicRoomMember {
  id: string;
  name: string;
  isBot: boolean;
  team: TeamId | null;
  connected: boolean;
}

export interface RoomMember extends PublicRoomMember {
  clientId: string;
  token: string;
}

export interface PublicRoomSpectator {
  id: string;
  name: string;
  connected: boolean;
}

export interface RoomSpectator extends PublicRoomSpectator {
  clientId: string;
  token: string;
}

export interface ScoreboardEntry {
  name: string;
  wins: number;
  gamesPlayed: number;
}

export interface RoomSettingsInput {
  mode?: GameMode;
  preset?: RulePreset;
  enableCustomCards?: boolean;
  apocalypseTurn?: number | null;
  turnTimerSec?: number | null;
  botSpeed?: BotSpeed;
}

const BOT_SPEED_DELAY_MS: Record<
  BotSpeed,
  { defense: number; resolution: number; pray: number }
> = {
  calm: { defense: 1800, resolution: 2900, pray: 1500 },
  normal: { defense: 1250, resolution: 2200, pray: 1100 },
  fast: { defense: 600, resolution: 1100, pray: 550 }
};

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  colorIndex: number;
  text: string;
  timestamp: number;
}

export interface Room {
  code: string;
  hostId: string;
  status: "lobby" | "playing" | "finished";
  mode: GameMode;
  preset: RulePreset;
  enableCustomCards: boolean;
  apocalypseTurn: number | null;
  turnTimerSec: number | null;
  botSpeed: BotSpeed;
  turnDeadlineAt: number | null;
  members: RoomMember[];
  spectators: RoomSpectator[];
  scoreboard: Record<string, ScoreboardEntry>;
  scoredGameId: string | null;
  chatLog: ChatMessage[];
  gameState: GameState | null;
}

export interface RoomStatePayload {
  type: "room_state";
  selfId: string;
  isSpectator: boolean;
  room: {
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
  };
  game: PublicGameView | null;
}

export type BroadcastCallback = (clientId: string, payload: RoomStatePayload) => void;
export type ChatBroadcastCallback = (clientId: string, message: ChatMessage) => void;

const ROOM_CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export class RoomManager {
  private rooms = new Map<string, Room>();
  private clientToRoom = new Map<string, { code: string; playerId: string; isSpectator: boolean }>();
  private botTimers = new Map<string, NodeJS.Timeout>();
  private turnTimers = new Map<string, NodeJS.Timeout>();
  private gcTimers = new Map<string, NodeJS.Timeout>();
  private customRegistryOverride?: CardRegistry;
  private officialRegistry: CardRegistry;
  private fullRegistry: CardRegistry;
  private rng: Rng;
  private botDelayMs: number;
  private reconnectGraceMs: number;
  private onBroadcast: BroadcastCallback;
  private onChatBroadcast?: ChatBroadcastCallback;
  private botSeq = 1;
  private specSeq = 1;
  private chatSeq = 1;

  constructor(options: {
    onBroadcast: BroadcastCallback;
    onChatBroadcast?: ChatBroadcastCallback;
    registry?: CardRegistry;
    rng?: Rng;
    botDelayMs?: number;
    reconnectGraceMs?: number;
  }) {
    this.onBroadcast = options.onBroadcast;
    this.onChatBroadcast = options.onChatBroadcast;
    this.customRegistryOverride = options.registry;
    this.officialRegistry = loadOfficialRegistry();
    this.fullRegistry = loadFullRegistry();
    this.rng = options.rng ?? defaultRng;
    this.botDelayMs = options.botDelayMs ?? 1400;
    this.reconnectGraceMs = options.reconnectGraceMs ?? 120_000;
  }

  private getRoomRegistry(room: Room): CardRegistry {
    if (this.customRegistryOverride) return this.customRegistryOverride;
    return room.enableCustomCards ? this.fullRegistry : this.officialRegistry;
  }

  private generateCode(): string {
    for (let attempt = 0; attempt < 100; attempt++) {
      let code = "";
      for (let i = 0; i < 4; i++) {
        code += ROOM_CODE_CHARS[Math.floor(this.rng() * ROOM_CODE_CHARS.length)];
      }
      if (!this.rooms.has(code)) return code;
    }
    return `R${Date.now().toString(36).slice(-4).toUpperCase()}`;
  }

  private sanitizeName(raw: string): string {
    const trimmed = raw.trim().slice(0, 20);
    return trimmed.length > 0 ? trimmed : "Profeta";
  }

  private clearBotTimer(code: string): void {
    const timer = this.botTimers.get(code);
    if (timer) {
      clearTimeout(timer);
      this.botTimers.delete(code);
    }
  }

  private clearTurnTimer(code: string): void {
    const timer = this.turnTimers.get(code);
    if (timer) {
      clearTimeout(timer);
      this.turnTimers.delete(code);
    }
  }

  private clearGcTimer(code: string): void {
    const timer = this.gcTimers.get(code);
    if (timer) {
      clearTimeout(timer);
      this.gcTimers.delete(code);
    }
  }

  private pickBalancedTeam(room: Room): TeamId {
    const blueCount = room.members.filter((m) => m.team === "blue").length;
    const redCount = room.members.filter((m) => m.team === "red").length;
    return blueCount <= redCount ? "blue" : "red";
  }

  private rebalanceTeams(room: Room): void {
    room.members.forEach((m, idx) => {
      m.team = idx % 2 === 0 ? "blue" : "red";
    });
  }

  private toPublicMembers(room: Room): PublicRoomMember[] {
    return room.members.map((m) => ({
      id: m.id,
      name: m.name,
      isBot: m.isBot,
      team: m.team,
      connected: m.connected
    }));
  }

  private toPublicSpectators(room: Room): PublicRoomSpectator[] {
    return room.spectators.map((s) => ({
      id: s.id,
      name: s.name,
      connected: s.connected
    }));
  }

  private toScoreboardArray(room: Room): ScoreboardEntry[] {
    return Object.values(room.scoreboard).sort(
      (a, b) => b.wins - a.wins || b.gamesPlayed - a.gamesPlayed || a.name.localeCompare(b.name)
    );
  }

  private broadcastRoom(room: Room): void {
    if (room.gameState) {
      room.gameState.turnDeadlineAt = room.turnDeadlineAt;
    }
    const baseRoom = {
      code: room.code,
      hostId: room.hostId,
      status: room.status,
      mode: room.mode,
      preset: room.preset,
      enableCustomCards: room.enableCustomCards,
      apocalypseTurn: room.apocalypseTurn,
      turnTimerSec: room.turnTimerSec,
      botSpeed: room.botSpeed,
      members: this.toPublicMembers(room),
      spectators: this.toPublicSpectators(room),
      scoreboard: this.toScoreboardArray(room),
      chatLog: room.chatLog.map((c) => ({ ...c }))
    };

    for (const member of room.members) {
      if (member.isBot || !member.connected) continue;
      this.onBroadcast(member.clientId, {
        type: "room_state",
        selfId: member.id,
        isSpectator: false,
        room: baseRoom,
        game: room.gameState ? getPlayerView(room.gameState, member.id) : null
      });
    }

    for (const spec of room.spectators) {
      if (!spec.connected) continue;
      this.onBroadcast(spec.clientId, {
        type: "room_state",
        selfId: spec.id,
        isSpectator: true,
        room: baseRoom,
        game: room.gameState ? getPlayerView(room.gameState, "__spectator__") : null
      });
    }
  }

  private getPendingActorId(state: GameState): string | null {
    if (state.phase === "finished") return null;
    if (state.phase === "awaiting_defense" && state.pendingAction) {
      return state.pendingAction.currentDefenderId;
    }
    if (state.phase === "awaiting_trade_buy" && state.pendingTradeBuy) {
      return state.pendingTradeBuy.buyerId;
    }
    return state.currentPlayerId;
  }

  private recordMatchResultIfFinished(room: Room): void {
    if (!room.gameState || room.gameState.phase !== "finished") return;
    room.status = "finished";
    room.turnDeadlineAt = null;
    this.clearTurnTimer(room.code);
    this.clearBotTimer(room.code);

    if (room.scoredGameId === room.gameState.id) return;
    room.scoredGameId = room.gameState.id;

    for (const p of room.gameState.players) {
      if (p.isBoss) continue;
      const existing = room.scoreboard[p.id] ?? { name: p.name, wins: 0, gamesPlayed: 0 };
      existing.name = p.name;
      existing.gamesPlayed += 1;
      const won =
        room.gameState.mode === "ffa"
          ? room.gameState.winnerId === p.id
          : room.gameState.winnerTeam !== null && p.team === room.gameState.winnerTeam;
      if (won) existing.wins += 1;
      room.scoreboard[p.id] = existing;
    }
  }

  private scheduleTurnTimer(room: Room): void {
    this.clearTurnTimer(room.code);
    room.turnDeadlineAt = null;
    if (!room.gameState || room.status !== "playing" || room.turnTimerSec === null) {
      if (room.gameState) room.gameState.turnDeadlineAt = null;
      return;
    }

    const actorId = this.getPendingActorId(room.gameState);
    if (!actorId) return;
    const actor = room.gameState.players.find((p) => p.id === actorId);
    if (!actor || actor.isBot) return;

    const deadline = Date.now() + room.turnTimerSec * 1000;
    room.turnDeadlineAt = deadline;
    room.gameState.turnDeadlineAt = deadline;

    const timer = setTimeout(() => {
      this.turnTimers.delete(room.code);
      if (!room.gameState || room.status !== "playing") return;
      const currentActorId = this.getPendingActorId(room.gameState);
      if (currentActorId !== actorId) return;
      const currentActor = room.gameState.players.find((p) => p.id === currentActorId);
      if (!currentActor || currentActor.isBot) return;

      const roomRegistry = this.getRoomRegistry(room);
      const fallbackAction: GameAction =
        room.gameState.phase === "awaiting_defense"
          ? { type: "defend", playerId: currentActorId, cardUids: [] }
          : room.gameState.phase === "awaiting_trade_buy"
            ? { type: "resolve_trade_buy", playerId: currentActorId, accept: false }
            : { type: "pray", playerId: currentActorId };

      appendLog(
        room.gameState,
        "timeout",
        `Tempo esgotado! Ação automática executada para ${currentActor.name}.`,
        { playerId: currentActorId }
      );
      const result = applyAction(room.gameState, fallbackAction, roomRegistry, this.rng);
      if (result.ok) {
        room.gameState = result.state;
      }
      this.recordMatchResultIfFinished(room);
      this.scheduleTurnTimer(room);
      this.broadcastRoom(room);
      this.scheduleBotStep(room);
    }, room.turnTimerSec * 1000);

    this.turnTimers.set(room.code, timer);
  }

  private scheduleBotStep(room: Room): void {
    this.clearBotTimer(room.code);
    if (!room.gameState || room.status !== "playing") return;

    const actorId = this.getPendingActorId(room.gameState);
    if (!actorId) return;
    const actor = room.gameState.players.find((p) => p.id === actorId);
    if (!actor || !actor.isBot) {
      this.scheduleTurnTimer(room);
      return;
    }

    this.clearTurnTimer(room.code);
    room.turnDeadlineAt = null;
    if (room.gameState) room.gameState.turnDeadlineAt = null;

    if (this.botDelayMs <= 0) {
      let guard = 0;
      const roomRegistry = this.getRoomRegistry(room);
      while (room.gameState && room.status === "playing" && guard < 250) {
        const nextId = this.getPendingActorId(room.gameState);
        if (!nextId) break;
        const nextPlayer = room.gameState.players.find((p) => p.id === nextId);
        if (!nextPlayer || !nextPlayer.isBot) break;
        const action = chooseBotAction(room.gameState, nextPlayer.id, roomRegistry, this.rng);
        const result = applyAction(room.gameState, action, roomRegistry, this.rng);
        if (!result.ok) {
          const fallback = applyAction(
            room.gameState,
            room.gameState.phase === "awaiting_defense"
              ? { type: "defend", playerId: nextPlayer.id, cardUids: [] }
              : room.gameState.phase === "awaiting_trade_buy"
                ? { type: "resolve_trade_buy", playerId: nextPlayer.id, accept: false }
                : { type: "pray", playerId: nextPlayer.id },
            roomRegistry,
            this.rng
          );
          if (!fallback.ok) break;
          room.gameState = fallback.state;
        } else {
          room.gameState = result.state;
        }
        if (room.gameState.phase === "finished") {
          this.recordMatchResultIfFinished(room);
        }
        guard++;
      }
      this.scheduleTurnTimer(room);
      this.broadcastRoom(room);
      return;
    }

    const timing = BOT_SPEED_DELAY_MS[room.botSpeed] ?? BOT_SPEED_DELAY_MS.normal;
    const effectiveDelay =
      room.gameState.phase === "awaiting_defense" || room.gameState.phase === "awaiting_trade_buy"
        ? timing.defense
        : room.gameState.lastResolution?.kind === "pray"
          ? timing.pray
          : room.gameState.lastResolution !== null
            ? timing.resolution
            : timing.defense;

    const timer = setTimeout(() => {
      this.botTimers.delete(room.code);
      if (!room.gameState || room.status !== "playing") return;
      const nextId = this.getPendingActorId(room.gameState);
      if (!nextId) return;
      const nextPlayer = room.gameState.players.find((p) => p.id === nextId);
      if (!nextPlayer || !nextPlayer.isBot) {
        this.scheduleTurnTimer(room);
        this.broadcastRoom(room);
        return;
      }

      const roomRegistry = this.getRoomRegistry(room);
      const action = chooseBotAction(room.gameState, nextPlayer.id, roomRegistry, this.rng);
      const result = applyAction(room.gameState, action, roomRegistry, this.rng);
      if (!result.ok) {
        const fallback = applyAction(
          room.gameState,
          room.gameState.phase === "awaiting_defense"
            ? { type: "defend", playerId: nextPlayer.id, cardUids: [] }
            : room.gameState.phase === "awaiting_trade_buy"
              ? { type: "resolve_trade_buy", playerId: nextPlayer.id, accept: false }
              : { type: "pray", playerId: nextPlayer.id },
          roomRegistry,
          this.rng
        );
        if (!fallback.ok) return;
        room.gameState = fallback.state;
      } else {
        room.gameState = result.state;
      }

      if (room.gameState.phase === "finished") {
        this.recordMatchResultIfFinished(room);
      }
      this.scheduleTurnTimer(room);
      this.broadcastRoom(room);
      this.scheduleBotStep(room);
    }, effectiveDelay);

    this.botTimers.set(room.code, timer);
  }

  createRoom(
    clientId: string,
    name: string,
    quickBot = false,
    botCount = 1,
    settings?: RoomSettingsInput,
    token?: string
  ): { ok: true; room: Room } | { ok: false; error: string } {
    this.leaveRoom(clientId);
    const code = this.generateCode();
    const mode: GameMode = settings?.mode ?? "ffa";
    const preset: RulePreset = settings?.preset ?? "classic";
    const enableCustomCards = settings?.enableCustomCards ?? true;
    const apocalypseTurn =
      settings?.apocalypseTurn === undefined ? 100 : settings.apocalypseTurn;
    const turnTimerSec =
      settings?.turnTimerSec === undefined ? null : settings.turnTimerSec;
    const botSpeed: BotSpeed = settings?.botSpeed ?? "normal";

    const room: Room = {
      code,
      hostId: clientId,
      status: "lobby",
      mode,
      preset,
      enableCustomCards,
      apocalypseTurn,
      turnTimerSec,
      botSpeed,
      turnDeadlineAt: null,
      members: [
        {
          id: clientId,
          clientId,
          token: token || `tok_${clientId}_${Date.now()}`,
          name: this.sanitizeName(name),
          isBot: false,
          team: mode === "ffa" ? null : "blue",
          connected: true
        }
      ],
      spectators: [],
      scoreboard: {},
      scoredGameId: null,
      chatLog: [],
      gameState: null
    };
    this.rooms.set(code, room);
    this.clientToRoom.set(clientId, { code, playerId: clientId, isSpectator: false });

    if (quickBot) {
      const botNames = ["Toud", "Mina", "Kuro", "Rina", "Sora"];
      const desiredBots =
        mode === "boss"
          ? Math.max(0, Math.min(3, Math.floor(botCount)))
          : mode === "teams"
            ? Math.max(1, Math.min(5, Math.floor(botCount || 3)))
            : Math.max(1, Math.min(5, Math.floor(botCount || 1)));
      for (let i = 0; i < desiredBots; i++) {
        const botId = `bot_${this.botSeq++}`;
        room.members.push({
          id: botId,
          clientId: botId,
          token: botId,
          name: botNames[i % botNames.length],
          isBot: true,
          team:
            mode === "boss"
              ? "blue"
              : mode === "teams"
                ? this.pickBalancedTeam(room)
                : null,
          connected: true
        });
      }
      this.startGameInternal(room);
      return { ok: true, room };
    }

    this.broadcastRoom(room);
    return { ok: true, room };
  }

  joinRoom(
    clientId: string,
    codeRaw: string,
    name: string,
    token?: string
  ): { ok: true; room: Room; isSpectator: boolean } | { ok: false; error: string } {
    const code = codeRaw.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room) {
      return { ok: false, error: `Sala "${code}" não encontrada.` };
    }

    this.leaveRoom(clientId);
    this.clearGcTimer(code);

    // Join active/finished match seamlessly as a Spectator
    if (room.status !== "lobby" || room.members.length >= 6) {
      const specId = `spec_${this.specSeq++}`;
      room.spectators.push({
        id: specId,
        clientId,
        token: token || `tok_${specId}_${Date.now()}`,
        name: this.sanitizeName(name),
        connected: true
      });
      this.clientToRoom.set(clientId, { code, playerId: specId, isSpectator: true });
      this.broadcastRoom(room);
      return { ok: true, room, isSpectator: true };
    }

    room.members.push({
      id: clientId,
      clientId,
      token: token || `tok_${clientId}_${Date.now()}`,
      name: this.sanitizeName(name),
      isBot: false,
      team:
        room.mode === "boss"
          ? "blue"
          : room.mode === "teams"
            ? this.pickBalancedTeam(room)
            : null,
      connected: true
    });
    this.clientToRoom.set(clientId, { code, playerId: clientId, isSpectator: false });
    this.broadcastRoom(room);
    return { ok: true, room, isSpectator: false };
  }

  reconnectRoom(
    clientId: string,
    codeRaw: string,
    token: string
  ): { ok: true; room: Room; isSpectator: boolean } | { ok: false; error: string } {
    const code = codeRaw.trim().toUpperCase();
    const room = this.rooms.get(code);
    if (!room || !token) {
      return { ok: false, error: "Sessão anterior não encontrada." };
    }

    const member = room.members.find((m) => !m.isBot && m.token === token);
    if (member) {
      if (member.clientId && member.clientId !== clientId) {
        this.clientToRoom.delete(member.clientId);
      }
      member.clientId = clientId;
      member.connected = true;
      this.clearGcTimer(code);
      this.clientToRoom.set(clientId, { code, playerId: member.id, isSpectator: false });
      this.broadcastRoom(room);
      return { ok: true, room, isSpectator: false };
    }

    const spec = room.spectators.find((s) => s.token === token);
    if (spec) {
      if (spec.clientId && spec.clientId !== clientId) {
        this.clientToRoom.delete(spec.clientId);
      }
      spec.clientId = clientId;
      spec.connected = true;
      this.clearGcTimer(code);
      this.clientToRoom.set(clientId, { code, playerId: spec.id, isSpectator: true });
      this.broadcastRoom(room);
      return { ok: true, room, isSpectator: true };
    }

    return { ok: false, error: "Token de reconexão inválido para esta sala." };
  }

  private getMapping(clientId: string) {
    return this.clientToRoom.get(clientId);
  }

  private getRoomByClient(clientId: string): { room: Room; playerId: string; isSpectator: boolean } | undefined {
    const info = this.getMapping(clientId);
    if (!info) return undefined;
    const room = this.rooms.get(info.code);
    if (!room) return undefined;
    return { room, playerId: info.playerId, isSpectator: info.isSpectator };
  }

  addBot(clientId: string): { ok: true } | { ok: false; error: string } {
    const ctx = this.getRoomByClient(clientId);
    if (!ctx) return { ok: false, error: "Você não está em uma sala." };
    const { room, playerId } = ctx;
    if (room.hostId !== playerId) return { ok: false, error: "Apenas o anfitrião pode adicionar bots." };
    if (room.status !== "lobby") return { ok: false, error: "Não é possível adicionar bots com o jogo em andamento." };
    const maxMembers = room.mode === "boss" ? 4 : 6;
    if (room.members.length >= maxMembers) return { ok: false, error: "A sala está cheia." };

    const botNames = ["Bot Arcano", "Bot Solar", "Bot Abissal", "Bot Gélido", "Bot Rúnico"];
    const name = botNames[room.members.filter((m) => m.isBot).length % botNames.length];
    const botId = `bot_${this.botSeq++}`;
    room.members.push({
      id: botId,
      clientId: botId,
      token: botId,
      name,
      isBot: true,
      team:
        room.mode === "boss"
          ? "blue"
          : room.mode === "teams"
            ? this.pickBalancedTeam(room)
            : null,
      connected: true
    });
    this.broadcastRoom(room);
    return { ok: true };
  }

  removeBot(clientId: string, botId: string): { ok: true } | { ok: false; error: string } {
    const ctx = this.getRoomByClient(clientId);
    if (!ctx) return { ok: false, error: "Você não está em uma sala." };
    const { room, playerId } = ctx;
    if (room.hostId !== playerId) return { ok: false, error: "Apenas o anfitrião pode remover bots." };
    if (room.status !== "lobby") return { ok: false, error: "Não é possível remover bots durante a partida." };

    const idx = room.members.findIndex((m) => m.id === botId && m.isBot);
    if (idx === -1) return { ok: false, error: "Bot não encontrado." };
    room.members.splice(idx, 1);
    this.broadcastRoom(room);
    return { ok: true };
  }

  setTeam(
    clientId: string,
    targetMemberId: string,
    team: TeamId
  ): { ok: true } | { ok: false; error: string } {
    const ctx = this.getRoomByClient(clientId);
    if (!ctx) return { ok: false, error: "Você não está em uma sala." };
    const { room, playerId, isSpectator } = ctx;
    if (isSpectator) return { ok: false, error: "Espectadores não podem escolher time." };
    if (room.status !== "lobby") return { ok: false, error: "Não é possível trocar de equipe durante a partida." };
    if (room.mode !== "teams") return { ok: false, error: "A seleção de equipes só existe no modo Equipes." };
    if (playerId !== targetMemberId && room.hostId !== playerId) {
      return { ok: false, error: "Apenas o anfitrião pode mover outros jogadores." };
    }
    const target = room.members.find((m) => m.id === targetMemberId);
    if (!target) return { ok: false, error: "Jogador não encontrado." };
    target.team = team;
    this.broadcastRoom(room);
    return { ok: true };
  }

  updateRoomSettings(
    clientId: string,
    settings: RoomSettingsInput
  ): { ok: true } | { ok: false; error: string } {
    const ctx = this.getRoomByClient(clientId);
    if (!ctx) return { ok: false, error: "Você não está em uma sala." };
    const { room, playerId } = ctx;
    if (room.hostId !== playerId) {
      return { ok: false, error: "Apenas o anfitrião pode alterar as regras da sala." };
    }
    const onlyBotSpeed =
      settings.botSpeed !== undefined &&
      settings.mode === undefined &&
      settings.preset === undefined &&
      settings.enableCustomCards === undefined &&
      settings.apocalypseTurn === undefined &&
      settings.turnTimerSec === undefined;
    if (room.status !== "lobby" && !onlyBotSpeed) {
      return { ok: false, error: "Não é possível alterar regras durante a partida." };
    }
    if (settings.botSpeed === "calm" || settings.botSpeed === "normal" || settings.botSpeed === "fast") {
      room.botSpeed = settings.botSpeed;
      if (room.status !== "lobby") {
        this.broadcastRoom(room);
        return { ok: true };
      }
    }
    if (settings.mode && (settings.mode === "ffa" || settings.mode === "teams" || settings.mode === "boss")) {
      room.mode = settings.mode;
      if (room.mode === "ffa") {
        for (const m of room.members) m.team = null;
      } else if (room.mode === "boss") {
        for (const m of room.members) m.team = "blue";
      } else {
        this.rebalanceTeams(room);
      }
    }
    if (
      settings.preset &&
      (settings.preset === "classic" || settings.preset === "blitz" || settings.preset === "marathon")
    ) {
      room.preset = settings.preset;
    }
    if (typeof settings.enableCustomCards === "boolean") {
      room.enableCustomCards = settings.enableCustomCards;
    }
    if (settings.apocalypseTurn === null) {
      room.apocalypseTurn = null;
    } else if (
      typeof settings.apocalypseTurn === "number" &&
      Number.isInteger(settings.apocalypseTurn) &&
      settings.apocalypseTurn >= 1
    ) {
      room.apocalypseTurn = settings.apocalypseTurn;
    }
    if (settings.turnTimerSec === null) {
      room.turnTimerSec = null;
    } else if (
      typeof settings.turnTimerSec === "number" &&
      Number.isInteger(settings.turnTimerSec) &&
      settings.turnTimerSec >= 5 &&
      settings.turnTimerSec <= 120
    ) {
      room.turnTimerSec = settings.turnTimerSec;
    }
    this.broadcastRoom(room);
    return { ok: true };
  }

  private startGameInternal(room: Room): void {
    this.clearBotTimer(room.code);
    this.clearTurnTimer(room.code);

    const presetStats = PRESET_STATS[room.preset];
    let inputs: PlayerInput[];

    if (room.mode === "boss") {
      inputs = room.members.map((m) => ({
        id: m.id,
        name: m.name,
        isBot: m.isBot,
        team: "blue"
      }));
      inputs.push({
        id: "boss_1",
        name: "Deus do Caos",
        isBot: true,
        isBoss: true,
        team: "red",
        startingHpOverride: 90 + room.members.length * 35,
        startingMpOverride: 24,
        startingYenOverride: 40
      });
    } else {
      if (room.mode === "teams") {
        const hasBlue = room.members.some((m) => m.team === "blue");
        const hasRed = room.members.some((m) => m.team === "red");
        if (!hasBlue || !hasRed) {
          this.rebalanceTeams(room);
        }
      }
      inputs = room.members.map((m) => ({
        id: m.id,
        name: m.name,
        isBot: m.isBot,
        team: room.mode === "teams" ? m.team : null
      }));
    }

    const roomRegistry = this.getRoomRegistry(room);
    room.scoredGameId = null;
    room.gameState = createGame(inputs, roomRegistry, this.rng, {
      gameId: `game_${room.code}_${Date.now()}`,
      mode: room.mode,
      apocalypseTurn: room.apocalypseTurn,
      customCardsEnabled: room.enableCustomCards,
      startingHp: presetStats.hp,
      startingMp: presetStats.mp,
      startingYen: presetStats.yen,
      turnTimerSec: room.turnTimerSec
    });
    room.status = "playing";
    this.scheduleTurnTimer(room);
    this.broadcastRoom(room);
    this.scheduleBotStep(room);
  }

  startGame(clientId: string): { ok: true } | { ok: false; error: string } {
    const ctx = this.getRoomByClient(clientId);
    if (!ctx) return { ok: false, error: "Você não está em uma sala." };
    const { room, playerId } = ctx;
    if (room.hostId !== playerId) return { ok: false, error: "Apenas o anfitrião pode iniciar a partida." };
    if (room.mode !== "boss" && room.members.length < 2) {
      return { ok: false, error: "Adicione pelo menos mais 1 jogador ou Bot para iniciar." };
    }
    this.startGameInternal(room);
    return { ok: true };
  }

  restartGame(clientId: string): { ok: true } | { ok: false; error: string } {
    const ctx = this.getRoomByClient(clientId);
    if (!ctx) return { ok: false, error: "Você não está em uma sala." };
    const { room, playerId } = ctx;
    if (room.hostId !== playerId) return { ok: false, error: "Apenas o anfitrião pode reiniciar a partida." };
    this.startGameInternal(room);
    return { ok: true };
  }

  returnToLobby(clientId: string): { ok: true } | { ok: false; error: string } {
    const ctx = this.getRoomByClient(clientId);
    if (!ctx) return { ok: false, error: "Você não está em uma sala." };
    const { room, playerId } = ctx;
    if (room.hostId !== playerId) {
      return { ok: false, error: "Apenas o anfitrião pode voltar ao lobby." };
    }
    this.clearBotTimer(room.code);
    this.clearTurnTimer(room.code);
    room.status = "lobby";
    room.gameState = null;
    room.turnDeadlineAt = null;
    room.scoredGameId = null;

    // Promote connected spectators into the lobby (up to 6 players / 4 in boss mode)
    const maxMembers = room.mode === "boss" ? 4 : 6;
    const remainingSpectators: RoomSpectator[] = [];
    for (const spec of room.spectators) {
      if (spec.connected && room.members.length < maxMembers) {
        room.members.push({
          id: spec.clientId,
          clientId: spec.clientId,
          token: spec.token,
          name: spec.name,
          isBot: false,
          team:
            room.mode === "boss"
              ? "blue"
              : room.mode === "teams"
                ? this.pickBalancedTeam(room)
                : null,
          connected: true
        });
        this.clientToRoom.set(spec.clientId, {
          code: room.code,
          playerId: spec.clientId,
          isSpectator: false
        });
      } else {
        remainingSpectators.push(spec);
      }
    }
    room.spectators = remainingSpectators;
    this.broadcastRoom(room);
    return { ok: true };
  }

  handleGameAction(
    clientId: string,
    rawAction: ClientGameAction
  ): { ok: true } | { ok: false; error: string } {
    const ctx = this.getRoomByClient(clientId);
    if (!ctx || !ctx.room.gameState) return { ok: false, error: "Nenhuma partida ativa." };
    if (ctx.isSpectator) return { ok: false, error: "Espectadores não podem jogar cartas." };
    const { room, playerId } = ctx;
    if (room.status !== "playing") return { ok: false, error: "A partida não está em andamento." };

    const action = { ...rawAction, playerId } as GameAction;
    const result = applyAction(room.gameState!, action, this.getRoomRegistry(room), this.rng);
    if (!result.ok) {
      return result;
    }

    room.gameState = result.state;
    if (room.gameState.phase === "finished") {
      this.recordMatchResultIfFinished(room);
    } else {
      this.scheduleTurnTimer(room);
    }
    this.broadcastRoom(room);
    this.scheduleBotStep(room);
    return { ok: true };
  }

  sendChatMessage(
    clientId: string,
    rawText: string
  ): { ok: true; message: ChatMessage } | { ok: false; error: string } {
    const ctx = this.getRoomByClient(clientId);
    if (!ctx) {
      return { ok: false, error: "Você não está em uma sala." };
    }
    const { room, playerId, isSpectator } = ctx;
    const text = rawText.replace(/\r?\n/g, " ").trim().slice(0, 50);
    if (text.length === 0) {
      return { ok: false, error: "Mensagem vazia." };
    }

    let senderName = "Espectador";
    let colorIndex = 0;
    if (isSpectator) {
      const spec = room.spectators.find((s) => s.id === playerId);
      if (!spec) return { ok: false, error: "Espectador não encontrado na sala." };
      senderName = `${spec.name} (Espec.)`;
      colorIndex = 5;
    } else {
      const memberIdx = room.members.findIndex((m) => m.id === playerId);
      const member = memberIdx >= 0 ? room.members[memberIdx] : undefined;
      if (!member) return { ok: false, error: "Jogador não encontrado na sala." };
      senderName = member.name;
      colorIndex = Math.max(0, memberIdx);
    }

    const message: ChatMessage = {
      id: `chat_${this.chatSeq++}`,
      senderId: playerId,
      senderName,
      colorIndex,
      text,
      timestamp: Date.now()
    };
    room.chatLog.push(message);
    if (room.chatLog.length > 80) {
      room.chatLog.splice(0, room.chatLog.length - 80);
    }

    if (this.onChatBroadcast) {
      for (const m of room.members) {
        if (m.isBot || !m.connected) continue;
        this.onChatBroadcast(m.clientId, message);
      }
      for (const s of room.spectators) {
        if (!s.connected) continue;
        this.onChatBroadcast(s.clientId, message);
      }
    }

    return { ok: true, message };
  }

  leaveRoom(clientId: string, intentional = false): void {
    const info = this.clientToRoom.get(clientId);
    if (!info) return;
    this.clientToRoom.delete(clientId);

    const room = this.rooms.get(info.code);
    if (!room) return;

    if (info.isSpectator) {
      if (intentional || room.status === "lobby") {
        room.spectators = room.spectators.filter((s) => s.id !== info.playerId);
      } else {
        const spec = room.spectators.find((s) => s.id === info.playerId);
        if (spec) spec.connected = false;
      }
    } else {
      const member = room.members.find((m) => m.id === info.playerId);
      if (room.status === "lobby") {
        room.members = room.members.filter((m) => m.id !== info.playerId);
      } else if (member) {
        member.connected = false;
      }
    }

    const connectedHumans = room.members.filter((m) => !m.isBot && m.connected);
    const connectedSpecs = room.spectators.filter((s) => s.connected);

    if (connectedHumans.length === 0 && connectedSpecs.length === 0) {
      if (intentional || room.status === "lobby" || this.reconnectGraceMs <= 0) {
        this.clearBotTimer(room.code);
        this.clearTurnTimer(room.code);
        this.clearGcTimer(room.code);
        this.rooms.delete(room.code);
      } else if (!this.gcTimers.has(room.code)) {
        const gc = setTimeout(() => {
          this.gcTimers.delete(room.code);
          this.clearBotTimer(room.code);
          this.clearTurnTimer(room.code);
          this.rooms.delete(room.code);
        }, this.reconnectGraceMs);
        this.gcTimers.set(room.code, gc);
      }
      return;
    }

    if (connectedHumans.length > 0 && !connectedHumans.some((m) => m.id === room.hostId)) {
      room.hostId = connectedHumans[0].id;
    }
    this.broadcastRoom(room);
  }

  getMemberRoom(clientId: string): Room | undefined {
    return this.getRoomByClient(clientId)?.room;
  }

  dispose(): void {
    for (const code of this.botTimers.keys()) this.clearBotTimer(code);
    for (const code of this.turnTimers.keys()) this.clearTurnTimer(code);
    for (const code of this.gcTimers.keys()) this.clearGcTimer(code);
    this.rooms.clear();
    this.clientToRoom.clear();
  }
}
