import { useState, type ReactNode } from "react";
import { CUSTOM_CARD_COUNT } from "../../cards/index";
import type { BotSpeed, GameMode, RulePreset, TeamId } from "../../engine/types";
import type { ChatMessage, RoomSettingsInput } from "../../server/roomManager";
import type { BgmTheme } from "../utils/bgm";
import type { ClientRoomState } from "../hooks/useGameSocket";
import { GodFieldChrome } from "./GodFieldChrome";

type LobbyStep = "title" | "modes" | "training_setup" | "join_code";

interface LobbyScreenProps {
  connection: "connecting" | "connected" | "disconnected";
  selfId: string | null;
  room: ClientRoomState | null;
  bgmTheme: BgmTheme;
  onCreateRoom: (
    name: string,
    quickBot?: boolean,
    botCount?: number,
    settings?: RoomSettingsInput
  ) => void;
  onUpdateRoomSettings: (settings: RoomSettingsInput) => void;
  onSetTeam: (targetMemberId: string, team: TeamId) => void;
  onJoinRoom: (code: string, name: string) => void;
  onAddBot: () => void;
  onRemoveBot: (botId: string) => void;
  onStartGame: () => void;
  onLeaveRoom: () => void;
  isBibleOpen: boolean;
  onOpenBible: () => void;
  onCloseBible: () => void;
  bibleContent: ReactNode;
  chatMessages: ChatMessage[];
  floatingChats: ChatMessage[];
  onSendChat: (text: string) => void;
}

const MODE_OPTIONS: { key: GameMode; icon: string; label: string; desc: string }[] = [
  { key: "ffa", icon: "⚔", label: "Livre (FFA)", desc: "Todos contra todos" },
  { key: "teams", icon: "🛡", label: "Equipes (2v2)", desc: "Azul vs Vermelho" },
  { key: "boss", icon: "👑", label: "Boss Raid", desc: "Todos vs Deus do Caos" }
];

const PRESET_OPTIONS: { key: RulePreset; label: string }[] = [
  { key: "classic", label: "Clássico 40" },
  { key: "blitz", label: "Blitz 20" },
  { key: "marathon", label: "Maratona 80" }
];

const TIMER_OPTIONS: { value: number | null; label: string }[] = [
  { value: null, label: "Livre" },
  { value: 15, label: "15s" },
  { value: 30, label: "30s" }
];

const APOC_OPTIONS: { value: number | null; label: string }[] = [
  { value: 100, label: "G.F.100" },
  { value: 50, label: "G.F.50" },
  { value: 20, label: "G.F.20" },
  { value: null, label: "Off" }
];

const SPEED_OPTIONS: { key: BotSpeed; label: string }[] = [
  { key: "calm", label: "🐢 Calmo" },
  { key: "normal", label: "▶ Normal" },
  { key: "fast", label: "⚡ Rápido" }
];

export function LobbyScreen({
  connection,
  selfId,
  room,
  bgmTheme,
  onCreateRoom,
  onUpdateRoomSettings,
  onSetTeam,
  onJoinRoom,
  onAddBot,
  onRemoveBot,
  onStartGame,
  onLeaveRoom,
  isBibleOpen,
  onOpenBible,
  onCloseBible,
  bibleContent,
  chatMessages,
  floatingChats,
  onSendChat
}: LobbyScreenProps) {
  const [step, setStep] = useState<LobbyStep>("title");
  const [name, setName] = useState("Profeta");
  const [traineeTotal, setTraineeTotal] = useState(2);
  const [bossAllies, setBossAllies] = useState(2);
  const [mode, setMode] = useState<GameMode>("ffa");
  const [preset, setPreset] = useState<RulePreset>("classic");
  const [enableCustomCards, setEnableCustomCards] = useState(true);
  const [apocalypseTurn, setApocalypseTurn] = useState<number | null>(100);
  const [turnTimerSec, setTurnTimerSec] = useState<number | null>(null);
  const [botSpeed, setBotSpeed] = useState<BotSpeed>("normal");
  const [joinCode, setJoinCode] = useState("");
  const [copied, setCopied] = useState(false);

  const connected = connection === "connected";
  const isHost = room !== null && room.hostId === selfId;
  const cleanName = name.trim() || "Profeta";

  const copyCode = async () => {
    if (!room) return;
    try {
      await navigator.clipboard.writeText(room.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard unavailable
    }
  };

  // Active private room lobby
  if (room) {
    const canStart = room.mode === "boss" ? room.members.length >= 1 : room.members.length >= 2;
    const maxMembers = room.mode === "boss" ? 4 : 6;
    const onlineSpecs = room.spectators.filter((s) => s.connected).length;

    return (
      <GodFieldChrome
        modeLabel="Batalha Privada"
        bgmTheme={bgmTheme}
        playerName={cleanName}
        showBack
        onBack={() => {
          onLeaveRoom();
          setStep("modes");
        }}
        isBibleOpen={isBibleOpen}
        onOpenBible={onOpenBible}
        onCloseBible={onCloseBible}
        bibleContent={bibleContent}
        showOracle
        chatMessages={chatMessages}
        floatingChats={floatingChats}
        onSendChat={onSendChat}
      >
        <div className="gf-lobby-bg">
          <div className="gf-setup-panel lobby-room">
            <div className="gf-panel-header">
              <div className="gf-panel-title-wrap">
                <h2 className="gf-panel-title">Sala: {room.code}</h2>
                {onlineSpecs > 0 && (
                  <span className="gf-spectator-pill">👁 {onlineSpecs} espec.</span>
                )}
              </div>
              <div className="gf-panel-header-actions">
                <button type="button" className="gf-btn" onClick={copyCode}>
                  {copied ? "Código Copiado!" : "Copiar Código"}
                </button>
                {isHost && (
                  <button
                    type="button"
                    className="gf-btn gf-btn-primary"
                    disabled={room.members.length >= maxMembers}
                    onClick={onAddBot}
                  >
                    + Adicionar Bot
                  </button>
                )}
              </div>
            </div>

            {room.scoreboard.length > 0 && (
              <div className="gf-scoreboard-strip" style={{ marginBottom: 10 }}>
                <strong>Placar:</strong>
                {room.scoreboard.slice(0, 5).map((entry) => (
                  <span key={entry.name} className="gf-score-chip">
                    {entry.name}: {entry.wins}V / {entry.gamesPlayed}J
                  </span>
                ))}
              </div>
            )}

            <div className="gf-lobby-cols">
              <div className="gf-setup-card members-col">
                <div className="gf-card-heading">
                  <span>Profetas na Sala</span>
                  <span className="gf-count-tag">
                    {room.members.length}/{maxMembers}
                  </span>
                </div>
                <div className="gf-lobby-member-list">
                  {room.members.map((m) => (
                    <div key={m.id} className="gf-room-member">
                      <span
                        className="gf-member-name"
                        style={{ color: m.id === selfId ? "var(--gf-self)" : "var(--gf-opp-1)" }}
                      >
                        {m.name} {m.id === room.hostId ? "★" : ""} {m.isBot ? "(CPU)" : ""}
                        {m.id === selfId ? " (você)" : ""}
                        {!m.connected ? " [off]" : ""}
                      </span>
                      <div className="gf-member-actions">
                        {room.mode === "teams" && (
                          <div className="gf-team-picker">
                            <button
                              type="button"
                              disabled={!(isHost || m.id === selfId)}
                              className={`gf-team-toggle blue ${m.team === "blue" ? "active" : ""}`}
                              onClick={() => onSetTeam(m.id, "blue")}
                            >
                              Azul
                            </button>
                            <button
                              type="button"
                              disabled={!(isHost || m.id === selfId)}
                              className={`gf-team-toggle red ${m.team === "red" ? "active" : ""}`}
                              onClick={() => onSetTeam(m.id, "red")}
                            >
                              Verm.
                            </button>
                          </div>
                        )}
                        {room.mode === "boss" && (
                          <span className="gf-team-badge blue">Herói</span>
                        )}
                        {isHost && m.isBot && (
                          <button
                            type="button"
                            className="gf-btn-mini-danger"
                            onClick={() => onRemoveBot(m.id)}
                            title="Remover Bot"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="gf-setup-card rules-col">
                <div className="gf-card-heading">
                  <span>Opções da Partida</span>
                  {!isHost && <span className="gf-host-hint">Somente anfitrião</span>}
                </div>

                <div className="gf-opt-row">
                  <span className="gf-opt-lbl">Modo</span>
                  <div className="gf-seg-group">
                    {MODE_OPTIONS.map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        disabled={!isHost}
                        className={`gf-seg-btn ${room.mode === opt.key ? "active" : ""}`}
                        onClick={() => onUpdateRoomSettings({ mode: opt.key })}
                      >
                        {opt.icon} {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="gf-opt-row">
                  <span className="gf-opt-lbl">Vida Inicial</span>
                  <div className="gf-seg-group">
                    {PRESET_OPTIONS.map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        disabled={!isHost}
                        className={`gf-seg-btn ${room.preset === opt.key ? "active" : ""}`}
                        onClick={() => onUpdateRoomSettings({ preset: opt.key })}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="gf-opt-row">
                  <span className="gf-opt-lbl">Ritmo da CPU</span>
                  <div className="gf-seg-group">
                    {SPEED_OPTIONS.map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        disabled={!isHost}
                        className={`gf-seg-btn ${room.botSpeed === opt.key ? "active" : ""}`}
                        onClick={() => onUpdateRoomSettings({ botSpeed: opt.key })}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="gf-opt-row">
                  <span className="gf-opt-lbl">Tempo/Turno</span>
                  <div className="gf-seg-group">
                    {TIMER_OPTIONS.map((opt) => (
                      <button
                        key={String(opt.value)}
                        type="button"
                        disabled={!isHost}
                        className={`gf-seg-btn ${room.turnTimerSec === opt.value ? "active" : ""}`}
                        onClick={() => onUpdateRoomSettings({ turnTimerSec: opt.value })}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="gf-opt-row">
                  <span className="gf-opt-lbl">Apocalipse</span>
                  <div className="gf-seg-group">
                    {APOC_OPTIONS.map((opt) => (
                      <button
                        key={String(opt.value)}
                        type="button"
                        disabled={!isHost}
                        className={`gf-seg-btn ${
                          room.apocalypseTurn === opt.value ? "active-apoc" : ""
                        }`}
                        onClick={() => onUpdateRoomSettings({ apocalypseTurn: opt.value })}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="gf-opt-row">
                  <span className="gf-opt-lbl">Cartas Custom</span>
                  <div className="gf-seg-group">
                    <button
                      type="button"
                      disabled={!isHost}
                      className={`gf-seg-btn ${room.enableCustomCards ? "active" : ""}`}
                      onClick={() => onUpdateRoomSettings({ enableCustomCards: true })}
                    >
                      Ligado (+{CUSTOM_CARD_COUNT})
                    </button>
                    <button
                      type="button"
                      disabled={!isHost}
                      className={`gf-seg-btn ${!room.enableCustomCards ? "active-muted" : ""}`}
                      onClick={() => onUpdateRoomSettings({ enableCustomCards: false })}
                    >
                      Desligado
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="gf-panel-footer">
              {isHost ? (
                <button
                  type="button"
                  className="gf-start-gold-btn sm"
                  disabled={!canStart}
                  onClick={onStartGame}
                >
                  Iniciar Batalha
                </button>
              ) : (
                <div className="gf-waiting-host">
                  Aguardando o anfitrião iniciar a batalha...
                </div>
              )}
            </div>
          </div>
        </div>
      </GodFieldChrome>
    );
  }

  // Step 1: Title screen
  if (step === "title") {
    return (
      <GodFieldChrome
        bgmTheme={bgmTheme}
        showBottomSettings
        isBibleOpen={isBibleOpen}
        onOpenBible={onOpenBible}
        onCloseBible={onCloseBible}
        bibleContent={bibleContent}
      >
        <div className="gf-title-bg">
          <div className="gf-logo-wrap">
            <svg width="680" height="182" viewBox="0 0 680 182" aria-label="GOD FIELD REMAKE">
              <defs>
                <filter id="gf_logo_shadow" x="-10%" y="-15%" width="120%" height="135%">
                  <feDropShadow dx="0" dy="4" stdDeviation="3.2" floodColor="#183015" floodOpacity="0.42" />
                </filter>
                <linearGradient id="gf_g_grad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#ffe184" />
                  <stop offset="32%" stopColor="#ff9f38" />
                  <stop offset="68%" stopColor="#e86a17" />
                  <stop offset="100%" stopColor="#94320a" />
                </linearGradient>
                <linearGradient id="gf_txt_grad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#e4f99b" />
                  <stop offset="30%" stopColor="#a4d45b" />
                  <stop offset="68%" stopColor="#5c9838" />
                  <stop offset="100%" stopColor="#2f591c" />
                </linearGradient>
                <linearGradient id="gf_blade_light" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="55%" stopColor="#dce7f2" />
                  <stop offset="100%" stopColor="#94a3b8" />
                </linearGradient>
                <linearGradient id="gf_blade_dark" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#cbd5e1" />
                  <stop offset="50%" stopColor="#7c90a6" />
                  <stop offset="100%" stopColor="#475569" />
                </linearGradient>
                <linearGradient id="gf_gold_grad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#fff6b8" />
                  <stop offset="48%" stopColor="#f5b832" />
                  <stop offset="100%" stopColor="#a85c08" />
                </linearGradient>
                <linearGradient id="gf_tail_grad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#f59e0b" />
                  <stop offset="55%" stopColor="#c25e0a" />
                  <stop offset="100%" stopColor="#78350f" />
                </linearGradient>
                <linearGradient id="gf_ribbon_front" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#12a882" />
                  <stop offset="52%" stopColor="#007a5e" />
                  <stop offset="100%" stopColor="#004a38" />
                </linearGradient>
                <linearGradient id="gf_remake_grad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#fffbe0" />
                  <stop offset="45%" stopColor="#fde068" />
                  <stop offset="100%" stopColor="#ea8c1c" />
                </linearGradient>
                <linearGradient id="gf_gloss" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.6" />
                  <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                </linearGradient>
                <radialGradient id="gf_orb_glow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#fff9c4" stopOpacity="0.95" />
                  <stop offset="45%" stopColor="#fde047" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="gf_orb_core" cx="38%" cy="34%" r="60%">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="45%" stopColor="#fef08a" />
                  <stop offset="100%" stopColor="#d97706" />
                </radialGradient>
              </defs>

              <g filter="url(#gf_logo_shadow)">
                <g>
                  <circle cx="332" cy="70" r="28" fill="url(#gf_orb_glow)" />
                  <polygon points="327,65 385,11 391,17 338,76" fill="url(#gf_blade_light)" stroke="#243447" strokeWidth="2.4" strokeLinejoin="round" />
                  <polygon points="333,71 391,17 388,24 338,76" fill="url(#gf_blade_dark)" stroke="#243447" strokeWidth="1.4" strokeLinejoin="round" />
                  <line x1="336" y1="67" x2="387" y2="16" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" opacity="0.9" />
                  <path d="M328 74 L305 103" stroke="#2c1708" strokeWidth="11.5" strokeLinecap="round" />
                  <path d="M328 74 L305 103" stroke="#9a4a1a" strokeWidth="6.5" strokeLinecap="round" />
                  <path d="M319 83 L325 88 M313 91 L319 96 M307 98 L313 103" stroke="#fde68a" strokeWidth="1.6" strokeLinecap="round" opacity="0.85" />
                  <circle cx="303" cy="106" r="6.5" fill="url(#gf_gold_grad)" stroke="#3b2008" strokeWidth="2.4" />
                  <circle cx="301" cy="104" r="2" fill="#fffbe0" opacity="0.9" />
                  <path d="M308 53 C317 55 326 61 332 70 C338 79 346 86 355 91 C345 91 336 86 328 77 C319 69 311 63 308 53 Z" fill="url(#gf_gold_grad)" stroke="#3b2008" strokeWidth="2.4" strokeLinejoin="round" />
                  <path d="M314 58 C321 61 327 65 332 72" stroke="#fff9c4" strokeWidth="1.4" strokeLinecap="round" fill="none" />
                  <circle cx="332" cy="70" r="10.5" fill="url(#gf_orb_core)" stroke="#4a2407" strokeWidth="2.6" />
                  <ellipse cx="328.5" cy="66.5" rx="3.4" ry="2.2" transform="rotate(-25 328.5 66.5)" fill="#ffffff" opacity="0.92" />
                </g>

                <g>
                  <text x="74" y="112" fontSize="126" fontWeight="900" fontStyle="italic" fill="url(#gf_g_grad)" stroke="#331a08" strokeWidth="8.5" strokeLinejoin="round" paintOrder="stroke">
                    G
                  </text>
                  <path d="M104 39 C119 30 139 30 153 38" stroke="#fff4be" strokeWidth="4" strokeLinecap="round" fill="none" opacity="0.72" />
                  <text x="154" y="105" fontSize="82" fontWeight="900" fill="url(#gf_txt_grad)" stroke="#1f3618" strokeWidth="8" strokeLinejoin="round" paintOrder="stroke" letterSpacing="2">
                    OD
                  </text>
                  <text x="376" y="105" fontSize="82" fontWeight="900" fill="url(#gf_txt_grad)" stroke="#1f3618" strokeWidth="8" strokeLinejoin="round" paintOrder="stroke" letterSpacing="2">
                    FIELD
                  </text>
                </g>

                <g>
                  <polygon points="220,132 178,132 194,148 178,164 226,164" fill="url(#gf_tail_grad)" stroke="#3b2008" strokeWidth="2.8" strokeLinejoin="round" />
                  <polygon points="460,132 502,132 486,148 502,164 454,164" fill="url(#gf_tail_grad)" stroke="#3b2008" strokeWidth="2.8" strokeLinejoin="round" />
                  <polygon points="212,158 226,164 226,156" fill="#451a03" />
                  <polygon points="468,158 454,164 454,156" fill="#451a03" />
                  <path d="M216,124 L464,124 L474,144 L464,164 L216,164 L206,144 Z" fill="url(#gf_gold_grad)" stroke="#331a08" strokeWidth="3.2" strokeLinejoin="round" />
                  <path d="M220,128.5 L460,128.5 L468,144 L460,159.5 L220,159.5 L212,144 Z" fill="url(#gf_ribbon_front)" stroke="#00382a" strokeWidth="1.4" strokeLinejoin="round" />
                  <path d="M222,130 L458,130 L463,140 L217,140 Z" fill="url(#gf_gloss)" />
                  <polygon points="236,144 242,138 248,144 242,150" fill="url(#gf_gold_grad)" stroke="#331a08" strokeWidth="1.4" />
                  <polygon points="432,144 438,138 444,144 438,150" fill="url(#gf_gold_grad)" stroke="#331a08" strokeWidth="1.4" />
                  <text x="340" y="151.5" textAnchor="middle" fontSize="24" fontWeight="900" letterSpacing="7" fill="url(#gf_remake_grad)" stroke="#2b1406" strokeWidth="4.2" strokeLinejoin="round" paintOrder="stroke">
                    REMAKE
                  </text>
                </g>

                <path d="M401,14 L403.5,21.5 L411,24 L403.5,26.5 L401,34 L398.5,26.5 L391,24 L398.5,21.5 Z" fill="#fffbe0" stroke="#a16207" strokeWidth="0.9" />
                <path d="M354,50 L355.8,55.2 L361,57 L355.8,58.8 L354,64 L352.2,58.8 L347,57 L352.2,55.2 Z" fill="#ffffff" />
                <path d="M88,24 L90,30 L96,32 L90,34 L88,40 L86,34 L80,32 L86,30 Z" fill="#fff9c4" stroke="#b45309" strokeWidth="0.8" />
                <path d="M482,126 L483.8,131 L489,132.8 L483.8,134.6 L482,139.6 L480.2,134.6 L475,132.8 L480.2,131 Z" fill="#fffbe0" />
              </g>
            </svg>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (connected) setStep("modes");
            }}
          >
            <div className="gf-prophet-form">
              <div className="gf-prophet-label">Nome do Profeta</div>
              <input
                className="gf-prophet-input"
                maxLength={16}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Profeta"
              />
            </div>

            <button type="submit" className="gf-genesis-btn" disabled={!connected}>
              {connected ? "Gênesis" : "Conectando..."}
            </button>
          </form>
        </div>
      </GodFieldChrome>
    );
  }

  // Step 2: Mode Selection
  if (step === "modes") {
    return (
      <GodFieldChrome
        bgmTheme={bgmTheme}
        playerName={cleanName}
        showBack
        onBack={() => setStep("title")}
        isBibleOpen={isBibleOpen}
        onOpenBible={onOpenBible}
        onCloseBible={onCloseBible}
        bibleContent={bibleContent}
      >
        <div className="gf-lobby-bg">
          <div className="gf-modes-stack">
            <button
              type="button"
              className="gf-mode-card mode-training"
              onClick={() => setStep("training_setup")}
            >
              <div className="gf-mode-card-title">Treinamento</div>
              <div className="gf-mode-card-band">FFA · 2v2 · Boss</div>
              <div className="gf-mode-card-sub">vs Computadores</div>
            </button>

            <button
              type="button"
              className="gf-mode-card mode-private"
              onClick={() =>
                onCreateRoom(cleanName, false, 1, {
                  mode,
                  preset,
                  enableCustomCards,
                  apocalypseTurn,
                  turnTimerSec,
                  botSpeed
                })
              }
            >
              <div className="gf-mode-card-title">Batalha Privada</div>
              <div className="gf-mode-card-band">Até 6 + Espectadores</div>
              <div className="gf-mode-card-sub">Criar Sala vs Amigos</div>
            </button>

            <button
              type="button"
              className="gf-mode-card mode-join"
              onClick={() => setStep("join_code")}
            >
              <div className="gf-mode-card-title">Entrar na Sala</div>
              <div className="gf-mode-card-band">Jogar ou Assistir</div>
              <div className="gf-mode-card-sub">Usar código da sala</div>
            </button>
          </div>
        </div>
      </GodFieldChrome>
    );
  }

  // Step 3a: Training Setup
  if (step === "training_setup") {
    const startTraining = () => {
      const botCount =
        mode === "boss" ? bossAllies : mode === "teams" ? 3 : traineeTotal - 1;
      onCreateRoom(cleanName, true, botCount, {
        mode,
        preset,
        enableCustomCards,
        apocalypseTurn,
        turnTimerSec,
        botSpeed
      });
    };

    const summaryLabel = `${MODE_OPTIONS.find((m) => m.key === mode)?.label ?? mode} · ${
      PRESET_OPTIONS.find((p) => p.key === preset)?.label ?? preset
    } · ${SPEED_OPTIONS.find((s) => s.key === botSpeed)?.label ?? botSpeed}`;

    return (
      <GodFieldChrome
        modeLabel="Treinamento"
        bgmTheme={bgmTheme}
        playerName={cleanName}
        showBack
        onBack={() => setStep("modes")}
        isBibleOpen={isBibleOpen}
        onOpenBible={onOpenBible}
        onCloseBible={onCloseBible}
        bibleContent={bibleContent}
      >
        <div className="gf-lobby-bg">
          <div className="gf-setup-panel">
            <div className="gf-panel-header">
              <div className="gf-panel-title-wrap">
                <h2 className="gf-panel-title">Configurar Treinamento</h2>
              </div>
              <span className="gf-summary-pill">{summaryLabel}</span>
            </div>

            {/* 3 Equal Mode Cards */}
            <div className="gf-mode-tabs">
              {MODE_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  className={`gf-mode-tab-card ${mode === opt.key ? "active" : ""}`}
                  onClick={() => setMode(opt.key)}
                >
                  <span className="gf-mode-tab-icon">{opt.icon}</span>
                  <div className="gf-mode-tab-text">
                    <strong>{opt.label}</strong>
                    <small>{opt.desc}</small>
                  </div>
                </button>
              ))}
            </div>

            {/* Clean 2-column Option Cards */}
            <div className="gf-setup-cols">
              <div className="gf-setup-card">
                <div className="gf-card-heading">
                  <span>Combate & Profetas</span>
                </div>

                {mode === "ffa" && (
                  <div className="gf-opt-row">
                    <span className="gf-opt-lbl">Jogadores</span>
                    <div className="gf-seg-group">
                      {[2, 3, 4].map((total) => (
                        <button
                          key={total}
                          type="button"
                          className={`gf-seg-btn ${traineeTotal === total ? "active" : ""}`}
                          onClick={() => setTraineeTotal(total)}
                        >
                          {total} ({total - 1} CPU)
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {mode === "teams" && (
                  <div className="gf-mode-hint inline">
                    Você + 1 CPU Azul vs 2 CPUs Vermelhos (2v2 equilibrado)
                  </div>
                )}

                {mode === "boss" && (
                  <div className="gf-opt-row">
                    <span className="gf-opt-lbl">Aliados</span>
                    <div className="gf-seg-group">
                      {[0, 1, 2, 3].map((allies) => (
                        <button
                          key={allies}
                          type="button"
                          className={`gf-seg-btn ${bossAllies === allies ? "active" : ""}`}
                          onClick={() => setBossAllies(allies)}
                        >
                          {allies + 1}v1
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="gf-opt-row">
                  <span className="gf-opt-lbl">Vida Inicial</span>
                  <div className="gf-seg-group">
                    {PRESET_OPTIONS.map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        className={`gf-seg-btn ${preset === opt.key ? "active" : ""}`}
                        onClick={() => setPreset(opt.key)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="gf-opt-row">
                  <span className="gf-opt-lbl">Ritmo da CPU</span>
                  <div className="gf-seg-group">
                    {SPEED_OPTIONS.map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        className={`gf-seg-btn ${botSpeed === opt.key ? "active" : ""}`}
                        onClick={() => setBotSpeed(opt.key)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="gf-setup-card">
                <div className="gf-card-heading">
                  <span>Regras da Arena</span>
                </div>

                <div className="gf-opt-row">
                  <span className="gf-opt-lbl">Tempo/Turno</span>
                  <div className="gf-seg-group">
                    {TIMER_OPTIONS.map((opt) => (
                      <button
                        key={String(opt.value)}
                        type="button"
                        className={`gf-seg-btn ${turnTimerSec === opt.value ? "active" : ""}`}
                        onClick={() => setTurnTimerSec(opt.value)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="gf-opt-row">
                  <span className="gf-opt-lbl">Apocalipse</span>
                  <div className="gf-seg-group">
                    {APOC_OPTIONS.map((opt) => (
                      <button
                        key={String(opt.value)}
                        type="button"
                        className={`gf-seg-btn ${
                          apocalypseTurn === opt.value ? "active-apoc" : ""
                        }`}
                        onClick={() => setApocalypseTurn(opt.value)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="gf-opt-row">
                  <span className="gf-opt-lbl">Cartas Custom</span>
                  <div className="gf-seg-group">
                    <button
                      type="button"
                      className={`gf-seg-btn ${enableCustomCards ? "active" : ""}`}
                      onClick={() => setEnableCustomCards(true)}
                    >
                      Ligado (+{CUSTOM_CARD_COUNT})
                    </button>
                    <button
                      type="button"
                      className={`gf-seg-btn ${!enableCustomCards ? "active-muted" : ""}`}
                      onClick={() => setEnableCustomCards(false)}
                    >
                      Desligado
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="gf-panel-footer">
              <button
                type="button"
                className="gf-start-gold-btn sm"
                disabled={!connected}
                onClick={startTraining}
              >
                Iniciar Batalha
              </button>
            </div>
          </div>
        </div>
      </GodFieldChrome>
    );
  }

  // Step 3b: Join by Code (supports live spectator join!)
  return (
    <GodFieldChrome
      modeLabel="Entrar na Sala"
      bgmTheme={bgmTheme}
      playerName={cleanName}
      showBack
      onBack={() => setStep("modes")}
      isBibleOpen={isBibleOpen}
      onOpenBible={onOpenBible}
      onCloseBible={onCloseBible}
      bibleContent={bibleContent}
    >
      <div className="gf-lobby-bg">
        <div className="gf-setup-box">
          <h2 className="gf-setup-title">Código da Sala</h2>
          <p style={{ margin: "0 0 14px", fontSize: 15, color: "#3b5f50", fontWeight: 600 }}>
            Se a partida já começou, você entra automaticamente como Espectador!
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (joinCode.trim().length >= 3) {
                onJoinRoom(joinCode.trim().toUpperCase(), cleanName);
              }
            }}
          >
            <input
              className="gf-prophet-input"
              maxLength={6}
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              placeholder="ABCD"
              style={{
                textAlign: "center",
                letterSpacing: "0.28em",
                fontSize: 28,
                height: 52,
                width: 240,
                marginBottom: 22
              }}
            />
            <br />
            <button
              type="submit"
              className="gf-start-gold-btn sm"
              disabled={!connected || joinCode.trim().length < 3}
            >
              Entrar / Assistir
            </button>
          </form>
        </div>
      </div>
    </GodFieldChrome>
  );
}
