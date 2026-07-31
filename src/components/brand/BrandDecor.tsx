/* ==================================================================
   BRAND DECOR
   Vintage warung / street-signage furniture rebuilt as inline SVG:
   the bakso cart, the rooster bowl, the blue plastic stool, the
   Nord & Smith mark and a rubber-stamp badge.
   All monochrome + currentColor so they can be dropped on any surface.
   ================================================================== */

interface DecorProps {
  className?: string;
}

/** The gerobak — the single most recognisable asset in the identity. */
export function BaksoCart({ className = 'h-24 w-24' }: DecorProps) {
  return (
    <svg viewBox="0 0 120 100" className={className} fill="none" stroke="currentColor" strokeWidth={4} strokeLinejoin="round" aria-hidden="true">
      {/* canopy */}
      <path d="M14 24 H106 L98 32 H22 Z" fill="currentColor" />
      <path d="M60 24 V14" />
      <path d="M52 14 H68" />
      {/* body */}
      <path d="M24 32 V70 H96 V32" />
      <rect x="32" y="40" width="26" height="22" />
      <path d="M66 40 h22 v22 h-22 z" />
      <circle cx="72" cy="46" r="3" fill="currentColor" stroke="none" />
      <circle cx="82" cy="46" r="3" fill="currentColor" stroke="none" />
      <circle cx="72" cy="56" r="3" fill="currentColor" stroke="none" />
      <circle cx="82" cy="56" r="3" fill="currentColor" stroke="none" />
      {/* wheels */}
      <circle cx="40" cy="82" r="12" />
      <circle cx="88" cy="82" r="10" />
      <path d="M40 70 V94 M28 82 H52 M31 73 L49 91 M49 73 L31 91" />
      <path d="M24 70 H96" />
    </svg>
  );
}

/** Mangkok ayam — the rooster bowl. */
export function RoosterBowl({ className = 'h-16 w-16' }: DecorProps) {
  return (
    <svg viewBox="0 0 120 80" className={className} fill="none" stroke="currentColor" strokeWidth={4} strokeLinejoin="round" aria-hidden="true">
      <path d="M10 22 H110 C104 54, 88 72, 60 72 C32 72, 16 54, 10 22 Z" />
      <path d="M10 22 H110" />
      {/* rooster silhouette */}
      <path
        d="M56 34 C56 30, 60 27, 64 28 C66 24, 72 25, 72 30 L78 34 L72 38 C74 44, 68 50, 62 48 C56 46, 54 40, 56 34 Z"
        fill="currentColor"
        stroke="none"
      />
      <path d="M78 34 C86 30, 92 34, 94 42 C88 40, 84 40, 80 42" fill="currentColor" stroke="none" />
      <path d="M40 40 C44 34, 48 32, 52 34 M38 48 C42 44, 46 43, 50 45" />
    </svg>
  );
}

/** Kursi plastik — the blue stool every bakso stall owns. */
export function PlasticStool({ className = 'h-16 w-16' }: DecorProps) {
  return (
    <svg viewBox="0 0 100 100" className={className} fill="none" stroke="currentColor" strokeWidth={4} strokeLinejoin="round" aria-hidden="true">
      <path d="M18 30 H82 L74 80 H26 Z" />
      <path d="M18 30 C18 22, 82 22, 82 30" />
      <circle cx="50" cy="28" r="3" fill="currentColor" stroke="none" />
      <path d="M34 46 H66 M31 62 H69" />
      <path d="M40 46 V80 M60 46 V80" />
    </svg>
  );
}

/** Nord & Smith diamond mark. */
export function NordSmithMark({ className = 'h-10 w-10' }: DecorProps) {
  return (
    <svg viewBox="0 0 100 100" className={className} fill="none" stroke="currentColor" strokeWidth={5} aria-hidden="true">
      <path d="M50 6 L94 50 L50 94 L6 50 Z" />
      <path d="M32 62 L50 30 L68 62" strokeLinecap="round" />
      <path d="M40 50 H60" strokeLinecap="round" />
    </svg>
  );
}

/** Sunburst / seal used behind headline moments. */
export function Sunburst({ className = 'h-40 w-40' }: DecorProps) {
  const rays = Array.from({ length: 24 }, (_, i) => i * 15);
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden="true">
      {rays.map((angle) => (
        <path
          key={angle}
          d="M100 100 L92 4 L108 4 Z"
          fill="currentColor"
          transform={`rotate(${angle} 100 100)`}
          opacity={0.9}
        />
      ))}
    </svg>
  );
}

/** Rubber-stamp badge with rotated text, used for SOLD OUT / CLAIMED. */
export function StampBadge({
  label,
  className = '',
}: {
  label: string;
  className?: string;
}) {
  return (
    <span
      className={`inline-block -rotate-[8deg] border-[4px] border-current px-4 py-1 font-display text-lg uppercase tracking-[0.2em] ${className}`}
      style={{ boxShadow: 'inset 0 0 0 2px currentColor' }}
    >
      {label}
    </span>
  );
}

/** Scrolling ticker strip — the "warung banner" running across the page. */
export function MarqueeStrip({ text, className = '' }: { text: string; className?: string }) {
  // Two identical halves scrolled by exactly -50% of the track width.
  // The track is `w-max` so each half sizes to its own content — giving the
  // spans a fixed width made the copies overlap into unreadable mush.
  const line = Array.from({ length: 6 }, () => text).join('  ✦  ');
  return (
    <div className={`overflow-hidden border-y-[3px] border-brand-ink py-1 ${className}`}>
      <div className="flex w-max animate-marquee font-display text-sm uppercase tracking-[0.3em]">
        <span className="flex-none whitespace-nowrap pr-8">{line}</span>
        <span className="flex-none whitespace-nowrap pr-8" aria-hidden="true">
          {line}
        </span>
      </div>
    </div>
  );
}
