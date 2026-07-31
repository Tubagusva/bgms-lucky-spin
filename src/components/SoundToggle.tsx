import { useEffect, useState } from 'react';
import { appConfig } from '@/config/app';
import { setSoundMuted } from '@/lib/sound';
import { getMuted, setMuted as persistMuted } from '@/lib/storage';

/* ==================================================================
   MUTE BUTTON
   Sound is opt-out, but nothing plays until the participant interacts
   with the page — the AudioContext is created lazily on the first
   gesture, so no autoplay policy is ever violated.
   ================================================================== */

export default function SoundToggle() {
  const [muted, setMutedState] = useState(() => getMuted(!appConfig.sound.enabledByDefault));

  useEffect(() => {
    setSoundMuted(muted);
  }, [muted]);

  return (
    <button
      type="button"
      onClick={() => {
        const next = !muted;
        setMutedState(next);
        persistMuted(next);
        setSoundMuted(next);
      }}
      aria-pressed={muted}
      aria-label={muted ? 'Unmute sound' : 'Mute sound'}
      title={muted ? 'Sound off' : 'Sound on'}
      className="fixed bottom-4 right-4 z-40 flex h-12 w-12 items-center justify-center border-[3px]
                 border-brand-ink bg-brand-paper shadow-hard-sm transition-transform active:translate-x-[2px]
                 active:translate-y-[2px] active:shadow-none"
    >
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="#2E2322" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 9h3l5-4v14l-5-4H4z" fill="#2E2322" />
        {muted ? (
          <path d="M16 9l5 6M21 9l-5 6" />
        ) : (
          <>
            <path d="M16.5 8.5a5 5 0 0 1 0 7" />
            <path d="M19 6a8.5 8.5 0 0 1 0 12" />
          </>
        )}
      </svg>
    </button>
  );
}
