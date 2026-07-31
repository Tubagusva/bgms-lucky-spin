import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ParticipantForm from '@/components/ParticipantForm';
import SpinWheel, { type SpinTarget } from '@/components/SpinWheel';
import WinnerModal from '@/components/WinnerModal';
import TShirtSizeSelector from '@/components/TShirtSizeSelector';
import ClaimConfirmation from '@/components/ClaimConfirmation';
import { BaksoCart, MarqueeStrip, NordSmithMark, PlasticStool, RoosterBowl } from '@/components/brand/BrandDecor';
import { appConfig } from '@/config/app';
import { segmentByKey, wheelSegments } from '@/config/prizes';
import { useAppState, useSessionResult } from '@/hooks/useAppState';
import { claimPrize, spin, type Participant } from '@/lib/engine';
import { logSpinToSheet } from '@/lib/googleSheets';
import { segmentIndex, selectableSegments, totalRemaining, wheelDisplaySegments } from '@/lib/selection';
import { playWin } from '@/lib/sound';
import { clearSessionResultId } from '@/lib/storage';
import type { SpinResult } from '@/types';

/* ==================================================================
   PARTICIPANT SCREEN
   Desktop: details on the left, wheel on the right.
   Mobile: header → form → wheel, single column, no horizontal scroll.
   ================================================================== */

type ModalView = 'none' | 'winner' | 'size' | 'claimed';

export default function SpinPage({ onOpenAdmin }: { onOpenAdmin: () => void }) {
  const state = useAppState();
  const sessionResult = useSessionResult();

  const [participant, setParticipant] = useState<Participant | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [target, setTarget] = useState<SpinTarget | null>(null);
  const [result, setResult] = useState<SpinResult | null>(null);
  const [modal, setModal] = useState<ModalView>('none');
  const [notice, setNotice] = useState<string | null>(null);
  const [emptyWarning, setEmptyWarning] = useState<string | null>(null);

  const spinEnded = useRef(false);
  const tokenRef = useRef(0);

  const selectable = selectableSegments(state);
  const selectableKeys = selectable.map((s) => s.key);
  const remaining = totalRemaining(state);

  /* --------- segments actually drawn on the wheel ---------
     Sold-out prizes drop off the wheel entirely instead of just
     greying out. The list is only allowed to change BETWEEN spins —
     never mid-animation, or the wedges would jump around while the
     wheel is turning. */
  const pinnedKey = result?.prizeKey ?? sessionResult?.prizeKey ?? null;
  const liveWheelSegments = useMemo(
    () => wheelDisplaySegments(state, pinnedKey),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [JSON.stringify(state.stock), state.disabledSegments.join(','), pinnedKey],
  );
  const [displaySegments, setDisplaySegments] = useState(liveWheelSegments);
  useEffect(() => {
    if (!spinning) setDisplaySegments(liveWheelSegments);
  }, [spinning, liveWheelSegments]);

  /* --------- restore a previous result after a page refresh --------- */
  useEffect(() => {
    if (!sessionResult || result) return;
    setParticipant({
      name: sessionResult.participantName,
      reference: sessionResult.participantReference,
    });
    setResult(sessionResult);
    // Park the wheel on the prize that was already won.
    const index = displaySegments.findIndex((s) => s.key === sessionResult.prizeKey);
    if (index >= 0) setTarget({ index, token: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionResult]);

  /* ----------------------------- spin ----------------------------- */
  const handleSpin = useCallback(() => {
    if (!participant || spinning || result) return;

    // Same person, same phone number, trying again — even from a fresh
    // browser or a different device where the localStorage lock doesn't
    // apply. Compared case-insensitively and trimmed so "Budi " / "budi"
    // still count as the same participant.
    const normalizedName = participant.name.trim().toLowerCase();
    const normalizedPhone = (participant.reference ?? '').trim().toLowerCase();
    const alreadyPlayed = state.results.some(
      (r) =>
        !r.voided &&
        r.participantName.trim().toLowerCase() === normalizedName &&
        (r.participantReference ?? '').trim().toLowerCase() === normalizedPhone,
    );
    if (alreadyPlayed) {
      setEmptyWarning('This name and phone number has already spun. One spin per participant.');
      return;
    }

    // The outcome — and the stock decrement — happen HERE, before a
    // single frame of animation. The wheel only presents the decision.
    const outcome = spin(participant);
    if (!outcome) {
      setEmptyWarning('All prizes have been claimed. Please speak to the event crew.');
      return;
    }

    spinEnded.current = false;
    tokenRef.current += 1;
    setResult(outcome.result);
    setSpinning(true);
    const wheelIndex = displaySegments.findIndex((s) => s.key === outcome.result.prizeKey);
    setTarget({ index: wheelIndex >= 0 ? wheelIndex : outcome.wheelIndex, token: tokenRef.current });

    // Log to Google Sheets the moment name + prize are both known.
    // T-shirts need a size before the prize is fully known — that log
    // fires later, from handleSizeConfirmed, once the size is picked.
    // Fire-and-forget — never blocks the wheel animation or the claim flow.
    if (!segmentByKey[outcome.result.prizeKey]?.requiresSize) {
      logSpinToSheet({
        name: outcome.result.participantName,
        phone: outcome.result.participantReference,
        prize: outcome.result.prize,
        claimCode: outcome.result.claimCode,
      });
    }
  }, [participant, spinning, result, displaySegments, state.results]);

  /** Fired by transitionend AND by a safety timer — must be idempotent. */
  const handleSpinEnd = useCallback(() => {
    if (spinEnded.current || !spinning) return;
    spinEnded.current = true;
    setSpinning(false);
    setModal('winner');
    playWin();
  }, [spinning]);

  /* ---------------------------- claiming --------------------------- */
  function handleClaim() {
    if (!result) return;
    const ok = claimPrize(result.id);
    if (!ok) {
      setNotice('This prize needs a size before it can be claimed.');
      return;
    }
    setModal('claimed');
  }

  /**
   * Kiosk mode only: hand the tablet to the next person in the queue.
   * Clears the browser lock and every piece of screen state, but touches
   * nothing in the inventory or the winner history — the previous result
   * stays recorded and claimable from /admin.
   */
  function handleNextParticipant() {
    clearSessionResultId();
    setParticipant(null);
    setResult(null);
    setModal('none');
    setNotice(null);
    setEmptyWarning(null);
    spinEnded.current = false;
  }

  function handleSizeConfirmed() {
    setNotice('Your T-Shirt size has been reserved.');
    setModal('winner');

    // This is the moment a T-shirt's prize is fully known — log it now,
    // with the size folded into the label so Sheets can tell them apart
    // (e.g. "T-Shirt - L" vs "T-Shirt - XXL").
    const updated = result ? state.results.find((r) => r.id === result.id) : null;
    if (updated) {
      logSpinToSheet({
        name: updated.participantName,
        phone: updated.participantReference,
        prize: updated.tshirtSize ? `${updated.prize} - ${updated.tshirtSize}` : updated.prize,
        claimCode: updated.claimCode,
      });
    }
  }

  // Always read the freshest copy of the record (size/claim status change it).
  const liveResult = result ? (state.results.find((r) => r.id === result.id) ?? result) : null;
  const needsSize = Boolean(liveResult && segmentByKey[liveResult.prizeKey]?.requiresSize && !liveResult.skuKey);
  const alreadySpun = Boolean(liveResult) && !spinning;
  const isKiosk = appConfig.rules.mode === 'kiosk';

  const statusLine = (() => {
    if (spinning) return 'The wheel is spinning…';
    if (liveResult) return `Locked in — show your code to the crew.`;
    if (!participant) return 'Enter your name to unlock the wheel.';
    if (remaining <= 0) return 'All prizes have been claimed.';
    return `Good luck, ${participant.name}!`;
  })();

  return (
    <div className="min-h-screen">
      {/* ============================ HEADER ============================ */}
      <header className="relative overflow-hidden border-b-[4px] border-brand-ink bg-brand-red text-brand-paper">
        <BaksoCart className="pointer-events-none absolute -left-6 bottom-[-18px] h-44 w-44 text-brand-paper/20 sm:h-56 sm:w-56" />
        <RoosterBowl className="pointer-events-none absolute right-2 top-4 hidden h-24 w-24 text-brand-paper/20 lg:block" />
        <PlasticStool className="pointer-events-none absolute right-24 bottom-2 hidden h-20 w-20 text-brand-paper/20 xl:block" />

        <div className="relative mx-auto max-w-6xl px-5 py-8 text-center sm:py-12">
          <p className="font-script text-2xl leading-none sm:text-3xl">{appConfig.brand.tagline}</p>

          <h1 className="mt-3 font-display uppercase leading-[0.86]">
            <span className="block text-[clamp(1.6rem,6.4vw,3.4rem)] tracking-tight">{appConfig.brand.name}</span>
            <span className="mt-1 block text-[clamp(3rem,13vw,7.5rem)] tracking-tighter misprint">
              {appConfig.brand.title}
            </span>
          </h1>

          <p className="mx-auto mt-4 max-w-md font-sans text-sm leading-relaxed sm:text-base">
            {appConfig.brand.subline}
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <span className="tag bg-brand-yellow text-brand-ink">Asli Cipete</span>
            <span className="tag bg-brand-paper text-brand-ink">{appConfig.rules.publicStockNote}</span>
            <span className="tag flex items-center gap-2 bg-brand-blue text-brand-paper">
              <NordSmithMark className="h-4 w-4" />
              {appConfig.brand.partner}
            </span>
          </div>
        </div>
      </header>

      <MarqueeStrip text={appConfig.brand.footNote} className="bg-brand-yellow text-brand-ink" />

      {/* ============================= BODY ============================= */}
      <main className="mx-auto grid max-w-6xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:items-start lg:gap-10 lg:py-12">
        {/* -------- left column: form + house rules -------- */}
        <div className="space-y-5">
          <ParticipantForm
            participant={participant}
            onSubmit={(next) => {
              setParticipant(next);
              setEmptyWarning(null);
            }}
            onEdit={() => setParticipant(null)}
            disabled={spinning || alreadySpun}
          />

          {alreadySpun && liveResult && (
            <section className="ink-box bg-brand-blue p-5 text-brand-paper shadow-hard">
              <h2 className="font-display text-xs uppercase tracking-[0.25em] opacity-80">Your result</h2>
              <p className="mt-1 font-display text-3xl uppercase leading-none">{liveResult.prize}</p>
              {liveResult.tshirtSize && <p className="mt-1 font-slab text-sm">Size {liveResult.tshirtSize}</p>}
              <p className="mt-3 font-slab text-lg tracking-widest">{liveResult.claimCode}</p>
              <button
                type="button"
                onClick={() => setModal(liveResult.claimed ? 'claimed' : 'winner')}
                className="btn-yellow mt-4 w-full text-base"
              >
                {liveResult.claimed ? 'View Claim Receipt' : 'Open My Prize'}
              </button>

              {isKiosk && (
                <button type="button" onClick={handleNextParticipant} className="btn-paper mt-3 w-full text-base">
                  Next Participant →
                </button>
              )}
            </section>
          )}

          <section className="ink-box bg-brand-paper p-5 shadow-hard-sm">
            <h2 className="font-display text-lg uppercase">House Rules</h2>
            <ol className="mt-2 list-inside list-decimal space-y-1 font-sans text-sm leading-relaxed text-brand-ink/80">
              <li>One spin per participant.</li>
              <li>Prizes are handed out while stock lasts.</li>
              <li>Show your claim code to the crew to collect.</li>
              <li>T-Shirt winners choose a size from what is left.</li>
            </ol>
          </section>
        </div>

        {/* -------- right column: the wheel -------- */}
        <section aria-labelledby="wheel-heading" className="flex flex-col items-center">
          <h2 id="wheel-heading" className="sr-only">
            Prize wheel
          </h2>

          {emptyWarning && (
            <p role="alert" className="mb-5 ink-box bg-brand-yellow p-4 font-display uppercase shadow-hard">
              {emptyWarning}
            </p>
          )}

          <SpinWheel
            segments={displaySegments}
            selectableKeys={selectableKeys}
            target={target}
            spinning={spinning}
            disabled={!participant || alreadySpun}
            onSpin={handleSpin}
            onSpinEnd={handleSpinEnd}
            statusLine={statusLine}
          />

          {!participant && (
            <p className="mt-3 font-sans text-sm text-brand-ink/60">
              The wheel unlocks once you confirm your details.
            </p>
          )}

          {/* Legend — helps on small screens where wheel labels are tight. */}
          <ul className="mt-8 flex flex-wrap justify-center gap-2">
            {wheelSegments.map((segment) => {
              const live = selectableKeys.includes(segment.key);
              return (
                <li
                  key={segment.key}
                  className={`tag ${live ? '' : 'stripes opacity-50'}`}
                  style={{ backgroundColor: segment.fill, color: segment.text }}
                >
                  {segment.short}
                  {!live && ' · SOLD OUT'}
                </li>
              );
            })}
          </ul>
        </section>
      </main>

      {/* ============================ FOOTER ============================ */}
      <footer className="border-t-[4px] border-brand-ink bg-brand-ink px-5 py-8 text-brand-paper">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 text-center">
          <NordSmithMark className="h-8 w-8" />
          <p className="font-display text-sm uppercase tracking-[0.25em]">
            {appConfig.brand.name} × {appConfig.brand.partner}
          </p>
          <p className="font-script text-xl">{appConfig.brand.footNote}</p>
          <button
            type="button"
            onClick={onOpenAdmin}
            className="mt-2 font-sans text-[0.65rem] uppercase tracking-[0.3em] text-brand-paper/50 underline-offset-4 hover:underline"
          >
            Crew access
          </button>
        </div>
      </footer>

      {/* ============================ MODALS ============================ */}
      {liveResult && (
        <>
          <WinnerModal
            open={modal === 'winner'}
            result={liveResult}
            needsSize={needsSize}
            notice={notice}
            onChooseSize={() => setModal('size')}
            onClaim={handleClaim}
            onClose={() => {
              setModal('none');
              setNotice(null);
            }}
          />
          <TShirtSizeSelector
            open={modal === 'size'}
            resultId={liveResult.id}
            onConfirmed={handleSizeConfirmed}
            onClose={() => setModal('winner')}
          />
          <ClaimConfirmation
            open={modal === 'claimed'}
            result={liveResult}
            onNext={isKiosk ? handleNextParticipant : undefined}
            onClose={() => {
              setModal('none');
              setNotice(null);
            }}
          />
        </>
      )}
    </div>
  );
}
