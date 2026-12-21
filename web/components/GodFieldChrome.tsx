import { useEffect, useState, type ReactNode } from "react";
import type { ChatMessage } from "../../server/roomManager";
import { getBgmVolume, setBgmTheme, setBgmVolume, type BgmTheme } from "../utils/bgm";
import { getSfxVolume, setSfxVolume } from "../utils/sfx";
import { HelpIcon, SoundIcon } from "./Icons";
import { FloatingOracleMessages, OracleFooterBar, OracleLogDrawer } from "./OracleChat";

interface GodFieldChromeProps {
  modeLabel?: string;
  turnNumber?: number;
  turnDeadlineAt?: number | null;
  apocalypseActive?: boolean;
  bgmTheme?: BgmTheme | null;
  playerName?: string;
  showBack?: boolean;
  onBack?: () => void;
  isBibleOpen?: boolean;
  onOpenBible: () => void;
  onCloseBible?: () => void;
  bibleContent?: ReactNode;
  showBottomSettings?: boolean;
  onClickBottomCenter?: () => void;
  showOracle?: boolean;
  chatMessages?: ChatMessage[];
  floatingChats?: ChatMessage[];
  onSendChat?: (text: string) => void;
  children: ReactNode;
}

export function GodFieldChrome({
  modeLabel,
  turnNumber,
  turnDeadlineAt,
  apocalypseActive,
  bgmTheme = "lobby",
  playerName,
  showBack,
  onBack,
  isBibleOpen,
  onOpenBible,
  onCloseBible,
  bibleContent,
  showBottomSettings,
  onClickBottomCenter,
  showOracle,
  chatMessages = [],
  floatingChats = [],
  onSendChat,
  children
}: GodFieldChromeProps) {
  const [scale, setScale] = useState(1);
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [volume, setVolume] = useState(() => getSfxVolume());
  const [bgmVol, setBgmVol] = useState(() => getBgmVolume());
  const [isOracleLogOpen, setIsOracleLogOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const updateLayout = () => {
      const vv = window.visualViewport;
      const docEl = document.documentElement;
      const candidatesW = [window.innerWidth, docEl.clientWidth, vv?.width].filter(
        (n): n is number => typeof n === "number" && n > 0
      );
      const candidatesH = [window.innerHeight, docEl.clientHeight, vv?.height].filter(
        (n): n is number => typeof n === "number" && n > 0
      );
      const vw = candidatesW.length > 0 ? Math.min(...candidatesW) : window.innerWidth;
      const vh = candidatesH.length > 0 ? Math.min(...candidatesH) : window.innerHeight;
      const isInputFocused =
        document.activeElement?.tagName === "INPUT" ||
        document.activeElement?.tagName === "TEXTAREA";
      const orientationPortrait =
        window.matchMedia?.("(orientation: portrait)").matches ?? vh > vw;
      const portrait = vw <= 820 && (isInputFocused ? orientationPortrait : vh > vw);
      setIsPortraitMobile(portrait);
      if (!portrait) {
        const s = Math.min(vw / 1080, vh / 720);
        setScale(Math.max(0.25, Math.min(1.4, s)));
      }
    };
    updateLayout();
    const resizeObserver =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(updateLayout) : null;
    resizeObserver?.observe(document.documentElement);
    window.addEventListener("resize", updateLayout);
    window.addEventListener("orientationchange", updateLayout);
    window.visualViewport?.addEventListener("resize", updateLayout);
    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener("resize", updateLayout);
      window.removeEventListener("orientationchange", updateLayout);
      window.visualViewport?.removeEventListener("resize", updateLayout);
    };
  }, []);

  useEffect(() => {
    setBgmTheme(bgmTheme ?? null);
  }, [bgmTheme]);

  useEffect(() => {
    if (!turnDeadlineAt) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [turnDeadlineAt]);

  useEffect(() => {
    if (isBibleOpen && isOracleLogOpen) {
      setIsOracleLogOpen(false);
    }
  }, [isBibleOpen, isOracleLogOpen]);

  useEffect(() => {
    if (!showOracle && isOracleLogOpen) {
      setIsOracleLogOpen(false);
    }
  }, [showOracle, isOracleLogOpen]);

  const changeVolume = (level: number) => {
    setVolume(level);
    setSfxVolume(level);
  };

  const changeBgmVolume = (level: number) => {
    setBgmVol(level);
    setBgmVolume(level);
  };

  const secondsLeft =
    turnDeadlineAt !== null && turnDeadlineAt !== undefined
      ? Math.max(0, Math.ceil((turnDeadlineAt - nowMs) / 1000))
      : null;

  const handleBack = isBibleOpen && onCloseBible ? onCloseBible : onBack;
  const displayBack = Boolean(isBibleOpen ? onCloseBible : showBack && onBack);
  const displayLabel = isBibleOpen ? "Bíblia" : modeLabel;

  return (
    <div className={`gf-outer-shell ${isPortraitMobile ? "gf-mobile-portrait" : ""}`}>
      <div
        className="gf-viewport"
        style={isPortraitMobile ? undefined : { transform: `scale(${scale})`, transformOrigin: "center center" }}
      >
        {/* Top Bar (#008f6f, 30px) */}
        <header className={`gf-topbar ${turnNumber !== undefined && !isBibleOpen ? "in-battle" : ""}`}>
          {displayBack && handleBack && (
            <button
              type="button"
              className="gf-back-btn"
              onClick={handleBack}
              aria-label="Voltar"
              title="Voltar"
            >
              <svg
                width="24"
                height="18"
                viewBox="0 0 24 18"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M19 9H5M11 3L5 9l6 6" />
              </svg>
            </button>
          )}

          {displayLabel && <span className="gf-mode-label">{displayLabel}</span>}

          {!isBibleOpen && turnNumber !== undefined && (
            <div className={`gf-turn-pill ${apocalypseActive ? "apocalypse" : ""}`}>
              <span className="gf-turn-prefix">G.F.</span>
              <span className="gf-turn-num">{turnNumber}</span>
              {apocalypseActive && <span className="gf-apoc-tag">APOCALIPSE</span>}
              {secondsLeft !== null && (
                <span className={`gf-timer-tag ${secondsLeft <= 5 ? "urgent" : ""}`}>
                  ⏱ {secondsLeft}s
                </span>
              )}
            </div>
          )}

          <button
            type="button"
            className="gf-bible-btn"
            onClick={() => {
              if (isBibleOpen && onCloseBible) {
                onCloseBible();
              } else {
                setIsOracleLogOpen(false);
                onOpenBible();
              }
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M4 3a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v18a1 1 0 0 1-1.45.89L12 18.62l-6.55 3.27A1 1 0 0 1 4 21V3Zm4 2v7l2-1.2L12 12V5H8Z" />
            </svg>
            <span>Bíblia</span>
          </button>
        </header>

        {/* 1080x660 Stage Area */}
        {children}

        {/* Oracle Log Drawer (right half 580x660) */}
        {showOracle && isOracleLogOpen && !isBibleOpen && (
          <OracleLogDrawer messages={chatMessages} />
        )}

        {/* Full-Stage Bible Overlay */}
        {isBibleOpen && bibleContent}

        {/* Floating Live Oracle Chat Messages */}
        {showOracle && <FloatingOracleMessages messages={floatingChats} />}

        {/* Bottom Bar (#008f6f, 30px) */}
        <footer className="gf-bottombar">
          {playerName && <span className="gf-bottom-name">{playerName}</span>}

          {showOracle && onSendChat ? (
            <OracleFooterBar
              isLogOpen={isOracleLogOpen}
              onSendChat={onSendChat}
              onToggleLog={() => {
                if (isBibleOpen && onCloseBible) onCloseBible();
                setIsOracleLogOpen((prev) => !prev);
              }}
            />
          ) : (
            (showBottomSettings || isBibleOpen) && (
              <button
                type="button"
                className="gf-bottom-center-btn"
                onClick={
                  isBibleOpen && onCloseBible
                    ? onCloseBible
                    : onClickBottomCenter ?? onOpenBible
                }
              >
                <HelpIcon size={15} />
                <span>{isBibleOpen ? "Voltar ao Jogo" : "Regras"}</span>
              </button>
            )
          )}

          <div className="gf-audio-controls">
            <div className="gf-bgm-wrap" aria-label="Volume da música">
              <button
                type="button"
                className={`gf-volume-icon-btn ${bgmVol === 0 ? "muted" : ""}`}
                onClick={() => changeBgmVolume(bgmVol > 0 ? 0 : 3)}
                title={bgmVol > 0 ? "Silenciar música" : "Ativar música"}
                aria-label={bgmVol > 0 ? "Silenciar música" : "Ativar música"}
              >
                <span className="gf-bgm-note">{bgmVol > 0 ? "♪" : "♩"}</span>
              </button>
              <div className="gf-volume-bars">
                {[2, 4, 6, 8, 10].map((level) => (
                  <button
                    key={level}
                    type="button"
                    className={`gf-vol-bar gf-bgm-bar ${bgmVol >= level - 1 ? "active" : ""}`}
                    onClick={() => changeBgmVolume(level)}
                    title={`Música ${level * 10}%`}
                    aria-label={`Música ${level * 10}%`}
                  />
                ))}
              </div>
            </div>

            <div className="gf-volume-wrap" aria-label="Volume dos efeitos sonoros">
              <button
                type="button"
                className="gf-volume-icon-btn"
                onClick={() => changeVolume(volume > 0 ? 0 : 6)}
                title={volume > 0 ? "Silenciar efeitos" : "Ativar efeitos"}
                aria-label={volume > 0 ? "Silenciar efeitos" : "Ativar efeitos"}
              >
                <SoundIcon muted={volume === 0} size={17} />
              </button>
              <div className="gf-volume-bars">
                {Array.from({ length: 10 }, (_, idx) => {
                  const level = idx + 1;
                  return (
                    <button
                      key={level}
                      type="button"
                      className={`gf-vol-bar ${volume >= level ? "active" : ""}`}
                      onClick={() => changeVolume(level)}
                      title={`SFX ${level * 10}%`}
                      aria-label={`SFX ${level * 10}%`}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
