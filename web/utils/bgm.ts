export type BgmTheme = "lobby" | "battle" | "apocalypse";

const BGM_VOLUME_KEY = "godfield_bgm_volume";

interface ThemeDef {
  tempoMs: number;
  waveLead: OscillatorType;
  waveBass: OscillatorType;
  lead: number[];
  bass: number[];
}

const THEMES: Record<BgmTheme, ThemeDef> = {
  lobby: {
    tempoMs: 360,
    waveLead: "triangle",
    waveBass: "sine",
    lead: [523, 659, 784, 659, 587, 698, 880, 698, 494, 587, 784, 587, 523, 659, 784, 1046],
    bass: [131, 0, 196, 0, 147, 0, 220, 0, 123, 0, 196, 0, 131, 0, 196, 0]
  },
  battle: {
    tempoMs: 210,
    waveLead: "square",
    waveBass: "triangle",
    lead: [330, 392, 440, 392, 523, 494, 440, 392, 349, 440, 523, 440, 587, 523, 494, 440],
    bass: [110, 110, 165, 110, 131, 131, 196, 131, 147, 147, 220, 147, 123, 123, 196, 165]
  },
  apocalypse: {
    tempoMs: 175,
    waveLead: "sawtooth",
    waveBass: "square",
    lead: [294, 349, 440, 466, 440, 349, 277, 349, 294, 440, 554, 587, 554, 440, 466, 277],
    bass: [73, 73, 110, 73, 73, 73, 117, 104, 73, 73, 110, 147, 117, 110, 104, 69]
  }
};

let bgmCtx: AudioContext | null = null;
let bgmVolumeCache: number | null = null;
let activeTheme: BgmTheme | null = null;
let stepIndex = 0;
let loopTimer: number | null = null;
let unlockBound = false;

export function getBgmVolume(): number {
  if (bgmVolumeCache !== null) return bgmVolumeCache;
  try {
    const raw = window.localStorage.getItem(BGM_VOLUME_KEY);
    if (raw !== null) {
      const parsed = Number(raw);
      if (Number.isFinite(parsed)) {
        bgmVolumeCache = Math.max(0, Math.min(10, Math.round(parsed)));
        return bgmVolumeCache;
      }
    }
  } catch {
    // Ignore storage error
  }
  bgmVolumeCache = 3;
  return bgmVolumeCache;
}

export function setBgmVolume(level: number): void {
  const clamped = Math.max(0, Math.min(10, Math.round(level)));
  bgmVolumeCache = clamped;
  try {
    window.localStorage.setItem(BGM_VOLUME_KEY, String(clamped));
  } catch {
    // Ignore storage error
  }
  if (clamped === 0) {
    stopLoop();
  } else if (activeTheme) {
    ensureContext();
    startLoop();
  }
}

function ensureContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  try {
    if (!bgmCtx) {
      bgmCtx = new Ctx();
    }
    if (bgmCtx.state === "suspended") {
      void bgmCtx.resume();
    }
    return bgmCtx;
  } catch {
    return null;
  }
}

function playNote(
  ctx: AudioContext,
  freq: number,
  durationSec: number,
  wave: OscillatorType,
  gainPeak: number
): void {
  if (freq <= 0) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = wave;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(Math.max(0.0002, gainPeak), now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + durationSec + 0.03);
}

function stopLoop(): void {
  if (loopTimer !== null && typeof window !== "undefined") {
    window.clearInterval(loopTimer);
    loopTimer = null;
  }
}

function startLoop(): void {
  if (typeof window === "undefined" || !activeTheme) return;
  stopLoop();
  const vol = getBgmVolume();
  if (vol <= 0) return;

  const theme = THEMES[activeTheme];
  const tick = () => {
    if (!activeTheme || getBgmVolume() <= 0) {
      stopLoop();
      return;
    }
    const ctx = bgmCtx;
    if (!ctx || ctx.state !== "running") return;
    const scale = getBgmVolume() / 10;
    const leadFreq = theme.lead[stepIndex % theme.lead.length];
    const bassFreq = theme.bass[stepIndex % theme.bass.length];
    const dur = (theme.tempoMs / 1000) * 0.85;
    playNote(ctx, leadFreq, dur, theme.waveLead, 0.022 * scale);
    playNote(ctx, bassFreq, dur * 1.1, theme.waveBass, 0.03 * scale);
    stepIndex = (stepIndex + 1) % theme.lead.length;
  };

  loopTimer = window.setInterval(tick, theme.tempoMs);
}

function bindUnlock(): void {
  if (unlockBound || typeof window === "undefined") return;
  unlockBound = true;
  const unlock = () => {
    if (getBgmVolume() > 0 && activeTheme) {
      ensureContext();
      if (loopTimer === null) startLoop();
    }
  };
  window.addEventListener("pointerdown", unlock, { passive: true });
  window.addEventListener("keydown", unlock, { passive: true });
}

export function setBgmTheme(theme: BgmTheme | null): void {
  if (typeof window === "undefined") return;
  bindUnlock();
  if (activeTheme === theme) return;
  activeTheme = theme;
  stepIndex = 0;
  stopLoop();
  if (theme && getBgmVolume() > 0) {
    ensureContext();
    startLoop();
  }
}

export function stopBgm(): void {
  activeTheme = null;
  stopLoop();
}
