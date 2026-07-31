import { useState } from 'react';
import { segmentByKey } from '@/config/prizes';
import type { PrizeKey } from '@/types';

/* ==================================================================
   PRIZE ILLUSTRATIONS
   ================================================================== */

interface Props {
  prizeKey: PrizeKey;
  className?: string;
  color?: string;
  svgOnly?: boolean;
}

export const prizePaths: Record<PrizeKey, JSX.Element> = {
  // T-Shirt
  tshirt: (
    <>
      <path d="M35 16 L20 24 L10 42 L24 50 L26 44 L26 86 L74 86 L74 44 L76 50 L90 42 L80 24 L65 16" />
      <path d="M35 16 C40 28, 60 28, 65 16" />
      <path d="M38 60 H62" />
    </>
  ),

  // Keychain 1
  keychain1: (
    <>
      <circle cx="34" cy="30" r="15" />
      <path d="M42 42 L52 54" />
      <rect x="44" y="52" width="40" height="34" rx="5" />
      <circle cx="52" cy="60" r="3.5" />
      <path d="M52 72 H76 M52 80 H68" />
    </>
  ),

  // Keychain 2
  keychain2: (
    <>
      <circle cx="34" cy="30" r="15" />
      <path d="M42 42 L52 54" />
      <rect x="44" y="52" width="40" height="34" rx="5" />
      <circle cx="52" cy="60" r="3.5" />
      <path d="M52 72 H76 M52 80 H68" />
    </>
  ),

  // Tote Bag 1
  toteBag1: (
    <>
      <path d="M18 34 H82 L76 88 H24 Z" />
      <path d="M36 34 C36 16, 64 16, 64 34" />
      <path d="M34 52 H66 M34 64 H58" />
    </>
  ),

  // Tote Bag 2
  toteBag2: (
    <>
      <path d="M18 34 H82 L76 88 H24 Z" />
      <path d="M36 34 C36 16, 64 16, 64 34" />
      <path d="M34 52 H66 M34 64 H58" />
    </>
  ),

  // Zine
  zine: (
    <>
      <rect x="20" y="16" width="60" height="70" rx="4" />
      <path d="M28 28 H72" />
      <path d="M28 38 H62" />
      <path d="M28 48 H70" />
      <path d="M28 60 H72" />
      <path d="M28 70 H58" />
      <path d="M28 80 H68" />
    </>
  ),
};

export default function PrizeIllustration({
  prizeKey,
  className = 'h-12 w-12',
  color,
  svgOnly,
}: Props) {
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