import Modal from '@/components/Modal';
import { NordSmithMark, StampBadge } from '@/components/brand/BrandDecor';
import { appConfig } from '@/config/app';
import { formatDateTime } from '@/lib/format';
import type { SpinResult } from '@/types';

/* ==================================================================
   CLAIM CONFIRMATION
   Ticket-stub receipt. This is the screen the crew looks at when they
   hand the merch over, so the claim code is the loudest element after
   the stamp.
   ================================================================== */

interface Props {
  open: boolean;
  result: SpinResult;
  onClose: () => void;
  /** Kiosk mode: reset the screen for the next person in the queue. */
  onNext?: () => void;
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b-2 border-dashed border-brand-ink/30 py-2">
      <dt className="font-sans text-[0.65rem] font-bold uppercase tracking-[0.2em] text-brand-ink/60">{label}</dt>
      <dd className="text-right font-slab text-sm leading-tight">{value}</dd>
    </div>
  );
}

export default function ClaimConfirmation({ open, result, onClose, onNext }: Props) {
  return (
    <Modal open={open} onClose={onClose} labelledBy="claimed-heading" tone="bg-brand-paper">
      <div className="relative border-b-[4px] border-brand-ink bg-brand-yellow px-6 py-8 text-center">
        <div className="flex justify-center">
          <StampBadge label="Prize Claimed" className="animate-stampIn text-brand-red" />
        </div>
        <h2 id="claimed-heading" className="mt-4 font-display text-2xl uppercase leading-tight">
          Thank you for joining the
          <br />
          Bakso Gepeng Mas Slamet Lucky Spin!
        </h2>
      </div>

      <div className="p-6">
        <div className="ticket border-[3px] border-brand-ink p-5">
          <div className="mb-3 flex items-center justify-between">
            <p className="font-script text-xl leading-none">Bakso Gepeng</p>
            <NordSmithMark className="h-7 w-7 text-brand-ink" />
          </div>

          <dl>
            <Row label="Participant" value={result.participantName} />
            {result.participantReference && <Row label="Reference" value={result.participantReference} />}
            <Row label="Prize" value={result.prize} />
            {result.tshirtSize && <Row label="Size" value={result.tshirtSize} />}
            <Row label="Spin time" value={formatDateTime(result.spinTimestamp)} />
            <Row label="Claimed at" value={formatDateTime(result.claimedTimestamp)} />
          </dl>

          <div className="mt-5 border-[3px] border-brand-ink bg-brand-ink px-4 py-3 text-center text-brand-paper">
            <p className="font-sans text-[0.6rem] font-bold uppercase tracking-[0.3em] opacity-70">Claim code</p>
            <p className="font-display text-3xl tracking-[0.12em]">{result.claimCode}</p>
          </div>

          <p className="mt-4 text-center font-sans text-[0.65rem] uppercase tracking-[0.2em] text-brand-ink/60">
            {appConfig.brand.footNote}
          </p>
        </div>

        {onNext ? (
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <button type="button" onClick={onNext} className="btn-red sm:col-span-2">
              Next Participant →
            </button>
            <button type="button" onClick={onClose} className="btn-paper sm:col-span-2">
              Close
            </button>
          </div>
        ) : (
          <button type="button" onClick={onClose} className="btn-red mt-5 w-full">
            Done
          </button>
        )}
      </div>
    </Modal>
  );
}
