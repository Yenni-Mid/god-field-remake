export type SfxKind =
  | "select"
  | "attack"
  | "block"
  | "damage"
  | "reflect"
  | "heal"
  | "curse"
  | "devil"
  | "boss_enrage"
  | "guardian"
  | "guardian_summon"
  | "phenomenon"
  | "ko"
  | "death"
  | "defeat"
  | "victory"
  | "pray";

const VOLUME_KEY = "godfield_sfx_volume";

let audioCtx: AudioContext | null = null;
let volumeCache: number | null = null;

export function getSfxVolume(): number {
  if (volumeCache !== null) return volumeCache;
  try {
    const raw = window.localStorage.getItem(VOLUME_KEY);
    if (raw !== null) {
      const parsed = Number(raw);
      if (Number.isFinite(parsed)) {
        volumeCache = Math.max(0, Math.min(10, Math.round(parsed)));
        return volumeCache;
      }
    }
  } catch {
    // Ignore storage error
  }
  volumeCache = 6;
  return volumeCache;
}

export function setSfxVolume(level: number): void {
  const clamped = Math.max(0, Math.min(10, Math.round(level)));
  volumeCache = clamped;
  try {
    window.localStorage.setItem(VOLUME_KEY, String(clamped));
  } catch {
    // Ignore storage error
  }
}

export function isSfxMuted(): boolean {
  return getSfxVolume() === 0;
}

export function setSfxMuted(muted: boolean): void {
  setSfxVolume(muted ? 0 : 6);
}

function getContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  try {
    if (!audioCtx) {
      audioCtx = new Ctx();
    }
    if (audioCtx.state === "suspended") {
      void audioCtx.resume();
    }
    return audioCtx;
  } catch {
    return null;
  }
}

function playTone(
  ctx: AudioContext,
  freqStart: number,
  freqEnd: number,
  duration: number,
  type: OscillatorType,
  gainPeak: number,
  volumeScale: number,
  delay = 0
): void {
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);

  const scaledPeak = Math.max(0.0002, gainPeak * volumeScale);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(scaledPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playSfx(kind: SfxKind): void {
  const vol = getSfxVolume();
  if (vol <= 0) return;
  const scale = vol / 10;
  const ctx = getContext();
  if (!ctx) return;

  try {
    switch (kind) {
      case "select":
        playTone(ctx, 560, 740, 0.055, "triangle", 0.08, scale);
        break;
      case "attack":
        playTone(ctx, 290, 95, 0.16, "sawtooth", 0.11, scale);
        playTone(ctx, 640, 220, 0.12, "triangle", 0.06, scale, 0.03);
        break;
      case "block":
        playTone(ctx, 420, 310, 0.11, "square", 0.07, scale);
        playTone(ctx, 840, 700, 0.14, "sine", 0.07, scale, 0.02);
        break;
      case "damage":
        playTone(ctx, 180, 65, 0.22, "sawtooth", 0.13, scale);
        break;
      case "reflect":
        playTone(ctx, 620, 1280, 0.18, "triangle", 0.09, scale);
        playTone(ctx, 980, 1560, 0.22, "sine", 0.08, scale, 0.06);
        break;
      case "heal":
        playTone(ctx, 440, 554, 0.14, "sine", 0.08, scale);
        playTone(ctx, 554, 659, 0.18, "sine", 0.08, scale, 0.08);
        playTone(ctx, 659, 880, 0.24, "sine", 0.08, scale, 0.16);
        break;
      case "curse":
        playTone(ctx, 280, 150, 0.22, "sawtooth", 0.09, scale);
        playTone(ctx, 210, 110, 0.26, "triangle", 0.08, scale, 0.1);
        break;
      case "devil":
        playTone(ctx, 190, 95, 0.28, "sawtooth", 0.11, scale);
        playTone(ctx, 142, 72, 0.36, "square", 0.08, scale, 0.12);
        break;
      case "boss_enrage":
        playTone(ctx, 110, 440, 0.42, "sawtooth", 0.12, scale);
        playTone(ctx, 165, 88, 0.52, "sawtooth", 0.12, scale, 0.2);
        playTone(ctx, 220, 65, 0.58, "triangle", 0.1, scale, 0.32);
        break;
      case "guardian":
        playTone(ctx, 392, 587, 0.22, "triangle", 0.09, scale);
        playTone(ctx, 587, 784, 0.28, "sine", 0.08, scale, 0.1);
        break;
      case "guardian_summon":
        playTone(ctx, 523, 523, 0.22, "triangle", 0.09, scale, 0);
        playTone(ctx, 523, 1046, 0.28, "sine", 0.05, scale, 0);
        playTone(ctx, 659, 659, 0.24, "triangle", 0.09, scale, 0.08);
        playTone(ctx, 784, 784, 0.26, "triangle", 0.09, scale, 0.16);
        playTone(ctx, 988, 988, 0.3, "triangle", 0.09, scale, 0.24);
        playTone(ctx, 1046, 1046, 0.56, "sine", 0.11, scale, 0.32);
        playTone(ctx, 1318, 1318, 0.44, "sine", 0.05, scale, 0.36);
        break;
      case "phenomenon":
        playTone(ctx, 140, 520, 0.35, "sawtooth", 0.1, scale);
        playTone(ctx, 280, 110, 0.45, "triangle", 0.11, scale, 0.25);
        break;
      case "ko":
        playTone(ctx, 220, 55, 0.55, "sawtooth", 0.13, scale);
        playTone(ctx, 110, 48, 0.65, "triangle", 0.11, scale, 0.1);
        break;
      case "death":
        // Heavy abyssal shatter + descending minor cadence
        playTone(ctx, 240, 52, 0.42, "sawtooth", 0.14, scale, 0);
        playTone(ctx, 1400, 180, 0.22, "square", 0.05, scale, 0.02);
        playTone(ctx, 220, 196, 0.28, "triangle", 0.1, scale, 0.18);
        playTone(ctx, 196, 155, 0.36, "triangle", 0.1, scale, 0.42);
        playTone(ctx, 130, 52, 0.72, "sawtooth", 0.11, scale, 0.68);
        break;
      case "defeat":
        // Solemn descending brass-like cadence for rival/boss victory
        playTone(ctx, 392, 370, 0.26, "sawtooth", 0.08, scale, 0);
        playTone(ctx, 349, 330, 0.28, "sawtooth", 0.08, scale, 0.24);
        playTone(ctx, 311, 293, 0.32, "triangle", 0.09, scale, 0.48);
        playTone(ctx, 261, 130, 0.68, "sawtooth", 0.09, scale, 0.76);
        break;
      case "victory":
        // Full C-E-G-C fanfare + fifth/octave shimmer
        playTone(ctx, 523, 523, 0.16, "triangle", 0.11, scale, 0);
        playTone(ctx, 659, 659, 0.16, "triangle", 0.11, scale, 0.12);
        playTone(ctx, 784, 784, 0.2, "triangle", 0.11, scale, 0.24);
        playTone(ctx, 1046, 1046, 0.56, "sine", 0.12, scale, 0.38);
        playTone(ctx, 1318, 1318, 0.48, "triangle", 0.06, scale, 0.42);
        playTone(ctx, 1568, 1568, 0.52, "sine", 0.05, scale, 0.46);
        break;
      case "pray":
        playTone(ctx, 392, 494, 0.18, "sine", 0.08, scale);
        playTone(ctx, 587, 784, 0.22, "sine", 0.07, scale, 0.08);
        break;
    }
  } catch {
    // Ignore synth errors in restricted environments
  }
}
