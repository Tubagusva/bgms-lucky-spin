import { useEffect, useRef, useState } from 'react';
import PrizeWheelSegment, { CENTER, RADIUS, WheelDefs } from '@/components/PrizeWheelSegment';
import { appConfig } from '@/config/app';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { playSpinStart, scheduleSpinTicks } from '@/lib/sound';
import type { PrizeKey, WheelSegmentConfig } from '@/types';

/* ==================================================================
   THE WHEEL

   Landing maths
   -------------
   Segments are laid out clockwise from 12 o'clock, where the pointer
   sits. Segment i therefore spans [i·sweep, (i+1)·sweep) and its
   centre is at c = (i + 0.5)·sweep.

   Rotating the wheel by R degrees clockwise moves that centre to
   c + R. For the pointer to sit on it we need c + R ≡ 0 (mod 360),
   i.e. R ≡ −c. We add whole turns for drama and a small random offset
   (< half a segment) so the pointer doesn't land dead-centre every
   single time — it still lands inside the correct wedge, always.
   ================================================================== */

export interface SpinTarget {
  /** Index in `segments` that the wheel must stop on. */
  index: number;
  /** Changes on every spin request so the effect re-fires. */
  token: number;
}

interface Props {
  segments: WheelSegmentConfig[];
  /** Keys that still have stock and are enabled. */
  selectableKeys: PrizeKey[];
  target: SpinTarget | null;
  spinning: boolean;
  disabled: boolean;
  onSpin: () => void;
  onSpinEnd: () => void;
  /** Message under the wheel. */
  statusLine: string;
}

const EASING = 'cubic-bezier(0.12, 0.62, 0.10, 1)';

export default function SpinWheel({
  segments,
  selectableKeys,
  target,
  spinning,
  disabled,
  onSpin,
  onSpinEnd,
  statusLine,
}: Props) {
  const prefersReduced = useReducedMotion();
  const [rotation, setRotation] = useState(0);
  const [duration, setDuration] = useState(0);
  const lastToken = useRef<number>(-1);
  const finishTimer = useRef<number | null>(null);
  const cancelTicks = useRef<(() => void) | null>(null);

  const sweep = 360 / segments.length;

  useEffect(() => {
    if (!target || target.token === lastToken.current) return;
    lastToken.current = target.token;

    const spinMs = prefersReduced ? appConfig.spin.reducedDurationMs : appConfig.spin.durationMs;
    const { minTurns, maxTurns } = appConfig.spin;
    const turns = prefersReduced ? 1 : minTurns + Math.floor(Math.random() * (maxTurns - minTurns + 1));

    const centre = (target.index + 0.5) * sweep;
    // Keep the landing point comfortably inside the wedge (85% of the half-sweep).
    const jitter = (Math.random() - 0.5) * sweep * 0.85;

    // Smallest positive rotation that brings the wedge under the pointer.
    const current = rotation % 360;
    const delta = ((-centre - jitter - current) % 360 + 360) % 360;
    const next = rotation + turns * 360 + delta;

    setDuration(spinMs);
    setRotation(next);

    playSpinStart();
    cancelTicks.current?.();
    cancelTicks.current = scheduleSpinTicks(spinMs, segments.length);

    // transitionend is the primary signal; this timer is the safety net
    // for backgrounded tabs where the event may never fire.
    if (finishTimer.current) window.clearTimeout(finishTimer.current);
    finishTimer.current = window.setTimeout(onSpinEnd, spinMs + 160);
    // `rotation` is intentionally read, not tracked — a new spin is only
    // ever driven by a new token.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, sweep, segments.length, prefersReduced]);

  useEffect(
    () => () => {
      if (finishTimer.current) window.clearTimeout(finishTimer.current);
      cancelTicks.current?.();
    },
    [],
  );

  const anySelectable = selectableKeys.length > 0;

  return (
    <div className="flex w-full flex-col items-center">
      <div className="relative w-full max-w-[min(92vw,520px)]">
        {/* ---------- pointer ---------- */}
        <div className="pointer-events-none absolute left-1/2 top-[-14px] z-20 -translate-x-1/2">
          <svg viewBox="0 0 64 74" className="h-[58px] w-[52px] drop-shadow-none" aria-hidden="true">
            <path d="M32 72 L4 8 L60 8 Z" fill="#2E2322" transform="translate(3,3)" />
            <path d="M32 72 L4 8 L60 8 Z" fill="#ED3022" stroke="#2E2322" strokeWidth={4} strokeLinejoin="round" />
            <circle cx="32" cy="22" r="6" fill="#FAE260" stroke="#2E2322" strokeWidth={3} />
          </svg>
        </div>

        {/* ---------- rotor ---------- */}
        <div
          className="wheel-rotor will-change-transform"
          style={{
            transform: `rotate(${rotation}deg)`,
            transition: duration ? `transform ${duration}ms ${EASING}` : undefined,
          }}
          onTransitionEnd={() => {
            if (finishTimer.current) window.clearTimeout(finishTimer.current);
            onSpinEnd();
          }}
        >
          <svg viewBox="0 0 400 400" className="block h-auto w-full" role="img" aria-label="Prize wheel">
            <WheelDefs segments={segments} />

            {/* outer ink ring + rivets */}
            <circle cx={CENTER} cy={CENTER} r={RADIUS + 6} fill="#2E2322" />
            {Array.from({ length: 24 }, (_, i) => {
              const angle = (i * 360) / 24;
              const rad = (angle * Math.PI) / 180;
              return (
                <circle
                  key={i}
                  cx={CENTER + (RADIUS + 3) * Math.sin(rad)}
                  cy={CENTER - (RADIUS + 3) * Math.cos(rad)}
                  r={3.4}
                  fill="#FAE260"
                />
              );
            })}

            {segments.map((segment, index) => (
              <PrizeWheelSegment
                key={segment.key}
                segment={segment}
                index={index}
                total={segments.length}
                selectable={selectableKeys.includes(segment.key)}
              />
            ))}

            {/* hub plate — the button itself is HTML, layered on top */}
            <circle cx={CENTER} cy={CENTER} r={62} fill="#2E2322" />
          </svg>
        </div>

        {/* ---------- hub button (stays upright) ---------- */}
        <button
          type="button"
          onClick={onSpin}
          disabled={disabled || spinning || !anySelectable}
          aria-label={spinning ? 'The wheel is spinning' : 'Spin now'}
          // Disabled state uses a solid paper fill, not opacity — a translucent
          // yellow over the dark hub plate turned muddy olive.
          className="absolute left-1/2 top-1/2 z-10 flex h-[27%] w-[27%] -translate-x-1/2 -translate-y-1/2
                     items-center justify-center rounded-full border-[4px] border-brand-ink bg-brand-yellow
                     font-display uppercase leading-none tracking-tight text-brand-ink transition-transform
                     enabled:hover:scale-[1.04] enabled:active:scale-95
                     disabled:bg-brand-paper disabled:text-brand-ink/45"
        >
          <span className="px-1 text-center text-[clamp(0.7rem,3.2vw,1.15rem)]">
            {spinning ? 'SPINNING' : anySelectable ? 'SPIN NOW' : 'SOLD OUT'}
          </span>
        </button>
      </div>

      <p
        className="mt-6 text-center font-display text-lg uppercase tracking-[0.12em] text-brand-ink"
        aria-live="polite"
      >
        {statusLine}
      </p>
    </div>
  );
}
