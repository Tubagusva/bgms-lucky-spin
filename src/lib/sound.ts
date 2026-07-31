/* ==================================================================
   SOUND
   Synthesised with the Web Audio API — no audio files to ship, nothing
   to 404, nothing to preload over venue wifi. The AudioContext is only
   created on the first user gesture, so no autoplay warnings.
   Every call is wrapped: if audio is unavailable the app just stays
   silent and keeps working.
   ================================================================== */

let ctx: AudioContext | null = null;
let muted = false;

type Ctor = typeof AudioContext;

function ensureContext(): AudioContext | null {
  if (muted) return null;
  if (ctx) {
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }
  try {
    const Ctx: Ctor | undefined =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: Ctor }).webkitAudioContext;
    if (!Ctx) return null;
    ctx = new Ctx();
    return ctx;
  } catch {
    return null;
  }
}

export function setSoundMuted(value: boolean) {
  muted = value;
}

export function isSoundMuted() {
  return muted;
}

/** One short tone. */
function tone(freq: number, durationSec: number, type: OscillatorType, gain = 0.08, startOffset = 0) {
  const audio = ensureContext();
  if (!audio) return;
  try {
    const now = audio.currentTime + startOffset;
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.exponentialRampToValueAtTime(gain, now + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
    osc.connect(amp).connect(audio.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  } catch {
    /* silence is an acceptable failure mode */
  }
}

/** The peg passing a segment divider. */
export function playTick() {
  tone(1180, 0.035, 'square', 0.045);
}

/** Wheel launch: a quick upward sweep. */
export function playSpinStart() {
  const audio = ensureContext();
  if (!audio) return;
  try {
    const now = audio.currentTime;
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(720, now + 0.45);
    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.exponentialRampToValueAtTime(0.06, now + 0.05);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
    osc.connect(amp).connect(audio.destination);
    osc.start(now);
    osc.stop(now + 0.55);
  } catch {
    /* noop */
  }
}

/** Winner fanfare: a bright major arpeggio. */
export function playWin() {
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
    tone(freq, 0.34, 'triangle', 0.075, i * 0.11);
  });
}

/**
 * Schedules ticks that get further apart as the wheel decelerates,
 * mirroring the easing curve of the animation.
 * Returns a cancel function.
 */
export function scheduleSpinTicks(durationMs: number, segments: number): () => void {
  if (muted) return () => {};
  const timers: number[] = [];
  const totalTicks = Math.round((segments * 6.5 * durationMs) / 6000);

  for (let i = 0; i < totalTicks; i += 1) {
    const progress = i / totalTicks;
    // Matches the ease-out quint used by the wheel transition.
    const eased = 1 - Math.pow(1 - progress, 5);
    timers.push(window.setTimeout(playTick, eased * durationMs));
  }

  return () => timers.forEach((id) => window.clearTimeout(id));
}
