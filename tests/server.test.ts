import { afterEach, describe, expect, it } from "vitest";
import { WebSocket } from "ws";
import { createGodFieldServer, type GodFieldServerHandle } from "../server/index";
import type { RoomStatePayload } from "../server/roomManager";

function connectClient(port: number): Promise<{
  ws: WebSocket;
  nextMessage: () => Promise<any>;
  send: (msg: unknown) => void;
}> {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`);
    const queue: any[] = [];
    const waiters: ((msg: any) => void)[] = [];

    ws.on("message", (raw) => {
      const parsed = JSON.parse(raw.toString());
      const waiter = waiters.shift();
      if (waiter) waiter(parsed);
      else queue.push(parsed);
    });

    ws.on("open", () => {
      resolve({
        ws,
        send: (msg: unknown) => ws.send(JSON.stringify(msg)),
        nextMessage: () =>
          queue.length > 0
            ? Promise.resolve(queue.shift())
            : new Promise((res) => waiters.push(res))
      });
    });

    ws.on("error", reject);
  });
}

describe("WebSocket server room and game flow", () => {
  let handle: GodFieldServerHandle | null = null;

  afterEach(async () => {
    if (handle) {
      await handle.close();
      handle = null;
    }
  });

  it("creates a room, joins via code, starts match, plays pray action, and sanitizes views", async () => {
    handle = await createGodFieldServer({ port: 0, botDelayMs: 0 });
    const c1 = await connectClient(handle.port);
    const c2 = await connectClient(handle.port);

    c1.send({ type: "create_room", name: "Alice", token: "tok_alice" });
    const created: RoomStatePayload = await c1.nextMessage();
    expect(created.type).toBe("room_state");
    expect(created.room.members).toHaveLength(1);
    expect(created.room.botSpeed).toBe("normal");
    const code = created.room.code;

    c2.send({ type: "join_room", code, name: "Bob", token: "tok_bob" });
    const [c1Joined, c2Joined]: RoomStatePayload[] = await Promise.all([
      c1.nextMessage(),
      c2.nextMessage()
    ]);
    expect(c1Joined.room.members).toHaveLength(2);
    expect(c2Joined.room.members).toHaveLength(2);

    c1.send({ type: "start_game" });
    const [c1Start, c2Start]: RoomStatePayload[] = await Promise.all([
      c1.nextMessage(),
      c2.nextMessage()
    ]);

    expect(c1Start.room.status).toBe("playing");
    expect(c1Start.game?.players.find((p) => p.id === c1Start.selfId)?.hand).toHaveLength(9);
    expect(c1Start.game?.players.find((p) => p.id === c2Start.selfId)?.hand).toBeUndefined();
    expect(c2Start.game?.players.find((p) => p.id === c2Start.selfId)?.hand).toHaveLength(9);
    expect(c2Start.game?.players.find((p) => p.id === c1Start.selfId)?.hand).toBeUndefined();

    // First player prays
    c1.send({ type: "game_action", action: { type: "pray" } });
    const [c1After, c2After]: RoomStatePayload[] = await Promise.all([
      c1.nextMessage(),
      c2.nextMessage()
    ]);
    expect(c1After.game?.turnNumber).toBe(2);
    expect(c1After.game?.currentPlayerId).toBe(c2Start.selfId);
    expect(c2After.game?.players.find((p) => p.id === c1Start.selfId)?.handCount).toBe(10);

    // Oracle chat broadcast & 50-char truncation
    c1.send({ type: "chat_message", text: "Olá profetas!" });
    const [c1Chat, c2Chat] = await Promise.all([c1.nextMessage(), c2.nextMessage()]);
    expect(c1Chat.type).toBe("chat_event");
    expect(c1Chat.message.senderName).toBe("Alice");
    expect(c1Chat.message.text).toBe("Olá profetas!");
    expect(c2Chat.type).toBe("chat_event");
    expect(c2Chat.message.text).toBe("Olá profetas!");

    const overlong = "A".repeat(72);
    c2.send({ type: "chat_message", text: overlong });
    const [c1Long, c2Long] = await Promise.all([c1.nextMessage(), c2.nextMessage()]);
    expect(c1Long.message.text).toHaveLength(50);
    expect(c2Long.message.text).toHaveLength(50);
    expect(c1Long.message.senderName).toBe("Bob");

    c1.ws.close();
    c2.ws.close();
  });

  it("supports Blitz/Teams settings, Spectator join, Reconnect token, and Return to Lobby promotion", async () => {
    handle = await createGodFieldServer({ port: 0, botDelayMs: 0, reconnectGraceMs: 5000 });
    const c1 = await connectClient(handle.port);
    const c2 = await connectClient(handle.port);

    c1.send({
      type: "create_room",
      name: "Host",
      token: "tok_h",
      mode: "teams",
      preset: "blitz",
      turnTimerSec: 30,
      botSpeed: "calm"
    });
    const r1: RoomStatePayload = await c1.nextMessage();
    expect(r1.room.mode).toBe("teams");
    expect(r1.room.preset).toBe("blitz");
    expect(r1.room.turnTimerSec).toBe(30);
    expect(r1.room.botSpeed).toBe("calm");
    const code = r1.room.code;

    c2.send({ type: "join_room", code, name: "Ally", token: "tok_a" });
    await Promise.all([c1.nextMessage(), c2.nextMessage()]);

    c1.send({ type: "start_game" });
    const [s1, s2]: RoomStatePayload[] = await Promise.all([
      c1.nextMessage(),
      c2.nextMessage()
    ]);
    expect(s1.game?.players[0].hp).toBe(20); // Blitz preset!
    expect(s1.game?.mode).toBe("teams");
    expect(s1.game?.turnDeadlineAt).toBeTruthy();

    // Third player joins mid-match -> automatically becomes Spectator!
    const c3 = await connectClient(handle.port);
    c3.send({ type: "join_room", code, name: "Viewer", token: "tok_v" });
    const [, , specJoin]: RoomStatePayload[] = await Promise.all([
      c1.nextMessage(),
      c2.nextMessage(),
      c3.nextMessage()
    ]);
    expect(specJoin.isSpectator).toBe(true);
    expect(specJoin.room.spectators).toHaveLength(1);
    expect(specJoin.game?.players.every((p) => p.hand === undefined)).toBe(true);

    // Host disconnects and reconnects with same token -> restores hand!
    const hostHandLen = s1.game?.players.find((p) => p.id === s1.selfId)?.hand?.length;
    c1.ws.close();
    await Promise.all([c2.nextMessage(), c3.nextMessage()]);

    const c1Back = await connectClient(handle.port);
    c1Back.send({ type: "reconnect_room", code, token: "tok_h" });
    const [reconnected]: RoomStatePayload[] = await Promise.all([
      c1Back.nextMessage(),
      c2.nextMessage(),
      c3.nextMessage()
    ]);
    expect(reconnected.selfId).toBe(s1.selfId);
    expect(reconnected.game?.players.find((p) => p.id === s1.selfId)?.hand).toHaveLength(
      hostHandLen!
    );

    // Host transferred to connected Ally (c2) while Host (c1) was offline; c2 can update botSpeed mid-match!
    expect(reconnected.room.hostId).toBe(s2.selfId);
    c2.send({ type: "update_room_settings", botSpeed: "fast" });
    const [speed1, speed2, speed3]: RoomStatePayload[] = await Promise.all([
      c1Back.nextMessage(),
      c2.nextMessage(),
      c3.nextMessage()
    ]);
    expect(speed1.room.botSpeed).toBe("fast");
    expect(speed2.room.botSpeed).toBe("fast");
    expect(speed3.room.botSpeed).toBe("fast");

    // c2 returns everyone to lobby!
    c2.send({ type: "return_to_lobby" });
    const [lobby1]: RoomStatePayload[] = await Promise.all([
      c1Back.nextMessage(),
      c2.nextMessage(),
      c3.nextMessage()
    ]);
    expect(lobby1.room.status).toBe("lobby");
    expect(lobby1.room.members).toHaveLength(3);
    expect(lobby1.room.spectators).toHaveLength(0);

    // /health check & path-traversal safety
    const health = await fetch(`http://127.0.0.1:${handle.port}/health`);
    expect(health.status).toBe(200);
    const traversal = await fetch(`http://127.0.0.1:${handle.port}/../package.json`);
    expect([400, 403, 404]).toContain(traversal.status);

    c1Back.ws.close();
    c2.ws.close();
    c3.ws.close();
  });
});
