import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { WebSocket, WebSocketServer } from "ws";
import { RoomManager, type RoomSettingsInput } from "./roomManager";
import type { ClientGameAction, TeamId } from "../engine/types";

type ClientMessage =
  | {
      type: "create_room";
      name: string;
      quickBot?: boolean;
      botCount?: number;
      token?: string;
      mode?: RoomSettingsInput["mode"];
      preset?: RoomSettingsInput["preset"];
      enableCustomCards?: boolean;
      apocalypseTurn?: number | null;
      turnTimerSec?: number | null;
      botSpeed?: RoomSettingsInput["botSpeed"];
    }
  | {
      type: "update_room_settings";
      mode?: RoomSettingsInput["mode"];
      preset?: RoomSettingsInput["preset"];
      enableCustomCards?: boolean;
      apocalypseTurn?: number | null;
      turnTimerSec?: number | null;
      botSpeed?: RoomSettingsInput["botSpeed"];
    }
  | { type: "join_room"; code: string; name: string; token?: string }
  | { type: "reconnect_room"; code: string; token: string }
  | { type: "set_team"; targetMemberId: string; team: TeamId }
  | { type: "add_bot" }
  | { type: "remove_bot"; botId: string }
  | { type: "start_game" }
  | { type: "restart_game" }
  | { type: "return_to_lobby" }
  | { type: "leave_room" }
  | { type: "chat_message"; text: string }
  | { type: "game_action"; action: ClientGameAction };

export interface GodFieldServerHandle {
  server: http.Server;
  wss: WebSocketServer;
  port: number;
  close: () => Promise<void>;
}

const MIME_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
  ".ico": "image/x-icon"
};

function sendJson(ws: WebSocket | undefined, payload: unknown): void {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

export function createGodFieldServer(options?: {
  port?: number;
  botDelayMs?: number;
  reconnectGraceMs?: number;
  staticDir?: string;
}): Promise<GodFieldServerHandle> {
  const targetPort = options?.port ?? Number(process.env.PORT ?? 3001);
  const defaultDistDir = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "../dist"
  );
  const staticDir = options?.staticDir ?? defaultDistDir;
  const sockets = new Map<string, WebSocket>();
  let clientSeq = 1;

  const manager = new RoomManager({
    botDelayMs: options?.botDelayMs ?? 1400,
    reconnectGraceMs: options?.reconnectGraceMs,
    onBroadcast: (clientId, payload) => {
      sendJson(sockets.get(clientId), payload);
    },
    onChatBroadcast: (clientId, message) => {
      sendJson(sockets.get(clientId), { type: "chat_event", message });
    }
  });

  const server = http.createServer((req, res) => {
    const rawUrl = req.url ?? "/";
    const pathname = rawUrl.split("?")[0];

    if (pathname === "/health") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: true }));
      return;
    }

    if ((req.method === "GET" || req.method === "HEAD") && fs.existsSync(staticDir)) {
      let decodedPath = pathname;
      try {
        decodedPath = decodeURIComponent(pathname);
      } catch {
        res.writeHead(400, { "Content-Type": "text/plain" });
        res.end("Bad request");
        return;
      }

      const relPath = decodedPath === "/" ? "index.html" : decodedPath.replace(/^\/+/, "");
      const candidate = path.resolve(staticDir, relPath);
      const safePrefix = staticDir.endsWith(path.sep) ? staticDir : staticDir + path.sep;
      if (candidate !== staticDir && !candidate.startsWith(safePrefix)) {
        res.writeHead(403, { "Content-Type": "text/plain" });
        res.end("Forbidden");
        return;
      }

      let filePath = candidate;
      const existsAsFile =
        fs.existsSync(filePath) && fs.statSync(filePath).isFile();

      if (!existsAsFile && !path.extname(relPath)) {
        filePath = path.join(staticDir, "index.html");
      }

      if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
        const ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, {
          "Content-Type": MIME_TYPES[ext] ?? "application/octet-stream",
          "Cache-Control": ext === ".html" ? "no-cache" : "public, max-age=3600"
        });
        if (req.method === "HEAD") {
          res.end();
          return;
        }
        fs.createReadStream(filePath).pipe(res);
        return;
      }
    }

    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Not found" }));
  });

  const wss = new WebSocketServer({ server, path: "/ws" });

  wss.on("connection", (ws) => {
    const clientId = `p_${clientSeq++}`;
    sockets.set(clientId, ws);

    ws.on("message", (raw) => {
      let msg: ClientMessage;
      try {
        msg = JSON.parse(raw.toString()) as ClientMessage;
      } catch {
        sendJson(ws, { type: "error", message: "Mensagem JSON inválida." });
        return;
      }

      switch (msg.type) {
        case "create_room": {
          const res = manager.createRoom(
            clientId,
            msg.name ?? "Profeta",
            Boolean(msg.quickBot),
            msg.botCount ?? 1,
            {
              mode: msg.mode,
              preset: msg.preset,
              enableCustomCards:
                typeof msg.enableCustomCards === "boolean" ? msg.enableCustomCards : true,
              apocalypseTurn:
                msg.apocalypseTurn === null || typeof msg.apocalypseTurn === "number"
                  ? msg.apocalypseTurn
                  : 100,
              turnTimerSec:
                msg.turnTimerSec === null || typeof msg.turnTimerSec === "number"
                  ? msg.turnTimerSec
                  : null,
              botSpeed: msg.botSpeed
            },
            typeof msg.token === "string" ? msg.token : undefined
          );
          if (!res.ok) sendJson(ws, { type: "error", message: res.error });
          break;
        }
        case "update_room_settings": {
          const res = manager.updateRoomSettings(clientId, {
            mode: msg.mode,
            preset: msg.preset,
            enableCustomCards:
              typeof msg.enableCustomCards === "boolean" ? msg.enableCustomCards : undefined,
            apocalypseTurn:
              msg.apocalypseTurn === null || typeof msg.apocalypseTurn === "number"
                ? msg.apocalypseTurn
                : undefined,
            turnTimerSec:
              msg.turnTimerSec === null || typeof msg.turnTimerSec === "number"
                ? msg.turnTimerSec
                : undefined,
            botSpeed: msg.botSpeed
          });
          if (!res.ok) sendJson(ws, { type: "error", message: res.error });
          break;
        }
        case "join_room": {
          const res = manager.joinRoom(
            clientId,
            msg.code ?? "",
            msg.name ?? "Profeta",
            typeof msg.token === "string" ? msg.token : undefined
          );
          if (!res.ok) sendJson(ws, { type: "error", message: res.error });
          break;
        }
        case "reconnect_room": {
          const res = manager.reconnectRoom(clientId, msg.code ?? "", msg.token ?? "");
          if (!res.ok) {
            sendJson(ws, { type: "reconnect_failed", message: res.error });
          }
          break;
        }
        case "set_team": {
          const res = manager.setTeam(clientId, msg.targetMemberId, msg.team);
          if (!res.ok) sendJson(ws, { type: "error", message: res.error });
          break;
        }
        case "add_bot": {
          const res = manager.addBot(clientId);
          if (!res.ok) sendJson(ws, { type: "error", message: res.error });
          break;
        }
        case "remove_bot": {
          const res = manager.removeBot(clientId, msg.botId);
          if (!res.ok) sendJson(ws, { type: "error", message: res.error });
          break;
        }
        case "start_game": {
          const res = manager.startGame(clientId);
          if (!res.ok) sendJson(ws, { type: "error", message: res.error });
          break;
        }
        case "restart_game": {
          const res = manager.restartGame(clientId);
          if (!res.ok) sendJson(ws, { type: "error", message: res.error });
          break;
        }
        case "return_to_lobby": {
          const res = manager.returnToLobby(clientId);
          if (!res.ok) sendJson(ws, { type: "error", message: res.error });
          break;
        }
        case "leave_room": {
          manager.leaveRoom(clientId, true);
          sendJson(ws, { type: "left_room" });
          break;
        }
        case "chat_message": {
          const text = typeof msg.text === "string" ? msg.text : "";
          const res = manager.sendChatMessage(clientId, text);
          if (!res.ok && text.trim().length > 0) {
            sendJson(ws, { type: "error", message: res.error });
          }
          break;
        }
        case "game_action": {
          if (!msg.action || typeof msg.action.type !== "string") {
            sendJson(ws, { type: "error", message: "Ação inválida." });
            return;
          }
          const res = manager.handleGameAction(clientId, msg.action);
          if (!res.ok) sendJson(ws, { type: "error", message: res.error });
          break;
        }
        default:
          sendJson(ws, { type: "error", message: "Tipo de mensagem desconhecido." });
      }
    });

    ws.on("close", () => {
      sockets.delete(clientId);
      manager.leaveRoom(clientId, false);
    });
  });

  return new Promise((resolve, reject) => {
    server.on("error", reject);
    server.listen(targetPort, "0.0.0.0", () => {
      const addr = server.address();
      const port = typeof addr === "object" && addr ? addr.port : targetPort;
      resolve({
        server,
        wss,
        port,
        close: () =>
          new Promise<void>((resClose, rejClose) => {
            manager.dispose();
            for (const client of wss.clients) {
              client.close();
            }
            wss.close(() => {
              server.close((err) => {
                if (err) rejClose(err);
                else resClose();
              });
            });
          })
      });
    });
  });
}

const isEntryPoint =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(process.argv[1]).href;

if (isEntryPoint) {
  createGodFieldServer().then((handle) => {
    console.log(`God Field Remake rodando em http://localhost:${handle.port} (WS: /ws)`);
  });
}
