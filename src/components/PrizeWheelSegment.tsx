import { prizePaths } from '@/components/brand/PrizeIllustration';
import type { WheelSegmentConfig } from '@/types';

/* ==================================================================
   ONE WEDGE OF THE WHEEL
   Angles are measured in degrees CLOCKWISE FROM 12 O'CLOCK, which is
   exactly where the pointer sits. That convention keeps the landing
   maths in SpinWheel trivial: rotation = -segmentCentre.
   ================================================================== */

export const CENTER = 200;
export const RADIUS = 190;

/** Polar → cartesian, 0° = straight up, angles increase clockwise. */
export function polar(angleDeg: number, radius: number, cx = CENTER, cy = CENTER) {
  const rad = (angleDeg * Math.PI) / 180;
  return { x: cx + radius * Math.sin(rad), y: cy - radius * Math.cos(rad) };
}

interface Props {
  segment: WheelSegmentConfig;
  index: number;
  total: number;
  /** Muted + "SOLD OUT" when false. */
  selectable: boolean;
}

export default function PrizeWheelSegment({ segment, index, total, selectable }: Props) {
  const sweep = 360 / total;
  const start = index * sweep;
  const end = start + sweep;
  const center = start + sweep / 2;

  // Icon sits further out, label closer to the hub; the flip pivots between them.
  // A wedge is 2·r·sin(36°) wide at radius r, so the label is kept at 0.53·R
  // (≈120px of room) — any closer to the hub and an 8-character word like
  // "KEYCHAIN" starts crossing into its neighbour.
  const ICON_SIZE = 42;
  const ICON_Y = CENTER - RADIUS * 0.84;
  const LABEL_Y = CENTER - RADIUS * 0.53;
  const PIVOT_Y = (ICON_Y + ICON_SIZE / 2 + LABEL_Y) / 2;
  const flipped = center > 90 && center < 270;

  const p1 = polar(start, RADIUS);
  const p2 = polar(end, RADIUS);
  const largeArc = sweep > 180 ? 1 : 0;
  // When only one prize is left, the "wedge" is the whole circle — a
  // 360° pie-slice path degenerates (start and end point are the same
  // spot), which SVG renders as nothing. Draw a proper full circle
  // instead, using two half-circle arcs (the standard trick, since a
  // single arc command can't describe a full 360° sweep).
  const d =
    total <= 1
      ? `M ${(CENTER - RADIUS).toFixed(2)} ${CENTER} A ${RADIUS} ${RADIUS} 0 1 1 ${(CENTER + RADIUS).toFixed(2)} ${CENTER} A ${RADIUS} ${RADIUS} 0 1 1 ${(CENTER - RADIUS).toFixed(2)} ${CENTER} Z`
      : `M ${CENTER} ${CENTER} L ${p1.x.toFixed(2)} ${p1.y.toFixed(2)} A ${RADIUS} ${RADIUS} 0 ${largeArc} 1 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)} Z`;

  return (
    <g opacity={selectable ? 1 : 0.4}>
      <path d={d} fill={segment.fill} stroke="#2E2322" strokeWidth={4} strokeLinejoin="round" />

      {/* Halftone shading toward the rim — subtle print texture, not a gradient. */}
      <path d={d} fill={`url(#halftone-${segment.key})`} style={{ mixBlendMode: 'multiply' }} opacity={0.35} />

      {!selectable && <path d={d} fill="url(#soldout-stripes)" />}

      {/* ----------------------------------------------------------------
          Everything below rides in the segment's own rotated frame.

          Wedges whose centre falls in the lower half of the wheel would
          otherwise render their label upside down, so that whole block is
          flipped 180° about its own mid-radius pivot. The icon/label pair
          stays inside the wedge; only its reading direction changes.
          ---------------------------------------------------------------- */}
      <g
        transform={`rotate(${center} ${CENTER} ${CENTER})${
          flipped ? ` rotate(180 ${CENTER} ${PIVOT_Y})` : ''
        }`}
      >
        {segment.image ? (
          // Optional PNG override — rendered as a native SVG <image>.
          <image
            href={segment.image}
            x={CENTER - ICON_SIZE / 2}
            y={ICON_Y}
            width={ICON_SIZE}
            height={ICON_SIZE}
            preserveAspectRatio="xMidYMid meet"
          />
        ) : (
          // Drawn directly into the wheel's coordinate space: the 100×100
          // artwork is scaled and translated, never nested as a second <svg>.
          <g
            transform={`translate(${CENTER - ICON_SIZE / 2} ${ICON_Y}) scale(${ICON_SIZE / 100})`}
            fill="none"
            stroke={segment.text}
            strokeWidth={100 / ICON_SIZE * 5}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {prizePaths[segment.key]}
          </g>
        )}

        <text
          x={CENTER}
          y={LABEL_Y}
          textAnchor="middle"
          dominantBaseline="middle"
          fill={segment.text}
          className="font-display"
          fontSize={selectable ? 24 : 21}
          letterSpacing="0"
        >
          {segment.short}
        </text>

        {!selectable && (
          <text
            x={CENTER}
            y={LABEL_Y + 22}
            textAnchor="middle"
            dominantBaseline="middle"
            fill="#2E2322"
            className="font-display"
            fontSize={14}
            letterSpacing="2"
          >
            SOLD OUT
          </text>
        )}
      </g>
    </g>
  );
}

/** Reusable <defs> for the textures the segments reference. */
export function WheelDefs({ segments }: { segments: WheelSegmentConfig[] }) {
  return (
    <defs>
      {segments.map((segment) => (
        <pattern
          key={segment.key}
          id={`halftone-${segment.key}`}
          width="9"
          height="9"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="4.5" cy="4.5" r="1.6" fill="#2E2322" opacity="0.5" />
        </pattern>
      ))}
      <pattern id="soldout-stripes" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
        <rect width="7" height="14" fill="#2E2322" opacity="0.28" />
      </pattern>
    </defs>
  );
}
