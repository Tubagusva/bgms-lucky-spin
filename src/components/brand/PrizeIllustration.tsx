import { useState } from 'react';
import { segmentByKey } from '@/config/prizes';
import type { PrizeKey } from '@/types';

/* ==================================================================
   PRIZE ILLUSTRATIONS
   Hand-drawn-feeling line art, inline as SVG so there is nothing to
   download and nothing that can 404 at the booth.

   To swap in real product cut-outs, drop PNGs into
   /public/assets/prizes/ and uncomment the `image` field on the
   matching segment in src/config/prizes.ts. If that file ever fails to
   load, this component falls back to the drawing below automatically.
   ================================================================== */

interface Props {
  prizeKey: PrizeKey;
  className?: string;
  /** Stroke colour. Defaults to currentColor so it inherits the segment. */
  color?: string;
  /** Force the vector drawing — required when rendering inside an <svg>. */
  svgOnly?: boolean;
}

/**
 * Raw geometry on a 100×100 grid, exported so it can be dropped straight
 * into a parent <svg> (the wheel) with a transform, instead of nesting a
 * second <svg> — nested SVGs sized only by CSS classes blow up to their
 * default size inside a viewBox, which is exactly what broke the wheel.
 */
export const prizePaths: Record<PrizeKey, JSX.Element> = {
  // Classic tee silhouette
  tshirt: (
    <>
      <path d="M35 16 L20 24 L10 42 L24 50 L26 44 L26 86 L74 86 L74 44 L76 50 L90 42 L80 24 L65 16" />
      <path d="M35 16 C40 28, 60 28, 65 16" />
      <path d="M38 60 H62" />
    </>
  ),
  // Split ring + rectangular tag
  keychain1: (
    <>
      <circle cx="34" cy="30" r="15" />
      <path d="M42 42 L52 54" />
      <rect x="44" y="52" width="40" height="34" rx="5" />
      <circle cx="52" cy="60" r="3.5" />
      <path d="M52 72 H76 M52 80 H68" />
    </>
  ),
  keychain2: (
    <>
      <circle cx="34" cy="30" r="15" />
      <path d="M42 42 L52 54" />
      <rect x="44" y="52" width="40" height="34" rx="5" />
      <circle cx="52" cy="60" r="3.5" />
      <path d="M52 72 H76 M52 80 H68" />
    </>
  ),
  // Tote with round handles
  toteBag1: (
    <>
      <path d="M18 34 H82 L76 88 H24 Z" />
      <path d="M36 34 C36 16, 64 16, 64 34" />
      <path d="M34 52 H66 M34 64 H58" />
    </>
  ),
  toteBag2: (
    <>
      <path d="M18 34 H82 L76 88 H24 Z" />
      <path d="M36 34 C36 16, 64 16, 64 34" />
      <path d="M34 52 H66 M34 64 H58" />
    </>
  ),
};

export default function PrizeIllustration({ prizeKey, className = 'h-12 w-12', color, svgOnly }: Props) {
  const [imageFailed, setImageFailed] = useState(false);
  const segment = segmentByKey[prizeKey];

  if (!svgOnly && segment?.image && !imageFailed) {
    return (
      <img
        src={segment.image}
        alt=""
        aria-hidden="true"
        className={`${className} object-contain`}
        onError={() => setImageFailed(true)}
      />
    );
  }

  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      fill="none"
      stroke={color ?? 'currentColor'}
      strokeWidth={5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {prizePaths[prizeKey]}
    </svg>
  );
}
