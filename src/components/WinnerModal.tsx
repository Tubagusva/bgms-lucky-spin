import { useState } from 'react';
import Modal from '@/components/Modal';
import Confetti from '@/components/Confetti';
import PrizeIllustration from '@/components/brand/PrizeIllustration';
import { Sunburst } from '@/components/brand/BrandDecor';
import { segmentByKey } from '@/config/prizes';
import { formatDateTime } from '@/lib/format';
import type { SpinResult } from '@/types';

/* ==================================================================
   WINNER MODAL
   Stamp-in headline, sunburst behind it, confetti over the top.
   Retro print language — no coins, no slot machine.
   ================================================================== */

interface Props {
  open: boolean;
  result: SpinResult;
  /** T-shirt winners must pick a size before they can claim. */
  needsSize: boolean;
  onChooseSize: () => void;
  onClaim: () => void;
  onClose: () => void;
  /** Transient confirmation line, e.g. after a size is reserved. */
  notice?: string | null;
}

export default function WinnerModal({ open, result, needsSize, onChooseSize, onClaim, onClose, notice }: Props) {
  const [showDetail, setShowDetail] = useState(false);
  const segment = segmentByKey[result.prizeKey];

  return (
    <>
      <Confetti active={open} />
      <Modal open={open} onClose={onClose} labelledBy="winner-heading" tone="bg-brand-yellow">
        {/* ---------- header ---------- */}
        <div className="relative overflow-hidden border-b-[4px] border-brand-ink bg-brand-red px-6 py-8 text-center text-brand-paper">
          <Sunburst className="pointer-events-none absolute left-1/2 top-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 animate-slowSpin text-brand-paper/15" />

          <p className="relative font-script text-2xl leading-none">Selamat!</p>
          <h2
            id="winner-heading"
            className="relative mt-2 break-words font-display text-3xl uppercase leading-[0.95] sm:text-4xl"
          >
            Congratulations,
            <br />
            {result.participantName}!
          </h2>
        </div>

        {/* ---------- prize ---------- */}
        <div className="px-6 py-6 text-center">
          <div className="mx-auto inline-block animate-stampIn border-[4px] border-brand-ink bg-brand-paper px-5 py-4 shadow-hard">
            <div className="flex items-center justify-center gap-4">
              <PrizeIllustration prizeKey={result.prizeKey} className="h-16 w-16 text-brand-ink" />
              <div className="text-left">
                <p className="font-sans text-[0.65rem] font-bold uppercase tracking-[0.25em] text-brand-ink/60">
                  You have won a
                </p>
                <p className="font-display text-3xl uppercase leading-none">{result.prize}</p>
                {result.tshirtSize && (
                  <p className="mt-1 font-slab text-sm">Size {result.tshirtSize}</p>
                )}
              </div>
            </div>
          </div>

          {showDetail && (
            <div className="mt-5 border-[3px] border-brand-ink bg-brand-paper p-4 text-left">
              <h3 className="font-display text-lg uppercase">{segment.label}</h3>
              <p className="mt-1 font-sans text-sm leading-relaxed text-brand-ink/80">{PRIZE_COPY[result.prizeKey]}</p>
              <dl className="mt-3 grid grid-cols-2 gap-2 font-sans text-xs">
                <div>
                  <dt className="font-bold uppercase tracking-widest text-brand-ink/55">Claim code</dt>
                  <dd className="font-slab text-sm">{result.claimCode}</dd>
                </div>
                <div>
                  <dt className="font-bold uppercase tracking-widest text-brand-ink/55">Time</dt>
                  <dd className="font-slab text-sm">{formatDateTime(result.spinTimestamp)}</dd>
                </div>
              </dl>
            </div>
          )}

          <p className="mx-auto mt-5 max-w-sm font-sans text-sm leading-relaxed text-brand-ink/80">
            Please show this screen to the event crew to claim your prize.
          </p>

          {needsSize && (
            <p className="mt-3 border-[3px] border-brand-ink bg-brand-blue px-3 py-2 font-display text-sm uppercase tracking-wide text-brand-paper">
              One more step — choose your size
            </p>
          )}

          {notice && (
            <p
              role="status"
              className="mt-3 border-[3px] border-brand-ink bg-brand-paper px-3 py-2 font-slab text-sm"
            >
              {notice}
            </p>
          )}
        </div>

        {/* ---------- actions ---------- */}
        <div className="grid gap-3 border-t-[4px] border-brand-ink bg-brand-paper p-5 sm:grid-cols-2">
          {needsSize ? (
            <button type="button" onClick={onChooseSize} className="btn-blue sm:col-span-2">
              Choose Your Size
            </button>
          ) : (
            <button type="button" onClick={onClaim} className="btn-red sm:col-span-2">
              Claim Prize
            </button>
          )}
          <button type="button" onClick={() => setShowDetail((v) => !v)} className="btn-yellow">
            {showDetail ? 'Hide Prize' : 'View Prize'}
          </button>
          <button type="button" onClick={onClose} className="btn-paper">
            Close
          </button>
        </div>
      </Modal>
    </>
  );
}

/** Short product copy — editorial, not marketing filler. */
const PRIZE_COPY: Record<SpinResult['prizeKey'], string> = {
  tshirt:
    'Screen-printed tee carrying the Mas Slamet lock-up. External sizes L, XL and XXL; internal allocation is crew-only.',

  keychain1:
    'Stacked three-piece keychain: mangkok ayam, typography tag and the red plastic stool.',

  keychain2:
    'Stacked three-piece keychain: mangkok ayam, typography tag and the red plastic stool.',

  toteBag1:
    'Daily-wear tote in warung colours, built for a bowl, a zine and everything else you pick up today.',

  toteBag2:
    'Daily-wear tote in warung colours, built for a bowl, a zine and everything else you pick up today.',

  zine:
    'A risograph-flavoured zine documenting the Bakso Gepeng Mas Slamet cart, its regulars and its route across Jabodetabek.',
};